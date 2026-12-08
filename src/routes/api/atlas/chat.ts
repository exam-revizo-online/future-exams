import { createFileRoute } from "@tanstack/react-router";
import { getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";
import { ATLAS_MAX_ATTACHMENTS, ATLAS_MAX_FILE_BYTES } from "@/lib/atlas/attachments";
import { atlasOwnerKey, buildAtlasAttachmentBlocks, type ModelContentBlock } from "@/lib/atlas/attachments.server";
import { prepareEduOwlTurn, finalizeEduOwlTurn, EDUOWL_SYSTEM_PROMPT } from "@/lib/eduowl-core.server";
import { supportTurnInstruction } from "@/lib/atlas/support-conversation";
import { GatewayError, streamChatCompletion } from "@lovable.dev/ai-gateway";
import { atlasFailureMessage } from "@/lib/atlas/reply-stream";

/**
 * Atlas AI chat endpoint.
 *
 * - Signed-in users: reuses the existing conversation + personalisation
 *   pipeline (prepareEduOwlTurn / finalizeEduOwlTurn) so history persists.
 * - Guest users: stateless. Client sends the running transcript; we prepend
 *   the Atlas system prompt and stream the reply back with no DB writes.
 *   IP-rate-limited to prevent paid-API abuse.
 */

const HistoryItem = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(4000),
});

const AttachmentItem = z.object({
  path: z.string().min(1).max(400),
  name: z.string().min(1).max(200),
  type: z.string().min(1).max(120),
  size: z.number().int().nonnegative().max(ATLAS_MAX_FILE_BYTES),
  kind: z.enum(["image", "pdf", "text", "doc"]),
});

const BodySchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  content: z.string().trim().min(1).max(4000),
  history: z.array(HistoryItem).max(20).optional(),
  attachments: z.array(AttachmentItem).max(ATLAS_MAX_ATTACHMENTS).optional(),
  mode: z.enum(["ai", "support"]).optional(),
});

const ATLAS_SYSTEM_GUEST = `${EDUOWL_SYSTEM_PROMPT}

You are speaking to a signed-out visitor. Keep replies helpful and concise. If they ask something that requires their account (owned papers, personal timetable, streak, purchases), gently encourage them to create a free Revizo account. Sign yourself as "Atlas" — never mention EduOwl.`;

const ATLAS_SYSTEM_SUPPORT = `${EDUOWL_SYSTEM_PROMPT}

You are handling a Revizo SUPPORT conversation. First identify the user's actual problem through focused questions; do not jump to a fix based on a category or message count. Ask at most two questions per reply. After the answers clarify the problem, summarise the specific symptoms and offer a relevant option, such as a safe next step or contacting the team. Explain why that option fits their issue and let them choose it. Never invent a diagnosis or promise to carry out an action you cannot perform.
When the student has attached a screenshot, PDF or document, READ IT and use what it shows. Never ask them to describe something that is already visible in the attachment, and never ask for information the attachment already contains. Name what you can see (error text, order reference, subject, paper title) so they know you looked.
If you genuinely cannot resolve it, tell them to tap "Escalate to our team" below and that a real person replies within 1–5 hours.`;


// Simple in-memory per-IP rate limit: 20 guest messages / 10 min per IP.
const GUEST_WINDOW_MS = 10 * 60_000;
const GUEST_MAX = 20;
const guestRate = new Map<string, { count: number; windowStart: number }>();
function checkGuestRate(ip: string) {
  const now = Date.now();
  const r = guestRate.get(ip);
  if (!r || now - r.windowStart > GUEST_WINDOW_MS) {
    guestRate.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (r.count >= GUEST_MAX) return false;
  r.count += 1;
  return true;
}

function ndjson(obj: unknown) {
  return new TextEncoder().encode(JSON.stringify(obj) + "\n");
}

export const Route = createFileRoute("/api/atlas/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Optional bearer token: signed-in path if valid, guest path otherwise.
        const auth = request.headers.get("authorization") ?? "";
        const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
        let userId: string | null = null;
        if (token) {
          try {
            ({ userId } = await verifyClerkSessionToken(token));
          } catch {
            userId = null;
          }
        }

        let body: z.infer<typeof BodySchema>;
        try {
          body = BodySchema.parse(await request.json());
        } catch {
          return new Response("Invalid request", { status: 400 });
        }

        // Build messages depending on identity + mode.
        type ChatMessage = { role: "system" | "user" | "assistant"; content: string | ModelContentBlock[] };
        let messages: ChatMessage[];
        let persistedConversationId: string | null = null;
        const isSupport = body.mode === "support";

        if (userId && !isSupport) {
          try {
            const prep = await prepareEduOwlTurn({
              userId,
              content: body.content,
              conversationId: body.conversationId ?? null,
            });
            messages = prep.messages;
            persistedConversationId = prep.conversationId;
          } catch (e) {
            return new Response(e instanceof Error ? e.message : "Failed to prepare", { status: 400 });
          }
        } else {
          if (!userId) {
            const ip = (() => {
              try {
                return getRequestIP({ xForwardedFor: true }) ?? "unknown";
              } catch {
                return "unknown";
              }
            })();
            if (!checkGuestRate(ip)) {
              return new Response("Atlas is taking a quick breather. Please try again in a few minutes.", { status: 429 });
            }
          }
          const history = (body.history ?? []).map((m) => ({ role: m.role, content: m.content }));
          messages = [
            { role: "system", content: isSupport ? ATLAS_SYSTEM_SUPPORT : ATLAS_SYSTEM_GUEST },
            ...(isSupport ? [{ role: "system" as const, content: supportTurnInstruction(history) }] : []),
            ...history,
            { role: "user", content: body.content },
          ];
        }

        // Attach the student's files to the final user message so Atlas can
        // actually read them. Ownership is re-validated against the storage
        // prefix, so one user can never reference another user's attachment.
        let attachmentBlocks: ModelContentBlock[] = [];
        if (body.attachments?.length) {
          const ownerKey = atlasOwnerKey(userId, request.headers.get("x-atlas-guest"));
          if (ownerKey) {
            try {
              const { blocks, notes } = await buildAtlasAttachmentBlocks(ownerKey, body.attachments);
              attachmentBlocks = blocks;
              if (notes.length) {
                messages.splice(1, 0, { role: "system", content: notes.join("\n") });
              }
            } catch (e) {
              console.error("[atlas-chat] attachment error", e);
            }
          }
        }

        if (attachmentBlocks.length) {
          const last = messages[messages.length - 1];
          if (last) {
            const baseText = typeof last.content === "string" ? last.content : body.content;
            last.content = [{ type: "text", text: baseText }, ...attachmentBlocks];
          }
        }

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            let fullText = "";
            try {
              if (persistedConversationId) {
                controller.enqueue(ndjson({ type: "meta", conversationId: persistedConversationId }));
              }
              const upstream = await streamChatCompletion({
                model: "google/gemini-3.8-flash",
                messages: messages.map((message) => message.role === "system"
                  ? { role: "system" as const, content: typeof message.content === "string" ? message.content : body.content }
                  : message.role === "assistant"
                    ? { role: "assistant" as const, content: message.content }
                    : { role: "user" as const, content: message.content }),
              });
              for await (const event of upstream) {
                for (const choice of event.choices ?? []) {
                  const delta = choice.delta?.content ?? choice.delta?.refusal;
                  if (delta) {
                    fullText += delta;
                    controller.enqueue(ndjson({ type: "delta", text: delta }));
                  }
                }
              }
              if (!fullText.trim()) {
                controller.enqueue(ndjson({ type: "error", message: atlasFailureMessage() }));
                return;
              }
              if (userId && persistedConversationId) {
                try {
                  await finalizeEduOwlTurn({ userId, conversationId: persistedConversationId, reply: fullText.trim() });
                } catch {
                  console.error("[atlas-chat] conversation save failed");
                }
              }
              controller.enqueue(ndjson({ type: "done" }));
            } catch (error) {
              if (error instanceof GatewayError) {
                console.error("[atlas-chat] gateway_error", { code: error.code, status: error.httpStatus, ids: error.ids });
              } else {
                console.error("[atlas-chat] reply failed");
              }
              controller.enqueue(ndjson({ type: "error", message: atlasFailureMessage(error instanceof GatewayError ? error.code : undefined) }));
            } finally {
              controller.close();
            }
          },
        });

        return new Response(stream, {
          status: 200,
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store, no-transform",
            "X-Accel-Buffering": "no",
          },
        });
      },
    },
  },
});
