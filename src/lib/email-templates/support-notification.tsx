import * as React from "react";
import {
  RevizoBadge,
  RevizoEmailShell,
  RevizoHeading,
  RevizoText,
  RevizoInfoBox,
  RevizoDivider,
} from "./_shared/RevizoLayout";
import type { TemplateEntry } from "./registry";

export interface SupportNotificationData {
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
}

const Email: React.FC<SupportNotificationData> = (props) => {
  const {
    ticketId,
    kind,
    category,
    loggedIn,
    userEmail,
    userId,
    pageUrl,
    userAgent,
    message,
    transcript,
  } = props;
  const heading =
    kind === "escalation"
      ? `Escalation, needs a human reply`
      : `New Revizo support ticket`;
  return (
    <RevizoEmailShell preview={`${heading} · ${ticketId}`} showPreferences={false}>
      <RevizoBadge tone={kind === "escalation" ? "danger" : "primary"}>
        {kind === "escalation" ? "Escalation" : "New ticket"}
      </RevizoBadge>
      <RevizoHeading>{heading}</RevizoHeading>
      <RevizoText>
        Ticket <strong>{ticketId}</strong>
        {category ? <> · Category: <strong>{category}</strong></> : null}
      </RevizoText>
      <RevizoInfoBox label="Student email" value={userEmail || "(none provided)"} />
      <RevizoText>
        Signed in: <strong>{loggedIn ? "yes" : "no"}</strong>
        {userId ? <> · User ID: <code>{userId}</code></> : null}
      </RevizoText>
      {pageUrl ? <RevizoText>Page: {pageUrl}</RevizoText> : null}
      {userAgent ? <RevizoText>Browser: {userAgent}</RevizoText> : null}
      <RevizoDivider />
      <RevizoText>
        <strong>Student message</strong>
      </RevizoText>
      <div
        style={{
          whiteSpace: "pre-wrap",
          background: "rgba(15,20,36,0.6)",
          border: "1px solid rgba(148,163,184,0.18)",
          borderRadius: 14,
          padding: "14px 16px",
          color: "#e2e8f0",
          fontSize: 14,
          lineHeight: 1.6,
        }}
      >
        {message}
      </div>
      {transcript && transcript.length > 0 ? (
        <>
          <RevizoDivider />
          <RevizoText>
            <strong>Conversation transcript</strong>
          </RevizoText>
          <div
            style={{
              background: "rgba(15,20,36,0.4)",
              border: "1px solid rgba(148,163,184,0.14)",
              borderRadius: 14,
              padding: "12px 14px",
              fontSize: 13,
              lineHeight: 1.6,
              color: "#cbd5e1",
            }}
          >
            {transcript.map((m, i) => (
              <p key={i} style={{ margin: "6px 0" }}>
                <strong>
                  {m.role === "user" ? "Student" : "Revizo Support (AI)"}:
                </strong>{" "}
                {m.content}
              </p>
            ))}
          </div>
        </>
      ) : null}
    </RevizoEmailShell>
  );
};

export const template = {
  component: Email,
  subject: (d: Record<string, unknown>) => {
    const data = d as Partial<SupportNotificationData>;
    const prefix = `Revizo Support: ${data.ticketId ?? "REV"}`;
    return data.kind === "escalation"
      ? `${prefix}, human reply needed${data.category ? `, ${data.category}` : ""}`
      : `${prefix}, new support ticket`;
  },
  displayName: "Support notification (admin)",
  to: "support@examrevizo.online",
  previewData: {
    ticketId: "REV-000123",
    kind: "escalation",
    category: "account",
    loggedIn: true,
    userEmail: "student@example.com",
    message: "I can't log in to my account after resetting my password.",
    transcript: [
      { role: "user", content: "I can't log in." },
      { role: "assistant", content: "Have you tried resetting your password?" },
    ],
  } satisfies SupportNotificationData,
} satisfies TemplateEntry;

export default Email;
