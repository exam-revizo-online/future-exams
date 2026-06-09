import * as React from "react";
import {
  RevizoBadge,
  RevizoButton,
  RevizoEmailShell,
  RevizoHeading,
  RevizoMuted,
  RevizoText,
  REVIZO_SITE_URL,
} from "./_shared/RevizoLayout";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
}

export const AccountPermanentlyDeletedEmail: React.FC<Props> = ({ firstName }) => (
  <RevizoEmailShell preview="Your Revizo account has been permanently deleted.">
    <RevizoBadge tone="danger">Account</RevizoBadge>
    <RevizoHeading>Your Revizo account is now permanently deleted</RevizoHeading>
    <RevizoText>
      {firstName ? `Hi ${firstName},` : "Hi,"} your Revizo account deletion period has ended, and
      your account has now been permanently deleted.
    </RevizoText>
    <RevizoText>
      This means your account cannot be recovered. If you want to use Revizo again in the
      future, you'll need to create a new account.
    </RevizoText>
    <RevizoText>
      For safety and account protection, the same email address cannot be reused after
      permanent deletion.
    </RevizoText>
    <RevizoButton href={REVIZO_SITE_URL}>Visit Revizo</RevizoButton>
    <RevizoMuted>
      If you believe this was a mistake, contact Revizo support.
    </RevizoMuted>
  </RevizoEmailShell>
);

export default AccountPermanentlyDeletedEmail;

export const template = {
  component: AccountPermanentlyDeletedEmail,
  subject: "Your Revizo account has been permanently deleted",
  displayName: "Account permanently deleted",
  previewData: { firstName: "Alex" },
} satisfies TemplateEntry;
