import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { sendAppEmail } from "./sender.server";
import { TEMPLATES } from "@/lib/email-templates/registry";
import { getClerkUserIdentity } from "@/integrations/clerk/server-auth.server";

const PrefsSchema = z.object({
  app_emails_enabled: z.boolean().optional(),
  marketing_opt_in: z.boolean().optional(),
  streak_reminders: z.boolean().optional(),
  daily_revision_reminders: z.boolean().optional(),
  exam_reminders: z.boolean().optional(),
  predicted_paper_promos: z.boolean().optional(),
  bundle_promos: z.boolean().optional(),
  seasonal_campaign_emails: z.boolean().optional(),
  priority_release_alerts: z.boolean().optional(),
});

export type EmailPreferences = {
  app_emails_enabled: boolean;
  marketing_opt_in: boolean;
  streak_reminders: boolean;
  daily_revision_reminders: boolean;
  exam_reminders: boolean;
  predicted_paper_promos: boolean;
  bundle_promos: boolean;
  seasonal_campaign_emails: boolean;
  priority_release_alerts: boolean;
};

const SELECT_COLS =
  "app_emails_enabled, marketing_opt_in, streak_reminders, daily_revision_reminders, exam_reminders, predicted_paper_promos, bundle_promos, seasonal_campaign_emails, priority_release_alerts";

export const getMyEmailPreferences = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const { data, error } = await supabaseAdmin
      .from("email_preferences")
      .select(SELECT_COLS)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      console.error("[getMyEmailPreferences]", error.message);
      return null;
    }
    if (!data) {
      await supabaseAdmin
        .from("email_preferences")
        .upsert({ user_id: userId }, { onConflict: "user_id" });
      return {
        app_emails_enabled: true,
        marketing_opt_in: false,
        streak_reminders: true,
        daily_revision_reminders: true,
        exam_reminders: true,
        predicted_paper_promos: false,
        bundle_promos: false,
        seasonal_campaign_emails: true,
        priority_release_alerts: true,
      } satisfies EmailPreferences;
    }
    return data as EmailPreferences;
  });

export const updateMyEmailPreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => PrefsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const patch: Record<string, unknown> = { ...data };

    // Master OFF → also clear marketing opt-in so promos can't slip through.
    if (data.app_emails_enabled === false) {
      patch.marketing_opt_in = false;
      patch.predicted_paper_promos = false;
      patch.bundle_promos = false;
      patch.seasonal_campaign_emails = false;
      patch.priority_release_alerts = false;
    }
    // Marketing OFF → marketing categories off.
    if (data.marketing_opt_in === false) {
      patch.predicted_paper_promos = false;
      patch.bundle_promos = false;
    }
    // Enabling a marketing category requires the marketing opt-in + master.
    if (data.predicted_paper_promos === true || data.bundle_promos === true) {
      patch.marketing_opt_in = true;
      patch.app_emails_enabled = true;
    }

    const { error } = await supabaseAdmin
      .from("email_preferences")
      .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" });
    if (error) {
      console.error("[updateMyEmailPreferences]", error.message);
      throw new Error("Could not update email preferences");
    }
    return { ok: true };
  });

/**
 * Send the welcome email once per user. Safe to call on every sign-in, 
 * `welcome_sent_at` gates the actual send. Welcome is treated as
 * transactional (always sent), but we still honour the master switch so a
 * user who has disabled Revizo app emails before the welcome fires won't
 * receive one.
 */
export const triggerWelcomeEmailIfNew = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const { data: pref } = await supabaseAdmin
      .from("email_preferences")
      .select("welcome_sent_at, app_emails_enabled")
      .eq("user_id", userId)
      .maybeSingle();
    if (pref?.welcome_sent_at) return { ok: true, skipped: true };
    if (pref && pref.app_emails_enabled === false) {
      // Honour master switch, still record so we don't keep checking.
      await supabaseAdmin
        .from("email_preferences")
        .upsert(
          { user_id: userId, welcome_sent_at: new Date().toISOString() },
          { onConflict: "user_id" },
        );
      return { ok: true, skipped: true };
    }

    const { error: updateError } = await supabaseAdmin
      .from("email_preferences")
      .upsert(
        { user_id: userId, welcome_sent_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
    if (updateError) {
      console.error("[triggerWelcomeEmailIfNew] reserve failed", updateError.message);
      return { ok: false };
    }

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("display_name")
      .eq("id", userId)
      .maybeSingle();

    let identity: { email: string | null; displayName: string | null } = { email: null, displayName: null };
    try { identity = await getClerkUserIdentity(userId); } catch (e) {
      console.warn("[triggerWelcomeEmailIfNew] Clerk lookup failed", (e as Error).message);
    }
    const email = identity.email;
    if (!email) {
      console.warn("[triggerWelcomeEmailIfNew] no email for user", userId);
      return { ok: false };
    }


    const firstName = profile?.display_name?.trim().split(/\s+/)[0];
    const res = await sendAppEmail({
      templateName: "welcome",
      recipientEmail: email,
      templateData: { firstName },
      idempotencyKey: `welcome-${userId}`,
    });
    return { ok: res.ok };
  });

/**
 * Reports whether the signed-in user has the `admin` role. Used by the UI
 * to decide whether to render the admin-only test-email area.
 */
export const getMyAdminStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;
    const { data } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    return { isAdmin: !!data };
  });

/**
 * Admin-only: send any registered template to the calling admin's own inbox.
 * Bypasses suppression / frequency caps so failures show in email_send_log.
 */
const TestSendSchema = z.object({
  templateName: z.enum([
    "welcome",
    "purchase_confirmation",
    "streak_reminder",
    "daily_revision",
    "exam_reminder",
    "predicted_paper_promo",
    "bundle_promo",
    "account_deletion",
    "account_permanently_deleted",
  ]),
});

export const sendTestEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => TestSendSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;

    // Hard admin gate, only admins may trigger arbitrary test sends.
    const { data: roleRow } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) {
      throw new Error("Forbidden: admin role required");
    }

    let identity: { email: string | null; displayName: string | null } = { email: null, displayName: null };
    try {
      identity = await getClerkUserIdentity(userId);
    } catch (e) {
      throw new Error(`Could not look up your Clerk account: ${(e as Error).message}`);
    }
    const email = identity.email;
    if (!email) throw new Error("Could not find your email address on Clerk");

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("display_name, subjects")
      .eq("id", userId)
      .maybeSingle();
    const firstName = (profile?.display_name ?? identity.displayName ?? "").trim().split(/\s+/)[0] || undefined;
    const subject = profile?.subjects?.[0];

    const entry = TEMPLATES[data.templateName];
    const previewData = entry?.previewData ?? {};
    const templateData: Record<string, unknown> = {
      ...previewData,
      firstName,
      ...(subject ? { subject } : {}),
    };

    const marketing =
      data.templateName === "predicted_paper_promo" ||
      data.templateName === "bundle_promo";

    const res = await sendAppEmail({
      templateName: data.templateName,
      recipientEmail: email,
      templateData,
      marketing,
      idempotencyKey: `test-${data.templateName}-${Date.now()}`,
    });
    return { ok: res.ok, reason: res.reason, sentTo: email };
  });
