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
  /** 0 = A-Level/AS/T-Level, 1 = GCSE, 2 = missed grades support */
  variant?: number;
  resultsDate?: string;
}

interface VariantContent {
  subject: string;
  badge: string;
  heading: string;
  body: (p: Props) => React.ReactNode;
  cta: string;
  href: string;
}

const variants: VariantContent[] = [
  {
    subject: "A-Level Results Day, everything you need to know",
    badge: "Results Day",
    heading: "A-Level Results Day is nearly here",
    body: (p) => (
      <>
        <RevizoText>
          {p.firstName ? `${p.firstName}, ` : ""}A-Level, AS and T-Level results are released from
          8:00am UK time{p.resultsDate ? ` on ${p.resultsDate}` : ""}.
        </RevizoText>
        <RevizoText>
          Our guide walks through the timings, what UCAS Track will and will not show, how Clearing
          works, and what to do if your grades are not what you hoped.
        </RevizoText>
        <RevizoText>Read it before the morning so nothing catches you off guard.</RevizoText>
      </>
    ),
    cta: "Read the A-Level guide",
    href: `${REVIZO_SITE_URL}/guides/a-level-results-day`,
  },
  {
    subject: "GCSE Results Day, your walkthrough",
    badge: "Results Day",
    heading: "GCSE Results Day, what actually happens",
    body: (p) => (
      <>
        <RevizoText>
          {p.firstName ? `${p.firstName}, ` : ""}GCSE results are released from 8:00am UK time
          {p.resultsDate ? ` on ${p.resultsDate}` : ""}.
        </RevizoText>
        <RevizoText>
          We explain what the 9-1 grades mean, what sixth forms and colleges typically ask for,
          how reviews of marking work, and the resit options for English and Maths.
        </RevizoText>
        <RevizoText>Calm, clear, no scare stories.</RevizoText>
      </>
    ),
    cta: "Read the GCSE guide",
    href: `${REVIZO_SITE_URL}/guides/gcse-results-day`,
  },
  {
    subject: "Didn't get the grades? Here are your options",
    badge: "Results Day support",
    heading: "Missed your grades? You still have options",
    body: (p) => (
      <>
        <RevizoText>
          {p.firstName ? `${p.firstName}, ` : ""}missing a target grade is not the end of anything,
          and several routes forward open on results day itself.
        </RevizoText>
        <RevizoText>
          Our guide covers reviews of marking, Clearing, autumn and November resits, apprenticeships
          and T-Levels, plus how to build a stronger plan for next time.
        </RevizoText>
      </>
    ),
    cta: "See every option",
    href: `${REVIZO_SITE_URL}/guides/results-day-no-grades`,
  },
];

const Email: React.FC<Props> = (props) => {
  const idx = Math.max(0, Math.min(variants.length - 1, props.variant ?? 0));
  const v = variants[idx];
  return (
    <RevizoEmailShell preview={v.subject}>
      <RevizoBadge>{v.badge}</RevizoBadge>
      <RevizoHeading>{v.heading}</RevizoHeading>
      {v.body(props)}
      <RevizoButton href={v.href}>{v.cta}</RevizoButton>
      <RevizoMuted>
        Results dates follow the JCQ calendar: A-Level, AS and T-Level results on the third Thursday
        of August, GCSE results the following Thursday.
      </RevizoMuted>
    </RevizoEmailShell>
  );
};

export const RESULTS_DAY_VARIANT_COUNT = variants.length;

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => {
    const idx = Math.max(0, Math.min(variants.length - 1, data?.variant ?? 0));
    return variants[idx].subject;
  },
  displayName: "Results day",
  previewData: { firstName: "Alex", variant: 0, resultsDate: "13 August 2026" },
} satisfies TemplateEntry;

export default Email;
