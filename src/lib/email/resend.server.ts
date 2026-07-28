import * as React from "react";
import { render } from "@react-email/components";
import { TEMPLATES } from "@/lib/email-templates/registry";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend";
const FROM_ADDRESS = "Revizo Support <noreply@examrevizo.online>";
const SUPPORT_INBOX = "support@examrevizo.online";

export interface SendResendInput {
  templateName: string;
  recipientEmail: string;
  templateData?: Record<string, unknown>;
  /** Sets Reply-To so admin can reply back to the student directly. */
  replyTo?: string;
  /** Optional subject override; otherwise the template's subject is used. */
  subject?: string;
  /** Extra provider fields such as safe operational headers. */
  headers?: Record<string, string>;
}

/**
 * Sends a rendered Revizo email template through the Resend connector gateway.
 * Used for support-related emails so delivery does not depend on the internal
 * queue. Never throws, returns { ok, reason } for the caller to log.
 */
export async function sendResendEmail(
  input: SendResendInput,
): Promise<{ ok: boolean; reason?: string; id?: string }> {
  const { templateName, recipientEmail, templateData = {}, replyTo, subject, headers } = input;
  const entry = TEMPLATES[templateName];
  if (!entry) return { ok: false, reason: "unknown_template" };
  const to = entry.to ?? recipientEmail;
  if (!to) return { ok: false, reason: "no_recipient" };

  const lovableKey = process.env.LOVABLE_API_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  if (!lovableKey || !resendKey) {
    console.error("[resend] missing keys", {
      hasLovable: !!lovableKey,
      hasResend: !!resendKey,
    });
    return { ok: false, reason: "missing_keys" };
  }

  try {
    const element = React.createElement(entry.component, templateData);
    let html = await render(element);
    let text = await render(element, { plainText: true });
    // Non-marketing: strip unsubscribe placeholder.
    html = html.split("{{unsubscribe_url}}").join("");
    text = text.split("{{unsubscribe_url}}").join("");
    const finalSubject =
      subject ?? (typeof entry.subject === "function" ? entry.subject(templateData) : entry.subject);

    const body: Record<string, unknown> = {
      from: FROM_ADDRESS,
      to: [to],
      subject: finalSubject,
      html,
      text,
      headers: {
        "Auto-Submitted": "auto-generated",
        "X-Auto-Response-Suppress": "All",
        "X-Entity-Ref-ID": `${templateName}-${String(finalSubject).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80)}`,
        ...(headers ?? {}),
      },
    };
    if (replyTo) body.reply_to = replyTo;

    const res = await fetch(`${GATEWAY_URL}/emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": resendKey,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errorBody = await res.text();
      console.error(`[resend] send failed [${res.status}]`, errorBody);
      return { ok: false, reason: `http_${res.status}` };
    }
    const json = (await res.json().catch(() => ({}))) as { id?: string };
    return { ok: true, id: json.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[resend] unexpected error", msg);
    return { ok: false, reason: "exception" };
  }
}

export const RESEND_SUPPORT_INBOX = SUPPORT_INBOX;
