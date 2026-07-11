import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

export type StudySessionRow = {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  minutes: number;
  confidence: number;
  did_questions: boolean;
  questions_total: number;
  questions_correct: number;
  did_past_paper: boolean;
  past_paper_percent: number | null;
  used_flashcards: boolean;
  remind_later: boolean;
  created_at: string;
};

const LogInput = z.object({
  subject: z.string().min(1).max(80),
  topic: z.string().min(1).max(120),
  minutes: z.number().int().min(1).max(600),
  confidence: z.number().int().min(1).max(5),
  did_questions: z.boolean(),
  questions_total: z.number().int().min(0).max(500).default(0),
  questions_correct: z.number().int().min(0).max(500).default(0),
  did_past_paper: z.boolean(),
  past_paper_percent: z.number().int().min(0).max(100).nullable().optional(),
  used_flashcards: z.boolean(),
  remind_later: z.boolean(),
});

function todayUTC() { return new Date().toISOString().slice(0, 10); }
function yesterdayUTC() { const d = new Date(); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }

export const logStudySession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => LogInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("study_sessions").insert({
      user_id: context.userId,
      subject: data.subject,
      topic: data.topic,
      minutes: data.minutes,
      confidence: data.confidence,
      did_questions: data.did_questions,
      questions_total: data.questions_total ?? 0,
      questions_correct: data.questions_correct ?? 0,
      did_past_paper: data.did_past_paper,
      past_paper_percent: data.past_paper_percent ?? null,
      used_flashcards: data.used_flashcards,
      remind_later: data.remind_later,
    });
    if (error) throw new Error(error.message);

    // Best-effort streak bump (mirrors recordRevisionActivity logic).
    try {
      const today = todayUTC();
      const yesterday = yesterdayUTC();
      const { data: row } = await supabaseAdmin
        .from("profiles")
        .select("current_streak, longest_streak, last_activity_date")
        .eq("id", context.userId)
        .maybeSingle();
      const prevCurrent = row?.current_streak ?? 0;
      const prevLongest = row?.longest_streak ?? 0;
      const last = row?.last_activity_date ?? null;
      if (last !== today) {
        const nextCurrent = last === yesterday ? prevCurrent + 1 : 1;
        const nextLongest = Math.max(prevLongest, nextCurrent);
        await supabaseAdmin.from("profiles").update({
          current_streak: nextCurrent,
          longest_streak: nextLongest,
          last_activity_date: today,
          updated_at: new Date().toISOString(),
        }).eq("id", context.userId);
      }
    } catch { /* streak best-effort */ }

    return { ok: true };
  });

export const listMyStudySessions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("study_sessions")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return (data ?? []) as StudySessionRow[];
  });
