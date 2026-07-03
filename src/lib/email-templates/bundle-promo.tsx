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
  recommendedBundle?: string;
}

interface VariantContent {
  subject: (p: Props) => string;
  heading: (p: Props) => string;
  body: (p: Props) => React.ReactNode;
  cta: (p: Props) => string;
  note?: string;
}

const subj = (p: Props) => p.subject ?? "your subject";

const variants: VariantContent[] = [
  {
    subject: () => "Save more with Revizo bundles",
    heading: () => "More practice. Better value.",
    body: () => (
      <>
        <RevizoText>
          If you're preparing for more than one paper, buying separately can add up.
        </RevizoText>
        <RevizoText>
          Revizo bundles give you multiple predicted papers together so you can practise
          more, stay organised, and get better value compared to buying each one
          individually.
        </RevizoText>
        <RevizoText>
          Perfect if you want a stronger revision plan and more exam-style practice
          before results matter.
        </RevizoText>
      </>
    ),
    cta: () => "View Bundles",
    note: "Bundles are digital revision resources. All digital purchases are non-refundable once accessed or delivered, except where required by law.",
  },
  {
    subject: () => "Building a proper exam practice plan?",
    heading: () => "Bundles are made for serious revision",
    body: () => (
      <>
        <RevizoText>
          A single predicted paper can help. A bundle gives you a fuller practice
          routine.
        </RevizoText>
        <RevizoText>
          With Revizo bundles, you can work through multiple papers, compare your weak
          areas, and build confidence across more of your course.
        </RevizoText>
        <RevizoText>
          If you want more than quick revision, bundles give you a stronger way to
          prepare.
        </RevizoText>
      </>
    ),
    cta: () => "Explore Bundles",
  },
  {
    subject: () => "Your final revision push starts here",
    heading: () => "Get more practice before exam day",
    body: () => (
      <>
        <RevizoText>
          When exams are close, every focused practice session matters.
        </RevizoText>
        <RevizoText>
          Revizo bundles help you get more exam-style practice in one place, so you can
          revise with structure instead of searching around for resources.
        </RevizoText>
        <RevizoText>
          Use them to test yourself, improve timing, and go into your exams with more
          confidence.
        </RevizoText>
      </>
    ),
    cta: () => "Get the Bundle",
  },
  {
    subject: () => "You vs you: get the practice done",
    heading: () => "The real challenge is preparation",
    body: () => (
      <>
        <RevizoText>
          Everyone wants to feel ready before exams. The difference is whether you
          actually practise before the pressure hits.
        </RevizoText>
        <RevizoText>
          A Revizo bundle gives you multiple chances to test yourself, improve your
          timing, and find the areas that need more work.
        </RevizoText>
        <RevizoText>
          This is you vs you. Get the practice done now so future you is not left
          panicking later.
        </RevizoText>
      </>
    ),
    cta: () => "Start My Bundle",
  },
  {
    subject: () => "More papers. More practice. Better value.",
    heading: () => "Get more revision in one bundle",
    body: () => (
      <>
        <RevizoText>
          If you already know you need more practice, a bundle makes more sense.
        </RevizoText>
        <RevizoText>
          Instead of buying papers one by one, Revizo bundles give you more exam-style
          practice together, helping you stay organised and save money compared to
          separate purchases.
        </RevizoText>
        <RevizoText>More structure. More practice. Better value.</RevizoText>
      </>
    ),
    cta: () => "See Bundle Deals",
  },
  {
    subject: (p) => `More ${subj(p)} practice before exam day`,
    heading: (p) => `Prepare properly for ${subj(p)}`,
    body: (p) => (
      <>
        <RevizoText>
          If {subj(p)} is one of your main exams, don't leave practice until the last
          minute.
        </RevizoText>
        <RevizoText>
          A Revizo {subj(p)} bundle gives you multiple predicted papers so you can test
          yourself, improve timing, and spot weak areas before exam day.
        </RevizoText>
        <RevizoText>
          Use it to build confidence and revise with a clearer plan.
        </RevizoText>
      </>
    ),
    cta: (p) => `View ${subj(p)} Bundles`,
  },
];

const Email: React.FC<Props> = (props) => {
  const idx = Math.max(0, Math.min(variants.length - 1, props.variant ?? 0));
  const v = variants[idx];
  return (
    <RevizoEmailShell preview={v.subject(props)} marketing>
      <RevizoBadge>Bundle Deal</RevizoBadge>
      <RevizoHeading>{v.heading(props)}</RevizoHeading>
      {v.body(props)}
      <RevizoText>
        Bundles give you more practice for better value, helping you prepare across more
        papers while keeping everything organised in one place.
      </RevizoText>
      <RevizoButton href={`${REVIZO_SITE_URL}/bundles`}>{v.cta(props)}</RevizoButton>
      {v.note ? <RevizoMuted>{v.note}</RevizoMuted> : null}
    </RevizoEmailShell>
  );
};

export const BUNDLE_VARIANT_COUNT = variants.length;

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => {
    const idx = Math.max(0, Math.min(variants.length - 1, data?.variant ?? 0));
    return variants[idx].subject(data as Props);
  },
  displayName: "Bundle promo",
  previewData: { firstName: "Alex", variant: 0, subject: "Chemistry" },
} satisfies TemplateEntry;

export default Email;
