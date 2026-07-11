import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";
import {
  prepareEduOwlTurn,
  finalizeEduOwlTurn,
} from "@/lib/eduowl-core.server";

const BodySchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  content: z.string().trim().min(1).max(4000),
});

function ndjson(obj: unknown) {
  return new TextEncoder().encode(JSON.stringify(obj) + "\n");
}

export const Route = createFileRoute("/api/eduowl/stream")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.LOVABLE_API_KEY;
        if (!apiKey) return new Response("EduOwl is not configured.", { status: 500 });

        const auth = request.headers.get("authorization") ?? "";
        const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
        if (!token) return new Response("Unauthorized", { status: 401 });

        let userId: string;
        try {
          ({ userId } = await verifyClerkSessionToken(token));
        } catch {
          return new Response("Unauthorized", { status: 401 });
        }

        let body: z.infer<typeof BodySchema>;
        try {
          body = BodySchema.parse(await request.json());
        } catch {
          return new Response("Invalid request", { status: 400 });
        }

        let prep: Awaited<ReturnType<typeof prepareEduOwlTurn>>;
        try {
          prep = await prepareEduOwlTurn({
            userId,
            content: body.content,
            conversationId: body.conversationId ?? null,
          });
        } catch (e) {
          return new Response(e instanceof Error ? e.message : "Failed to prepare", { status: 400 });
        }
        const { conversationId, messages } = prep;

        const upstream = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages,
            stream: true,
          }),
        });

        if (upstream.status === 429) {
          return new Response("EduOwl is taking a quick breather (rate limited). Try again in a moment.", { status: 429 });
        }
        if (upstream.status === 402) {
          return new Response("EduOwl credits are exhausted. Please try later.", { status: 402 });
        }
        if (!upstream.ok || !upstream.body) {
          const t = await upstream.text().catch(() => "");
          console.error("[eduowl-stream] gateway error", upstream.status, t);
          return new Response("EduOwl couldn't reply just now.", { status: 502 });
        }

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            controller.enqueue(ndjson({ type: "meta", conversationId }));

            const reader = upstream.body!.getReader();
            const decoder = new TextDecoder();
            let buffer = "";
            let fullText = "";

            try {
              while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });

                // Parse SSE lines ("data: {...}\n\n")
                let idx: number;
                while ((idx = buffer.indexOf("\n")) !== -1) {
                  const line = buffer.slice(0, idx).trim();
                  buffer = buffer.slice(idx + 1);
                  if (!line.startsWith("data:")) continue;
                  const payload = line.slice(5).trim();
                  if (!payload || payload === "[DONE]") continue;
                  try {
                    const evt = JSON.parse(payload) as {
                      choices?: Array<{ delta?: { content?: string } }>;
                    };
                    const delta = evt.choices?.[0]?.delta?.content;
                    if (delta) {
                      fullText += delta;
                      controller.enqueue(ndjson({ type: "delta", text: delta }));
                    }
                  } catch {
                    // ignore malformed chunk
                  }
                }
              }

              const reply = fullText.trim() || "Hoot! Couldn't think of anything. Try again?";
              try {
                await finalizeEduOwlTurn({ userId, conversationId, reply });
              } catch (e) {
                console.error("[eduowl-stream] finalize error", e);
              }
              controller.enqueue(ndjson({ type: "done" }));
              controller.close();
            } catch (e) {
              console.error("[eduowl-stream] stream error", e);
              controller.enqueue(
                ndjson({ type: "error", message: "Connection interrupted." }),
              );
              try {
                if (fullText.trim()) {
                  await finalizeEduOwlTurn({ userId, conversationId, reply: fullText.trim() });
                }
              } catch {}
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
