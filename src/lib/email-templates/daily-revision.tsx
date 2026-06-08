import * as React from "react";
import {
  RevizoBadge,
  RevizoButton,
  RevizoEmailShell,
  RevizoHeading,
  RevizoText,
  REVIZO_DASHBOARD_URL,
} from "./_shared/RevizoLayout";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
  variant?: number;
  subject?: string;
}

interface VariantContent {
  subject: string;
  heading: string;
  body: React.ReactNode;
  cta: string;
}

const variants: VariantContent[] = [
  {
    subject: "Keep your revision streak going today",
    heading: "Your next revision session is waiting",
    body: (
      <>
        <RevizoText>
          You don't need to revise for hours to make progress. Even one focused session
          today can help you stay sharper, remember more, and feel more prepared for
          your next exam.
        </RevizoText>
        <RevizoText>
          Revizo is built to make revision easier: find past papers quickly, practise
          with flashcards, track your revision progress, and stay focused on your
          upcoming exams.
        </RevizoText>
        <RevizoText>
          Don't let today become a blank day. Open your dashboard and get one useful
          task done.
        </RevizoText>
      </>
    ),
    cta: "Continue Revising",
  },
  {
    subject: "20 minutes today could help more than you think",
    heading: "Keep it simple. Keep moving.",
    body: (
      <>
        <RevizoText>
          Revision feels easier when you don't leave everything until the last minute.
        </RevizoText>
        <RevizoText>
          Today, try one small task: complete a short flashcard session, download one
          past paper, review one weak topic, or check your exam countdown.
        </RevizoText>
        <RevizoText>
          Small revision sessions build confidence over time. Revizo helps you stay
          organised so you know exactly what to focus on next.
        </RevizoText>
      </>
    ),
    cta: "Open My Dashboard",
  },
  {
    subject: "Your exams are getting closer",
    heading: "Don't wait until it feels urgent",
    body: (
      <>
        <RevizoText>
          The closer exams get, the harder it becomes to revise calmly.
        </RevizoText>
        <RevizoText>
          Revizo helps you prepare earlier by keeping your subjects, papers, revision
          tools, and upcoming exams in one place. Instead of guessing what to do next,
          you can open your dashboard and focus.
        </RevizoText>
        <RevizoText>
          Today is a good day to make progress before the pressure builds.
        </RevizoText>
      </>
    ),
    cta: "Start Today's Revision",
  },
];

const Email: React.FC<Props> = ({ variant = 0 }) => {
  const idx = Math.max(0, Math.min(variants.length - 1, variant));
  const v = variants[idx];
  return (
    <RevizoEmailShell preview={v.subject}>
      <RevizoBadge>Daily revision</RevizoBadge>
      <RevizoHeading>{v.heading}</RevizoHeading>
      {v.body}
      <RevizoButton href={REVIZO_DASHBOARD_URL}>{v.cta}</RevizoButton>
    </RevizoEmailShell>
  );
};

export const DAILY_VARIANT_COUNT = variants.length;

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => {
    const idx = Math.max(0, Math.min(variants.length - 1, data?.variant ?? 0));
    return variants[idx].subject;
  },
  displayName: "Daily revision",
  previewData: { firstName: "Alex", variant: 0 },
} satisfies TemplateEntry;

export default Email;
