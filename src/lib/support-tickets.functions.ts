import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestIP } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";

const SUPPORT_EMAIL = process.env.REVIZO_SUPPORT_EMAIL ?? "kadominique11@gmail.com";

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

function esc(s: string | null | undefined): string {
  if (!s) return "";
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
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

async function sendTicketEmail(opts: {
  ticketId: string;
  message: string;
  userEmail?: string | null;
  userId?: string | null;
  loggedIn: boolean;
  pageUrl?: string | null;
  userAgent?: string | null;
  quickCheckPassed: boolean;
}): Promise<boolean> {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  if (!lovableKey || !resendKey) {
    console.warn("[support-ticket] missing LOVABLE_API_KEY or RESEND_API_KEY, skipping email");
    return false;
  }
  const isLogin = /login|sign[\s-]?in|password|account/i.test(opts.message);
  const subject = isLogin
    ? `[${opts.ticketId}] Revizo Login Support Request`
    : `[${opts.ticketId}] New Revizo Support Message`;
  const html = `
    <div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; color: #111; max-width: 600px;">
      <h2 style="margin:0 0 8px">New Revizo Support Ticket</h2>
      <p style="color:#666;margin:0 0 16px">Ticket ID: <strong>${esc(opts.ticketId)}</strong></p>
      <table style="border-collapse:collapse;width:100%;font-size:14px">
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Status</strong></td><td style="padding:6px 8px">pending_admin_response</td></tr>
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Signed in</strong></td><td style="padding:6px 8px">${opts.loggedIn ? "yes" : "no"}</td></tr>
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>User email</strong></td><td style="padding:6px 8px">${esc(opts.userEmail) || "(none)"}</td></tr>
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>User ID</strong></td><td style="padding:6px 8px">${esc(opts.userId) || "(none)"}</td></tr>
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Page URL</strong></td><td style="padding:6px 8px">${esc(opts.pageUrl) || "(none)"}</td></tr>
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Browser</strong></td><td style="padding:6px 8px">${esc(opts.userAgent) || "(none)"}</td></tr>
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Quick check</strong></td><td style="padding:6px 8px">${opts.quickCheckPassed ? "passed" : "skipped"}</td></tr>
        <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Time</strong></td><td style="padding:6px 8px">${new Date().toISOString()}</td></tr>
      </table>
      <h3 style="margin:18px 0 6px">Message</h3>
      <div style="white-space:pre-wrap;background:#f6f6f8;padding:12px 14px;border-radius:8px;font-size:14px">${esc(opts.message)}</div>
    </div>
  `;
  try {
    const res = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": resendKey,
      },
      body: JSON.stringify({
        from: "Revizo Support <noreply@examrevizo.online>",
        to: [SUPPORT_EMAIL],
        reply_to: opts.userEmail || undefined,
        subject,
        html,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error("[support-ticket] resend failed", res.status, text);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[support-ticket] email error", e);
    return false;
  }
}

export const createSupportTicket = createServerFn({ method: "POST" })
  .inputValidator((d) => createSchema.parse(d))
  .handler(async ({ data }) => {
    const ip = (() => { try { return getRequestIP({ xForwardedFor: true }) ?? "unknown"; } catch { return "unknown"; } })();
    checkTicketRate(ip);

    // Derive identity from a verified bearer token only, never trust client-supplied userId.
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
    // Best-effort email; NEVER let email delivery block the ticket being saved.
    const emailConfigured = !!process.env.LOVABLE_API_KEY && !!process.env.RESEND_API_KEY;
    let sent = false;
    if (emailConfigured) {
      try {
        sent = await sendTicketEmail({
          ticketId: row.ticket_id,
          message: data.message,
          userEmail: data.userEmail,
          userId: verifiedUserId,
          loggedIn,
          pageUrl: data.pageUrl,
          userAgent: data.userAgent,
          quickCheckPassed: data.quickCheckPassed ?? true,
        });
      } catch (e) {
        console.error("[support-ticket] email dispatch threw", e);
      }
    } else {
      console.warn("[support-ticket] email not configured, ticket saved without notification", row.ticket_id);
    }
    if (sent) {
      await supabaseAdmin
        .from("support_tickets")
        .update({ email_sent: true })
        .eq("ticket_id", row.ticket_id);
    }
    return { ticketId: row.ticket_id, emailSent: sent, emailConfigured };
  });

const ratingSchema = z.object({
  ticketId: z.string().min(3).max(64),
  rating: z.number().int().min(1).max(5),
  feedback: z.string().max(2000).optional().nullable(),
  closureReason: z.enum(["solved", "inactive"]).optional(),
});

export const submitSupportRating = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => ratingSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Ownership check: only the ticket owner can rate/close their ticket.
    const { data: ticket, error: readErr } = await supabaseAdmin
      .from("support_tickets")
      .select("user_id, status")
      .eq("ticket_id", data.ticketId)
      .maybeSingle();
    if (readErr) {
      console.error("[support-ticket] rating read failed", readErr);
      throw new Error("Could not save your rating.");
    }
    if (!ticket) {
      throw new Error("Ticket not found.");
    }
    if (!ticket.user_id || ticket.user_id !== context.userId) {
      throw new Error("You can only rate your own support tickets.");
    }

    const { error } = await supabaseAdmin
      .from("support_tickets")
      .update({
        rating: data.rating,
        feedback: data.feedback ?? null,
        closure_reason: data.closureReason ?? null,
        status: "closed",
      })
      .eq("ticket_id", data.ticketId)
      .eq("user_id", context.userId);
    if (error) {
      console.error("[support-ticket] rating update failed", error);
      throw new Error("Could not save your rating.");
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

function renderTranscript(t: Array<{ role: "user" | "assistant"; content: string }>) {
  return t
    .map((m) => `<p style="margin:6px 0"><strong>${m.role === "user" ? "Student" : "Revizo Support (AI)"}:</strong> ${esc(m.content)}</p>`)
    .join("");
}

export const escalateSupportTicket = createServerFn({ method: "POST" })
  .inputValidator((d) => escalateSchema.parse(d))
  .handler(async ({ data }) => {
    const ip = (() => { try { return getRequestIP({ xForwardedFor: true }) ?? "unknown"; } catch { return "unknown"; } })();
    checkTicketRate(ip);

    const verifiedUserId = await tryGetClerkUserId();
    const loggedIn = !!verifiedUserId;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let ticketId = data.ticketId ?? null;

    // For signed-in callers with an existing ticketId, update it in place after
    // verifying ownership. For anonymous callers (or when no ticketId is passed),
    // always create a NEW escalation ticket: ticket IDs are enumerable, so we
    // must never let an unauthenticated caller overwrite an existing row.
    if (ticketId && verifiedUserId) {
      const { data: existing, error: readErr } = await supabaseAdmin
        .from("support_tickets")
        .select("user_id")
        .eq("ticket_id", ticketId)
        .maybeSingle();
      if (readErr) {
        console.error("[support-ticket] escalate read failed", readErr);
        throw new Error("We couldn't escalate your ticket. Please try again in a few moments.");
      }
      if (!existing || !existing.user_id || existing.user_id !== verifiedUserId) {
        // Fall back to creating a new ticket rather than leaking existence info.
        ticketId = null;
      } else {
        const { error } = await supabaseAdmin
          .from("support_tickets")
          .update({ status: "needs_human", message: data.summary })
          .eq("ticket_id", ticketId)
          .eq("user_id", verifiedUserId);
        if (error) {
          console.error("[support-ticket] escalate update failed", error);
          throw new Error("We couldn't escalate your ticket. Please try again in a few moments.");
        }
      }
    } else {
      // Anonymous escalation must create a fresh ticket, ignore any client-supplied ticketId.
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
          status: "needs_human",
        })
        .select("ticket_id")
        .single();
      if (error || !row) {
        console.error("[support-ticket] escalate insert failed", error);
        throw new Error("We couldn't escalate your ticket. Please try again in a few moments.");
      }
      ticketId = row.ticket_id;
    }


    const lovableKey = process.env.LOVABLE_API_KEY;
    const resendKey = process.env.RESEND_API_KEY;
    if (lovableKey && resendKey) {
      const html = `
        <div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; color: #111; max-width: 640px;">
          <h2 style="margin:0 0 8px">Revizo Support, Escalation</h2>
          <p style="color:#666;margin:0 0 12px">Ticket: <strong>${esc(ticketId)}</strong> · Category: <strong>${esc(data.category)}</strong></p>
          <table style="border-collapse:collapse;width:100%;font-size:14px">
            <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Signed in</strong></td><td style="padding:6px 8px">${loggedIn ? "yes" : "no"}</td></tr>
            <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>User email</strong></td><td style="padding:6px 8px">${esc(data.userEmail) || "(none)"}</td></tr>
            <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>User ID</strong></td><td style="padding:6px 8px">${esc(verifiedUserId) || "(none)"}</td></tr>
            <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Page</strong></td><td style="padding:6px 8px">${esc(data.pageUrl) || "(none)"}</td></tr>
            <tr><td style="padding:6px 8px;background:#f6f6f8"><strong>Browser</strong></td><td style="padding:6px 8px">${esc(data.userAgent) || "(none)"}</td></tr>
          </table>
          <h3 style="margin:16px 0 4px">Student summary</h3>
          <div style="white-space:pre-wrap;background:#f6f6f8;padding:12px 14px;border-radius:8px;font-size:14px">${esc(data.summary)}</div>
          ${data.transcript && data.transcript.length ? `<h3 style="margin:16px 0 4px">Conversation transcript</h3><div style="background:#fafafc;padding:12px 14px;border-radius:8px;font-size:13px;border:1px solid #eee">${renderTranscript(data.transcript)}</div>` : ""}
        </div>
      `;
      try {
        const res = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${lovableKey}`,
            "X-Connection-Api-Key": resendKey,
          },
          body: JSON.stringify({
            from: "Revizo Support <noreply@examrevizo.online>",
            to: [SUPPORT_EMAIL],
            reply_to: data.userEmail || undefined,
            subject: `[${ticketId}] Escalation (${data.category}), needs human`,
            html,
          }),
        });
        if (res.ok) {
          await supabaseAdmin.from("support_tickets").update({ email_sent: true }).eq("ticket_id", ticketId);
        } else {
          console.error("[support-ticket] escalate email failed", res.status, await res.text());
        }
      } catch (e) {
        console.error("[support-ticket] escalate email error", e);
      }
    }

    return { ticketId, ok: true };
  });
