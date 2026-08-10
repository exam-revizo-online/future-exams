import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

/**
 * Data layer for the Revizo revision-intelligence loop.
 * Everything here reads real rows for the signed-in student only.
 */

export type AttemptRow = {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  concept: string | null;
  question_text: string;
  question_hash: string;
  chosen: string | null;
  correct: boolean;
  marks_awarded: number;
  marks_total: number;
  session_id: string | null;
  created_at: string;
};

export type MistakeRow = {
  id: string;
  subject: string;
  topic: string;
  concept: string;
  misses: number;
  review_count: number;
  last_missed_at: string;
  last_reviewed_at: string | null;
  resolved_at: string | null;
};

export type AchievementRow = {
  id: string;
  key: string;
  meta: Record<string, string | number | boolean | null>;
  earned_at: string;
};

export type TopicCatalogueRow = {
  qualification: string;
  subject: string;
  topic: string;
  sort_order: number;
};

/** Public reference data: the curated topic list per subject. */
export const listTopicCatalogue = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("topic_catalogue")
    .select("qualification, subject, topic, sort_order")
    .order("subject", { ascending: true })
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as TopicCatalogueRow[];
});

export const listMyAttempts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("question_attempts")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return (data ?? []) as AttemptRow[];
  });

export const listMyMistakes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("mistakes")
      .select("id, subject, topic, concept, misses, review_count, last_missed_at, last_reviewed_at, resolved_at")
      .eq("user_id", context.userId)
      .order("last_missed_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (data ?? []) as MistakeRow[];
  });

export const listMyAchievements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("achievements")
      .select("id, key, meta, earned_at")
      .eq("user_id", context.userId)
      .order("earned_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as AchievementRow[];
  });

export const markMistakeReviewed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), resolve: z.boolean().default(false) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("mistakes")
      .select("review_count")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!row) throw new Error("Mistake not found");
    const { error } = await supabaseAdmin
      .from("mistakes")
      .update({
        review_count: (row.review_count ?? 0) + 1,
        last_reviewed_at: new Date().toISOString(),
        ...(data.resolve ? { resolved_at: new Date().toISOString() } : {}),
      })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
