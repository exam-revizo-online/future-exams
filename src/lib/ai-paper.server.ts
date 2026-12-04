// Server-only AI generation helpers for premium Revizo papers and bundle items.
import type { RevizoSection } from "./pdf-render.server";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

/**
 * Single AI call with a hard wall-clock timeout.
 *
 * Without an AbortController a slow model response used to hang the whole
 * server function past the edge request budget, so the browser saw no JSON, no
 * error and a spinner that never stopped. Every call is now bounded and every
 * failure produces a readable message we can surface to the user.
 */
async function callAI(system: string, user: string, opts?: { timeoutMs?: number; maxTokens?: number }): Promise<string> {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("Paper generator is not configured (missing AI key).");
  const timeoutMs = opts?.timeoutMs ?? 60_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  let res: Response;
  try {
    res = await fetch(GATEWAY_URL, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        max_tokens: opts?.maxTokens ?? 6000,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
  } catch (e) {
    const aborted = (e as Error)?.name === "AbortError";
    console.error("[ai-paper] request_failed", { aborted, ms: Date.now() - started, message: (e as Error)?.message });
    throw new Error(
      aborted
        ? "The paper writer took too long on this step. Tap download again to carry on where it left off."
        : `Could not reach the paper writer: ${(e as Error)?.message ?? "network error"}`,
    );
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error("[ai-paper] gateway_error", res.status, t.slice(0, 300));
    if (res.status === 429) throw new Error("The paper writer is busy right now. Try again in a minute.");
    if (res.status === 402) throw new Error("Paper generation is temporarily unavailable. Our team has been notified.");
    throw new Error(`Paper generation failed (${res.status}).`);
  }
  const j: any = await res.json();
  const text = j?.choices?.[0]?.message?.content;
  if (!text || typeof text !== "string") {
    console.error("[ai-paper] empty_content", JSON.stringify(j).slice(0, 300));
    throw new Error("The paper writer returned nothing. Tap download again to retry.");
  }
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

/* ------------------------------------------------------------------
   Mark-allocation integrity helpers.
   A real exam paper prints "[X marks]" against every question and
   sub-part. These helpers detect and repair missing allocations.
   ------------------------------------------------------------------ */

const MARKS_RE = /\[\s*\d+\s*(?:marks?|m)?\s*\]/i;

function isQuestionLine(line: string): boolean {
  const t = line.trim();
  if (!t) return false;
  if (/^\[(FIGURE|TABLE|\/TABLE|WORKSPACE|NEWPAGE)/i.test(t)) return false;
  if (/^(Section|Source|Question)\b/i.test(t) && !/\?/.test(t) && t.length < 40) return false;
  return (
    /^\(?[a-z]\)\s+\S/i.test(t) ||          // a) ... or (a) ...
    /^\(?[ivx]+\)\s+\S/i.test(t) ||         // (i) ...
    /^\d+\.\s+\S/.test(t) ||                // 1. ...
    /^\d+\s+[A-Z]/.test(t)                  // 1 State ...
  );
}

/** Fraction of question/sub-part lines that carry no mark allocation. */
function missingMarkRatio(questions: string): number {
  const lines = questions.split(/\r?\n/).filter(isQuestionLine);
  if (!lines.length) return 0;
  const missing = lines.filter((l) => !MARKS_RE.test(l)).length;
  return missing / lines.length;
}

/** Build a "1a" -> 3 style lookup from the mark scheme body. */
function markSchemeLookup(markscheme: string): Map<string, number> {
  const map = new Map<string, number>();
  let q = "";
  for (const raw of markscheme.split(/\r?\n/)) {
    const t = raw.trim();
    const dotm = t.match(/^(\d+)\.(\d+)/);
    if (dotm) {
      const marks = t.match(/\[\s*(\d+)\s*(?:marks?|m)?\s*\]/i);
      if (marks) map.set(`${dotm[1]}.${dotm[2]}`, parseInt(marks[1], 10));
      continue;
    }
    const qm = t.match(/^Question\s+(\d+)/i) || t.match(/^(\d+)[.)]\s/) || t.match(/^(\d+)\s+[A-Z]/);
    if (qm) q = qm[1];
    const marks = t.match(/\[\s*(\d+)\s*(?:marks?|m)?\s*\]/i);
    if (!marks) continue;
    const part = t.match(/^\(?([a-z]|[ivx]+)\)/i);
    const key = part ? `${q}${part[1].toLowerCase()}` : q;
    if (key && !map.has(key)) map.set(key, parseInt(marks[1], 10));
  }
  return map;
}

/** Append mark allocations to question lines that are missing them. */
function backfillMarks(questions: string, markscheme: string): string {
  const lookup = markSchemeLookup(markscheme);
  let q = "";
  return questions
    .split(/\r?\n/)
    .map((raw) => {
      const t = raw.trim();
      const dotm = t.match(/^(\d+)\.(\d+)/);
      if (dotm) {
        if (!isQuestionLine(raw) || MARKS_RE.test(raw)) return raw;
        const marks = lookup.get(`${dotm[1]}.${dotm[2]}`);
        if (!marks) return raw;
        return `${raw.replace(/\s+$/, "")} [${marks} mark${marks === 1 ? "" : "s"}]`;
      }
      const qm = t.match(/^Question\s+(\d+)/i) || t.match(/^(\d+)[.)]\s/) || t.match(/^(\d+)\s+[A-Z]/);
      if (qm) q = qm[1];
      if (!isQuestionLine(raw) || MARKS_RE.test(raw)) return raw;
      const part = t.match(/^\(?([a-z]|[ivx]+)\)/i);
      const key = part ? `${q}${part[1].toLowerCase()}` : q;
      const marks = lookup.get(key);
      if (!marks) return raw;
      return `${raw.replace(/\s+$/, "")} [${marks} mark${marks === 1 ? "" : "s"}]`;
    })
    .join("\n");
}



const SYSTEM_PROMPT_PAPER = `You are a senior UK exam paper author and Revizo lead examiner.
You write premium practice exam papers in the official UK exam board style (AQA, Edexcel, OCR, WJEC/Eduqas) WITHOUT copying any real past paper or copyrighted material.
Match official spec, mark allocation, assessment objectives and difficulty. Use only plain ASCII characters.
Be precise with marks: EVERY question and EVERY sub-part MUST end with its mark allocation written as [X marks] at the very end of that question's line. A question without a mark allocation is invalid output. Never place the allocation on its own separate line.

FORMAT RULES (very important, the renderer parses these markers literally):
- No markdown (# ** __), no emojis, no preamble, no closing notes.
- Each major section starts with a delimiter line, e.g. "=== QUESTIONS ===".
- Inside QUESTIONS, use blank lines generously to separate questions and sub-parts. Never run them together as a paragraph.
- Layout equations, chemical formulae and calculations on their OWN lines, not inside prose.
- Where a diagram, apparatus setup, graph, molecular structure, circuit, map, or labelled figure would appear on a real paper, include a placeholder on its own line:
    [FIGURE: short description of what the diagram should show, including any labels]
- Where an information table would be shown, output it as:
    [TABLE]
    Header 1 | Header 2 | Header 3
    Cell     | Cell     | Cell
    [/TABLE]
- After each written-answer sub-part, include working / answer space with:
    [WORKSPACE h=60]   (60 to 220 pixels; longer for extended response)
- Use [NEWPAGE] on its own line where a question is very long or needs its own page.
- Delimiter lines to use, in this exact order and spelling:
=== INSTRUCTIONS ===
=== FORMULAE ===
=== QUESTIONS ===
=== MARK SCHEME ===
=== COMMON MISTAKES ===
=== GRADE BOOSTER ===
=== MOST LIKELY TOPICS ===
=== IF WRONG REVISE ===`;

// Subject-specific structural briefs. Every subject is normalised to
// ~25 tasks / 80 marks total, but the shape of those tasks matches the
// realistic GCSE assessment style for that subject.
function subjectBrief(subject: string, targetMarks = 80): string {
  const s = subject.toLowerCase();
  if (/math/.test(s)) {
    return `Mathematics: about 25 questions, ${targetMarks} marks total. Realistic GCSE progression, easier at the start and harder at the end.
- Mix mark values: about 8 x 1-2 mark, 8 x 3-4 mark, 6 x 5-mark, 3 x 6-mark questions.
- Include number, algebra, ratio & proportion, geometry, probability, statistics.
- Add [FIGURE: ...] for any diagram, graph, shape, coordinate grid or bar chart.
- Add [WORKSPACE h=NN] after EVERY question so the student can show working.
- Total across all [X marks] tags must add to EXACTLY ${targetMarks}.`;
  }
  if (/physics|chem|bio|combined|science/.test(s)) {
    const specific = /chem/.test(s)
      ? "Include calculation (moles, concentration, yield), balancing equations, practical apparatus, data interpretation."
      : /bio/.test(s)
      ? "Include recall, data / graph interpretation, required practicals, extended-response 6-mark question, and application."
      : /phys/.test(s)
      ? "Include equations (state, rearrange, substitute), graph analysis, circuits, required practicals, and a 6-mark extended response."
      : "Cover Biology, Chemistry and Physics content roughly evenly.";
    return `${subject}: about 25 questions, ${targetMarks} marks total. Realistic GCSE Science assessment.
- Question 1 must be 4 multiple-choice items (1 mark each) written as "A) ... B) ... C) ... D) ...".
- Follow with short-answer, calculation, data-interpretation and practical-style questions.
- Include ONE 6-mark extended-response question towards the end.
- ${specific}
- Add [FIGURE: ...] for apparatus, graphs, circuits, molecular structures, cells, food chains, maps etc.
- Add [TABLE] blocks for any data table.
- Add [WORKSPACE h=NN] after every written-answer part.
- Total across all [X marks] tags must add to EXACTLY ${targetMarks}.`;
  }
  if (/geo/.test(s)) {
    return `Geography: about 25 tasks, ${targetMarks} marks total. Realistic GCSE Geography paper.
- Include Q1 (4 x 1-mark MCQs on map / atlas skills).
- Include OS map skills, graph / photo interpretation, case-study recall, and a 9-mark evaluation.
- Cover physical AND human geography.
- Add [FIGURE: ...] for maps, cross-sections, climate graphs, photos.
- Add [WORKSPACE h=NN] after each written part.
- Total marks must sum to EXACTLY ${targetMarks}.`;
  }
  if (/computer|computing|cs\b/.test(s)) {
    return `Computer Science: about 25 questions, ${targetMarks} marks total. Realistic GCSE Computer Science assessment.
- Include Q1: 4 x 1-mark MCQs on hardware / software basics.
- Mix short recall, binary / hex conversion, logic gates & truth tables, algorithm tracing, pseudocode writing, and one longer program-design question.
- Add [FIGURE: ...] for logic circuits, network diagrams, flowcharts.
- Add [TABLE] blocks for truth tables and trace tables.
- Add [WORKSPACE h=NN] for every written part.
- Total marks must sum to EXACTLY ${targetMarks}.`;
  }
  if (/history/.test(s)) {
    return `History: Exactly ${targetMarks} marks total across the paper. Realistic GCSE History assessment.
- Do NOT force 25 short questions. Use a realistic mix of task types:
  * Source describe / infer (4 marks)
  * Explain question (8-10 marks) with prompt bullets
  * Compare / usefulness of sources (10-12 marks)
  * Interpretation analysis (10-16 marks)
  * Extended essay / evaluation (16-20 marks) with SPaG (up to 4 marks)
- Use "Source A", "Source B" blocks with short realistic (fictional but plausible) extracts.
- Add [FIGURE: ...] where a photo, poster, cartoon or map source would appear.
- Add generous [WORKSPACE h=NN] for essays (h=320+).
- Arrange from source-based tasks to extended essay.
- Total marks across all [X marks] tags MUST sum to exactly ${targetMarks}.`;
  }
  if (/english\s*lit|literature/.test(s)) {
    return `English Literature: Exactly ${targetMarks} marks total. Realistic GCSE English Literature paper.
- Structure: Section A Shakespeare (30 marks), Section B 19th-century novel (30 marks), Section C Poetry (20 marks). Put [NEWPAGE] before each Section.
- For Shakespeare and the novel, include a short realistic (fictional but plausible, NOT copied) extract block before the question, then a single essay question referring to the extract and the whole text.
- Section C: one named anthology-style theme comparison question plus one unseen-poetry question with a short original poem written for this paper.
- Award AO1/AO2/AO3 style marks and include up to 4 SPaG marks on one question.
- Do NOT include a Formulae section; write "Not required for this paper." in FORMULAE.
- Add [WORKSPACE h=340] for each essay.
- Total marks across all [X marks] tags MUST sum to exactly ${targetMarks}.`;
  }
  if (/religious|\brs\b|religion/.test(s)) {
    return `Religious Studies: Exactly ${targetMarks} marks total. Realistic GCSE Religious Studies paper.
- Structure: Section A Beliefs and Practices (Christianity and Islam), Section B Thematic Studies. Put [NEWPAGE] before Section B.
- Use the standard question ladder repeatedly: 1-mark multiple choice, 2-mark "give two", 4-mark "explain two", 5-mark "explain two ... refer to sacred writings", 12-mark evaluation of a statement (with 3 SPaG marks on one of them).
- Quote plausible paraphrased teachings rather than copying scripture verbatim.
- Add [WORKSPACE h=NN] after each part, h=220 for 12-mark evaluations.
- Total marks across all [X marks] tags MUST sum to exactly ${targetMarks}.`;
  }
  if (/french|spanish|german/.test(s)) {
    const lang = /french/.test(s) ? "French" : /spanish/.test(s) ? "Spanish" : "German";
    return `${lang}: Exactly ${targetMarks} marks total. Realistic GCSE ${lang} Reading or Writing paper.
- Structure: Section A Reading (40 marks), Section B Translation into English (9 marks), Section C Writing (~31 marks). Put [NEWPAGE] before each Section.
- Reading: short authentic-style ${lang} passages (written for this paper, not copied) with questions in English, multiple choice, matching and short answers.
- Include one translation ${lang} to English and one structured writing task plus one longer open-ended writing task with bullet prompts, both in ${lang}.
- Use only plain ASCII: write accents out (e.g. "e" for an accented e) and never use special characters.
- Do NOT include a Formulae section; write "Not required for this paper." in FORMULAE.
- Add [WORKSPACE h=NN] after each written part, h=260+ for the long writing task.
- Total marks across all [X marks] tags MUST sum to exactly ${targetMarks}.`;
  }
  if (/business/.test(s)) {
    return `Business Studies: Exactly ${targetMarks} marks total. Realistic GCSE Business paper.
- Structure: Section A short answer / multiple choice (about 20 marks), Section B case-study based questions (about 60 marks). Put [NEWPAGE] before Section B.
- Include a short fictional business case study ("Item A") with a data [TABLE] of figures (revenue, costs, market share).
- Include calculation questions (gross and net profit margin, break-even, percentage change) and analysis / 9-mark and 12-mark justification questions.
- Add [FIGURE: ...] for charts or organisational structures.
- Add [WORKSPACE h=NN] after every written part, h=220+ for 9 and 12-mark answers.
- Total marks across all [X marks] tags MUST sum to exactly ${targetMarks}.`;
  }
  if (/sociolog/.test(s)) {
    return `Sociology: Exactly ${targetMarks} marks total. Realistic GCSE Sociology paper.
- Structure: Section A Families (about 30 marks), Section B Education (about 30 marks), Section C Research Methods and sociological theory (about 20 marks). Put [NEWPAGE] before each Section.
- Use the standard ladder: 1-mark definitions, 2-mark "identify two", 3 and 4-mark describe / explain, 12-mark "discuss how far sociologists would agree" evaluations.
- Include one short fictional research "Item" (a study summary plus a data [TABLE]) with questions about method, sample, reliability and validity.
- Name key perspectives (functionalist, Marxist, feminist, interactionist) in the mark scheme.
- Add [WORKSPACE h=NN] after each part, h=220 for 12-mark answers.
- Total marks across all [X marks] tags MUST sum to exactly ${targetMarks}.`;
  }
  if (/english|language/.test(s)) {

    return `English Language: Exactly ${targetMarks} marks total. Realistic GCSE English Language paper.
- Structure: Section A (Reading, ~40 marks) then Section B (Writing, ~40 marks). Include a [NEWPAGE] before Section B.
- Before Section A, include a "Source" block with a short realistic (fictional) prose extract (~250 words).
- Section A tasks: list four things from the source (4 marks), language analysis (8 marks), structural analysis (8 marks), evaluation with prompt statement (20 marks).
- Section B tasks: ONE extended writing task chosen from two options (24 marks content + 16 marks technical accuracy = 40 marks).
- Do NOT include a Formulae section; write "Not required for this paper." in FORMULAE.
- Add [WORKSPACE h=340] for the long writing task and h=200+ for the 20-mark evaluation.
- Total marks across all [X marks] tags MUST sum to exactly ${targetMarks}.`;
  }
  return `${subject}: about 25 questions, ${targetMarks} marks total. Realistic GCSE / A-Level progression from easier to harder. Include diagrams, tables and workspace as appropriate. Total marks across [X marks] tags MUST equal ${targetMarks}.`;
}

export async function generatePaperSections(opts: {
  paperLabel: string;
  subject: string;
  examBoardStyle: string;     // "AQA", "Edexcel"...
  tier?: string;              // "Higher"
  totalMarks?: number;
  timeAllowed?: string;
  notes?: string;
}): Promise<RevizoSection[]> {
  const brief = subjectBrief(opts.subject, opts.totalMarks ?? 80);
  const userPrompt =
    `Write a premium Revizo Practice Paper for: ${opts.paperLabel}.
Subject: ${opts.subject}. Style: ${opts.examBoardStyle}-style.${opts.tier ? ` Tier: ${opts.tier}.` : ""}${opts.timeAllowed ? ` Time: ${opts.timeAllowed}.` : ""}
Context: ${opts.notes ?? "Standard higher-tier exam."}

SUBJECT-SPECIFIC BRIEF (MUST FOLLOW EXACTLY):
${brief}

Produce exactly these sections in this exact order, each opened by the delimiter shown. Every section must feel like a real exam board page: generous spacing, clean hierarchy, structured layouts, diagrams and working space where a real paper would have them.

=== INSTRUCTIONS ===
4-6 short bullet lines using "- " prefix (materials needed, answer all questions, show working, time available, "The total mark for this paper is 80.", calculator policy where relevant).

=== FORMULAE ===
6-12 lines of formulae or key facts, each on its own line. If the subject genuinely needs no formulae page, write exactly: "Not required for this paper."

=== QUESTIONS ===
Follow the SUBJECT-SPECIFIC BRIEF above for count, marks, task types and layout. Strict formatting:

Question 1.
a) Sub-part text [X marks]
[WORKSPACE h=80]
b) Sub-part text [Y marks]
[WORKSPACE h=120]

Rules:
- ALWAYS separate questions with a blank line.
- ALWAYS separate sub-parts (a, b, c) with a blank line.
- Include a [FIGURE: ...] placeholder wherever a diagram, graph, table, apparatus, molecular structure, circuit, map, photograph or labelled illustration would appear on a real paper.
- Include a [TABLE] block for any data table.
- Include a [WORKSPACE h=NN] after every part that needs written working. Scale h to marks: 40 (1-2 marks), 80 (3-4), 140 (5-6), 220 (7-9), 340+ (extended essay / long writing).
- Use [NEWPAGE] between long questions or before a full-page diagram, so nothing is cramped.
- Before writing, tally the marks in your head: the sum of every [X marks] tag MUST match the subject brief.

=== MARK SCHEME ===
Start on a fresh page (put [NEWPAGE] as the first line). Numbering MUST mirror the QUESTIONS section one-for-one. For each part, use structured layout, not paragraphs:

Question 1
a) Accepted answer   [X marks]
   - M1 for <method>
   - A1 for <accuracy>
   - Alternative: <alt method> accepted.

For longer / essay-style questions, give a level-based mark grid (Level 1 / 2 / 3) with indicative content bullets. Marks per question MUST equal the paper.

=== COMMON MISTAKES ===
[NEWPAGE]
6-10 bullet lines (each starting "- ") naming specific exam-style mistakes students make and how to avoid them.

=== GRADE BOOSTER ===
[NEWPAGE]
6-10 bullet lines of concise grade-9 / A* technique tips specific to this subject.

=== MOST LIKELY TOPICS ===
[NEWPAGE]
A short paragraph plus 5-8 bullet lines naming the topics most likely to appear this year and why.

=== IF WRONG REVISE ===
[NEWPAGE]
For each major topic covered by the paper, one bullet line: "- If you got Q2 wrong, revise: <specific topic>, try Corbett Maths / Save My Exams / BBC Bitesize equivalent."`;

  const raw = await callAI(SYSTEM_PROMPT_PAPER, userPrompt);
  const parsed = splitSections(raw);

  // Real exam papers show a mark allocation on every question / sub-part.
  // Models drop them intermittently, so backfill any missing "[X marks]"
  // deterministically from the mark scheme, then repair with one extra AI
  // pass if allocations are still substantially missing.
  if (parsed.QUESTIONS) {
    parsed.QUESTIONS = backfillMarks(parsed.QUESTIONS, parsed["MARK SCHEME"] ?? "");
    if (missingMarkRatio(parsed.QUESTIONS) > 0.15) {
      try {
        const repaired = await callAI(
          SYSTEM_PROMPT_PAPER,
          `The QUESTIONS section below is missing mark allocations on some questions or sub-parts.
Return the SAME questions, unchanged in wording, order, figures, tables and workspace markers, but ensure EVERY question and every sub-part ends with a mark allocation in the form [X marks] on the same line as the question text.
Do not add commentary. Output only:
=== QUESTIONS ===
<the corrected questions>

${parsed.QUESTIONS}`,
        );
        const fixed = splitSections(repaired).QUESTIONS;
        if (fixed && missingMarkRatio(fixed) < missingMarkRatio(parsed.QUESTIONS)) {
          parsed.QUESTIONS = backfillMarks(fixed, parsed["MARK SCHEME"] ?? "");
        }
      } catch {
        // Keep the deterministic backfill if the repair pass fails.
      }
    }
  }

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
A complete topic checklist grouped under clear topic headings. Each topic line: "- [ ] <topic name>, <one-line key idea>". Cover the full spec.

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
The main content of the resource, comprehensive, structured with clear headings and bullet points where useful, written for a UK GCSE / A-Level student. Use plain ASCII only.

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

/* ==================================================================
   Staged generation.

   A full paper (questions + mark scheme + study sections) is far too
   much output for one model call: it routinely ran past the edge
   request budget, so the browser got no response at all. Generation is
   now split into short, independently retryable steps that each finish
   well inside the request budget.
   ================================================================== */

export type PaperDraft = {
  instructions?: string;
  formulae?: string;
  questions?: string;
  markscheme?: string;
  common_mistakes?: string;
  grade_booster?: string;
  most_likely_topics?: string;
  if_wrong_revise?: string;
  main?: string;
  topic_checklist?: string;
  model_answers?: string;
};

export type PaperStageOpts = {
  paperLabel: string;
  subject: string;
  examBoardStyle: string;
  tier?: string;
  totalMarks?: number;
  timeAllowed?: string;
  notes?: string;
};

/** Step 1: instructions, formulae and the question paper itself. */
export async function generateQuestionsStage(opts: PaperStageOpts): Promise<PaperDraft> {
  const brief = subjectBrief(opts.subject, opts.totalMarks ?? 80);
  const raw = await callAI(
    SYSTEM_PROMPT_PAPER,
    `Write the QUESTION PAPER part of a premium Revizo Practice Paper for: ${opts.paperLabel}.
Subject: ${opts.subject}. Style: ${opts.examBoardStyle}-style.${opts.tier ? ` Tier: ${opts.tier}.` : ""}${opts.timeAllowed ? ` Time: ${opts.timeAllowed}.` : ""}
Target total: ${opts.totalMarks ?? 80} marks.

BOARD/TIER BLUEPRINT (HIGHEST PRIORITY — numbering, structure, command words, scaffolding and difficulty MUST match it exactly):
${opts.notes ?? "Standard higher-tier exam."}

Write entirely original questions: never reproduce or lightly reword a real past-paper question.

SUBJECT-SPECIFIC BRIEF (MUST FOLLOW EXACTLY):
${brief}

Produce exactly these three sections, in this order, nothing else:

=== INSTRUCTIONS ===
4-6 short bullet lines using "- " prefix (materials, answer all questions, show working, time available, "The total mark for this paper is ${opts.totalMarks ?? 80}.", calculator policy).

=== FORMULAE ===
6-12 lines of formulae or key facts, one per line. If the subject genuinely needs none, write exactly: "Not required for this paper."

=== QUESTIONS ===
Follow the SUBJECT-SPECIFIC BRIEF for count, marks, task types and layout.
- Every question and sub-part ends with its allocation as [X marks] on the same line.
- The [X marks] allocations MUST add up to exactly ${opts.totalMarks ?? 80} across the whole paper. Count them before you finish and adjust question difficulty/length until the total is exact.
- Numbering: a question with sub-parts uses a bare stem line "7." (no marks on the stem) followed by "7.1", "7.2", ... Never label the first sub-part with the bare number. A question with no sub-parts uses "7." with its marks on that line.
- Blank line between every question and every sub-part.
- Use [FIGURE: ...] where a real paper would print a diagram, graph, map or apparatus.
- Use [TABLE] blocks for data tables.
- Use [WORKSPACE h=NN] after each part needing working: 40 (1-2 marks), 80 (3-4), 140 (5-6), 220 (7-9), 340+ (extended writing).
- Use [NEWPAGE] between long questions or before full-page diagrams.`,

    { maxTokens: 6000 },
  );
  const parsed = splitSections(raw);
  return {
    instructions: parsed.INSTRUCTIONS,
    formulae: parsed.FORMULAE,
    questions: parsed.QUESTIONS || raw,
  };
}

/** Step 2: the mark scheme, written against the questions produced in step 1. */
export async function generateMarkSchemeStage(opts: PaperStageOpts & { questions: string }): Promise<PaperDraft> {
  const raw = await callAI(
    SYSTEM_PROMPT_PAPER,
    `Write the MARK SCHEME for the Revizo Practice Paper below (${opts.paperLabel}, ${opts.examBoardStyle}-style).

Rules:
- Numbering MUST mirror the questions one-for-one and use exactly the same labels as the question paper (e.g. "7.", "7.1", "7.2"). Do not invent, merge, split or renumber parts.
- Every part shows the accepted answer and its allocation as [X marks], plus M1/A1/B1 style breakdown and accepted alternatives.
- The [X marks] tags for a part MUST add up to exactly the allocation printed on that part in the question paper, and the whole mark scheme MUST total exactly ${opts.totalMarks ?? 80} marks. When you show an alternative method, describe it in words WITHOUT extra [X marks] tags so marks are never double counted.
- Level-based grids (Level 1/2/3) with indicative content for essay-style questions.
- No commentary outside the section. Plain ASCII only.
- Never include private reasoning, drafting notes, self-correction, uncertainty, or phrases such as "let's", "getting closer", "assume", or "I think". Output only final examiner-facing marking points.


Output only:
=== MARK SCHEME ===
[NEWPAGE]
<the mark scheme>

QUESTIONS:
${opts.questions.slice(0, 18000)}`,
    { maxTokens: 6000 },
  );
  const parsed = splitSections(raw);
  const markscheme = parsed["MARK SCHEME"] || raw;
  let questions = backfillMarks(opts.questions, markscheme);
  if (missingMarkRatio(questions) > 0.15) {
    try {
      const repaired = await callAI(
        SYSTEM_PROMPT_PAPER,
        `The QUESTIONS below are missing mark allocations on some parts. Return the SAME questions, unchanged in wording, order, figures, tables and workspace markers, but with every question and sub-part ending in [X marks] on its own question line. Output only:
=== QUESTIONS ===
<corrected questions>

${questions}`,
        { maxTokens: 6000 },
      );
      const fixed = splitSections(repaired).QUESTIONS;
      if (fixed && missingMarkRatio(fixed) < missingMarkRatio(questions)) {
        questions = backfillMarks(fixed, markscheme);
      }
    } catch (e) {
      console.warn("[ai-paper] mark_repair_skipped", (e as Error)?.message);
    }
  }
  return { markscheme, questions };
}

/** Step 3: the Revizo study sections that follow the mark scheme. */
export async function generateStudyStage(opts: PaperStageOpts & { questions: string }): Promise<PaperDraft> {
  const raw = await callAI(
    SYSTEM_PROMPT_PAPER,
    `Write the Revizo study sections that follow the mark scheme for: ${opts.paperLabel} (${opts.subject}).

Base them on these questions:
${opts.questions.slice(0, 9000)}

Output exactly these sections, nothing else:

=== COMMON MISTAKES ===
[NEWPAGE]
6-10 bullet lines ("- ") naming specific exam mistakes in this subject and how to avoid them.

=== GRADE BOOSTER ===
[NEWPAGE]
6-10 bullet lines of grade-9 / A* technique tips specific to this subject.

=== MOST LIKELY TOPICS ===
[NEWPAGE]
A short paragraph plus 5-8 bullet lines naming the topics most likely to appear this year and why.

=== IF WRONG REVISE ===
[NEWPAGE]
One bullet line per major topic: "- If you got Q2 wrong, revise: <topic>, try Corbett Maths / Save My Exams / BBC Bitesize equivalent."`,
    { maxTokens: 4000 },
  );
  const parsed = splitSections(raw);
  return {
    common_mistakes: parsed["COMMON MISTAKES"],
    grade_booster: parsed["GRADE BOOSTER"],
    most_likely_topics: parsed["MOST LIKELY TOPICS"],
    if_wrong_revise: parsed["IF WRONG REVISE"],
  };
}

/** Turn an accumulated draft into renderer sections, skipping empty parts. */
export function draftToSections(draft: PaperDraft, freeTextTitle?: string): RevizoSection[] {
  const out: RevizoSection[] = [];
  const push = (kind: RevizoSection["kind"], body?: string) => {
    if (body && body.trim().length > 0) out.push({ kind, body } as RevizoSection);
  };
  push("instructions", draft.instructions);
  if (draft.formulae && !/^not required/i.test(draft.formulae.trim())) push("formulae", draft.formulae);
  push("questions", draft.questions);
  push("topic_checklist", draft.topic_checklist);
  push("model_answers", draft.model_answers);
  if (draft.main && draft.main.trim()) {
    out.push({ kind: "free_text", title: freeTextTitle ?? "Revizo Resource", body: draft.main });
  }
  push("markscheme", draft.markscheme);
  push("common_mistakes", draft.common_mistakes);
  push("grade_booster", draft.grade_booster);
  push("most_likely_topics", draft.most_likely_topics);
  push("if_wrong_revise", draft.if_wrong_revise);
  return out;
}
