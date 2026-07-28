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

export interface SupportFeedbackData {
  ticketId: string;
  userEmail?: string | null;
  userName?: string | null;
  rating: number;
  feedback?: string | null;
  submittedAt: string;
}

const Email: React.FC<SupportFeedbackData> = ({
  ticketId,
  userEmail,
  userName,
  rating,
  feedback,
  submittedAt,
}) => {
  const stars = "★".repeat(rating) + "☆".repeat(Math.max(0, 5 - rating));
  return (
    <RevizoEmailShell preview={`Support feedback · ${ticketId} · ${rating}/5`} showPreferences={false}>
      <RevizoBadge tone="primary">Support feedback</RevizoBadge>
      <RevizoHeading>New feedback on ticket {ticketId}</RevizoHeading>
      <RevizoInfoBox label="Student" value={userName || userEmail || "(anonymous)"} />
      {userEmail ? <RevizoInfoBox label="Email" value={userEmail} /> : null}
      <RevizoInfoBox label="Rating" value={`${stars}  (${rating}/5)`} />
      <RevizoInfoBox label="Submitted" value={new Date(submittedAt).toLocaleString()} />
      <RevizoDivider />
      <RevizoText>
        <strong>Written feedback</strong>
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
        {feedback && feedback.trim().length > 0 ? feedback : "(no written feedback provided)"}
      </div>
    </RevizoEmailShell>
  );
};

export const template = {
  component: Email,
  subject: (d: Record<string, unknown>) => {
    const data = d as Partial<SupportFeedbackData>;
    return `Revizo Support: feedback for ${data.ticketId ?? "REV"}, ${data.rating ?? "?"}/5`;
  },
  displayName: "Support feedback (admin)",
  to: "support@examrevizo.online",
  previewData: {
    ticketId: "REV-000123",
    userEmail: "student@example.com",
    userName: "Alex",
    rating: 5,
    feedback: "Really quick response, thank you!",
    submittedAt: new Date().toISOString(),
  } satisfies SupportFeedbackData,
} satisfies TemplateEntry;

export default Email;
