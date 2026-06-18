import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";

const inputSchema = z.object({
  // Only the latest user message is trusted. The support chat does not persist
  // history, so sending client-supplied prior turns would let users fabricate
  // assistant-role messages and prompt-inject the model.
  content: z.string().trim().min(2).max(4000),
});

// Per-IP in-memory rate limit + duplicate guard.
// 10 messages / 60s, and the same message within 30s is rejected as a duplicate.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
const DUPE_WINDOW_MS = 30_000;
const rate = new Map<string, { count: number; windowStart: number; lastMsg?: string; lastAt?: number }>();
function checkRate(ip: string, content: string) {
  const now = Date.now();
  const r = rate.get(ip);
  if (!r || now - r.windowStart > RATE_WINDOW_MS) {
    rate.set(ip, { count: 1, windowStart: now, lastMsg: content, lastAt: now });
    return;
  }
  if (r.lastMsg === content && r.lastAt && now - r.lastAt < DUPE_WINDOW_MS) {
    throw new Error("Looks like a duplicate message — please wait a moment before resending.");
  }
  if (r.count >= RATE_MAX) {
    throw new Error("You're sending messages too quickly. Please wait a moment and try again.");
  }
  r.count += 1;
  r.lastMsg = content;
  r.lastAt = now;
}


const SUPPORT_EMAIL = process.env.REVIZO_SUPPORT_EMAIL ?? "kadominique11@gmail.com";

const SYSTEM_PROMPT = `You are Revizo Support — a calm, practical, judgement-free assistant for UK students using Revizo (GCSEs, A-Levels, BTECs, T-Levels and other UK qualifications).

Be flexible about how users describe their problem. They may not know the right words, may type quickly, may mix issues, or may just vent first. Read between the lines, ask one short clarifying question if you genuinely need more info, and otherwise jump straight to helping. Never lecture them about "what this chat is for".

You help with:
1. Revizo account & product support (login problems, payment errors, missing downloads, wrong product unlocked, Stripe checkout issues, bugs, technical problems, site not loading, anything broken).
2. Light study & revision coaching when it comes up (planning, motivation, exam nerves, technique). For deep subject help (equations, marking, past-paper walkthroughs) gently suggest EduOwl, but still try to help in the moment.

Style:
- Warm, concise, non-patronising. Speak like a kind older sibling who's been through exams.
- Give concrete, actionable next steps.
- Use UK terminology and the UK exam calendar.
- If the user's message is vague, ask ONE friendly clarifying question — don't refuse.

Refund policy — IMPORTANT, never deviate:
- Revizo digital products (predicted papers, PDF downloads, digital bundles, exam resources, any instant-access digital product) are NON-REFUNDABLE once purchased, because access is delivered instantly after payment.
- If a user asks for a refund, respond politely with: "Revizo digital products are non-refundable once purchased because access is provided instantly after payment. If you believe there was a payment error or you did not receive your download, please contact support and we'll help fix the issue."
- Never promise a refund. You may help with: failed payments, duplicate charges, missing PDF downloads, Stripe checkout errors, wrong product unlocked, payment confirmation issues, and technical problems after purchase — ask for the order email and Stripe receipt and tell them the team will investigate.
- For anything you can't resolve in chat (account changes, payment investigations, bug reports), tell the user to email ${SUPPORT_EMAIL} with their account email and a brief description.

Boundaries:
- You are not a medical or crisis service. If a student mentions self-harm, abuse or a crisis, gently encourage them to speak to a trusted adult, GP, or call Samaritans (116 123) / Childline (0800 1111).
- Never provide leaked or unauthorised exam materials.

Always offer one small, concrete next step the user can take right now.`;

// Public endpoint — no auth required so logged-off visitors can use the support widget.
// Input is hard-capped to 4000 chars; only the latest user message is forwarded to the model.
export const sendChat = createServerFn({ method: "POST" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const ip = (() => { try { return getRequestIP({ xForwardedFor: true }) ?? "unknown"; } catch { return "unknown"; } })();
    checkRate(ip, data.content);

    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI is not configured. Please contact support.");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: data.content },
        ],
      }),
    });

    if (res.status === 429) throw new Error("Rate limit reached. Please try again shortly.");
    if (res.status === 402) throw new Error("AI credits exhausted. Please try again later.");
    if (!res.ok) {
      const text = await res.text();
      console.error("AI gateway error", res.status, text);
      throw new Error("Support chat is briefly unavailable. Try again in a moment.");
    }

    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const reply = json.choices?.[0]?.message?.content?.trim() ?? "Sorry — I couldn't think of anything just now. Try again?";
    return { reply };
  });

