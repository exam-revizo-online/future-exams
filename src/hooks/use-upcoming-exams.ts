import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { listMyExams } from "@/lib/user-exams.functions";
import type { Exam } from "@/lib/exam-data";

export interface UpcomingExam extends Exam {
  source: "personal" | "general";
  tier: string | null;
  notes: string | null;
  trainForExam: boolean;
}

export function useUpcomingExams() {
  const { user, loading: authLoading } = useAuth();
  const { profile } = useProfile();
  const [general, setGeneral] = useState<UpcomingExam[]>([]);
  const [personal, setPersonal] = useState<UpcomingExam[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshPersonal = useCallback(async () => {
    if (!user) {
      setPersonal([]);
      return;
    }
    try {
      const rows = await listMyExams();
      setPersonal(rows.map((row) => ({
        id: `personal-${row.id}`,
        subject: row.subject,
        board: row.exam_board ?? profile?.exam_board ?? "Not specified",
        qualification: profile?.qualification ?? "My exam",
        paperName: row.paper_name ?? "Scheduled exam",
        paperCode: "Personal",
        date: row.exam_date,
        durationMins: 0,
        lastUpdated: new Date().toISOString(),
        status: "live",
        tier: row.paper_name,
        notes: null,
        source: "personal" as const,
        trainForExam: row.train_for_exam,
      })));
    } catch {
      setPersonal([]);
    }
  }, [profile?.exam_board, profile?.qualification, user]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const loadGeneral = async () => {
      const { data } = await supabase
        .from("exam_timetables")
        .select("id, subject, exam_board, qualification, paper_name, paper_code, exam_date, duration_mins, source_url, last_updated, status")
        .gt("exam_date", new Date().toISOString())
        .eq("archived", false)
        .order("exam_date", { ascending: true })
        .limit(12);
      if (cancelled) return;
      setGeneral((data ?? []).map((row) => ({
        id: row.id,
        subject: row.subject,
        board: row.exam_board,
        qualification: row.qualification,
        paperName: row.paper_name,
        paperCode: row.paper_code,
        date: row.exam_date,
        durationMins: row.duration_mins,
        lastUpdated: row.last_updated,
        status: row.status,
        tier: null,
        notes: row.source_url,
        source: "general" as const,
        trainForExam: false,
      })));
    };

    void Promise.all([loadGeneral(), refreshPersonal()]).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [authLoading, refreshPersonal]);

  useEffect(() => {
    const refresh = () => { void refreshPersonal(); };
    window.addEventListener("revizo:exams-changed", refresh);
    return () => window.removeEventListener("revizo:exams-changed", refresh);
  }, [refreshPersonal]);

  const exams = useMemo(
    () => [...personal, ...general]
      .filter((exam) => Number.isFinite(new Date(exam.date).getTime()) && new Date(exam.date).getTime() > Date.now())
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [general, personal],
  );

  return { exams, nextExam: exams[0], loading };
}
