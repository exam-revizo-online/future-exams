/**
 * Server-only scheduled email dispatcher.
 *
 * Called by pg_cron via /api/public/cron/send-scheduled-emails.
 * Picks a small batch of eligible users per kind, rotates the variant,
 * sends through `sendAppEmail`, and updates `email_preferences` state.
 *
 * Safe by design: errors are caught per user, one bad send never breaks
 * the whole batch. Frequency caps are enforced in SQL.
 */

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendAppEmail } from "./sender.server";
import { getClerkUserIdentity } from "@/integrations/clerk/server-auth.server";
import { STREAK_VARIANT_COUNT } from "@/lib/email-templates/streak-reminder";
import { DAILY_VARIANT_COUNT } from "@/lib/email-templates/daily-revision";
import { PREDICTED_VARIANT_COUNT } from "@/lib/email-templates/predicted-paper-promo";
import { BUNDLE_VARIANT_COUNT } from "@/lib/email-templates/bundle-promo";

const STREAK_COOLDOWN_HOURS = 22;       // ~1/day
const DAILY_COOLDOWN_HOURS = 22;        // ~1/day
const PREDICTED_COOLDOWN_DAYS = 7;
const BUNDLE_COOLDOWN_DAYS = 7;
const BATCH_PER_KIND = 25;

interface PrefRow {
  user_id: string;
  app_emails_enabled: boolean;
  marketing_opt_in: boolean;
  streak_reminders: boolean;
  daily_revision_reminders: boolean;
  predicted_paper_promos: boolean;
  bundle_promos: boolean;
  last_streak_variant: number;
  last_daily_variant: number;
  last_predicted_variant: number;
  last_bundle_variant: number;
  last_streak_sent_at: string | null;
  last_daily_sent_at: string | null;
  last_predicted_promo_sent_at: string | null;
  last_bundle_promo_sent_at: string | null;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
  subjects: string[] | null;
  exam_board: string | null;
}

function pickNext(prev: number, total: number): number {
  if (total <= 1) return 0;
  let next = Math.floor(Math.random() * total);
  if (next === prev) next = (next + 1) % total;
  return next;
}

function firstName(displayName: string | null | undefined): string | undefined {
  if (!displayName) return undefined;
  return displayName.trim().split(/\s+/)[0] || undefined;
}

async function emailForUser(userId: string): Promise<string | null> {
  // We don't store user emails in profiles, so fetch from auth.users via service role.
  // Clerk projects sync the email into auth.users metadata when using the Clerk-Supabase bridge.
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error || !data?.user?.email) return null;
  return data.user.email;
}

interface Candidate {
  pref: PrefRow;
  profile: ProfileRow;
  email: string;
}

async function loadCandidates(filter: (q: any) => any): Promise<Candidate[]> {
  const { data, error } = await filter(
    supabaseAdmin
      .from("email_preferences")
      .select(
        "user_id, app_emails_enabled, marketing_opt_in, streak_reminders, daily_revision_reminders, predicted_paper_promos, bundle_promos, last_streak_variant, last_daily_variant, last_predicted_variant, last_bundle_variant, last_streak_sent_at, last_daily_sent_at, last_predicted_promo_sent_at, last_bundle_promo_sent_at"
      )
      .eq("app_emails_enabled", true)
      .limit(BATCH_PER_KIND)
  );
  if (error || !data?.length) return [];

  const userIds = data.map((r: PrefRow) => r.user_id);
  const { data: profs } = await supabaseAdmin
    .from("profiles")
    .select("id, display_name, subjects, exam_board")
    .in("id", userIds);
  const profileMap = new Map<string, ProfileRow>((profs ?? []).map((p: ProfileRow) => [p.id, p]));

  const results: Candidate[] = [];
  for (const pref of data as PrefRow[]) {
    const profile = profileMap.get(pref.user_id);
    if (!profile) continue;
    const email = await emailForUser(pref.user_id);
    if (!email) continue;
    results.push({ pref, profile, email });
  }
  return results;
}

export interface CronStats {
  streak: number;
  daily: number;
  predicted: number;
  bundle: number;
  errors: number;
}

export async function runScheduledEmails(): Promise<CronStats> {
  const stats: CronStats = { streak: 0, daily: 0, predicted: 0, bundle: 0, errors: 0 };
  const now = new Date();
  const streakCutoff = new Date(now.getTime() - STREAK_COOLDOWN_HOURS * 3600 * 1000).toISOString();
  const dailyCutoff = new Date(now.getTime() - DAILY_COOLDOWN_HOURS * 3600 * 1000).toISOString();
  const predictedCutoff = new Date(now.getTime() - PREDICTED_COOLDOWN_DAYS * 86400 * 1000).toISOString();
  const bundleCutoff = new Date(now.getTime() - BUNDLE_COOLDOWN_DAYS * 86400 * 1000).toISOString();

  // --- Streak reminders ---
  try {
    const cands = await loadCandidates((q) =>
      q.eq("streak_reminders", true).or(`last_streak_sent_at.is.null,last_streak_sent_at.lt.${streakCutoff}`)
    );
    for (const c of cands) {
      const variant = pickNext(c.pref.last_streak_variant ?? -1, STREAK_VARIANT_COUNT);
      const r = await sendAppEmail({
        templateName: "streak_reminder",
        recipientEmail: c.email,
        templateData: {
          firstName: firstName(c.profile.display_name),
          variant,
          subject: c.profile.subjects?.[0],
        },
      });
      if (r.ok) {
        stats.streak++;
        await supabaseAdmin
          .from("email_preferences")
          .update({ last_streak_variant: variant, last_streak_sent_at: now.toISOString() })
          .eq("user_id", c.pref.user_id);
      } else stats.errors++;
    }
  } catch (e) {
    console.error("[cron] streak failed", e);
    stats.errors++;
  }

  // --- Daily revision ---
  try {
    const cands = await loadCandidates((q) =>
      q
        .eq("daily_revision_reminders", true)
        .or(`last_daily_sent_at.is.null,last_daily_sent_at.lt.${dailyCutoff}`)
    );
    for (const c of cands) {
      // Don't double up on same day as a streak email
      if (c.pref.last_streak_sent_at && Date.parse(c.pref.last_streak_sent_at) > now.getTime() - 22 * 3600 * 1000) continue;
      const variant = pickNext(c.pref.last_daily_variant ?? -1, DAILY_VARIANT_COUNT);
      const r = await sendAppEmail({
        templateName: "daily_revision",
        recipientEmail: c.email,
        templateData: { firstName: firstName(c.profile.display_name), variant },
      });
      if (r.ok) {
        stats.daily++;
        await supabaseAdmin
          .from("email_preferences")
          .update({ last_daily_variant: variant, last_daily_sent_at: now.toISOString() })
          .eq("user_id", c.pref.user_id);
      } else stats.errors++;
    }
  } catch (e) {
    console.error("[cron] daily failed", e);
    stats.errors++;
  }

  // --- Predicted paper promos (marketing) ---
  try {
    const cands = await loadCandidates((q) =>
      q
        .eq("marketing_opt_in", true)
        .eq("predicted_paper_promos", true)
        .or(`last_predicted_promo_sent_at.is.null,last_predicted_promo_sent_at.lt.${predictedCutoff}`)
    );
    for (const c of cands) {
      const variant = pickNext(c.pref.last_predicted_variant ?? -1, PREDICTED_VARIANT_COUNT);
      const r = await sendAppEmail({
        templateName: "predicted_paper_promo",
        recipientEmail: c.email,
        marketing: true,
        templateData: {
          firstName: firstName(c.profile.display_name),
          variant,
          subject: c.profile.subjects?.[0],
        },
      });
      if (r.ok) {
        stats.predicted++;
        await supabaseAdmin
          .from("email_preferences")
          .update({ last_predicted_variant: variant, last_predicted_promo_sent_at: now.toISOString() })
          .eq("user_id", c.pref.user_id);
      } else stats.errors++;
    }
  } catch (e) {
    console.error("[cron] predicted failed", e);
    stats.errors++;
  }

  // --- Bundle promos (marketing) ---
  try {
    const cands = await loadCandidates((q) =>
      q
        .eq("marketing_opt_in", true)
        .eq("bundle_promos", true)
        .or(`last_bundle_promo_sent_at.is.null,last_bundle_promo_sent_at.lt.${bundleCutoff}`)
    );
    for (const c of cands) {
      // Don't fire within 3 days of a predicted promo
      if (
        c.pref.last_predicted_promo_sent_at &&
        Date.parse(c.pref.last_predicted_promo_sent_at) > now.getTime() - 3 * 86400 * 1000
      )
        continue;
      const variant = pickNext(c.pref.last_bundle_variant ?? -1, BUNDLE_VARIANT_COUNT);
      const r = await sendAppEmail({
        templateName: "bundle_promo",
        recipientEmail: c.email,
        marketing: true,
        templateData: {
          firstName: firstName(c.profile.display_name),
          variant,
          subject: c.profile.subjects?.[0],
        },
      });
      if (r.ok) {
        stats.bundle++;
        await supabaseAdmin
          .from("email_preferences")
          .update({ last_bundle_variant: variant, last_bundle_promo_sent_at: now.toISOString() })
          .eq("user_id", c.pref.user_id);
      } else stats.errors++;
    }
  } catch (e) {
    console.error("[cron] bundle failed", e);
    stats.errors++;
  }

  return stats;
}

import { createHash } from "crypto";

function hashEmail(email: string): string {
  return createHash("sha256").update(email.toLowerCase().trim()).digest("hex");
}

/**
 * Hard-delete accounts whose 30-day soft-delete window has elapsed.
 * Sends the final "permanently deleted" email BEFORE hard-deleting the auth
 * user (so we still have an email address to send to), then blocks reuse and
 * deletes the auth user.
 *
 * Safe by design: per-user errors are logged, never thrown.
 */
export async function processPermanentDeletions(): Promise<{ deleted: number; errors: number }> {
  const stats = { deleted: 0, errors: 0 };
  const cutoff = new Date(Date.now() - 30 * 86400 * 1000).toISOString();

  const { data: due, error } = await supabaseAdmin
    .from("profiles")
    .select("id, display_name, username")
    .lte("deletion_scheduled_at", cutoff)
    .limit(50);
  if (error) {
    console.error("[permanent-deletion] query failed", error.message);
    return { deleted: 0, errors: 1 };
  }
  if (!due?.length) return stats;

  for (const row of due) {
    try {
      const userId = row.id as string;

      // Skip if already processed (cron may overlap)
      const { data: pref } = await supabaseAdmin
        .from("email_preferences")
        .select("permanent_deletion_email_sent_at")
        .eq("user_id", userId)
        .maybeSingle();
      if (pref?.permanent_deletion_email_sent_at) continue;

      const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId);
      const email = authUser?.user?.email ?? null;
      const firstName = (row as { display_name: string | null }).display_name
        ?.trim()
        .split(/\s+/)[0];

      // 1. Send the final email (best-effort)
      if (email) {
        try {
          await sendAppEmail({
            templateName: "account_permanently_deleted",
            recipientEmail: email,
            templateData: { firstName },
            idempotencyKey: `perm-delete-${userId}`,
          });
        } catch (e) {
          console.error("[permanent-deletion] email failed", userId, e);
        }
      }

      // 2. Mark email sent (best-effort, cascade-safe)
      await supabaseAdmin
        .from("email_preferences")
        .upsert(
          { user_id: userId, permanent_deletion_email_sent_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );

      // 3. Block reuse of email + username
      const username = (row as { username: string | null }).username;
      await supabaseAdmin.from("blocked_identities").insert({
        email_hash: email ? hashEmail(email) : null,
        username_lower: username ? String(username).toLowerCase() : null,
        reason: "scheduled_deletion_completed",
      });

      // 4. Hard delete the auth user (cascades to profiles, email_preferences, etc.)
      const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (delErr) {
        console.error("[permanent-deletion] auth delete failed", userId, delErr.message);
        stats.errors++;
        continue;
      }

      stats.deleted++;
    } catch (e) {
      console.error("[permanent-deletion] unexpected", e);
      stats.errors++;
    }
  }

  return stats;
}
