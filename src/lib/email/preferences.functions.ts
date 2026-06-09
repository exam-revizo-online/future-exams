import * as React from "react";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendAppEmail } from "./sender.server";
import { TEMPLATES } from "@/lib/email-templates/registry";

const PrefsSchema = z.object({
  marketing_opt_in: z.boolean().optional(),
  streak_reminders: z.boolean().optional(),
  daily_revision_reminders: z.boolean().optional(),
  exam_reminders: z.boolean().optional(),
  predicted_paper_promos: z.boolean().optional(),
  bundle_promos: z.boolean().optional(),
});

export type EmailPreferences = {
  marketing_opt_in: boolean;
  streak_reminders: boolean;
  daily_revision_reminders: boolean;
  exam_reminders: boolean;
  predicted_paper_promos: boolean;
  bundle_promos: boolean;
};

export const getMyEmailPreferences = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId as string;
    const { data, error } = await supabaseAdmin
      .from("email_preferences")
      .select(
        "marketing_opt_in, streak_reminders, daily_revision_reminders, exam_reminders, predicted_paper_promos, bundle_promos"
      )
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      console.error("[getMyEmailPreferences]", error.message);
      return null;
    }
    if (!data) {
      // create-on-read fallback
      await supabaseAdmin.from("email_preferences").upsert({ user_id: userId }, { onConflict: "user_id" });
      return {
        marketing_opt_in: false,
        streak_reminders: true,
        daily_revision_reminders: true,
        exam_reminders: true,
        predicted_paper_promos: false,
        bundle_promos: false,
      } satisfies EmailPreferences;
    }
    return data as EmailPreferences;
  });

export const updateMyEmailPreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => PrefsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const userId = context.userId as string;
    const patch: Record<string, unknown> = { ...data };
    // Cascade: turning off marketing kills all marketing categories.
    if (data.marketing_opt_in === false) {
      patch.predicted_paper_promos = false;
      patch.bundle_promos = false;
    }
    // Cascade: enabling marketing categories requires marketing_opt_in.
    if (data.predicted_paper_promos === true || data.bundle_promos === true) {
      patch.marketing_opt_in = true;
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
 * Send the welcome email once per user. Safe to call on every sign-in —
 * `welcome_sent_at` gates the actual send.
 */
export const triggerWelcomeEmailIfNew = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId as string;
    const { data: pref } = await supabaseAdmin
      .from("email_preferences")
      .select("welcome_sent_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (pref?.welcome_sent_at) return { ok: true, skipped: true };

    // Reserve the slot BEFORE sending so a slow send can't double-fire.
    const { error: updateError } = await supabaseAdmin
      .from("email_preferences")
      .upsert(
        { user_id: userId, welcome_sent_at: new Date().toISOString() },
        { onConflict: "user_id" }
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

    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId);
    const email = authUser?.user?.email;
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
 * Manual test-send button for the email preferences page.
 * Always sends to the logged-in user's email, regardless of preferences /
 * suppression / idempotency — so failures are visible in email_send_log.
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
    const userId = context.userId as string;
    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId);
    const email = authUser?.user?.email;
    if (!email) throw new Error("Could not find your email address");

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("display_name, subjects")
      .eq("id", userId)
      .maybeSingle();
    const firstName = profile?.display_name?.trim().split(/\s+/)[0];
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
      // Force a new id every time so test sends are never skipped
      idempotencyKey: `test-${data.templateName}-${Date.now()}`,
    });
    return { ok: res.ok, reason: res.reason, sentTo: email };
  });
