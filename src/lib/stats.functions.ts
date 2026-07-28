import { createServerFn } from "@tanstack/react-start";

export type LiveStatsPayload = {
  sessions: number;
  questions: number;
  students: number;
  papers: number;
};

/**
 * Real, aggregate-only product counts for the homepage stats band.
 * No PII is returned — counts only.
 */
export const getLiveStats = createServerFn({ method: "GET" }).handler(async (): Promise<LiveStatsPayload> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const [sessionsRes, studentsRes, papersRes, questionsRes] = await Promise.all([
    supabaseAdmin.from("study_sessions").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("purchases").select("id", { count: "exact", head: true }).eq("status", "paid"),
    supabaseAdmin.from("study_sessions").select("questions_total"),
  ]);

  const questions = (questionsRes.data ?? []).reduce(
    (sum, row) => sum + (row.questions_total ?? 0),
    0,
  );

  return {
    sessions: sessionsRes.count ?? 0,
    students: studentsRes.count ?? 0,
    papers: papersRes.count ?? 0,
    questions,
  };
});
