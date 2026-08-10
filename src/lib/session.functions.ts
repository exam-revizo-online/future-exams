import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

/**
 * Guided revision session: Atlas generates a short explainer plus marked
 * questions, every answer is recorded as a real attempt, and misses become
 * mistakes. Streaks and the tracker keep working because a study_sessions row
 * is still written at the end.
 */

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-2.5-flash";

const SYSTEM = `You are Atlas, Revizo's AI revision tutor for UK students (GCSE, A-Level, BTEC, T-Level).
You build short, exam-accurate revision sessions. Never claim a question is from a real past paper.

Respond with RAW JSON ONLY, no markdown fences, no commentary:
{
  "learn": "3-6 sentence explainer of the topic's key ideas, in plain UK English",
  "keyPoints": ["short revision point", "..."],
  "questions": [
    {
      "concept": "the specific sub-skill this tests, 2-5 words",
      "question": "the question text",
      "type": "mcq" | "short" | "exam",
      "options": ["A option", "B option", "C option", "D option"],
      "answer": "the correct option text, or the model answer for short/exam",
      "marks": 1,
      "explanation": "why the answer is right, and the common mistake"
    }
  ]
}

Rules:
- Exactly the number of questions requested.
- "options" only for type "mcq"; omit or use an empty array otherwise.
- The final question must be type "exam": a longer exam-style question worth 3-6 marks with a mark-scheme style answer.
- "concept" must be specific (e.g. "factorising quadratics", "naming enzymes"), because it is used to track mistakes.
- Use UK exam board terminology and command words.
- Maths and science notation must use LaTeX in single dollars, e.g. $x^2+3x+2=0$, $H_2O$. Currency stays plain text.
- Never repeat any question listed as recently seen.`;

export type SessionQuestion = {
  concept: string;
  question: string;
  type: "mcq" | "short" | "exam";
  options: string[];
  answer: string;
  marks: number;
  explanation: string;
};

export type SessionPlan = {
  learn: string;
  keyPoints: string[];
  questions: SessionQuestion[];
};

const BuildInput = z.object({
  subject: z.string().min(1).max(80),
  topic: z.string().min(1).max(120),
  qualification: z.string().max(20).default("GCSE"),
  examBoard: z.string().max(40).optional(),
  questionCount: z.number().int().min(3).max(8).default(5),
  /** Focus the session on specific concepts, e.g. from My Mistakes. */
  concepts: z.array(z.string().max(80)).max(5).optional(),
  phase: z.enum(["foundation", "consolidate", "exam-mode", "taper"]).default("consolidate"),
});

function hashQuestion(text: string): string {
  let h = 0;
  const s = text.trim().toLowerCase().replace(/\s+/g, " ");
  for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; }
  return `h${(h >>> 0).toString(36)}`;
}

export const buildSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => BuildInput.parse(d))
  .handler(async ({ data, context }): Promise<SessionPlan> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("Atlas is not configured");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Don't re-ask questions the student has seen recently: re-test the concept.
    const { data: seen } = await supabaseAdmin
      .from("question_attempts")
      .select("question_text")
      .eq("user_id", context.userId)
      .eq("subject", data.subject)
      .eq("topic", data.topic)
      .order("created_at", { ascending: false })
      .limit(25);
    const recent = (seen ?? []).map((r) => r.question_text).slice(0, 20);

    const emphasis =
      data.phase === "foundation" ? "Weight towards understanding and worked examples."
      : data.phase === "consolidate" ? "Weight towards applied practice questions."
      : data.phase === "exam-mode" ? "Weight towards exam-style questions and command words."
      : "Keep it short and focused on exam technique and common mistakes.";

    const userPrompt = `Build a 20-minute revision session.
Subject: ${data.subject}
Topic: ${data.topic}
Qualification: ${data.qualification}${data.examBoard ? `\nExam board: ${data.examBoard}` : ""}
Questions: ${data.questionCount}
Revision phase: ${data.phase}. ${emphasis}
${data.concepts?.length ? `Target these concepts the student keeps getting wrong: ${data.concepts.join(", ")}.` : ""}
${recent.length ? `Recently seen questions, do NOT repeat them:\n- ${recent.join("\n- ")}` : ""}

Respond with JSON only.`;

    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: SYSTEM }, { role: "user", content: userPrompt }],
        stream: false,
      }),
    });

    if (res.status === 429) throw new Error("Atlas is busy right now. Try again in a moment.");
    if (res.status === 402) throw new Error("Atlas credits are exhausted right now.");
    if (!res.ok) {
      console.error("[session] gateway error", res.status, await res.text().catch(() => ""));
      throw new Error("Atlas couldn't build your session just now.");
    }

    const json = await res.json() as { choices?: Array<{ message?: { content?: string } }> };
    const raw = json.choices?.[0]?.message?.content ?? "";
    const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

    let parsed: SessionPlan;
    try {
      parsed = JSON.parse(cleaned) as SessionPlan;
    } catch {
      console.error("[session] unparsable plan", cleaned.slice(0, 400));
      throw new Error("Atlas returned an unexpected response. Please try again.");
    }

    const questions = (parsed.questions ?? []).slice(0, data.questionCount).map((q) => ({
      concept: (q.concept || data.topic).slice(0, 80),
      question: String(q.question ?? "").slice(0, 1200),
      type: (["mcq", "short", "exam"].includes(q.type) ? q.type : "short") as SessionQuestion["type"],
      options: Array.isArray(q.options) ? q.options.slice(0, 6).map(String) : [],
      answer: String(q.answer ?? "").slice(0, 1200),
      marks: Number.isFinite(q.marks) ? Math.max(1, Math.min(10, Math.round(q.marks))) : 1,
      explanation: String(q.explanation ?? "").slice(0, 1200),
    })).filter((q) => q.question && q.answer);

    if (!questions.length) throw new Error("Atlas couldn't build questions for that topic. Try a different topic.");

    return {
      learn: String(parsed.learn ?? "").slice(0, 2000),
      keyPoints: (parsed.keyPoints ?? []).slice(0, 6).map((k) => String(k).slice(0, 200)),
      questions,
    };
  });

/** AI marking for short/exam answers where an exact string match is meaningless. */
const MarkInput = z.object({
  subject: z.string().max(80),
  topic: z.string().max(120),
  question: z.string().max(1200),
  modelAnswer: z.string().max(1200),
  studentAnswer: z.string().max(3000),
  marks: z.number().int().min(1).max(10),
});

export const markAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => MarkInput.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("Atlas is not configured");

    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: `You are a UK exam marker. Mark the student's answer against the mark scheme.
Respond with RAW JSON ONLY: {"awarded": <integer>, "feedback": "one or two sentences", "misconception": "the specific concept they got wrong, or empty string if fully correct"}
Be fair but accurate. Award marks for valid alternative wording. Never award more than the maximum.`,
          },
          {
            role: "user",
            content: `Subject: ${data.subject}\nTopic: ${data.topic}\nQuestion: ${data.question}\nMark scheme / model answer: ${data.modelAnswer}\nMaximum marks: ${data.marks}\nStudent answer: ${data.studentAnswer}\n\nJSON only.`,
          },
        ],
        stream: false,
      }),
    });

    if (!res.ok) {
      // Marking failure must not lose the student's work: award nothing, say so.
      return { awarded: 0, feedback: "Atlas couldn't mark this one automatically. Compare your answer with the model answer below.", misconception: "" };
    }

    const json = await res.json() as { choices?: Array<{ message?: { content?: string } }> };
    const cleaned = (json.choices?.[0]?.message?.content ?? "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    try {
      const p = JSON.parse(cleaned) as { awarded?: number; feedback?: string; misconception?: string };
      return {
        awarded: Math.max(0, Math.min(data.marks, Math.round(Number(p.awarded ?? 0)))),
        feedback: String(p.feedback ?? "").slice(0, 600),
        misconception: String(p.misconception ?? "").slice(0, 80),
      };
    } catch {
      return { awarded: 0, feedback: "Compare your answer with the model answer below.", misconception: "" };
    }
  });

const RecordInput = z.object({
  subject: z.string().min(1).max(80),
  topic: z.string().min(1).max(120),
  minutes: z.number().int().min(1).max(600).default(20),
  confidence: z.number().int().min(1).max(5).default(3),
  attempts: z.array(z.object({
    concept: z.string().max(80),
    question: z.string().max(1200),
    chosen: z.string().max(3000).nullable().optional(),
    correct: z.boolean(),
    marksAwarded: z.number().int().min(0).max(10),
    marksTotal: z.number().int().min(1).max(10),
  })).min(1).max(20),
});

/**
 * Persists a finished session: attempts, mistakes, study session, streak bump
 * and any achievements earned. Returns the numbers the completion screen shows,
 * all derived from what was actually saved.
 */
export const completeSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => RecordInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;
    const now = new Date().toISOString();

    // Mastery before, so the delta we report is real.
    const { data: priorAttempts } = await supabaseAdmin
      .from("question_attempts")
      .select("correct")
      .eq("user_id", userId)
      .eq("subject", data.subject)
      .eq("topic", data.topic);
    const priorTotal = (priorAttempts ?? []).length;
    const priorCorrect = (priorAttempts ?? []).filter((a) => a.correct).length;
    const priorAccuracy = priorTotal ? priorCorrect / priorTotal : null;

    const { error: attemptErr } = await supabaseAdmin.from("question_attempts").insert(
      data.attempts.map((a) => ({
        user_id: userId,
        subject: data.subject,
        topic: data.topic,
        concept: a.concept || null,
        question_text: a.question,
        question_hash: hashQuestion(a.question),
        chosen: a.chosen ?? null,
        correct: a.correct,
        marks_awarded: a.marksAwarded,
        marks_total: a.marksTotal,
      })),
    );
    if (attemptErr) throw new Error(attemptErr.message);

    // Misses become tracked mistakes, grouped by concept.
    const missedByConcept = new Map<string, number>();
    for (const a of data.attempts) {
      if (a.correct) continue;
      const c = (a.concept || data.topic).trim();
      missedByConcept.set(c, (missedByConcept.get(c) ?? 0) + 1);
    }
    for (const [concept, misses] of missedByConcept) {
      const { data: existing } = await supabaseAdmin
        .from("mistakes")
        .select("id, misses")
        .eq("user_id", userId).eq("subject", data.subject).eq("topic", data.topic).eq("concept", concept)
        .maybeSingle();
      if (existing) {
        await supabaseAdmin.from("mistakes")
          .update({ misses: (existing.misses ?? 0) + misses, last_missed_at: now, resolved_at: null })
          .eq("id", existing.id);
      } else {
        await supabaseAdmin.from("mistakes").insert({
          user_id: userId, subject: data.subject, topic: data.topic, concept, misses, last_missed_at: now,
        });
      }
    }

    // Concepts answered correctly this session are resolved if they were open.
    const correctConcepts = [...new Set(data.attempts.filter((a) => a.correct).map((a) => (a.concept || data.topic).trim()))];
    for (const concept of correctConcepts) {
      await supabaseAdmin.from("mistakes")
        .update({ resolved_at: now, last_reviewed_at: now })
        .eq("user_id", userId).eq("subject", data.subject).eq("topic", data.topic).eq("concept", concept)
        .is("resolved_at", null);
    }

    const questions = data.attempts.length;
    const correct = data.attempts.filter((a) => a.correct).length;

    // Study session row keeps streaks, the tracker and readiness working.
    await supabaseAdmin.from("study_sessions").insert({
      user_id: userId,
      subject: data.subject,
      topic: data.topic,
      minutes: data.minutes,
      confidence: data.confidence,
      did_questions: true,
      questions_total: questions,
      questions_correct: correct,
      did_past_paper: false,
      past_paper_percent: null,
      used_flashcards: false,
      remind_later: correct / questions < 0.6,
    });

    // Streak bump (same rules as the study log).
    const today = now.slice(0, 10);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    let streak = 0;
    try {
      const { data: prof } = await supabaseAdmin
        .from("profiles").select("current_streak, longest_streak, last_activity_date").eq("id", userId).maybeSingle();
      const prevCurrent = prof?.current_streak ?? 0;
      streak = prevCurrent;
      if (prof?.last_activity_date !== today) {
        streak = prof?.last_activity_date === yesterday ? prevCurrent + 1 : 1;
        await supabaseAdmin.from("profiles").update({
          current_streak: streak,
          longest_streak: Math.max(prof?.longest_streak ?? 0, streak),
          last_activity_date: today,
          updated_at: now,
        }).eq("id", userId);
      }
    } catch { /* streak is best-effort */ }

    // Real mastery delta for this topic.
    const newTotal = priorTotal + questions;
    const newAccuracy = newTotal ? (priorCorrect + correct) / newTotal : null;
    const masteryDelta = priorAccuracy != null && newAccuracy != null
      ? Math.round((newAccuracy - priorAccuracy) * 100)
      : null;

    // Achievements, awarded only from real totals.
    const earned: string[] = [];
    const award = async (key: string, meta: Record<string, string | number> = {}) => {
      const { error } = await supabaseAdmin.from("achievements").insert({ user_id: userId, key, meta });
      if (!error) earned.push(key);
    };
    const { count: totalAttemptCount } = await supabaseAdmin
      .from("question_attempts").select("id", { count: "exact", head: true }).eq("user_id", userId);
    const { count: reviewedMistakes } = await supabaseAdmin
      .from("mistakes").select("id", { count: "exact", head: true }).eq("user_id", userId).gt("review_count", 0);

    if ((totalAttemptCount ?? 0) >= 100) await award("questions_100", { questions: totalAttemptCount ?? 0 });
    if (streak >= 7) await award("streak_7", { streak });
    if (newAccuracy != null && newTotal >= 10 && newAccuracy >= 0.85) await award("topic_mastered", { subject: data.subject, topic: data.topic });
    if ((reviewedMistakes ?? 0) >= 25) await award("mistakes_25", { reviewed: reviewedMistakes ?? 0 });

    const newWeakConcept = [...missedByConcept.entries()].sort((a, z) => z[1] - a[1])[0]?.[0] ?? null;

    return {
      questions,
      correct,
      scorePercent: Math.round((correct / questions) * 100),
      masteryDelta,
      newWeakConcept,
      streak,
      earned,
    };
  });
