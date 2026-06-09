import * as React from "react";
import {
  RevizoBadge,
  RevizoButton,
  RevizoEmailShell,
  RevizoHeading,
  RevizoInfoBox,
  RevizoMuted,
  RevizoText,
  REVIZO_SITE_URL,
} from "./_shared/RevizoLayout";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
  scheduledDeletionDate?: string;
  supportUrl?: string;
}

export const AccountDeletionEmail: React.FC<Props> = ({
  firstName,
  scheduledDeletionDate = "in 30 days",
  supportUrl = `${REVIZO_SITE_URL}/dashboard`,
}) => (
  <RevizoEmailShell preview="Your Revizo account deletion request has been received.">
    <RevizoBadge tone="danger">Account</RevizoBadge>
    <RevizoHeading>Your account deletion is scheduled</RevizoHeading>
    <RevizoText>
      {firstName ? `Hi ${firstName},` : "Hi,"} your Revizo account deletion request has been received.
    </RevizoText>
    <RevizoInfoBox label="Permanent deletion" value={scheduledDeletionDate} />
    <RevizoText>
      Your account is now scheduled for permanent deletion {scheduledDeletionDate}. During this
      period, your account may be restricted or marked for deletion depending on the existing
      Revizo account deletion flow.
    </RevizoText>
    <RevizoText>
      After 30 days, your account will be permanently deleted and cannot be recovered.
    </RevizoText>
    <RevizoText>
      If this was a mistake, contact Revizo support as soon as possible.
    </RevizoText>
    <RevizoButton href={supportUrl}>Contact Support</RevizoButton>
    <RevizoMuted>
      You're receiving this transactional email because a deletion request was made on your
      Revizo account.
    </RevizoMuted>
  </RevizoEmailShell>
);

export default AccountDeletionEmail;

export const template = {
  component: AccountDeletionEmail,
  subject: "Your Revizo account deletion request has been received",
  displayName: "Account deletion — scheduled",
  previewData: { firstName: "Alex", scheduledDeletionDate: "in 30 days" },
} satisfies TemplateEntry;
