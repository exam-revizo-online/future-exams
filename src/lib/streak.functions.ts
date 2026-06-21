import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

const ActivityKind = z.enum([
  "flashcards",
  "quiz",
  "past_paper_view",
  "past_paper_download",
  "predicted_paper",
  "task_revised",
]);

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}
function yesterdayUTC(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export const getMyStreak = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("current_streak, longest_streak, last_activity_date")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);

    // If last activity is older than yesterday, the displayed current streak is broken.
    let current = data?.current_streak ?? 0;
    const last = data?.last_activity_date ?? null;
    if (last && last !== todayUTC() && last !== yesterdayUTC()) {
      current = 0;
    }
    return {
      current,
      longest: data?.longest_streak ?? 0,
      lastActivityDate: last,
    };
  });

export const recordRevisionActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ kind: ActivityKind }).parse(input))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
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

    let nextCurrent = prevCurrent;
    let milestone = false;
    if (last === today) {
      // Already counted today.
      return {
        current: prevCurrent,
        longest: prevLongest,
        milestone: false,
        unchanged: true,
      };
    } else if (last === yesterday) {
      nextCurrent = prevCurrent + 1;
    } else {
      nextCurrent = 1;
    }
    const nextLongest = Math.max(prevLongest, nextCurrent);
    if ([7, 30, 100, 365].includes(nextCurrent)) milestone = true;

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({
        current_streak: nextCurrent,
        longest_streak: nextLongest,
        last_activity_date: today,
        updated_at: new Date().toISOString(),
      })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);

    return { current: nextCurrent, longest: nextLongest, milestone, unchanged: false };
  });
