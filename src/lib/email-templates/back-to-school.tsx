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
}

interface VariantContent {
  subject: (p: Props) => string;
  heading: (p: Props) => string;
  body: (p: Props) => React.ReactNode;
  cta: string;
  href: string;
}

const subj = (p: Props) => p.subject ?? "your subjects";

const variants: VariantContent[] = [
  {
    subject: () => "New term, clean start",
    heading: () => "Set up your year in 20 minutes",
    body: (p) => (
      <>
        <RevizoText>
          {p.firstName ? `${p.firstName}, ` : ""}the start of term is the cheapest time to get
          organised. Twenty minutes now saves weeks of panic later.
        </RevizoText>
        <RevizoText>
          Add your subjects, set a target grade for each one, and block two short revision slots
          into your week. Small and repeatable beats heroic.
        </RevizoText>
      </>
    ),
    cta: "Build my plan",
    href: `${REVIZO_SITE_URL}/guides/back-to-school`,
  },
  {
    subject: () => "Start the year with an honest baseline",
    heading: () => "One paper now tells you where you stand",
    body: (p) => (
      <>
        <RevizoText>
          Reading notes feels productive. Answering exam-style questions under time pressure is what
          actually moves grades.
        </RevizoText>
        <RevizoText>
          Sit one practice paper for {subj(p)} this month, before you have revised anything. Whatever
          you score becomes your baseline, and everything after that is measurable progress.
        </RevizoText>
      </>
    ),
    cta: "Browse practice papers",
    href: `${REVIZO_SITE_URL}/predicted`,
  },
  {
    subject: () => "Your first week back, a simple checklist",
    heading: () => "Four things to do this week",
    body: () => (
      <>
        <RevizoText>
          1. Get the specification for every subject. 2. Write down a target grade for each one.
        </RevizoText>
        <RevizoText>
          3. Book two fixed 30-minute revision slots. 4. Log your first session so you can see
          progress instead of guessing at it.
        </RevizoText>
      </>
    ),
    cta: "Open my dashboard",
    href: `${REVIZO_SITE_URL}/dashboard`,
  },
];

const Email: React.FC<Props> = (props) => {
  const idx = Math.max(0, Math.min(variants.length - 1, props.variant ?? 0));
  const v = variants[idx];
  return (
    <RevizoEmailShell preview={v.subject(props)} marketing>
      <RevizoBadge>Back to School</RevizoBadge>
      <RevizoHeading>{v.heading(props)}</RevizoHeading>
      {v.body(props)}
      <RevizoButton href={v.href}>{v.cta}</RevizoButton>
      <RevizoMuted>
        Practice papers are digital revision resources. All digital purchases are non-refundable once
        accessed or delivered, except where required by law.
      </RevizoMuted>
    </RevizoEmailShell>
  );
};

export const BACK_TO_SCHOOL_VARIANT_COUNT = variants.length;

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => {
    const idx = Math.max(0, Math.min(variants.length - 1, data?.variant ?? 0));
    return variants[idx].subject(data as Props);
  },
  displayName: "Back to school",
  previewData: { firstName: "Alex", variant: 0, subject: "Maths" },
} satisfies TemplateEntry;

export default Email;
