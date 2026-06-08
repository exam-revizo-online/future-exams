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
  variant?: number;
  subject?: string;
  recommendedPaper?: string;
}

interface VariantContent {
  subject: string;
  heading: string;
  body: React.ReactNode;
  cta: string;
  note?: string;
}

const variants: VariantContent[] = [
  {
    subject: "Practise like it's the real exam",
    heading: "Get closer to real exam practice",
    body: (
      <>
        <RevizoText>
          Reading notes can help, but exam practice shows you what you actually know.
        </RevizoText>
        <RevizoText>
          Revizo predicted papers are designed to help you practise realistic exam-style
          questions, improve your timing, and spot the topics you still need to work on.
        </RevizoText>
        <RevizoText>
          Use them before your exam so you can walk in feeling more prepared, more
          focused, and less unsure about what to expect.
        </RevizoText>
      </>
    ),
    cta: "View Predicted Papers",
    note: "Predicted papers are revision resources and do not guarantee exam questions or grades.",
  },
  {
    subject: "Feel more prepared before exam day",
    heading: "Stop guessing. Start practising.",
    body: (
      <>
        <RevizoText>
          One of the worst feelings before an exam is not knowing whether you've done
          enough.
        </RevizoText>
        <RevizoText>
          Predicted papers give you a clearer way to test yourself. You can practise
          exam-style questions, check your weak areas, and build confidence before the
          real thing.
        </RevizoText>
        <RevizoText>
          They're made for students who want focused practice instead of random
          last-minute revision.
        </RevizoText>
      </>
    ),
    cta: "Get Predicted Papers",
    note: "Use alongside normal revision, past papers, and teacher guidance.",
  },
  {
    subject: "Don't leave exam practice too late",
    heading: "Practise before the pressure hits",
    body: (
      <>
        <RevizoText>
          The best time to use predicted papers is before you start panicking.
        </RevizoText>
        <RevizoText>
          Revizo predicted papers help you practise realistic questions, improve exam
          timing, find weak topics, revise with more structure, and feel more confident
          before the exam.
        </RevizoText>
        <RevizoText>
          Give yourself proper exam practice while there's still time to improve.
        </RevizoText>
      </>
    ),
    cta: "Practise Now",
  },
  {
    subject: "You vs you: are you ready for exam practice?",
    heading: "Test what you actually know",
    body: (
      <>
        <RevizoText>
          Revision is not just about reading notes. It's about proving to yourself that
          you can answer exam-style questions under pressure.
        </RevizoText>
        <RevizoText>
          This is you vs you. Your focus, your timing, your weak topics, your
          preparation.
        </RevizoText>
        <RevizoText>
          Open Revizo and get a predicted paper that helps you practise properly before
          exam day.
        </RevizoText>
      </>
    ),
    cta: "Test Myself",
    note: "Predicted papers help with revision practice but do not guarantee exam content or results.",
  },
  {
    subject: "Find your weak spots before the exam does",
    heading: "Better to find gaps now than on exam day",
    body: (
      <>
        <RevizoText>
          The real exam is not the place to discover what you forgot.
        </RevizoText>
        <RevizoText>
          Predicted papers help you spot weak areas earlier, practise exam-style
          questions, and revise with more direction.
        </RevizoText>
        <RevizoText>
          Instead of guessing what to focus on next, use a predicted paper to test
          yourself and make your revision more targeted.
        </RevizoText>
      </>
    ),
    cta: "Find My Weak Areas",
  },
  {
    subject: "Can you finish under exam timing?",
    heading: "Practise timing before it matters",
    body: (
      <>
        <RevizoText>
          Knowing the content is one thing. Finishing the paper under pressure is
          another.
        </RevizoText>
        <RevizoText>
          Revizo predicted papers help you practise your timing, structure your answers,
          and get used to exam-style pressure before the real exam.
        </RevizoText>
        <RevizoText>
          The more familiar exam practice feels, the less intimidating it becomes.
        </RevizoText>
      </>
    ),
    cta: "Practise Exam Timing",
  },
];

const Email: React.FC<Props> = ({ variant = 0 }) => {
  const idx = Math.max(0, Math.min(variants.length - 1, variant));
  const v = variants[idx];
  return (
    <RevizoEmailShell preview={v.subject} marketing>
      <RevizoBadge tone="accent">Launch Price</RevizoBadge>
      <RevizoHeading>{v.heading}</RevizoHeading>
      {v.body}
      <RevizoText>
        Revizo predicted papers are available at launch pricing to help students get
        exam-style practice without overpaying.
      </RevizoText>
      <RevizoButton href={`${REVIZO_SITE_URL}/predicted`}>{v.cta}</RevizoButton>
      {v.note ? <RevizoMuted>{v.note}</RevizoMuted> : null}
    </RevizoEmailShell>
  );
};

export const PREDICTED_VARIANT_COUNT = variants.length;

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => {
    const idx = Math.max(0, Math.min(variants.length - 1, data?.variant ?? 0));
    return variants[idx].subject;
  },
  displayName: "Predicted paper promo",
  previewData: { firstName: "Alex", variant: 0, subject: "Biology" },
} satisfies TemplateEntry;

export default Email;
