import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getResultsDayExams } from "@/lib/season-countdown";
import type { Exam } from "@/lib/exam-data";

/**
 * SINGLE SOURCE OF TRUTH for upcoming exams.
 *
 * Every surface (dashboard countdown, navbar chip, Exam Progress page,
 * timetable) must read exams through this hook. It reads the real
 * `exam_timetables` table only, and deliberately has NO static fallback:
 * seeding a hard-coded exam when the table has no future rows is what made
 * the dashboard count down to a paper the Exam Progress page said didn't
 * exist.
 */
export type UpcomingExamsState = {
  exams: Exam[];
  nextExam: Exam | null;
  loading: boolean;
  error: string | null;
  /** True when the timetable has no future papers and we're showing results days. */
  isResultsFallback: boolean;
};

function mapRow(row: Record<string, any>): Exam {
  return {
    id: row.id,
    board: row.exam_board,
    qualification: row.qualification,
    subject: row.subject,
    paperName: row.paper_name,
    paperCode: row.paper_code,
    date: row.exam_date,
    durationMins: row.duration_mins,
    source: row.source_url ?? "",
    lastUpdated: row.last_updated,
    status: row.status,
  };
}

export function useUpcomingExams(): UpcomingExamsState {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Safety net: never leave a spinner up forever if the request never settles.
    const timeout = setTimeout(() => {
      if (!cancelled) { setLoading(false); setError("Timed out loading exam timetable"); }
    }, 12_000);

    (async () => {
      const { data, error: err } = await supabase
        .from("exam_timetables")
        .select("*")
        .eq("archived", false)
        .gte("exam_date", new Date().toISOString())
        .order("exam_date", { ascending: true });
      if (cancelled) return;
      if (err) setError(err.message);
      setExams((data ?? []).map(mapRow));
      setLoading(false);
    })().catch((e) => {
      if (cancelled) return;
      setError((e as Error).message);
      setExams([]);
      setLoading(false);
    });

    return () => { cancelled = true; clearTimeout(timeout); };
  }, []);

  // No future papers in the timetable (series finished): fall back to the next
  // UK results days so "upcoming" is never stale, empty, or a passed exam.
  const resolved = useMemo(() => {
    if (loading || exams.length > 0) return { list: exams, fallback: false };
    return { list: getResultsDayExams(), fallback: true };
  }, [exams, loading]);

  return {
    exams: resolved.list,
    nextExam: resolved.list[0] ?? null,
    loading,
    error,
    isResultsFallback: resolved.fallback,
  };
}
