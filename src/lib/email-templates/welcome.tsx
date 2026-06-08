import * as React from "react";
import {
  RevizoBadge,
  RevizoButton,
  RevizoEmailShell,
  RevizoHeading,
  RevizoMuted,
  RevizoText,
  REVIZO_DASHBOARD_URL,
} from "./_shared/RevizoLayout";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
}

const Email: React.FC<Props> = ({ firstName }) => (
  <RevizoEmailShell preview="Welcome to Revizo — let's start revising smarter.">
    <RevizoBadge>Welcome</RevizoBadge>
    <RevizoHeading>{firstName ? `Welcome to Revizo, ${firstName}` : "Welcome to Revizo"}</RevizoHeading>
    <RevizoText>
      You're in. Revizo is built to help UK students revise smarter — with live exam
      countdowns, past papers, predicted papers, flashcards, and tools that keep your
      revision focused.
    </RevizoText>
    <RevizoText>
      Open your dashboard to set your subjects, see your next exam, and start your first
      session. Small, consistent steps go further than last-minute panic.
    </RevizoText>
    <RevizoButton href={REVIZO_DASHBOARD_URL}>Open My Dashboard</RevizoButton>
    <RevizoMuted>
      You're receiving this because you created a Revizo account. You can manage your
      notification preferences anytime from your dashboard.
    </RevizoMuted>
  </RevizoEmailShell>
);

export const template = {
  component: Email,
  subject: "Welcome to Revizo",
  displayName: "Welcome",
  previewData: { firstName: "Alex" },
} satisfies TemplateEntry;

export default Email;
