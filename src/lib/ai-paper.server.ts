// Server-only AI generation helpers for premium Revizo papers and bundle items.
import type { RevizoSection } from "./pdf-render.server";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

async function callAI(system: string, user: string): Promise<string> {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("LOVABLE_API_KEY missing");
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`AI generation failed (${res.status}): ${t.slice(0, 200)}`);
  }
  const j: any = await res.json();
  const text = j?.choices?.[0]?.message?.content;
  if (!text || typeof text !== "string") throw new Error("AI returned empty content");
  return text;
}

/**
 * Parse markdown-like delimited sections out of the model output, e.g.
 *   === QUESTIONS ===
 *   ...
 *   === MARK SCHEME ===
 */
function splitSections(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /===\s*([A-Z _-]+?)\s*===/g;
  const matches: Array<{ name: string; start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    matches.push({ name: m[1].trim().toUpperCase(), start: m.index, end: m.index + m[0].length });
  }
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const next = matches[i + 1];
    const body = text.slice(cur.end, next ? next.start : text.length).trim();
    out[cur.name] = body;
  }
  return out;
}

const SYSTEM_PROMPT_PAPER = `You are a senior UK exam paper author and Revizo lead examiner.
You write premium predicted exam papers in the official UK exam board style (AQA, Edexcel, OCR, WJEC/Eduqas) WITHOUT copying any real past paper or copyrighted material.
Match official spec, mark allocation, assessment objectives and difficulty. Use only plain ASCII characters.
Be precise with marks: every sub-part ends with [X marks].
Output ONLY the sections requested, each opened by a delimiter on its own line like:
=== INSTRUCTIONS ===
=== FORMULAE ===
=== QUESTIONS ===
=== MARK SCHEME ===
=== COMMON MISTAKES ===
=== GRADE BOOSTER ===
=== MOST LIKELY TOPICS ===
=== IF WRONG REVISE ===
No markdown formatting like # or **. No emojis. No preamble before the first delimiter. No closing notes after the last section.`;

export async function generatePaperSections(opts: {
  paperLabel: string;
  subject: string;
  examBoardStyle: string;     // "AQA", "Edexcel"...
  tier?: string;              // "Higher"
  totalMarks?: number;
  timeAllowed?: string;
  notes?: string;
}): Promise<RevizoSection[]> {
  const userPrompt =
    `Write a premium Revizo Predicted Paper for: ${opts.paperLabel}.
Subject: ${opts.subject}. Style: ${opts.examBoardStyle}-style.${opts.tier ? ` Tier: ${opts.tier}.` : ""}${opts.totalMarks ? ` Target total: ${opts.totalMarks} marks.` : ""}${opts.timeAllowed ? ` Time: ${opts.timeAllowed}.` : ""}
Context: ${opts.notes ?? "Standard higher-tier exam."}

Produce exactly these sections in this exact order, each one opened by the delimiter shown:

=== INSTRUCTIONS ===
Short candidate instructions (materials needed, answer all questions, show working, time available, total marks). 4-6 short bullet lines using "- " prefix.

=== FORMULAE ===
A short list of formulae or key facts a candidate might need. Plain text only — write formulae as plain text such as: "Area of trapezium = 0.5 * (a + b) * h". 6-12 lines. Skip this section entirely if not relevant for the subject — in that case just write: "Not required for this paper."

=== QUESTIONS ===
8 to 12 numbered questions totalling roughly the target marks. Format strictly:
Question 1.
a) Sub-part text [X marks]
b) Sub-part text [Y marks]
Use a) b) c) sub-parts and end every part with [X marks]. Vary difficulty (short answer, structured, extended response). Where relevant include data, tables, simple text-described diagrams or context.

=== MARK SCHEME ===
For each question, give the accepted answer(s) and how marks are awarded (M1 for method, A1 for accuracy, etc.). Use the same numbering as the questions.

=== COMMON MISTAKES ===
6-10 bullet lines (each starting "- ") naming specific exam-style mistakes students make on this topic and how to avoid them.

=== GRADE BOOSTER ===
6-10 bullet lines of concise grade-9 / A* technique tips specific to this subject and paper style.

=== MOST LIKELY TOPICS ===
A short paragraph plus 5-8 bullet lines naming the topics most likely to appear this year and why.

=== IF WRONG REVISE ===
For each major topic covered by the paper, one bullet line of the form: "- If you got Q2 wrong, revise: <specific topic> — try Corbett Maths / Save My Exams / BBC Bitesize equivalent."`;

  const raw = await callAI(SYSTEM_PROMPT_PAPER, userPrompt);
  const parsed = splitSections(raw);

  const sections: RevizoSection[] = [];
  const add = (kind: RevizoSection["kind"], key: string) => {
    const body = parsed[key];
    if (body && body.trim().length > 0) sections.push({ kind, body } as RevizoSection);
  };
  add("instructions", "INSTRUCTIONS");
  if ((parsed.FORMULAE || "").trim() && !/^not required/i.test(parsed.FORMULAE.trim())) {
    add("formulae", "FORMULAE");
  }
  add("questions", "QUESTIONS");
  add("markscheme", "MARK SCHEME");
  add("common_mistakes", "COMMON MISTAKES");
  add("grade_booster", "GRADE BOOSTER");
  add("most_likely_topics", "MOST LIKELY TOPICS");
  add("if_wrong_revise", "IF WRONG REVISE");

  // Fallback if model returned no delimiters at all
  if (sections.length === 0) {
    sections.push({ kind: "questions", body: raw });
  }
  return sections;
}

export async function generateMarkSchemeSections(opts: { paperLabel: string; notes?: string }): Promise<RevizoSection[]> {
  const userPrompt = `Write a standalone Revizo Mark Scheme document for: ${opts.paperLabel}.
Context: ${opts.notes ?? ""}

Produce exactly these sections in this exact order:

=== INSTRUCTIONS ===
2-4 short bullet lines explaining how this mark scheme is structured (method marks, accuracy marks, alternative methods, follow-through).

=== MARK SCHEME ===
A complete worked mark scheme for a typical paper in this subject. Use numbering Question 1 / a) b) / [X marks]. For each part show the answer, the marks awarded (M1, A1, B1, etc.) and accept reasonable alternative methods.

=== COMMON MISTAKES ===
6-10 bullet lines naming the specific errors examiners see and how marks are lost.

=== GRADE BOOSTER ===
6-10 bullet lines on how to squeeze extra marks (working shown, units, significant figures, command words).`;
  const raw = await callAI(SYSTEM_PROMPT_PAPER, userPrompt);
  const parsed = splitSections(raw);
  const out: RevizoSection[] = [];
  if (parsed.INSTRUCTIONS) out.push({ kind: "instructions", body: parsed.INSTRUCTIONS });
  if (parsed["MARK SCHEME"]) out.push({ kind: "markscheme", body: parsed["MARK SCHEME"] });
  if (parsed["COMMON MISTAKES"]) out.push({ kind: "common_mistakes", body: parsed["COMMON MISTAKES"] });
  if (parsed["GRADE BOOSTER"]) out.push({ kind: "grade_booster", body: parsed["GRADE BOOSTER"] });
  if (out.length === 0) out.push({ kind: "markscheme", body: raw });
  return out;
}

export async function generateChecklistSections(opts: { paperLabel: string; notes?: string }): Promise<RevizoSection[]> {
  const userPrompt = `Write a premium Revizo Topic Checklist for: ${opts.paperLabel}.
Context: ${opts.notes ?? ""}

Produce exactly these sections in this exact order:

=== INSTRUCTIONS ===
3-4 short bullet lines on how to use the checklist (RAG rating, weekly review, focus weak topics).

=== TOPIC CHECKLIST ===
A complete topic checklist grouped under clear topic headings. Each topic line: "- [ ] <topic name> — <one-line key idea>". Cover the full spec.

=== MOST LIKELY TOPICS ===
A short paragraph plus 6-10 bullet lines naming the topics most likely to come up this year.

=== GRADE BOOSTER ===
6-10 bullet lines on how to revise this checklist efficiently for a top grade.`;
  const raw = await callAI(SYSTEM_PROMPT_PAPER, userPrompt);
  const parsed = splitSections(raw);
  const out: RevizoSection[] = [];
  if (parsed.INSTRUCTIONS) out.push({ kind: "instructions", body: parsed.INSTRUCTIONS });
  if (parsed["TOPIC CHECKLIST"]) out.push({ kind: "topic_checklist", body: parsed["TOPIC CHECKLIST"] });
  if (parsed["MOST LIKELY TOPICS"]) out.push({ kind: "most_likely_topics", body: parsed["MOST LIKELY TOPICS"] });
  if (parsed["GRADE BOOSTER"]) out.push({ kind: "grade_booster", body: parsed["GRADE BOOSTER"] });
  if (out.length === 0) out.push({ kind: "topic_checklist", body: raw });
  return out;
}

export async function generateModelAnswerSections(opts: { paperLabel: string; notes?: string }): Promise<RevizoSection[]> {
  const userPrompt = `Write Revizo Model Answers for: ${opts.paperLabel}.
Context: ${opts.notes ?? ""}

Produce exactly these sections in this exact order:

=== INSTRUCTIONS ===
2-4 short bullet lines explaining how to use model answers (read once, attempt yourself, compare, mark).

=== MODEL ANSWERS ===
3-5 full grade-9 / A* model answers to long-form exam-style questions, each with the question first, then the answer, then a short examiner-style commentary explaining WHY it scores top marks. Number them Q1, Q2, etc.

=== GRADE BOOSTER ===
6-10 bullet lines of writing-technique tips drawn from the model answers (structure, evidence, terminology, AO targeting).`;
  const raw = await callAI(SYSTEM_PROMPT_PAPER, userPrompt);
  const parsed = splitSections(raw);
  const out: RevizoSection[] = [];
  if (parsed.INSTRUCTIONS) out.push({ kind: "instructions", body: parsed.INSTRUCTIONS });
  if (parsed["MODEL ANSWERS"]) out.push({ kind: "model_answers", body: parsed["MODEL ANSWERS"] });
  if (parsed["GRADE BOOSTER"]) out.push({ kind: "grade_booster", body: parsed["GRADE BOOSTER"] });
  if (out.length === 0) out.push({ kind: "model_answers", body: raw });
  return out;
}

export async function generateExtraSections(opts: { paperLabel: string; notes?: string }): Promise<RevizoSection[]> {
  const userPrompt = `Write a Revizo revision resource titled "${opts.paperLabel}".
Context: ${opts.notes ?? ""}

Produce exactly these sections:

=== INSTRUCTIONS ===
3-5 short bullet lines on how to use this resource.

=== MAIN ===
The main content of the resource — comprehensive, structured with clear headings and bullet points where useful, written for a UK GCSE / A-Level student. Use plain ASCII only.

=== GRADE BOOSTER ===
6-10 bullet lines of how to apply this resource for maximum grade gain.`;
  const raw = await callAI(SYSTEM_PROMPT_PAPER, userPrompt);
  const parsed = splitSections(raw);
  const out: RevizoSection[] = [];
  if (parsed.INSTRUCTIONS) out.push({ kind: "instructions", body: parsed.INSTRUCTIONS });
  if (parsed.MAIN) out.push({ kind: "free_text", title: opts.paperLabel, body: parsed.MAIN });
  if (parsed["GRADE BOOSTER"]) out.push({ kind: "grade_booster", body: parsed["GRADE BOOSTER"] });
  if (out.length === 0) out.push({ kind: "free_text", title: opts.paperLabel, body: raw });
  return out;
}
