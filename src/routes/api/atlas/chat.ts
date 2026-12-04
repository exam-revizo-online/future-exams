import { createFileRoute } from "@tanstack/react-router";
import { getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";
import { ATLAS_MAX_ATTACHMENTS, ATLAS_MAX_FILE_BYTES } from "@/lib/atlas/attachments";
import { atlasOwnerKey, buildAtlasAttachmentBlocks, type ModelContentBlock } from "@/lib/atlas/attachments.server";
import { prepareEduOwlTurn, finalizeEduOwlTurn, EDUOWL_SYSTEM_PROMPT } from "@/lib/eduowl-core.server";
import { supportTurnInstruction } from "@/lib/atlas/support-conversation";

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
        const apiKey = process.env.LOVABLE_API_KEY;
        if (!apiKey) return new Response("Atlas is not configured.", { status: 500 });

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
          const last = messages[messages.length - 1]!;
          const baseText = typeof last.content === "string" ? last.content : body.content;
          last.content = [{ type: "text", text: baseText }, ...attachmentBlocks];
        }

        async function callGateway(msgs: ChatMessage[]) {
          return fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: "google/gemini-2.5-flash", messages: msgs, stream: true }),
          });
        }

        let upstream = await callGateway(messages);
        // If the provider rejects a document block, retry without file blocks so
        // the student still gets an answer instead of an error.
        if (upstream.status === 400 && attachmentBlocks.some((b) => b.type === "file")) {
          const stripped = messages.map((m) =>
            Array.isArray(m.content)
              ? { ...m, content: m.content.filter((b) => b.type !== "file") as ModelContentBlock[] }
              : m,
          );
          upstream = await callGateway(stripped);
        }


        if (upstream.status === 429) return new Response("Atlas is rate limited. Try again shortly.", { status: 429 });
        if (upstream.status === 402) return new Response("Atlas credits are exhausted right now.", { status: 402 });
        if (!upstream.ok || !upstream.body) {
          const t = await upstream.text().catch(() => "");
          console.error("[atlas-chat] gateway error", upstream.status, t);
          return new Response("Atlas couldn't reply just now.", { status: 502 });
        }

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            if (persistedConversationId) {
              controller.enqueue(ndjson({ type: "meta", conversationId: persistedConversationId }));
            }
            const reader = upstream.body!.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            let fullText = "";
            try {
              while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                let idx: number;
                while ((idx = buffer.indexOf("\n")) !== -1) {
                  const line = buffer.slice(0, idx).trim();
                  buffer = buffer.slice(idx + 1);
                  if (!line.startsWith("data:")) continue;
                  const payload = line.slice(5).trim();
                  if (!payload || payload === "[DONE]") continue;
                  try {
                    const evt = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> };
                    const delta = evt.choices?.[0]?.delta?.content;
                    if (delta) {
                      fullText += delta;
                      controller.enqueue(ndjson({ type: "delta", text: delta }));
                    }
                  } catch {
                    // ignore
                  }
                }
              }
              const reply = fullText.trim() || "Sorry, I couldn't put an answer together. Try asking me again?";
              if (userId && persistedConversationId) {
                try {
                  await finalizeEduOwlTurn({ userId, conversationId: persistedConversationId, reply });
                } catch (e) {
                  console.error("[atlas-chat] finalize error", e);
                }
              }
              controller.enqueue(ndjson({ type: "done" }));
              controller.close();
            } catch (e) {
              console.error("[atlas-chat] stream error", e);
              controller.enqueue(ndjson({ type: "error", message: "Connection interrupted." }));
              controller.close();
            }
          },
        });

        return new Response(stream, {
          status: 200,
          headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
          },
        });
      },
    },
  },
});
