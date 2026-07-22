import { createFileRoute } from "@tanstack/react-router";
import { getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";
import { prepareEduOwlTurn, finalizeEduOwlTurn, EDUOWL_SYSTEM_PROMPT } from "@/lib/eduowl-core.server";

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

const BodySchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  content: z.string().trim().min(1).max(4000),
  history: z.array(HistoryItem).max(20).optional(),
});

const ATLAS_SYSTEM_GUEST = `${EDUOWL_SYSTEM_PROMPT}

You are speaking to a signed-out visitor. Keep replies helpful and concise. If they ask something that requires their account (owned papers, personal timetable, streak, purchases), gently encourage them to create a free Revizo account. Sign yourself as "Atlas" — never mention EduOwl.`;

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

        // Build messages depending on identity.
        let messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
        let persistedConversationId: string | null = null;

        if (userId) {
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
          const history = (body.history ?? []).map((m) => ({ role: m.role, content: m.content }));
          messages = [
            { role: "system", content: ATLAS_SYSTEM_GUEST },
            ...history,
            { role: "user", content: body.content },
          ];
        }

        const upstream = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages,
            stream: true,
          }),
        });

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
