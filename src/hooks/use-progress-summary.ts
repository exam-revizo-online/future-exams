import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useUpcomingExams } from "@/hooks/use-upcoming-exams";
import { getMyStreak } from "@/lib/streak.functions";
import { listMyStudySessions, type StudySessionRow } from "@/lib/study-log.functions";
import { computeReadiness, subjectBreakdowns, type ReadinessResult, type SubjectBreakdown } from "@/lib/readiness";
import { withTimeout } from "@/lib/with-timeout";


/**
 * SINGLE SOURCE OF TRUTH for progress stats.
 *
 * The Dashboard, Revision Tracker and Exam Progress pages all read streaks,
 * readiness and subject breakdowns from here so they can never disagree.
 * `hasData` is the one condition every surface uses to decide between the
 * real numbers and an honest empty state, and nothing here invents a value:
 * with no logged sessions everything is 0.
 */
export type ProgressSummary = {
  sessions: StudySessionRow[];
  sessionCount: number;
  streak: { current: number; longest: number; lastActivityDate: string | null };
  readiness: ReadinessResult;
  breakdowns: SubjectBreakdown[];
  breakdownBySubject: Map<string, SubjectBreakdown>;
  weekMinutes: number;
  totalMinutes: number;
  /** True only when the account has real logged revision to report on. */
  hasData: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const EMPTY_STREAK = { current: 0, longest: 0, lastActivityDate: null as string | null };

export function useProgressSummary(): ProgressSummary {
  const { user, loading: authLoading } = useAuth();
  const { profile } = useProfile();
  const { nextExam, loading: examLoading } = useUpcomingExams();
  const fetchSessions = useServerFn(listMyStudySessions);
  const fetchStreak = useServerFn(getMyStreak);

  const [sessions, setSessions] = useState<StudySessionRow[]>([]);
  const [streak, setStreak] = useState(EMPTY_STREAK);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      // Signed out: zeroes, never fabricated local progress.
      setSessions([]); setStreak(EMPTY_STREAK); setError(null); setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ss, st] = await withTimeout(
        Promise.all([fetchSessions(), fetchStreak()]),
        20_000,
        "Your progress",
      );

      setSessions((ss ?? []) as StudySessionRow[]);
      setStreak({
        current: st?.current ?? 0,
        longest: st?.longest ?? 0,
        lastActivityDate: st?.lastActivityDate ?? null,
      });
      setError(null);
    } catch (e) {
      // Failure must read as "we couldn't load", not as zero progress dressed
      // up as real data. Callers show the error, and loading always ends.
      setSessions([]); setStreak(EMPTY_STREAK);
      setError((e as Error).message || "Could not load your progress");
    } finally {
      setLoading(false);
    }
  }, [authLoading, user?.id, fetchSessions, fetchStreak]);

  useEffect(() => { void load(); }, [load]);

  const subjects = profile?.subjects ?? [];

  const readiness = useMemo(
    () => computeReadiness(sessions, {
      subjects,
      examDateISO: examLoading ? null : (nextExam?.date ?? null),
    }),
    [sessions, subjects.join("|"), nextExam?.date, examLoading],
  );

  const breakdowns = useMemo(() => subjectBreakdowns(sessions), [sessions]);
  const breakdownBySubject = useMemo(
    () => new Map(breakdowns.map((b) => [b.subject, b])),
    [breakdowns],
  );

  const weekMinutes = useMemo(() => {
    const cutoff = Date.now() - 7 * 86_400_000;
    return sessions
      .filter((s) => new Date(s.created_at).getTime() >= cutoff)
      .reduce((a, s) => a + s.minutes, 0);
  }, [sessions]);

  const totalMinutes = useMemo(() => sessions.reduce((a, s) => a + s.minutes, 0), [sessions]);

  return {
    sessions,
    sessionCount: sessions.length,
    streak,
    readiness,
    breakdowns,
    breakdownBySubject,
    weekMinutes,
    totalMinutes,
    hasData: sessions.length > 0,
    loading: loading || authLoading,
    error,
    refresh: load,
  };
}
