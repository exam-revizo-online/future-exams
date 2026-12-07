import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { GatewayError, streamChatCompletion } from "@lovable.dev/ai-gateway";

const SYSTEM = `You are Revizo's Flashcard Generator for UK students (GCSE, A-Level, BTEC, T-Level).
Produce concise, exam-accurate flashcards using UK terminology and the relevant exam board syllabus.

OUTPUT FORMAT, RESPOND WITH RAW JSON ONLY, NO MARKDOWN FENCES, NO COMMENTARY:
{"cards":[{"front":"...","back":"...","hint":"..."}, ...]}

Rules:
- Front = short question, term, or prompt (max 160 chars).
- Back = concise correct answer/definition (max 320 chars). Be precise; no fluff.
- Hint = one short nudge (max 80 chars) or omit.
- Never fabricate exam questions claimed to be the real paper.
- Match the requested difficulty and qualification.

MATH & SCIENCE NOTATION, IMPORTANT:
- Any mathematical expression, equation, formula, fraction, exponent, root, integral, summation, vector, matrix, chemical formula or scientific symbol MUST be written in LaTeX wrapped in single dollar signs for inline, e.g. $\\frac{3}{4}$, $x^2 + y^2 = r^2$, $\\int_0^1 x\\,dx$, $\\sqrt{2}$, $\\pi$, $\\theta$, $\\Delta H$, $H_2O$, $CO_2$, $\\vec{v}$, $\\le$, $\\ge$, $\\ne$, $\\times$, $\\div$, $\\pm$.
- Use display math $$...$$ only for standalone multi-line equations.
- NEVER write maths as plain text like "3/4" or "x^2", always use LaTeX so it renders as proper symbols.
- Currency (£, $, €) stays as plain text, NOT in LaTeX.
- Keep prose in plain English; only wrap the actual maths/science notation in $...$.`;

const InputSchema = z.object({
  topic: z.string().min(2).max(300),
  subject: z.string().min(2).max(100).optional(),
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
    const userPrompt = `Generate ${data.count} ${data.difficulty.toLowerCase()} flashcards for:
${data.subject ? `Subject: ${data.subject}\n` : ""}Topic: ${data.topic}
Qualification: ${data.qualification}${data.examBoard ? `\nExam board: ${data.examBoard}` : ""}

Respond with JSON only.`;

    let raw = "";
    try {
      const stream = await streamChatCompletion({
        model: "google/gemini-3.8-flash",
        max_tokens: 4096,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userPrompt },
        ],
      });
      for await (const event of stream) {
        for (const choice of event.choices ?? []) raw += choice.delta?.content ?? "";
      }
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("[flashcards] gateway_error", { code: error.code, status: error.httpStatus, ids: error.ids });
        if (error.code === "rate_limited") throw new Error("The generator is busy. Please try again in a moment.");
        if (error.code === "payment_required") throw new Error("Flashcard generation is paused while AI credits are restored.");
        throw new Error("Flashcard generation stopped safely. Please try again.");
      }
      throw error;
    }
    if (!raw.trim()) throw new Error("AI returned empty content");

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
