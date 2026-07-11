/**
 * Perplexity knowledge layer for EduOwl.
 *
 * Perplexity is used ONLY as an external research/knowledge lookup — it never
 * touches Revizo's own intelligence (progress, estimated grades, readiness,
 * streaks, weak topics, revision plans). Those stay on Revizo's data + algos.
 */

// Cheap heuristic: does the student's question need up-to-date external info
// (specifications, syllabus topics, official resources, "latest…"), rather than
// something Revizo already knows about them?
const KNOWLEDGE_TRIGGERS = [
  /\blatest\b/i,
  /\bcurrent\b/i,
  /\bupdated?\b/i,
  /\bspecification\b/i,
  /\bsyllab(us|i)\b/i,
  /\bexam\s*board\b/i,
  /\bofficial\b/i,
  /\bpast\s*paper(s)?\b.*\b(where|find|link|download)\b/i,
  /\b(topics?|content)\s+(in|for|of|included)\b/i,
  /\bmark\s*scheme\b/i,
  /\bassessment\s*objectives?\b/i,
  /\bgrade\s*boundaries?\b.*\b(20\d{2}|latest|this year|last year)\b/i,
  /\b(aqa|edexcel|ocr|wjec|eduqas|ccea|cambridge|cie|sqa)\b.*\b(paper|specification|topic|syllabus|resource)\b/i,
  /\bwho\s+is\b/i,
  /\bwhat\s+is\s+the\s+(new|latest|current)\b/i,
  /\bnews\b/i,
];

export function shouldUsePerplexity(query: string): boolean {
  if (!query || query.length < 6) return false;
  return KNOWLEDGE_TRIGGERS.some((r) => r.test(query));
}

export interface PerplexityKnowledge {
  answer: string;
  citations: string[];
}

/**
 * Run a focused knowledge lookup via Perplexity Sonar.
 * Returns a compact, citation-backed summary EduOwl can weave into its reply.
 * Never throws — a failure just returns null so EduOwl falls back to normal
 * Revizo reasoning.
 */
export async function perplexityKnowledgeLookup(
  query: string,
  opts?: { qualification?: string | null; examBoard?: string | null; subjects?: string[] },
): Promise<PerplexityKnowledge | null> {
  const key = process.env.PERPLEXITY_API_KEY;
  if (!key) return null;

  const contextBits: string[] = [];
  if (opts?.qualification) contextBits.push(`Qualification: ${opts.qualification}`);
  if (opts?.examBoard) contextBits.push(`Exam board: ${opts.examBoard}`);
  if (opts?.subjects?.length) contextBits.push(`Subjects: ${opts.subjects.slice(0, 6).join(", ")}`);
  const contextLine = contextBits.length ? `\n\nStudent context: ${contextBits.join(" | ")}` : "";

  const system =
    "You are a UK exam research assistant. Answer concisely (max 6 short bullet points or 120 words) " +
    "using only reputable UK sources (exam board sites, gov.uk, university/school pages). " +
    "Prefer the student's stated exam board when given. Do not invent past-paper links. " +
    "If the answer isn't clear from sources, say so plainly.";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    const res = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sonar",
        messages: [
          { role: "system", content: system },
          { role: "user", content: query + contextLine },
        ],
        search_recency_filter: "year",
        temperature: 0.2,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      console.error("[perplexity] non-ok", res.status, await res.text().catch(() => ""));
      return null;
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      citations?: string[];
    };
    const answer = json.choices?.[0]?.message?.content?.trim();
    if (!answer) return null;
    return { answer, citations: (json.citations ?? []).slice(0, 5) };
  } catch (e) {
    console.error("[perplexity] error", (e as Error).message);
    return null;
  }
}
