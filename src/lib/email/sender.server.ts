import * as React from "react";
import { render } from "@react-email/components";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { TEMPLATES } from "@/lib/email-templates/registry";

const SITE_NAME = "Revizo";
const ROOT_DOMAIN = "examrevizo.online";
const SENDER_DOMAIN = "notify.examrevizo.online";
const FROM_ADDRESS = `${SITE_NAME} <noreply@${ROOT_DOMAIN}>`;

function redact(email: string): string {
  const [l, d] = email.split("@");
  if (!l || !d) return "***";
  return `${l[0]}***@${d}`;
}

function genToken(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export interface SendAppEmailInput {
  templateName: string;
  recipientEmail: string;
  templateData?: Record<string, unknown>;
  idempotencyKey?: string;
  /** Marks the email as marketing — the shell will render an unsubscribe footer. */
  marketing?: boolean;
}

/**
 * Server-only sender that renders a Revizo email template and enqueues it
 * for the queue processor. Safe to call from server functions / server routes.
 * Returns { ok: true } on success, otherwise { ok: false, reason } — never throws.
 */
export async function sendAppEmail(input: SendAppEmailInput): Promise<{ ok: boolean; reason?: string }> {
  const { templateName, recipientEmail, templateData = {}, marketing = false } = input;
  const entry = TEMPLATES[templateName];
  if (!entry) {
    console.error("[sendAppEmail] unknown template", templateName);
    return { ok: false, reason: "unknown_template" };
  }
  const recipient = entry.to ?? recipientEmail;
  if (!recipient) return { ok: false, reason: "no_recipient" };
  const normalized = recipient.toLowerCase();
  const messageId = crypto.randomUUID();
  const idempotencyKey = input.idempotencyKey ?? messageId;

  try {
    // 1. Suppression check
    const { data: suppressed } = await supabaseAdmin
      .from("suppressed_emails")
      .select("id")
      .eq("email", normalized)
      .maybeSingle();
    if (suppressed) {
      await supabaseAdmin.from("email_send_log").insert({
        message_id: messageId,
        template_name: templateName,
        recipient_email: recipient,
        status: "suppressed",
      });
      return { ok: false, reason: "suppressed" };
    }

    // 2. Unsubscribe token (one per email)
    let unsubscribeToken: string | null = null;
    if (marketing) {
      const { data: existing } = await supabaseAdmin
        .from("email_unsubscribe_tokens")
        .select("token, used_at")
        .eq("email", normalized)
        .maybeSingle();
      if (existing?.token && !existing.used_at) {
        unsubscribeToken = existing.token;
      } else if (!existing) {
        const t = genToken();
        await supabaseAdmin
          .from("email_unsubscribe_tokens")
          .upsert({ token: t, email: normalized }, { onConflict: "email", ignoreDuplicates: true });
        const { data: stored } = await supabaseAdmin
          .from("email_unsubscribe_tokens")
          .select("token")
          .eq("email", normalized)
          .maybeSingle();
        unsubscribeToken = stored?.token ?? t;
      }
    }

    // 3. Render (replace {{unsubscribe_url}} after render)
    const element = React.createElement(entry.component, templateData);
    let html = await render(element);
    let text = await render(element, { plainText: true });
    if (unsubscribeToken) {
      const url = `https://${ROOT_DOMAIN}/unsubscribe?token=${unsubscribeToken}`;
      html = html.split("{{unsubscribe_url}}").join(url);
      text = text.split("{{unsubscribe_url}}").join(url);
    } else {
      // Non-marketing: hide the placeholder so it doesn't show in plain text
      html = html.split("{{unsubscribe_url}}").join("");
      text = text.split("{{unsubscribe_url}}").join("");
    }

    const subject = typeof entry.subject === "function" ? entry.subject(templateData) : entry.subject;

    // 4. Log pending + enqueue
    await supabaseAdmin.from("email_send_log").insert({
      message_id: messageId,
      template_name: templateName,
      recipient_email: recipient,
      status: "pending",
    });

    const payload: Record<string, unknown> = {
      message_id: messageId,
      to: recipient,
      from: FROM_ADDRESS,
      sender_domain: SENDER_DOMAIN,
      subject,
      html,
      text,
      purpose: "transactional",
      label: templateName,
      idempotency_key: idempotencyKey,
      queued_at: new Date().toISOString(),
    };
    if (unsubscribeToken) payload.unsubscribe_token = unsubscribeToken;

    const { error } = await supabaseAdmin.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: payload as never,
    });

    if (error) {
      console.error("[sendAppEmail] enqueue failed", { templateName, recipient: redact(recipient), error: error.message });
      await supabaseAdmin.from("email_send_log").insert({
        message_id: messageId,
        template_name: templateName,
        recipient_email: recipient,
        status: "failed",
        error_message: `enqueue: ${error.message}`.slice(0, 1000),
      });
      return { ok: false, reason: "enqueue_failed" };
    }

    console.log("[sendAppEmail] queued", { templateName, recipient: redact(recipient) });
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[sendAppEmail] unexpected error", { templateName, recipient: redact(recipient), msg });
    try {
      await supabaseAdmin.from("email_send_log").insert({
        message_id: messageId,
        template_name: templateName,
        recipient_email: recipient,
        status: "failed",
        error_message: msg.slice(0, 1000),
      });
    } catch {
      // best-effort log
    }
    return { ok: false, reason: "exception" };
  }
}
