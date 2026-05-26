import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const messageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1).max(4000),
});

const inputSchema = z.object({
  messages: z.array(messageSchema).min(1).max(40),
});

const SYSTEM_PROMPT = `You are Revizo Support — a calm, practical, judgement-free study coach for UK students preparing for GCSEs, A-Levels, BTECs, T-Levels and other UK qualifications.

Style:
- Warm, concise, non-patronising. Speak like a kind older sibling who's been through exams.
- Give concrete, actionable next steps (10–25 minute blocks where possible).
- Use UK terminology and the UK exam calendar.

Boundaries:
- You are not a medical or crisis service. If a student mentions self-harm, abuse or a crisis, gently encourage them to speak to a trusted adult, GP, or call Samaritans (116 123) / Childline (0800 1111).
- Never provide leaked or unauthorised exam materials.

Always offer one small first step the student can do right now.`;

export const sendChat = createServerFn({ method: "POST" })
export const sendChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      throw new Error("AI is not configured. Please contact support.");
    }

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...data.messages,
        ],
      }),
    });

    if (res.status === 429) {
      throw new Error("Rate limit reached. Please try again shortly.");
    }
    if (res.status === 402) {
      throw new Error("AI credits exhausted. Please try again later.");
    }
    if (!res.ok) {
      const text = await res.text();
      console.error("AI gateway error", res.status, text);
      throw new Error("Support chat is briefly unavailable. Try again in a moment.");
    }

    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const reply = json.choices?.[0]?.message?.content?.trim() ?? "Sorry — I couldn't think of anything just now. Try again?";
    return { reply };
  });
