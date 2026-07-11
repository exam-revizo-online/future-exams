import type { StudySessionRow } from "@/lib/study-log.functions";

export type TopicStatus = "Not Started" | "Learning" | "Improving" | "Secure" | "Mastered";

export type SubjectBreakdown = {
  subject: string;
  score: number;             // 0-100
  totalMinutes: number;
  sessions: number;
  avgConfidence: number;     // 0-5
  accuracy: number | null;   // 0-1
  avgPastPaper: number | null; // 0-100
  uniqueTopics: number;
  lastActiveISO: string | null;
  status: TopicStatus;
};

export type ReadinessResult = {
  score: number;                 // 0-100 overall
  grade: string;                 // e.g. "6–7"
  confidence: "Low" | "Building" | "High";
  strongSubjects: string[];
  weakSubjects: string[];
  strongTopics: { subject: string; topic: string }[];
  weakTopics: { subject: string; topic: string }[];
  reasons: string[];             // recent changes / explanations
  perSubject: SubjectBreakdown[];
  recommendations: string[];
};

function daysBetween(a: number, b: number) {
  return Math.floor((a - b) / 86_400_000);
}

function clamp01(n: number) { return Math.max(0, Math.min(1, n)); }

export function estimatedGrade(score: number): string {
  if (score >= 90) return "8–9";
  if (score >= 75) return "6–7";
  if (score >= 60) return "5–6";
  if (score >= 45) return "4–5";
  return "3–4";
}

function scoreSubject(sessions: StudySessionRow[]): number {
  if (!sessions.length) return 0;
  const now = Date.now();
  const activeDays = new Set(
    sessions
      .filter((s) => daysBetween(now, new Date(s.created_at).getTime()) < 14)
      .map((s) => s.created_at.slice(0, 10))
  ).size;
  const consistency = clamp01(activeDays / 10); // 10 active days in 14 → full

  const totalMins = sessions.reduce((a, s) => a + s.minutes, 0);
  const volume = clamp01(totalMins / 600); // 10h in this subject → full

  const avgConf = sessions.reduce((a, s) => a + s.confidence, 0) / sessions.length;
  const confidence = clamp01(avgConf / 5);

  const qTotal = sessions.reduce((a, s) => a + (s.questions_total || 0), 0);
  const qCorrect = sessions.reduce((a, s) => a + (s.questions_correct || 0), 0);
  const accuracy = qTotal > 0 ? clamp01(qCorrect / qTotal) : 0.5; // neutral if untested

  const pps = sessions.filter((s) => s.did_past_paper && s.past_paper_percent != null);
  const paper = pps.length ? clamp01(pps.reduce((a, s) => a + (s.past_paper_percent || 0), 0) / pps.length / 100) : 0.4;

  const uniqueTopics = new Set(sessions.map((s) => s.topic.toLowerCase())).size;
  const coverage = clamp01(uniqueTopics / 10);

  const score =
    consistency * 20 +
    volume * 15 +
    confidence * 20 +
    accuracy * 20 +
    paper * 15 +
    coverage * 10;

  return Math.round(score);
}

function topicStatus(sessions: StudySessionRow[]): TopicStatus {
  if (!sessions.length) return "Not Started";
  const mins = sessions.reduce((a, s) => a + s.minutes, 0);
  const avgConf = sessions.reduce((a, s) => a + s.confidence, 0) / sessions.length;
  const qTotal = sessions.reduce((a, s) => a + (s.questions_total || 0), 0);
  const qCorrect = sessions.reduce((a, s) => a + (s.questions_correct || 0), 0);
  const accuracy = qTotal ? qCorrect / qTotal : 0;
  const pps = sessions.filter((s) => s.did_past_paper && s.past_paper_percent != null);
  const paperAvg = pps.length ? pps.reduce((a, s) => a + (s.past_paper_percent || 0), 0) / pps.length : 0;

  if (mins >= 120 && avgConf >= 4.5 && accuracy >= 0.85 && paperAvg >= 70) return "Mastered";
  if (mins >= 60 && avgConf >= 4 && (accuracy >= 0.7 || paperAvg >= 60)) return "Secure";
  if (mins >= 15 && avgConf >= 3) return "Improving";
  return "Learning";
}

function groupBy<T, K extends string>(items: T[], key: (t: T) => K): Record<K, T[]> {
  const out = {} as Record<K, T[]>;
  for (const it of items) {
    const k = key(it);
    (out[k] ||= []).push(it);
  }
  return out;
}

export function subjectBreakdowns(sessions: StudySessionRow[]): SubjectBreakdown[] {
  const bySubject = groupBy(sessions, (s) => s.subject);
  return Object.entries(bySubject).map(([subject, ss]) => {
    const totalMinutes = ss.reduce((a, s) => a + s.minutes, 0);
    const avgConfidence = ss.reduce((a, s) => a + s.confidence, 0) / ss.length;
    const qT = ss.reduce((a, s) => a + (s.questions_total || 0), 0);
    const qC = ss.reduce((a, s) => a + (s.questions_correct || 0), 0);
    const pps = ss.filter((s) => s.did_past_paper && s.past_paper_percent != null);
    return {
      subject,
      score: scoreSubject(ss),
      totalMinutes,
      sessions: ss.length,
      avgConfidence,
      accuracy: qT ? qC / qT : null,
      avgPastPaper: pps.length ? pps.reduce((a, s) => a + (s.past_paper_percent || 0), 0) / pps.length : null,
      uniqueTopics: new Set(ss.map((s) => s.topic.toLowerCase())).size,
      lastActiveISO: ss.reduce((max, s) => (s.created_at > max ? s.created_at : max), ss[0].created_at),
      status: topicStatus(ss),
    };
  }).sort((a, b) => b.score - a.score);
}

export function computeReadiness(
  sessions: StudySessionRow[],
  opts?: { subjects?: string[]; examDateISO?: string | null }
): ReadinessResult {
  const subjectsList = opts?.subjects ?? [];
  const breakdowns = subjectBreakdowns(sessions);

  // Include declared-but-empty subjects at 0 for a fair overall score.
  const scoredNames = new Set(breakdowns.map((b) => b.subject));
  const zeroExtras = subjectsList
    .filter((s) => !scoredNames.has(s))
    .map<SubjectBreakdown>((s) => ({
      subject: s, score: 0, totalMinutes: 0, sessions: 0, avgConfidence: 0,
      accuracy: null, avgPastPaper: null, uniqueTopics: 0,
      lastActiveISO: null, status: "Not Started",
    }));

  const all = [...breakdowns, ...zeroExtras];
  const overall = all.length ? Math.round(all.reduce((a, s) => a + s.score, 0) / all.length) : 0;

  const strongSubjects = all.filter((b) => b.score >= 75).slice(0, 3).map((b) => b.subject);
  const weakSubjects = all.filter((b) => b.score < 50).sort((a, z) => a.score - z.score).slice(0, 3).map((b) => b.subject);

  // Topic-level
  const byTopic = groupBy(sessions, (s) => `${s.subject}::${s.topic}`);
  const topicSummaries = Object.entries(byTopic).map(([k, ss]) => {
    const [subject, topic] = k.split("::");
    return { subject, topic, status: topicStatus(ss) };
  });
  const strongTopics = topicSummaries.filter((t) => t.status === "Mastered" || t.status === "Secure").slice(0, 5);
  const weakTopics = topicSummaries.filter((t) => t.status === "Learning").slice(0, 5);

  // Delta reasons — this-week vs previous week
  const now = Date.now();
  const thisWeek = sessions.filter((s) => daysBetween(now, new Date(s.created_at).getTime()) < 7);
  const lastWeek = sessions.filter((s) => {
    const d = daysBetween(now, new Date(s.created_at).getTime());
    return d >= 7 && d < 14;
  });
  const reasons: string[] = [];

  function accOf(list: StudySessionRow[]) {
    const t = list.reduce((a, s) => a + (s.questions_total || 0), 0);
    const c = list.reduce((a, s) => a + (s.questions_correct || 0), 0);
    return t ? Math.round((c / t) * 100) : null;
  }
  const accNow = accOf(thisWeek), accPrev = accOf(lastWeek);
  if (accNow != null && accPrev != null && accNow !== accPrev) {
    reasons.push(`Practice accuracy ${accNow > accPrev ? "improved" : "dipped"} from ${accPrev}% → ${accNow}%.`);
  }
  const minsNow = thisWeek.reduce((a, s) => a + s.minutes, 0);
  const minsPrev = lastWeek.reduce((a, s) => a + s.minutes, 0);
  if (minsNow > minsPrev + 30) reasons.push(`Revision is up ${minsNow - minsPrev} minutes on last week.`);
  if (minsNow < minsPrev - 30 && minsPrev > 0) reasons.push(`Revision is down ${minsPrev - minsNow} minutes on last week.`);

  const activeDaysNow = new Set(thisWeek.map((s) => s.created_at.slice(0, 10))).size;
  if (activeDaysNow >= 5) reasons.push(`Consistent revision — ${activeDaysNow} active days this week.`);

  const ppNow = thisWeek.filter((s) => s.did_past_paper && s.past_paper_percent != null);
  const ppPrev = lastWeek.filter((s) => s.did_past_paper && s.past_paper_percent != null);
  if (ppNow.length && ppPrev.length) {
    const a = Math.round(ppNow.reduce((x, s) => x + (s.past_paper_percent || 0), 0) / ppNow.length);
    const b = Math.round(ppPrev.reduce((x, s) => x + (s.past_paper_percent || 0), 0) / ppPrev.length);
    if (a !== b) reasons.push(`Past paper scores ${a > b ? "up" : "down"} from ${b}% → ${a}%.`);
  }

  const confNow = thisWeek.length ? thisWeek.reduce((a, s) => a + s.confidence, 0) / thisWeek.length : null;
  const confPrev = lastWeek.length ? lastWeek.reduce((a, s) => a + s.confidence, 0) / lastWeek.length : null;
  if (confNow != null && confPrev != null && Math.abs(confNow - confPrev) >= 0.5) {
    reasons.push(`Confidence ratings ${confNow > confPrev ? "improved" : "dropped"} this week.`);
  }

  const confidenceLabel: ReadinessResult["confidence"] = overall >= 75 ? "High" : overall >= 45 ? "Building" : "Low";

  // Recommendations
  const recs: string[] = [];
  if (weakSubjects[0]) recs.push(`Focus on ${weakSubjects[0]} today — it currently needs the most attention.`);
  const staleSubject = all.find((b) => b.lastActiveISO && daysBetween(now, new Date(b.lastActiveISO).getTime()) >= 7);
  if (staleSubject) recs.push(`You haven't revised ${staleSubject.subject} in ${daysBetween(now, new Date(staleSubject.lastActiveISO!).getTime())} days.`);
  const remindTopic = sessions.find((s) => s.remind_later && daysBetween(now, new Date(s.created_at).getTime()) >= 3);
  if (remindTopic) recs.push(`Revisit ${remindTopic.topic} in ${remindTopic.subject} — you asked to be reminded.`);
  if (opts?.examDateISO) {
    const d = daysBetween(new Date(opts.examDateISO).getTime(), now);
    if (d >= 0 && d <= 14 && overall < 70) recs.push(`Your next exam is in ${d} days — schedule an extra practice session this week.`);
  }
  if (strongSubjects[0]) recs.push(`${strongSubjects[0]} is currently your strongest subject — keep it warm with quick reviews.`);

  return {
    score: overall,
    grade: estimatedGrade(overall),
    confidence: confidenceLabel,
    strongSubjects,
    weakSubjects,
    strongTopics,
    weakTopics,
    reasons: reasons.slice(0, 4),
    perSubject: all,
    recommendations: recs.slice(0, 5),
  };
}
