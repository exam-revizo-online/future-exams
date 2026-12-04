/**
 * Deterministic question paper / mark scheme pair validator.
 *
 * A generated pair is only publishable when the mark scheme answers exactly the
 * questions that were printed, part for part and mark for mark. This module does
 * that check with plain parsing (no AI, no network), so the result is repeatable
 * and every failure is auditable.
 *
 * Pure module: safe to import from server code and from tests.
 */

/** One parsed labelled item from a paper body. */
export interface ParsedItem {
  /** Normalised label, e.g. "7", "7.1", "7.a", "7.a.i". */
  label: string;
  /** Trailing mark allocation on the label's own line, when present. */
  marks: number | null;
  /** 1-based source line of the label. */
  line: number;
  /** True when other labels sit beneath this one (a stem, never marked itself). */
  hasChildren: boolean;
  /** Extra `[N marks]` tags found on non-label lines belonging to this item. */
  strayMarkTags: number;
}

export interface ParsedPaper {
  items: ParsedItem[];
  /** Leaf labels only — the items that actually carry marks. */
  leafLabels: string[];
  /** label -> marks for every leaf label that had an allocation. */
  marksByLabel: Record<string, number>;
  total: number;
  problems: string[];
}

export interface PairValidation {
  ok: boolean;
  problems: string[];
  question: ParsedPaper;
  markscheme: ParsedPaper;
  targetMarks: number;
  questionTotal: number;
  markschemeTotal: number;
  /** label -> [question marks, mark scheme marks] for every shared leaf label. */
  perLabel: Record<string, [number, number]>;
}

/** Trailing `[N marks]` or `[N]` allocation. Method codes (M1/A1/B1) never match this. */
const TRAILING_MARKS = /\[\s*(\d{1,3})\s*(?:marks?|m)?\s*\]\s*$/i;
const ANY_MARK_TAG = /\[\s*(\d{1,3})\s*(?:marks?|m)?\s*\]/gi;
const STRUCTURAL = /^\[(FIGURE|TABLE|\/TABLE|WORKSPACE|NEWPAGE)/i;

const ROMAN = /^[ivx]+$/i;

function stripLeadingLabelNoise(t: string) {
  return t.replace(/^(?:Question|Q)\s+/i, "");
}

/**
 * Detect a label at the start of a line.
 * Returns the normalised label plus whether it is rooted at a question number.
 */
function detectLabel(
  raw: string,
  currentQuestion: string | null,
  currentSub: string | null,
): { label: string; question: string; sub: string | null } | null {
  const t = stripLeadingLabelNoise(raw.trim());
  if (!t || STRUCTURAL.test(t)) return null;

  // 7.1 / 7.1) — dotted sub-part
  let m = t.match(/^(\d{1,2})\.(\d{1,2})[.)]?(?=\s|$)/);
  if (m) return { label: `${m[1]}.${m[2]}`, question: m[1]!, sub: m[2]! };

  // 7 (a) (i) / 7(a)
  m = t.match(/^(\d{1,2})[.)]?\s*\(([a-z])\)(?:\s*\(([ivx]+)\))?(?=\s|$)/i);
  if (m) {
    const base = `${m[1]}.${m[2]!.toLowerCase()}`;
    return m[3]
      ? { label: `${base}.${m[3].toLowerCase()}`, question: m[1]!, sub: `${m[2]!.toLowerCase()}.${m[3].toLowerCase()}` }
      : { label: base, question: m[1]!, sub: m[2]!.toLowerCase() };
  }

  // (a) / a) — inherits the current question
  m = t.match(/^\(?([a-z])\)(?=\s|$)/);
  if (m && currentQuestion) {
    return { label: `${currentQuestion}.${m[1]!.toLowerCase()}`, question: currentQuestion, sub: m[1]!.toLowerCase() };
  }

  // (i) / (ii) — inherits the current question + letter
  m = t.match(/^\(?([ivx]+)\)(?=\s|$)/i);
  if (m && ROMAN.test(m[1]!) && currentQuestion) {
    const letter = currentSub && /^[a-z]$/.test(currentSub) ? `${currentSub}.` : "";
    return {
      label: `${currentQuestion}.${letter}${m[1]!.toLowerCase()}`,
      question: currentQuestion,
      sub: `${letter}${m[1]!.toLowerCase()}`,
    };
  }

  // 7. / 7) — question stem
  m = t.match(/^(\d{1,2})[.)](?=\s|$)/);
  if (m) return { label: m[1]!, question: m[1]!, sub: null };

  // "Question 7" or "7 Calculate ..." — tolerate common model formatting
  // while still requiring a numeric root at the start of the line.
  m = t.match(/^(\d{1,2})(?=\s|$)/);
  if (m) return { label: m[1]!, question: m[1]!, sub: null };

  return null;
}

/** Parse one paper body (question paper or mark scheme) into labelled items. */
export function parsePaperBody(body: string, docName: string): ParsedPaper {
  const lines = (body ?? "").split(/\r?\n/);
  const items: ParsedItem[] = [];
  const problems: string[] = [];
  let currentQuestion: string | null = null;
  let currentSub: string | null = null;
  let current: ParsedItem | null = null;

  lines.forEach((raw, i) => {
    const found = detectLabel(raw, currentQuestion, currentSub);
    if (found) {
      currentQuestion = found.question;
      currentSub = found.sub;
      const trailing = raw.trim().match(TRAILING_MARKS);
      const tagCount = [...raw.matchAll(ANY_MARK_TAG)].length;
      if (tagCount > 1) problems.push(`${docName}: line ${i + 1} for ${found.label} has ${tagCount} mark tags.`);
      current = {
        label: found.label,
        marks: trailing ? parseInt(trailing[1]!, 10) : null,
        line: i + 1,
        hasChildren: false,
        strayMarkTags: 0,
      };
      items.push(current);
      return;
    }
    if (current) {
      const stray = [...raw.matchAll(ANY_MARK_TAG)].length;
      if (stray) current.strayMarkTags += stray;
    }
  });

  // A label is a stem when another label extends it ("7" before "7.1").
  const labels = new Set(items.map((it) => it.label));
  for (const it of items) {
    it.hasChildren = [...labels].some((l) => l !== it.label && l.startsWith(`${it.label}.`));
  }

  // Duplicates.
  const seen = new Map<string, number>();
  for (const it of items) seen.set(it.label, (seen.get(it.label) ?? 0) + 1);
  for (const [label, n] of seen) if (n > 1) problems.push(`${docName}: label ${label} appears ${n} times.`);

  const marksByLabel: Record<string, number> = {};
  const leafLabels: string[] = [];
  for (const it of items) {
    if (it.hasChildren) {
      if (it.marks !== null) problems.push(`${docName}: stem ${it.label} carries [${it.marks} marks] but has sub-parts.`);
      continue;
    }
    leafLabels.push(it.label);
    if (it.marks === null) {
      problems.push(`${docName}: ${it.label} has no trailing mark allocation (line ${it.line}).`);
      continue;
    }
    if (it.strayMarkTags > 0) {
      problems.push(
        `${docName}: ${it.label} has ${it.strayMarkTags} extra mark tag(s) after its own line — allocation is ambiguous.`,
      );
      continue;
    }
    if (marksByLabel[it.label] === undefined) marksByLabel[it.label] = it.marks;
  }
  if (!items.length) problems.push(`${docName}: no numbered questions were found.`);

  const total = Object.values(marksByLabel).reduce((s, n) => s + n, 0);
  return { items, leafLabels, marksByLabel, total, problems };
}

/**
 * Validate a question paper against its mark scheme.
 * `ok` is true only when labels, per-label marks and all three totals agree.
 */
export function validatePaperPair(
  questions: string,
  markscheme: string,
  targetMarks: number,
): PairValidation {
  const question = parsePaperBody(questions, "Question paper");
  const ms = parsePaperBody(markscheme, "Mark scheme");
  const problems = [...question.problems, ...ms.problems];
  if (/\b(?:getting closer to|let['’]s (?:assume|re-do|try)|oops,?\s|I will (?:follow|proceed)|my example was incorrect)\b/i.test(markscheme)) {
    problems.push("Mark scheme contains unfinished drafting or self-correction; examiner-facing answers are required.");
  }

  const qLabels = new Set(question.leafLabels);
  const mLabels = new Set(ms.leafLabels);
  const missing = [...qLabels].filter((l) => !mLabels.has(l));
  const extra = [...mLabels].filter((l) => !qLabels.has(l));
  if (missing.length) problems.push(`Mark scheme is missing ${missing.length} label(s): ${missing.join(", ")}.`);
  if (extra.length) problems.push(`Mark scheme has ${extra.length} label(s) not in the paper: ${extra.join(", ")}.`);

  const perLabel: Record<string, [number, number]> = {};
  for (const label of [...qLabels].filter((l) => mLabels.has(l))) {
    const q = question.marksByLabel[label];
    const m = ms.marksByLabel[label];
    if (q === undefined || m === undefined) continue;
    perLabel[label] = [q, m];
    if (q !== m) problems.push(`${label}: question paper says ${q} mark(s), mark scheme says ${m}.`);
  }

  if (question.total !== targetMarks) {
    problems.push(`Question paper totals ${question.total} marks, target is ${targetMarks}.`);
  }
  if (ms.total !== targetMarks) {
    problems.push(`Mark scheme totals ${ms.total} marks, target is ${targetMarks}.`);
  }
  if (question.total !== ms.total) {
    problems.push(`Totals disagree: question paper ${question.total} vs mark scheme ${ms.total}.`);
  }

  return {
    ok: problems.length === 0,
    problems,
    question,
    markscheme: ms,
    targetMarks,
    questionTotal: question.total,
    markschemeTotal: ms.total,
    perLabel,
  };
}

/** One-line audit summary for logs and job errors. */
export function pairValidationSummary(v: PairValidation): string {
  return `pair invalid (QP ${v.questionTotal}/${v.targetMarks}, MS ${v.markschemeTotal}, ${v.question.leafLabels.length} labels): ${v.problems.slice(0, 6).join(" ")}`;
}
