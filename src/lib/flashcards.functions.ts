import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

const SYSTEM = `You are Revizo's Flashcard Generator for UK students (GCSE, A-Level, BTEC, T-Level).
Produce concise, exam-accurate flashcards using UK terminology and the relevant exam board syllabus.

OUTPUT FORMAT — RESPOND WITH RAW JSON ONLY, NO MARKDOWN FENCES, NO COMMENTARY:
{"cards":[{"front":"...","back":"...","hint":"..."}, ...]}

Rules:
- Front = short question, term, or prompt (max 160 chars).
- Back = concise correct answer/definition (max 320 chars). Be precise; no fluff.
- Hint = one short nudge (max 80 chars) or omit.
- Never fabricate exam questions claimed to be the real paper.
- Match the requested difficulty and qualification.

MATH & SCIENCE NOTATION — IMPORTANT:
- Any mathematical expression, equation, formula, fraction, exponent, root, integral, summation, vector, matrix, chemical formula or scientific symbol MUST be written in LaTeX wrapped in single dollar signs for inline, e.g. $\\frac{3}{4}$, $x^2 + y^2 = r^2$, $\\int_0^1 x\\,dx$, $\\sqrt{2}$, $\\pi$, $\\theta$, $\\Delta H$, $H_2O$, $CO_2$, $\\vec{v}$, $\\le$, $\\ge$, $\\ne$, $\\times$, $\\div$, $\\pm$.
- Use display math $$...$$ only for standalone multi-line equations.
- NEVER write maths as plain text like "3/4" or "x^2" — always use LaTeX so it renders as proper symbols.
- Currency (£, $, €) stays as plain text, NOT in LaTeX.
- Keep prose in plain English; only wrap the actual maths/science notation in $...$.`;

const InputSchema = z.object({
  topic: z.string().min(2).max(300),
  qualification: z.enum(["GCSE", "A-Level", "BTEC", "T-Level", "Other"]),
  examBoard: z.string().max(40).optional(),
  count: z.number().int().min(3).max(20),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
});

export type GeneratedCard = { front: string; back: string; hint?: string };

export const generateFlashcards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => InputSchema.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI is not configured");

    const userPrompt = `Generate ${data.count} ${data.difficulty.toLowerCase()} flashcards for:
Topic: ${data.topic}
Qualification: ${data.qualification}${data.examBoard ? `\nExam board: ${data.examBoard}` : ""}

Respond with JSON only.`;

    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (res.status === 429) throw new Error("Rate limit — please try again in a moment.");
    if (res.status === 402) throw new Error("AI credits exhausted. Please top up to keep using the generator.");
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new Error(`Flashcard generation failed (${res.status}): ${t.slice(0, 200)}`);
    }

    const j: any = await res.json();
    const raw = j?.choices?.[0]?.message?.content as string | undefined;
    if (!raw) throw new Error("AI returned empty content");

    // Strip code fences just in case
    const cleaned = raw.replace(/```json|```/g, "").trim();

    // The model often returns LaTeX like $\frac{3}{4}$ inside JSON strings.
    // Bare backslashes (\f, \s, \p, \l, ...) are invalid JSON escapes and
    // make JSON.parse throw "Bad escaped character". Escape any backslash
    // that isn't already a valid JSON escape (\" \\ \/ \b \f \n \r \t \uXXXX).
    const sanitizeLatexBackslashes = (s: string) =>
      s.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");

    const tryParse = (s: string) => {
      try { return JSON.parse(s); } catch { return JSON.parse(sanitizeLatexBackslashes(s)); }
    };

    let parsed: any;
    try {
      parsed = tryParse(cleaned);
    } catch {
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Could not parse AI output.");
      parsed = tryParse(m[0]);
    }

    const cards = (parsed?.cards ?? []) as GeneratedCard[];
    if (!Array.isArray(cards) || cards.length === 0) throw new Error("No cards returned.");
    return {
      cards: cards
        .filter((c) => c && typeof c.front === "string" && typeof c.back === "string")
        .map((c) => ({
          front: c.front.slice(0, 220),
          back: c.back.slice(0, 500),
          hint: c.hint ? String(c.hint).slice(0, 120) : undefined,
        })),
    };
  });
