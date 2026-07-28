import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";

import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";

const SUPPORT_EMAIL = process.env.REVIZO_SUPPORT_EMAIL ?? "support@examrevizo.online";

const createSchema = z.object({
  message: z.string().trim().min(2).max(4000),
  userEmail: z.string().email().optional().nullable(),
  pageUrl: z.string().max(1024).optional().nullable(),
  userAgent: z.string().max(1024).optional().nullable(),
  quickCheckPassed: z.boolean().optional(),
});

// Per-IP rate limit: 3 tickets / 10 min
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX = 3;
const ticketRate = new Map<string, { count: number; windowStart: number }>();
function checkTicketRate(ip: string) {
  const now = Date.now();
  const r = ticketRate.get(ip);
  if (!r || now - r.windowStart > RATE_WINDOW_MS) {
    ticketRate.set(ip, { count: 1, windowStart: now });
    return;
  }
  if (r.count >= RATE_MAX) {
    throw new Error("Too many support requests from your network. Please wait a few minutes.");
  }
  r.count += 1;
}

// Try to verify a Clerk bearer token from the incoming request. Returns null if no/invalid token.
async function tryGetClerkUserId(): Promise<string | null> {
  try {
    const req = getRequest();
    const authHeader = req?.headers?.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) return null;
    const claims = await verifyClerkSessionToken(token);
    return claims.userId ?? null;
  } catch {
    return null;
  }
}

/**
 * Send an admin notification via the Lovable email queue (verified sender
 * domain: notify.examrevizo.online). Uses at most `attempts` retries with
 * exponential backoff on unexpected exceptions. Returns true when the email
 * was successfully enqueued for delivery.
 */
async function sendSupportNotification(
  data: {
    ticketId: string;
    kind: "new" | "escalation";
    category?: string;
    loggedIn: boolean;
    userEmail?: string | null;
    userId?: string | null;
    pageUrl?: string | null;
    userAgent?: string | null;
    message: string;
    transcript?: Array<{ role: "user" | "assistant"; content: string }>;
  },
  attempts = 3,
): Promise<{ ok: boolean; reason?: string }> {
  const { sendResendEmail } = await import("@/lib/email/resend.server");
  let lastReason: string | undefined;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await sendResendEmail({
        templateName: "support_notification",
        recipientEmail: SUPPORT_EMAIL,
        templateData: data as unknown as Record<string, unknown>,
        replyTo: data.userEmail ?? undefined,
        headers: { "X-Revizo-Mail-Type": "support-admin-notification" },
      });
      if (res.ok) return { ok: true };
      lastReason = res.reason;
    } catch (e) {
      lastReason = e instanceof Error ? e.message : String(e);
      console.error("[support-ticket] notification attempt failed", { attempt: i + 1, err: lastReason });
    }
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, 300 * Math.pow(2, i)));
  }
  return { ok: false, reason: lastReason ?? "send_failed" };
}

export const createSupportTicket = createServerFn({ method: "POST" })
  .inputValidator((d) => createSchema.parse(d))
  .handler(async ({ data }) => {
    const ip = (() => { try { return getRequestIP({ xForwardedFor: true }) ?? "unknown"; } catch { return "unknown"; } })();
    checkTicketRate(ip);

    const verifiedUserId = await tryGetClerkUserId();
    const loggedIn = !!verifiedUserId;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("support_tickets")
      .insert({
        user_id: verifiedUserId,
        user_email: data.userEmail ?? null,
        logged_in: loggedIn,
        message: data.message,
        page_url: data.pageUrl ?? null,
        user_agent: data.userAgent ?? null,
        quick_check_passed: data.quickCheckPassed ?? true,
        status: "pending_admin_response",
      })
      .select("ticket_id")
      .single();
    if (error || !row) {
      console.error("[support-ticket] insert failed", error);
      throw new Error("We couldn't submit your support request. Please try again in a few moments.");
    }

    // Best-effort admin notification via Lovable email queue.
    const notify = await sendSupportNotification({
      ticketId: row.ticket_id,
      kind: "new",
      loggedIn,
      userEmail: data.userEmail,
      userId: verifiedUserId,
      pageUrl: data.pageUrl,
      userAgent: data.userAgent,
      message: data.message,
    });
    if (notify.ok) {
      await supabaseAdmin
        .from("support_tickets")
        .update({ email_sent: true })
        .eq("ticket_id", row.ticket_id);
    } else {
      console.warn("[support-ticket] notification not queued", row.ticket_id, notify.reason);
    }
    return { ticketId: row.ticket_id, emailSent: notify.ok };
  });

const ratingSchema = z.object({
  ticketId: z.string().min(3).max(64),
  rating: z.number().int().min(1).max(5),
  feedback: z.string().max(2000).optional().nullable(),
  userEmail: z.string().email().optional().nullable(),
  userName: z.string().max(120).optional().nullable(),
});

export const submitSupportRating = createServerFn({ method: "POST" })
  .inputValidator((d) => ratingSchema.parse(d))
  .handler(async ({ data }) => {
    const verifiedUserId = await tryGetClerkUserId();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: ticket, error: readErr } = await supabaseAdmin
      .from("support_tickets")
      .select("user_id, user_email, status, rating")
      .eq("ticket_id", data.ticketId)
      .maybeSingle();
    if (readErr) {
      console.error("[support-ticket] rating read failed", readErr);
      throw new Error("Could not save your feedback right now, please try again.");
    }
    if (!ticket) throw new Error("We couldn't find that support ticket.");

    // Ownership check: signed-in user matches, or anon guest email matches.
    const ownedBySignedIn = verifiedUserId && ticket.user_id === verifiedUserId;
    const providedEmail = data.userEmail?.trim().toLowerCase();
    const ownedByGuestEmail =
      !ticket.user_id &&
      providedEmail &&
      ticket.user_email &&
      ticket.user_email.toLowerCase() === providedEmail;
    if (!ownedBySignedIn && !ownedByGuestEmail) {
      throw new Error("We couldn't verify this feedback belongs to your ticket.");
    }

    // Feedback is only accepted after the admin has resolved/closed the ticket.
    if (ticket.status !== "closed" && ticket.status !== "resolved") {
      throw new Error("This ticket isn't resolved yet, feedback will open once it's closed.");
    }
    if (ticket.rating != null) {
      throw new Error("You've already submitted feedback for this ticket.");
    }

    const { error } = await supabaseAdmin
      .from("support_tickets")
      .update({
        rating: data.rating,
        feedback: data.feedback ?? null,
        closure_reason: "resolved",
      })
      .eq("ticket_id", data.ticketId);
    if (error) {
      console.error("[support-ticket] rating update failed", error);
      throw new Error("Could not save your feedback right now, please try again.");
    }

    // Best-effort feedback email to admin via Resend.
    try {
      const { sendResendEmail } = await import("@/lib/email/resend.server");
      await sendResendEmail({
        templateName: "support_feedback",
        recipientEmail: SUPPORT_EMAIL,
        replyTo: ticket.user_email ?? data.userEmail ?? undefined,
        headers: { "X-Revizo-Mail-Type": "support-feedback" },
        templateData: {
          ticketId: data.ticketId,
          userEmail: ticket.user_email ?? data.userEmail ?? null,
          userName: data.userName ?? null,
          rating: data.rating,
          feedback: data.feedback ?? null,
          submittedAt: new Date().toISOString(),
        },
      });
    } catch (e) {
      console.warn("[support-ticket] feedback email failed", data.ticketId, e);
    }

    return { ok: true };
  });

// ---------- Escalation to a human ----------

const escalateSchema = z.object({
  ticketId: z.string().min(3).max(64).nullable().optional(),
  category: z.enum(["account", "payment", "technical", "purchase_access", "other"]).default("other"),
  summary: z.string().trim().min(3).max(2000),
  userEmail: z.string().email().nullable().optional(),
  transcript: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .max(40)
    .optional(),
  pageUrl: z.string().max(1024).nullable().optional(),
  userAgent: z.string().max(1024).nullable().optional(),
});

export const escalateSupportTicket = createServerFn({ method: "POST" })
  .inputValidator((d) => escalateSchema.parse(d))
  .handler(async ({ data }) => {
    const ip = (() => { try { return getRequestIP({ xForwardedFor: true }) ?? "unknown"; } catch { return "unknown"; } })();
    checkTicketRate(ip);

    const verifiedUserId = await tryGetClerkUserId();
    const loggedIn = !!verifiedUserId;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let ticketId = data.ticketId ?? null;

    // Signed-in caller with a matching ticket: update in place. Otherwise
    // create a fresh escalation ticket so we never leak existence of a row.
    if (ticketId && verifiedUserId) {
      const { data: existing } = await supabaseAdmin
        .from("support_tickets")
        .select("user_id")
        .eq("ticket_id", ticketId)
        .maybeSingle();
      if (!existing || existing.user_id !== verifiedUserId) {
        ticketId = null;
      } else {
        await supabaseAdmin
          .from("support_tickets")
          .update({ status: "escalating", message: data.summary })
          .eq("ticket_id", ticketId)
          .eq("user_id", verifiedUserId);
      }
    } else {
      ticketId = null;
    }

    if (!ticketId) {
      const { data: row, error } = await supabaseAdmin
        .from("support_tickets")
        .insert({
          user_id: verifiedUserId,
          user_email: data.userEmail ?? null,
          logged_in: loggedIn,
          message: data.summary,
          page_url: data.pageUrl ?? null,
          user_agent: data.userAgent ?? null,
          quick_check_passed: true,
          status: "escalating",
        })
        .select("ticket_id")
        .single();
      if (error || !row) {
        console.error("[support-ticket] escalate insert failed", error);
        throw new Error("We couldn't escalate your ticket. Please try again in a few moments.");
      }
      ticketId = row.ticket_id;
    }

    // Send the escalation email with retries. Transition status to the
    // appropriate terminal state so nothing can remain stuck in "escalating".
    const notify = await sendSupportNotification({
      ticketId,
      kind: "escalation",
      category: data.category,
      loggedIn,
      userEmail: data.userEmail,
      userId: verifiedUserId,
      pageUrl: data.pageUrl,
      userAgent: data.userAgent,
      message: data.summary,
      transcript: data.transcript,
    });

    if (notify.ok) {
      await supabaseAdmin
        .from("support_tickets")
        .update({ status: "awaiting_admin_response", email_sent: true })
        .eq("ticket_id", ticketId);
    } else {
      console.error("[support-ticket] escalation email failed", ticketId, notify.reason);
      await supabaseAdmin
        .from("support_tickets")
        .update({ status: "escalation_failed", email_sent: false })
        .eq("ticket_id", ticketId);
    }

    // Best-effort confirmation email to the student. Never blocks the flow.
    const studentEmail = data.userEmail?.trim();
    if (studentEmail) {
      try {
        const { sendResendEmail } = await import("@/lib/email/resend.server");
        await sendResendEmail({
          templateName: "support_ticket_confirmation",
          recipientEmail: studentEmail,
          replyTo: SUPPORT_EMAIL,
          headers: { "X-Revizo-Mail-Type": "support-confirmation" },
          templateData: {
            ticketId,
            summary: data.summary,
            category: data.category,
          },
        });
      } catch (e) {
        console.warn("[support-ticket] student confirmation failed", ticketId, e);
      }
    }

    return { ticketId, ok: true, emailSent: notify.ok };
  });

// ---------- Poll ticket status (public, anon-safe) ----------

const statusSchema = z.object({
  ticketId: z.string().min(3).max(64),
  userEmail: z.string().email().nullable().optional(),
});

export const getSupportTicketStatus = createServerFn({ method: "POST" })
  .inputValidator((d) => statusSchema.parse(d))
  .handler(async ({ data }) => {
    const verifiedUserId = await tryGetClerkUserId();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("support_tickets")
      .select("ticket_id, user_id, user_email, status, rating")
      .eq("ticket_id", data.ticketId)
      .maybeSingle();
    if (!row) return { found: false as const };

    // Only reveal status if the caller can legitimately claim the ticket.
    const ownedBySignedIn = verifiedUserId && row.user_id === verifiedUserId;
    const ownedByGuestEmail =
      !row.user_id &&
      data.userEmail &&
      row.user_email &&
      row.user_email.toLowerCase() === data.userEmail.toLowerCase();
    if (!ownedBySignedIn && !ownedByGuestEmail) return { found: false as const };

    return {
      found: true as const,
      ticketId: row.ticket_id,
      status: row.status,
      hasRating: row.rating != null,
    };
  });

// ---------- Server-side cleanup ----------

/**
 * Auto-transition any ticket stuck in "escalating" for more than 5 minutes:
 * either the request crashed or the email queue lost the message. Safe to
 * call frequently, it's a bounded UPDATE.
 */
export async function sweepStuckEscalatingTickets() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const cutoff = new Date(Date.now() - 5 * 60_000).toISOString();
  const { error } = await supabaseAdmin
    .from("support_tickets")
    .update({ status: "escalation_failed" })
    .eq("status", "escalating")
    .lt("updated_at", cutoff);
  if (error) console.error("[support-ticket] sweep failed", error);
}
