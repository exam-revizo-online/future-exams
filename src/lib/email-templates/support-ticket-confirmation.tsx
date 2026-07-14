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

export interface SupportTicketConfirmationData {
  ticketId: string;
  summary: string;
  category?: string;
  userName?: string | null;
}

const Email: React.FC<SupportTicketConfirmationData> = ({
  ticketId,
  summary,
  category,
  userName,
}) => {
  return (
    <RevizoEmailShell preview={`We've received your Revizo support request · ${ticketId}`} showPreferences={false}>
      <RevizoBadge tone="primary">Support request received</RevizoBadge>
      <RevizoHeading>Thanks{userName ? `, ${userName}` : ""}, your support request has been received</RevizoHeading>
      <RevizoText>
        Ticket number: <strong>{ticketId}</strong>
        {category ? <> · Category: <strong>{category}</strong></> : null}
      </RevizoText>
      <RevizoText>
        Our team will review your request and get back to you as soon as
        possible. As Revizo is currently managed by one person, responses
        typically take between 1 and 5 hours.
      </RevizoText>
      <RevizoDivider />
      <RevizoInfoBox label="Summary of your issue" value={summary} />
      <RevizoText>
        You don't need to do anything else, we'll reply to this email
        address once we've looked into it. If you have anything more to add,
        just reply to this email and it will be linked to your ticket.
      </RevizoText>
    </RevizoEmailShell>
  );
};

export const template = {
  component: Email,
  subject: (d: Record<string, unknown>) => {
    const data = d as Partial<SupportTicketConfirmationData>;
    return `Revizo Support: request received, ${data.ticketId ?? "REV"}`;
  },
  displayName: "Support ticket confirmation (student)",
  previewData: {
    ticketId: "REV-000123",
    summary: "I can't log in after resetting my password.",
    category: "account",
    userName: "Alex",
  } satisfies SupportTicketConfirmationData,
} satisfies TemplateEntry;

export default Email;
