/**
 * RECOMMENDATION ENGINE (pure, no I/O).
 *
 * Answers "what should I revise right now, and why", adapting to how close
 * the next exam is. Only ever cites data it was handed.
 */
import type { TopicMastery } from "@/lib/mastery";
import type { MistakeRow } from "@/lib/intel.functions";
import type { Exam } from "@/lib/exam-data";

export type RevisionPhase = "foundation" | "consolidate" | "exam-mode" | "taper";

export type PhaseInfo = {
  phase: RevisionPhase;
  label: string;
  focus: string;
  /** Minutes for learn / practice / exam question in a 20-minute session. */
  split: { learn: number; practice: number; exam: number };
};

export function phaseForDays(days: number | null): PhaseInfo {
  if (days == null || days > 42) {
    return { phase: "foundation", label: "Foundation", focus: "Learning and understanding, building breadth across your topics.", split: { learn: 10, practice: 7, exam: 3 } };
  }
  if (days > 14) {
    return { phase: "consolidate", label: "Consolidate", focus: "Weak topics plus real exam questions.", split: { learn: 6, practice: 9, exam: 5 } };
  }
  if (days > 3) {
    return { phase: "exam-mode", label: "Exam mode", focus: "High-impact weak areas, timed questions and mistake review.", split: { learn: 3, practice: 9, exam: 8 } };
  }
  return { phase: "taper", label: "Final days", focus: "Mistake review and exam technique, short targeted sessions.", split: { learn: 2, practice: 6, exam: 12 } };
}

export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

export type TodayPlan = {
  /** null when there simply isn't enough data to make an honest call. */
  topic: { subject: string; topic: string } | null;
  priority: "High" | "Medium" | "Diagnostic";
  reasons: string[];
  phase: PhaseInfo;
  /** Days until the exam that drove this recommendation. */
  examDays: number | null;
  examLabel: string | null;
  weekFocus: { subject: string; topic: string; why: string }[];
  /** True when we're recommending a diagnostic because evidence is thin. */
  needsDiagnostic: boolean;
};

type BuildArgs = {
  topics: TopicMastery[];
  mistakes: MistakeRow[];
  subjects: string[];
  nextExam: Exam | null;
  exams?: Exam[];
};

/** Exam soonest for a given subject, if the timetable knows about it. */
function examForSubject(exams: Exam[] | undefined, subject: string): Exam | null {
  if (!exams?.length) return null;
  const s = subject.trim().toLowerCase();
  return exams.find((e) => e.subject.trim().toLowerCase() === s) ?? null;
}

export function buildTodayPlan({ topics, mistakes, subjects, nextExam, exams }: BuildArgs): TodayPlan {
  const openMistakes = mistakes.filter((m) => !m.resolved_at);
  const scored = topics.filter((t) => t.hasEvidence);
  const globalDays = daysUntil(nextExam?.date ?? null);
  const globalPhase = phaseForDays(globalDays);

  // Not enough evidence anywhere: recommend a diagnostic, don't fake a priority.
  if (!scored.length && !openMistakes.length) {
    const first = topics[0] ?? (subjects[0] ? { subject: subjects[0], topic: "" } : null);
    return {
      topic: first ? { subject: first.subject, topic: (first as TopicMastery).topic || "" } : null,
      priority: "Diagnostic",
      reasons: [
        "Atlas needs more practice data before it can accurately identify your weakest topics.",
        "Start a short diagnostic session and your priorities will appear here straight away.",
      ],
      phase: globalPhase,
      examDays: globalDays,
      examLabel: nextExam ? `${nextExam.subject} — ${nextExam.paperName}` : null,
      weekFocus: [],
      needsDiagnostic: true,
    };
  }

  // Score every candidate topic: weakness, exam proximity, mistakes, staleness.
  const mistakeCount = new Map<string, number>();
  for (const m of openMistakes) {
    const k = `${m.subject.toLowerCase()}::${m.topic.toLowerCase()}`;
    mistakeCount.set(k, (mistakeCount.get(k) ?? 0) + m.misses);
  }

  const ranked = topics.map((t) => {
    const subjectExam = examForSubject(exams, t.subject) ?? nextExam;
    const days = daysUntil(subjectExam?.date ?? null);
    const phase = phaseForDays(days);

    const weakness = t.hasEvidence ? (100 - t.mastery) / 100 : 0.55; // unknown ≈ mid
    const proximity = days == null ? 0.2 : Math.max(0, Math.min(1, (60 - days) / 60));
    const misses = mistakeCount.get(`${t.subject.toLowerCase()}::${t.topic.toLowerCase()}`) ?? 0;
    const mistakePull = Math.min(1, misses / 4);
    const stale = t.daysSincePractised == null ? 0.4 : Math.min(1, t.daysSincePractised / 21);

    // Weighting shifts with the phase: late on, weakness and mistakes dominate.
    const wWeak = phase.phase === "foundation" ? 0.35 : phase.phase === "consolidate" ? 0.45 : 0.55;
    const wMistake = phase.phase === "foundation" ? 0.1 : phase.phase === "consolidate" ? 0.2 : 0.3;
    const wStale = phase.phase === "taper" ? 0.05 : 0.2;
    const wProx = 1 - wWeak - wMistake - wStale;

    const score = weakness * wWeak + mistakePull * wMistake + stale * wStale + proximity * Math.max(0, wProx);
    return { t, score, days, phase, misses, subjectExam };
  }).sort((a, z) => z.score - a.score);

  const top = ranked[0];
  const reasons: string[] = [];

  if (top.t.hasEvidence) {
    reasons.push(`Your mastery here is ${top.t.mastery}% — ${top.t.band === "critical" ? "your lowest" : "below where you want it"}.`);
    if (top.t.recentAccuracy != null) {
      reasons.push(`Recent accuracy on this topic is ${Math.round(top.t.recentAccuracy * 100)}%.`);
    }
  } else {
    reasons.push("You haven't built up much evidence on this topic yet, so it's the most useful place to test yourself.");
  }
  if (top.misses > 0) reasons.push(`You've made ${top.misses} recent mistake${top.misses === 1 ? "" : "s"} on this topic.`);
  if (top.days != null && top.days >= 0) {
    reasons.push(`Your ${top.subjectExam?.subject ?? "next"} exam is ${top.days} day${top.days === 1 ? "" : "s"} away.`);
  }
  if (top.t.daysSincePractised != null && top.t.daysSincePractised >= 7) {
    reasons.push(`You last practised it ${top.t.daysSincePractised} days ago.`);
  }

  const weekFocus = ranked.slice(0, 3).map((r) => ({
    subject: r.t.subject,
    topic: r.t.topic,
    why: r.t.hasEvidence
      ? `${r.t.mastery}% mastery${r.misses ? `, ${r.misses} recent mistakes` : ""}`
      : "Needs a first proper test",
  }));

  return {
    topic: { subject: top.t.subject, topic: top.t.topic },
    priority: top.score >= 0.5 ? "High" : "Medium",
    reasons,
    phase: top.phase,
    examDays: top.days,
    examLabel: top.subjectExam ? `${top.subjectExam.subject} — ${top.subjectExam.paperName}` : null,
    weekFocus,
    needsDiagnostic: false,
  };
}

/**
 * Deterministic Atlas insights. Every line is derived from data passed in, so
 * nothing here can be a hallucination.
 */
export function atlasInsights(args: BuildArgs & { weekMinutes?: number; streak?: number }): string[] {
  const { topics, mistakes, nextExam, weekMinutes = 0, streak = 0 } = args;
  const out: string[] = [];
  const scored = topics.filter((t) => t.hasEvidence);
  const open = mistakes.filter((m) => !m.resolved_at);

  const worstMistake = [...open].sort((a, z) => z.misses - a.misses)[0];
  if (worstMistake && worstMistake.misses >= 2) {
    out.push(`Atlas noticed you've missed ${worstMistake.misses} questions on ${worstMistake.concept} (${worstMistake.subject}) recently.`);
  }

  const improving = scored.filter((t) => t.recentAccuracy != null && t.accuracy != null && t.recentAccuracy > t.accuracy + 0.1)[0];
  if (improving) {
    out.push(`Your ${improving.subject} topic "${improving.topic}" is improving — recent accuracy ${Math.round(improving.recentAccuracy! * 100)}% versus ${Math.round(improving.accuracy! * 100)}% overall.`);
  }

  const days = daysUntil(nextExam?.date ?? null);
  if (days != null && days >= 0 && scored.length >= 2) {
    const weakest = [...scored].sort((a, z) => a.mastery - z.mastery).slice(0, 3).map((t) => t.topic);
    out.push(`Your ${nextExam?.subject ?? "next"} exam is ${days} days away. I'd focus on ${weakest.join(", ")} this week.`);
  }

  const strongest = [...scored].sort((a, z) => z.mastery - a.mastery)[0];
  const weakest = [...scored].sort((a, z) => a.mastery - z.mastery)[0];
  if (strongest && weakest && strongest.mastery - weakest.mastery >= 20) {
    out.push(`You're performing strongly in ${strongest.topic} (${strongest.mastery}%). I'd move more of your revision time toward ${weakest.topic} (${weakest.mastery}%).`);
  }

  if (streak >= 3 && weekMinutes > 0) {
    out.push(`${streak}-day streak and ${weekMinutes} minutes logged this week — keep the rhythm going.`);
  }

  if (!out.length) {
    out.push("Atlas needs more practice data before it can accurately identify your weakest topics. Complete a session to unlock personalised recommendations.");
  }

  return out.slice(0, 3);
}
