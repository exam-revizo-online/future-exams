import * as React from "react";
import { render } from "@react-email/components";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createHash } from "crypto";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { getClerkUserIdentity } from "@/integrations/clerk/server-auth.server";
import { AccountDeletionEmail } from "@/lib/email-templates/account-deletion";

const SITE_NAME = "Revizo";
const ROOT_DOMAIN = "examrevizo.online";
const SENDER_DOMAIN = "notify.examrevizo.online";
const FROM_ADDRESS = `${SITE_NAME} <noreply@${ROOT_DOMAIN}>`;

function hashEmail(email: string): string {
  return createHash("sha256").update(email.toLowerCase().trim()).digest("hex");
}

async function sendAccountDeletionEmail(recipient: string, firstName?: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    const element = React.createElement(AccountDeletionEmail, {
      firstName,
      scheduledDeletionDate: "in 30 days",
    });
    const html = await render(element);
    const text = await render(element, { plainText: true });
    const messageId = crypto.randomUUID();
    await supabaseAdmin.from("email_send_log").insert({
      message_id: messageId,
      template_name: "account_deletion",
      recipient_email: recipient,
      status: "pending",
    });
    const { error } = await supabaseAdmin.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: messageId,
        to: recipient,
        from: FROM_ADDRESS,
        sender_domain: SENDER_DOMAIN,
        subject: "Your Revizo account deletion request has been received",
        html,
        text,
        purpose: "transactional",
        label: "account_deletion",
        queued_at: new Date().toISOString(),
      },
    });
    if (error) console.error("[account_deletion] enqueue_error", error.message);
  } catch (e) {
    console.error("[account_deletion] render_error", (e as Error).message);
  }
}

// Pre-signup check, is this email blocked from re-registering?
export const checkEmailAllowed = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: z.string().email().max(255) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("blocked_identities")
      .select("id")
      .eq("email_hash", hashEmail(data.email))
      .maybeSingle();
    return { allowed: !row };
  });

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

export const checkUsernameAvailability = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ username: z.string().regex(USERNAME_REGEX) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: available, error } = await supabaseAdmin.rpc("is_username_available", { _username: data.username.trim() });
    if (error) throw new Error(error.message);
    return { available: Boolean(available) };
  });

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("id, username, display_name, bio, avatar_url, qualification, exam_board, year_group, exam_year, subjects, reminders_opt_in, target_grades, onboarding_completed_at, account_status, deletion_requested_at, deletion_scheduled_at, reactivated_at")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const row = data as (Record<string, unknown> & { target_grades?: unknown }) | null;
    if (!row) return null;
    return {
      ...row,
      target_grades: (row.target_grades && typeof row.target_grades === "object" ? row.target_grades : {}) as Record<string, string>,
    } as {
      id: string;
      username: string | null;
      display_name: string | null;
      bio: string | null;
      avatar_url: string | null;
      qualification: string | null;
      exam_board: string | null;
      year_group: string | null;
      exam_year: number | null;
      subjects: string[];
      reminders_opt_in: boolean;
      target_grades: Record<string, string>;
      onboarding_completed_at: string | null;
      account_status: "active" | "pending_deletion" | "deactivated";
      deletion_requested_at: string | null;
      deletion_scheduled_at: string | null;
      reactivated_at: string | null;
    };
  });

export const setUsername = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ username: z.string().regex(USERNAME_REGEX) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const u = data.username.trim();
    const ul = u.toLowerCase();

    const [{ data: banned }, { data: blocked }, { data: taken }] = await Promise.all([
      supabaseAdmin.from("banned_usernames").select("username").ilike("username", ul).maybeSingle(),
      supabaseAdmin.from("blocked_identities").select("id").eq("username_lower", ul).maybeSingle(),
      supabaseAdmin.from("profiles").select("id").ilike("username", ul).neq("id", context.userId).maybeSingle(),
    ]);
    if (banned) throw new Error("That username isn't allowed.");
    if (blocked) throw new Error("That username can't be reused.");
    if (taken) throw new Error("That username is taken.");

    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ username: u, updated_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { username: u };
  });

const OnboardingSchema = z.object({
  username: z.string().regex(USERNAME_REGEX),
  displayName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().max(280).optional(),
  qualification: z.string().min(1).max(40),
  examBoard: z.string().min(1).max(40),
  yearGroup: z.string().min(1).max(20),
  examYear: z.number().int().min(2025).max(2035),
  subjects: z.array(z.string().min(1).max(60)).min(1).max(15),
  targetGrades: z.record(z.string(), z.string().max(10)).optional(),
  remindersOptIn: z.boolean(),
  survey: z.object({
    reason: z.string().max(120).optional(),
    source: z.string().max(120).optional(),
    biggestProblem: z.string().max(200).optional(),
    primaryUse: z.array(z.string().max(40)).max(4).optional(),
    revisionFrequency: z.string().max(40).optional(),
  }).default({}),
});

export const ensureProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("profiles")
      .select("id, onboarding_completed_at, username, display_name, subjects")
      .eq("id", context.userId)
      .maybeSingle();

    if (existing) {
      return {
        created: false,
        profile: existing,
        onboardingComplete: !!existing.onboarding_completed_at,
      };
    }

    const identity = await getClerkUserIdentity(context.userId).catch((error) => {
      console.warn("[ensureProfile] clerk identity lookup failed", error instanceof Error ? error.message : error);
      return { email: null, displayName: null };
    });

    const { data: inserted, error } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: context.userId,
        display_name: identity.displayName,
      })
      .select("id, onboarding_completed_at, username, display_name, subjects")
      .single();
    if (error) throw new Error(error.message);
    return {
      created: true,
      profile: inserted,
      onboardingComplete: false,
    };
  });

export const completeOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => OnboardingSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Validate username again (atomically) via the same flow.
    const ul = data.username.toLowerCase();
    const [{ data: banned }, { data: blocked }, { data: taken }] = await Promise.all([
      supabaseAdmin.from("banned_usernames").select("username").ilike("username", ul).maybeSingle(),
      supabaseAdmin.from("blocked_identities").select("id").eq("username_lower", ul).maybeSingle(),
      supabaseAdmin.from("profiles").select("id").ilike("username", ul).neq("id", context.userId).maybeSingle(),
    ]);
    if (banned || blocked) throw new Error("That username isn't allowed.");
    if (taken) throw new Error("That username is taken.");

    const { error } = await supabaseAdmin.from("profiles").update({
      username: data.username,
      display_name: data.displayName ?? null,
      bio: data.bio ?? null,
      qualification: data.qualification,
      exam_board: data.examBoard,
      year_group: data.yearGroup,
      exam_year: data.examYear,
      subjects: data.subjects,
      target_grades: data.targetGrades ?? {},
      reminders_opt_in: data.remindersOptIn,
      onboarding: data.survey,
      onboarding_completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const UpdateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().max(280).optional(),
  qualification: z.string().min(1).max(40).optional(),
  examBoard: z.string().min(1).max(40).optional(),
  yearGroup: z.string().min(1).max(20).optional(),
  examYear: z.number().int().min(2025).max(2035).optional(),
  subjects: z.array(z.string().min(1).max(60)).max(15).optional(),
  remindersOptIn: z.boolean().optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
});

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => UpdateProfileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("profiles").update({
      updated_at: new Date().toISOString(),
      ...(data.displayName !== undefined ? { display_name: data.displayName } : {}),
      ...(data.bio !== undefined ? { bio: data.bio } : {}),
      ...(data.qualification !== undefined ? { qualification: data.qualification } : {}),
      ...(data.examBoard !== undefined ? { exam_board: data.examBoard } : {}),
      ...(data.yearGroup !== undefined ? { year_group: data.yearGroup } : {}),
      ...(data.examYear !== undefined ? { exam_year: data.examYear } : {}),
      ...(data.subjects !== undefined ? { subjects: data.subjects } : {}),
      ...(data.remindersOptIn !== undefined ? { reminders_opt_in: data.remindersOptIn } : {}),
      ...(data.avatarUrl !== undefined ? { avatar_url: data.avatarUrl } : {}),
    }).eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getAvatarUploadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const path = `${context.userId}/avatar.webp`;
    const { data, error } = await supabaseAdmin.storage.from("avatars").createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? "Failed to create upload URL");
    return { path, signedUrl: data.signedUrl, token: data.token };
  });

/**
 * Returns a long-lived signed read URL for the caller's avatar path.
 * The avatars bucket is private, so signed URLs are required to display images.
 */
export const getAvatarReadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ path: z.string().min(1).max(300) }).parse(input))
  .handler(async ({ context, data }) => {
    if (!data.path.startsWith(`${context.userId}/`)) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const tenYears = 60 * 60 * 24 * 365 * 10;
    const { data: signed, error } = await supabaseAdmin.storage.from("avatars").createSignedUrl(data.path, tenYears);
    if (error || !signed) throw new Error(error?.message ?? "Failed to sign avatar URL");
    return { url: signed.signedUrl };
  });


/**
 * Schedules account deactivation. Account is marked pending_deletion and
 * scheduled for permanent deletion in 30 days. Stores leaving reason.
 * The user can sign back in during the 30-day window to reactivate.
 *
 * Email failure NEVER blocks the deletion request being recorded.
 */
const DeletionReasonSchema = z.object({
  confirmPhrase: z.string(),
  reason: z.enum([
    "no_longer_needed",
    "not_using_enough",
    "found_alternative",
    "technical_issues",
    "other",
  ]).optional(),
  reasonDetails: z.string().max(500).optional(),
});

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => DeletionReasonSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.confirmPhrase.trim() !== "I want to permanently delete my Revizo account") {
      throw new Error("Confirmation phrase does not match.");
    }

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("display_name, deletion_scheduled_at, account_status")
      .eq("id", context.userId)
      .maybeSingle();

    // Idempotent: if already pending, don't reset the clock or re-send the email.
    if (profile?.deletion_scheduled_at && profile.account_status === "pending_deletion") {
      return { ok: true, alreadyScheduled: true, scheduledAt: profile.deletion_scheduled_at };
    }

    const now = new Date();
    const scheduledAt = new Date(now.getTime() + 30 * 86_400_000).toISOString();
    const requestedAt = now.toISOString();

    const { error: schedErr } = await supabaseAdmin
      .from("profiles")
      .update({
        account_status: "pending_deletion",
        deletion_requested_at: requestedAt,
        deletion_scheduled_at: scheduledAt,
        reactivated_at: null,
        deletion_reason: data.reason ?? null,
        deletion_reason_details: data.reasonDetails?.trim() || null,
        updated_at: requestedAt,
      })
      .eq("id", context.userId);
    if (schedErr) {
      console.error("[deleteMyAccount] update failed", schedErr);
      throw new Error("Something went wrong while deactivating your account. Please try again.");
    }

    try {
      const identity = await getClerkUserIdentity(context.userId as string);
      const email = identity.email;
      const firstName = (profile?.display_name ?? identity.displayName ?? "").trim().split(/\s+/)[0] || undefined;
      if (email) await sendAccountDeletionEmail(email, firstName);
    } catch (e) {
      // Never let email delivery block the deactivation from completing.
      console.error("[deleteMyAccount] confirmation email failed", e);
    }

    return { ok: true, scheduledAt };
  });

/**
 * Reactivate a pending_deletion account during the 30-day grace window.
 * Only valid if deletion_scheduled_at is still in the future.
 */
export const reactivateMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile, error: readErr } = await supabaseAdmin
      .from("profiles")
      .select("account_status, deletion_scheduled_at")
      .eq("id", context.userId)
      .maybeSingle();
    if (readErr) {
      console.error("[reactivateMyAccount] read failed", readErr);
      throw new Error("Something went wrong while reactivating your account. Please try again.");
    }
    if (!profile) {
      throw new Error("We couldn't find your Revizo account. Please sign in again.");
    }

    if (profile.account_status === "active") {
      return { ok: true, alreadyActive: true };
    }

    if (
      !profile.deletion_scheduled_at ||
      new Date(profile.deletion_scheduled_at).getTime() <= Date.now()
    ) {
      throw new Error("The reactivation window has expired.");
    }

    const now = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({
        account_status: "active",
        deletion_requested_at: null,
        deletion_scheduled_at: null,
        reactivated_at: now,
        deletion_reason: null,
        deletion_reason_details: null,
        updated_at: now,
      })
      .eq("id", context.userId);
    if (error) {
      console.error("[reactivateMyAccount] update failed", error);
      throw new Error("Something went wrong while reactivating your account. Please try again.");
    }
    return { ok: true };
  });


