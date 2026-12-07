import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

export type UserExam = {
  id: string;
  subject: string;
  paper_name: string | null;
  exam_board: string | null;
  exam_date: string;
  train_for_exam: boolean;
};

export const listMyExams = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UserExam[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("user_exams")
      .select("id, subject, paper_name, exam_board, exam_date, train_for_exam")
      .eq("user_id", context.userId)
      .order("exam_date", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const addMyExam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      subject: z.string().trim().min(1).max(100),
      paper_name: z.string().trim().max(100).optional(),
      exam_board: z.string().trim().max(50).optional(),
      exam_date: z.string().datetime({ offset: true }).refine(
      (value) => new Date(value).getTime() > Date.now(),
      "Choose a future exam date and time.",
    ),
      train_for_exam: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("user_exams").insert({
      user_id: context.userId,
      subject: data.subject,
      paper_name: data.paper_name || null,
      exam_board: data.exam_board || null,
      exam_date: data.exam_date,
      train_for_exam: data.train_for_exam,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMyExam = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("user_exams").delete().eq("id", data.id).eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
