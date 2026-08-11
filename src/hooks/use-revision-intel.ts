import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useUpcomingExams } from "@/hooks/use-upcoming-exams";
import { useProgressSummary } from "@/hooks/use-progress-summary";
import {
  listMyAttempts, listMyMistakes, listMyAchievements, listTopicCatalogue,
  type AttemptRow, type MistakeRow, type AchievementRow, type TopicCatalogueRow,
} from "@/lib/intel.functions";
import {
  computeTopicMastery, subjectMastery, estimatedGradeFromMastery, masteryDeltaThisWeek,
  hasEnoughEvidence, type TopicMastery, type SubjectMastery,
} from "@/lib/mastery";
import { buildTodayPlan, atlasInsights, type TodayPlan } from "@/lib/recommend";
import { withTimeout } from "@/lib/with-timeout";


/**
 * SINGLE SOURCE OF TRUTH for revision intelligence.
 *
 * Today, Progress, Mistakes, topic drill-downs and Atlas all read mastery,
 * recommendations and insights from here, so the numbers can never disagree.
 * Nothing is fabricated: with no attempts and no sessions everything is empty
 * and `needsDiagnostic` is true.
 */
export type RevisionIntel = {
  attempts: AttemptRow[];
  mistakes: MistakeRow[];
  openMistakes: MistakeRow[];
  achievements: AchievementRow[];
  catalogue: TopicCatalogueRow[];
  topics: TopicMastery[];
  bySubject: SubjectMastery[];
  today: TodayPlan;
  insights: string[];
  overallMastery: number | null;
  masteryDelta: number | null;
  estimatedGrade: string | null;
  strongest: TopicMastery | null;
  weakest: TopicMastery | null;
  totalQuestions: number;
  totalCorrect: number;
  hasEvidence: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  progress: ReturnType<typeof useProgressSummary>;
  topicsForSubject: (subject: string) => string[];
};

export function useRevisionIntel(): RevisionIntel {
  const { user, loading: authLoading } = useAuth();
  const { profile } = useProfile();
  const { nextExam, exams } = useUpcomingExams();
  const progress = useProgressSummary();

  const fetchAttempts = useServerFn(listMyAttempts);
  const fetchMistakes = useServerFn(listMyMistakes);
  const fetchAchievements = useServerFn(listMyAchievements);
  const fetchCatalogue = useServerFn(listTopicCatalogue);

  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRow[]>([]);
  const [achievements, setAchievements] = useState<AchievementRow[]>([]);
  const [catalogue, setCatalogue] = useState<TopicCatalogueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (authLoading) return;

    // Reference data: never block the spinner on it, and never let a stall
    // hold the dashboard hostage.
    void withTimeout(Promise.resolve(fetchCatalogue()), 12_000, "Topic list")
      .then((cat) => setCatalogue((cat ?? []) as TopicCatalogueRow[]))
      .catch(() => { /* a failure just limits topic pickers */ });

    if (!user) {
      setAttempts([]); setMistakes([]); setAchievements([]); setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [a, m, ac] = await withTimeout(
        Promise.all([fetchAttempts(), fetchMistakes(), fetchAchievements()]),
        20_000,
        "Your revision data",
      );
      setAttempts((a ?? []) as AttemptRow[]);
      setMistakes((m ?? []) as MistakeRow[]);
      setAchievements((ac ?? []) as AchievementRow[]);
      setError(null);
    } catch (e) {
      setAttempts([]); setMistakes([]); setAchievements([]);
      setError((e as Error).message || "Could not load your revision data");
    } finally {
      setLoading(false);
    }
  }, [authLoading, user?.id, fetchAttempts, fetchMistakes, fetchAchievements, fetchCatalogue]);


  useEffect(() => { void load(); }, [load]);

  const subjects = profile?.subjects ?? [];
  const subjectsKey = subjects.join("|");

  const topics = useMemo(
    () => computeTopicMastery(attempts, progress.sessions),
    [attempts, progress.sessions],
  );

  const bySubject = useMemo(() => subjectMastery(topics, subjects), [topics, subjectsKey]);

  const today = useMemo(
    () => buildTodayPlan({ topics, mistakes, subjects, nextExam, exams }),
    [topics, mistakes, subjectsKey, nextExam?.id, exams],
  );

  const insights = useMemo(
    () => atlasInsights({
      topics, mistakes, subjects, nextExam, exams,
      weekMinutes: progress.weekMinutes, streak: progress.streak.current,
    }),
    [topics, mistakes, subjectsKey, nextExam?.id, progress.weekMinutes, progress.streak.current],
  );

  const scored = topics.filter((t) => t.hasEvidence);
  const totalQuestions = attempts.length;
  const totalCorrect = attempts.filter((a) => a.correct).length;
  const totalMinutes = progress.totalMinutes;
  const hasEvidence = scored.length > 0 && hasEnoughEvidence(totalQuestions, totalMinutes);

  const overallMastery = scored.length
    ? Math.round(scored.reduce((n, t) => n + t.mastery, 0) / scored.length)
    : null;

  const topicsForSubject = useCallback((subject: string) => {
    const s = subject.trim().toLowerCase();
    const fromCatalogue = catalogue.filter((c) => c.subject.toLowerCase() === s).map((c) => c.topic);
    const fromHistory = topics.filter((t) => t.subject.toLowerCase() === s).map((t) => t.topic);
    return [...new Set([...fromCatalogue, ...fromHistory])];
  }, [catalogue, topics]);

  return {
    attempts,
    mistakes,
    openMistakes: mistakes.filter((m) => !m.resolved_at),
    achievements,
    catalogue,
    topics,
    bySubject,
    today,
    insights,
    overallMastery: hasEvidence ? overallMastery : null,
    masteryDelta: masteryDeltaThisWeek(attempts),
    estimatedGrade: hasEvidence && overallMastery != null ? estimatedGradeFromMastery(overallMastery) : null,
    strongest: scored.length ? scored.reduce((m, t) => (t.mastery > m.mastery ? t : m)) : null,
    weakest: scored.length ? scored.reduce((m, t) => (t.mastery < m.mastery ? t : m)) : null,
    totalQuestions,
    totalCorrect,
    hasEvidence,
    loading: loading || authLoading || progress.loading,
    error: error ?? progress.error,
    refresh: async () => { await Promise.all([load(), progress.refresh()]); },
    progress,
    topicsForSubject,
  };
}
