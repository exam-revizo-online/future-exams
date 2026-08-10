/**
 * TOPIC MASTERY ENGINE (pure, no I/O).
 *
 * Turns real question attempts + logged study sessions into per-topic mastery.
 * Hard rule: if the evidence is thin we return `hasEvidence: false` and NO
 * percentage. Nothing in here invents a number.
 */
import type { StudySessionRow } from "@/lib/study-log.functions";
import type { AttemptRow } from "@/lib/intel.functions";

export type MasteryBand = "strong" | "developing" | "weak" | "critical" | "unknown";

export type TopicMastery = {
  subject: string;
  topic: string;
  /** 0-100, only meaningful when hasEvidence is true. */
  mastery: number;
  band: MasteryBand;
  hasEvidence: boolean;
  attempted: number;
  correct: number;
  /** Accuracy over the most recent 10 attempts, 0-1, null when untested. */
  recentAccuracy: number | null;
  accuracy: number | null;
  minutes: number;
  avgConfidence: number | null;
  lastPractisedISO: string | null;
  daysSincePractised: number | null;
  /** Plain-English explanation of why the score is what it is. */
  whyLines: string[];
};

/** Minimum evidence before we are willing to show a mastery % or a grade. */
export const MIN_ATTEMPTS_FOR_MASTERY = 6;
export const MIN_MINUTES_FOR_MASTERY = 20;

export function hasEnoughEvidence(attempts: number, minutes: number): boolean {
  return attempts >= MIN_ATTEMPTS_FOR_MASTERY || minutes >= MIN_MINUTES_FOR_MASTERY;
}

const DAY = 86_400_000;

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY));
}

function clamp01(n: number) { return Math.max(0, Math.min(1, n)); }

function bandFor(mastery: number): MasteryBand {
  if (mastery >= 80) return "strong";
  if (mastery >= 60) return "developing";
  if (mastery >= 40) return "weak";
  return "critical";
}

export function bandLabel(band: MasteryBand): string {
  return band === "strong" ? "Strong"
    : band === "developing" ? "Developing"
    : band === "weak" ? "Weak"
    : band === "critical" ? "Critical"
    : "Not enough data";
}

export function bandDot(band: MasteryBand): string {
  return band === "strong" ? "🟢" : band === "developing" ? "🟡" : band === "weak" ? "🟠" : band === "critical" ? "🔴" : "⚪";
}

function key(subject: string, topic: string) {
  return `${subject.trim().toLowerCase()}::${topic.trim().toLowerCase()}`;
}

/**
 * Recency-weighted attempt accuracy: an attempt from today counts fully, one
 * from 30+ days ago counts about a third.
 */
function weightedAccuracy(attempts: AttemptRow[]): number | null {
  if (!attempts.length) return null;
  let num = 0, den = 0;
  for (const a of attempts) {
    const age = (Date.now() - new Date(a.created_at).getTime()) / DAY;
    const w = 1 / (1 + age / 20);
    const total = a.marks_total > 0 ? a.marks_total : 1;
    const awarded = a.marks_total > 0 ? a.marks_awarded : (a.correct ? 1 : 0);
    num += w * clamp01(awarded / total);
    den += w;
  }
  return den > 0 ? num / den : null;
}

export function computeTopicMastery(
  attempts: AttemptRow[],
  sessions: StudySessionRow[],
): TopicMastery[] {
  const buckets = new Map<string, { subject: string; topic: string; attempts: AttemptRow[]; sessions: StudySessionRow[] }>();

  const ensure = (subject: string, topic: string) => {
    const k = key(subject, topic);
    let b = buckets.get(k);
    if (!b) { b = { subject, topic, attempts: [], sessions: [] }; buckets.set(k, b); }
    return b;
  };

  for (const a of attempts) ensure(a.subject, a.topic).attempts.push(a);
  for (const s of sessions) ensure(s.subject, s.topic).sessions.push(s);

  const out: TopicMastery[] = [];

  for (const b of buckets.values()) {
    const attempted = b.attempts.length;
    const correct = b.attempts.filter((a) => a.correct).length;
    const minutes = b.sessions.reduce((n, s) => n + s.minutes, 0);
    const accuracy = attempted ? correct / attempted : null;

    const recent = [...b.attempts]
      .sort((x, y) => (x.created_at < y.created_at ? 1 : -1))
      .slice(0, 10);
    const recentAccuracy = recent.length ? recent.filter((a) => a.correct).length / recent.length : null;

    const avgConfidence = b.sessions.length
      ? b.sessions.reduce((n, s) => n + s.confidence, 0) / b.sessions.length
      : null;

    const paperScores = b.sessions.filter((s) => s.did_past_paper && s.past_paper_percent != null);
    const paperAvg = paperScores.length
      ? paperScores.reduce((n, s) => n + (s.past_paper_percent ?? 0), 0) / paperScores.length / 100
      : null;

    const lastAttempt = b.attempts.reduce<string | null>((m, a) => (!m || a.created_at > m ? a.created_at : m), null);
    const lastSession = b.sessions.reduce<string | null>((m, s) => (!m || s.created_at > m ? s.created_at : m), null);
    const lastPractisedISO = [lastAttempt, lastSession].filter(Boolean).sort().pop() ?? null;
    const stale = daysSince(lastPractisedISO);

    const evidence = hasEnoughEvidence(attempted, minutes);

    // Score: performance leads, confidence and papers adjust, staleness decays.
    const perf = weightedAccuracy(b.attempts);
    const parts: Array<[number, number]> = []; // [value 0-1, weight]
    if (perf != null) parts.push([perf, 0.6]);
    if (paperAvg != null) parts.push([paperAvg, 0.2]);
    if (avgConfidence != null) parts.push([clamp01((avgConfidence - 1) / 4), perf != null ? 0.2 : 0.5]);
    const totalW = parts.reduce((n, [, w]) => n + w, 0);
    let raw = totalW ? parts.reduce((n, [v, w]) => n + v * w, 0) / totalW : 0;

    // Decay for topics left untouched, capped so it can never zero out real work.
    if (stale != null && stale > 21) raw *= Math.max(0.75, 1 - (stale - 21) / 120);

    const mastery = Math.round(clamp01(raw) * 100);

    const whyLines: string[] = [];
    if (attempted) whyLines.push(`${correct}/${attempted} practice questions correct.`);
    if (recentAccuracy != null && attempted > recent.length) {
      whyLines.push(`Recent form: ${Math.round(recentAccuracy * 100)}% over your last ${recent.length} questions.`);
    }
    if (paperAvg != null) whyLines.push(`Past paper average ${Math.round(paperAvg * 100)}%.`);
    if (avgConfidence != null) whyLines.push(`You rated your confidence ${avgConfidence.toFixed(1)}/5 here.`);
    if (minutes) whyLines.push(`${minutes} minutes logged on this topic.`);
    if (stale != null && stale >= 7) whyLines.push(`Last practised ${stale} day${stale === 1 ? "" : "s"} ago, so the score has decayed.`);
    if (!evidence) whyLines.push("Not enough practice data yet for a reliable score.");

    out.push({
      subject: b.subject,
      topic: b.topic,
      mastery: evidence ? mastery : 0,
      band: evidence ? bandFor(mastery) : "unknown",
      hasEvidence: evidence,
      attempted,
      correct,
      recentAccuracy,
      accuracy,
      minutes,
      avgConfidence,
      lastPractisedISO,
      daysSincePractised: stale,
      whyLines,
    });
  }

  return out.sort((a, z) => {
    if (a.hasEvidence !== z.hasEvidence) return a.hasEvidence ? -1 : 1;
    return a.mastery - z.mastery;
  });
}

export type SubjectMastery = {
  subject: string;
  mastery: number;
  hasEvidence: boolean;
  topics: TopicMastery[];
  strongest: TopicMastery | null;
  weakest: TopicMastery | null;
  attempted: number;
  minutes: number;
};

export function subjectMastery(topics: TopicMastery[], declaredSubjects: string[] = []): SubjectMastery[] {
  const bySubject = new Map<string, TopicMastery[]>();
  for (const t of topics) {
    const list = bySubject.get(t.subject) ?? [];
    list.push(t);
    bySubject.set(t.subject, list);
  }
  for (const s of declaredSubjects) if (!bySubject.has(s)) bySubject.set(s, []);

  return [...bySubject.entries()].map(([subject, list]) => {
    const scored = list.filter((t) => t.hasEvidence);
    const attempted = list.reduce((n, t) => n + t.attempted, 0);
    const minutes = list.reduce((n, t) => n + t.minutes, 0);
    return {
      subject,
      mastery: scored.length ? Math.round(scored.reduce((n, t) => n + t.mastery, 0) / scored.length) : 0,
      hasEvidence: scored.length > 0 && hasEnoughEvidence(attempted, minutes),
      topics: list,
      strongest: scored.length ? scored.reduce((m, t) => (t.mastery > m.mastery ? t : m)) : null,
      weakest: scored.length ? scored.reduce((m, t) => (t.mastery < m.mastery ? t : m)) : null,
      attempted,
      minutes,
    };
  }).sort((a, z) => z.mastery - a.mastery);
}

/** GCSE-style estimated grade from mastery. Only call when hasEvidence. */
export function estimatedGradeFromMastery(mastery: number): string {
  if (mastery >= 92) return "9";
  if (mastery >= 84) return "8";
  if (mastery >= 74) return "7";
  if (mastery >= 63) return "6";
  if (mastery >= 52) return "5";
  if (mastery >= 40) return "4";
  if (mastery >= 28) return "3";
  return "2";
}

/** Mastery change over the last 7 days, or null without before/after evidence. */
export function masteryDeltaThisWeek(attempts: AttemptRow[]): number | null {
  const cutoff = Date.now() - 7 * DAY;
  const before = attempts.filter((a) => new Date(a.created_at).getTime() < cutoff);
  const during = attempts.filter((a) => new Date(a.created_at).getTime() >= cutoff);
  if (before.length < 5 || during.length < 5) return null;
  const accOf = (list: AttemptRow[]) => list.filter((a) => a.correct).length / list.length;
  return Math.round((accOf(during) - accOf(before)) * 100);
}
