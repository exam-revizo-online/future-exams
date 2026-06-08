import * as React from "react";
import {
  RevizoBadge,
  RevizoButton,
  RevizoEmailShell,
  RevizoHeading,
  RevizoInfoBox,
  RevizoText,
  REVIZO_DASHBOARD_URL,
} from "./_shared/RevizoLayout";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
  variant?: number;
  streak?: number;
  subject?: string;
}

interface VariantContent {
  subject: string;
  heading: (p: Props) => string;
  body: (p: Props) => React.ReactNode;
  cta: string;
}

const sub = (p: Props) => p.subject ?? "your subject";

const variants: VariantContent[] = [
  {
    subject: "Today is you vs you",
    heading: () => "Your only competition is yesterday's you",
    body: () => (
      <>
        <RevizoText>
          Revision is not about being perfect. It's about showing up one more time.
        </RevizoText>
        <RevizoText>
          Today is simple: beat yesterday's version of you by completing one useful
          revision task on Revizo.
        </RevizoText>
        <RevizoText>
          Review flashcards, practise a paper, check your countdown, or revise one weak
          topic. Small progress still counts.
        </RevizoText>
      </>
    ),
    cta: "Beat Yesterday's Me",
  },
  {
    subject: "You vs you. No excuses today.",
    heading: () => "This is where consistency wins",
    body: () => (
      <>
        <RevizoText>
          The students who improve are not always the ones who revise for the longest.
          They're the ones who keep coming back.
        </RevizoText>
        <RevizoText>
          Your streak is proof that you're building discipline. Don't let today be the
          day you lose momentum.
        </RevizoText>
        <RevizoText>Open Revizo and complete one focused task.</RevizoText>
      </>
    ),
    cta: "Keep My Streak Alive",
  },
  {
    subject: "Exam day is closer than you think",
    heading: () => "Today's revision is for future you",
    body: () => (
      <>
        <RevizoText>
          When exam day comes, you'll either be glad you revised today or wish you had.
        </RevizoText>
        <RevizoText>
          This is you vs you. One focused session today can help you feel more prepared,
          more organised, and less panicked later.
        </RevizoText>
        <RevizoText>Do one task. Keep moving.</RevizoText>
      </>
    ),
    cta: "Revise Now",
  },
  {
    subject: "It's still you vs you",
    heading: () => "Missed a day? Come back stronger.",
    body: () => (
      <>
        <RevizoText>
          Missing revision does not mean you've failed. Staying away is what makes it
          harder.
        </RevizoText>
        <RevizoText>
          Today is your chance to reset. Open Revizo, complete one useful task, and
          start building momentum again.
        </RevizoText>
        <RevizoText>You don't need a perfect streak. You just need to come back.</RevizoText>
      </>
    ),
    cta: "Start Again Today",
  },
  {
    subject: "You vs you",
    heading: () => "One session. One win.",
    body: () => (
      <>
        <RevizoText>Today's goal is simple.</RevizoText>
        <RevizoText>
          Open Revizo. Complete one revision task. Keep your progress moving.
        </RevizoText>
        <RevizoText>No overthinking. No waiting for motivation. Just one step forward.</RevizoText>
      </>
    ),
    cta: "Get Today's Win",
  },
  {
    subject: "Don't let yourself fall behind",
    heading: () => "The real challenge is staying consistent",
    body: () => (
      <>
        <RevizoText>
          Everyone wants to feel ready before exams. The difference is what you do
          before the pressure hits.
        </RevizoText>
        <RevizoText>
          This is you vs you: your focus, your discipline, your future results.
        </RevizoText>
        <RevizoText>
          Complete one Revizo session today and keep building the version of you that
          walks into exams prepared.
        </RevizoText>
      </>
    ),
    cta: "Continue Revising",
  },
  {
    subject: "You vs you: keep going",
    heading: (p) => `Make progress in ${sub(p)} today`,
    body: (p) => (
      <>
        <RevizoText>
          You don't need to master everything today. You just need to move forward.
        </RevizoText>
        <RevizoText>
          Open Revizo and complete one focused {sub(p)} task: review flashcards,
          practise exam-style questions, check a weak topic, or download a useful paper.
        </RevizoText>
        <RevizoText>Today is you vs you. Win the day with one session.</RevizoText>
      </>
    ),
    cta: "Revise Now",
  },
  {
    subject: "Save your streak before today ends",
    heading: () => "Don't let your progress slip",
    body: () => (
      <>
        <RevizoText>Your Revizo streak is still within reach.</RevizoText>
        <RevizoText>
          This is the moment where you either let the day pass or do one small thing
          your future self will thank you for.
        </RevizoText>
        <RevizoText>Open Revizo and complete one task before today ends.</RevizoText>
      </>
    ),
    cta: "Save My Streak",
  },
  {
    subject: "Build confidence one session at a time",
    heading: () => "You become prepared by showing up",
    body: () => (
      <>
        <RevizoText>
          Confidence does not appear on exam day. It builds every time you practise,
          test yourself, and face the topics you're unsure about.
        </RevizoText>
        <RevizoText>
          Today is another chance to prove to yourself that you're serious.
        </RevizoText>
        <RevizoText>One session. One step closer.</RevizoText>
      </>
    ),
    cta: "Build Confidence Today",
  },
  {
    subject: "Don't let future you regret today",
    heading: () => "You know what needs to be done",
    body: () => (
      <>
        <RevizoText>
          You don't need to wait until panic starts to revise.
        </RevizoText>
        <RevizoText>
          Open Revizo, pick one task, and get it done. Your future self will either
          thank you for starting now or wish you had.
        </RevizoText>
        <RevizoText>Today is you vs you.</RevizoText>
      </>
    ),
    cta: "Get It Done",
  },
];

const Email: React.FC<Props> = (props) => {
  const idx = Math.max(0, Math.min(variants.length - 1, props.variant ?? 0));
  const v = variants[idx];
  return (
    <RevizoEmailShell preview={v.subject}>
      <RevizoBadge>You vs You</RevizoBadge>
      <RevizoHeading>{v.heading(props)}</RevizoHeading>
      {typeof props.streak === "number" && props.streak > 0 ? (
        <RevizoInfoBox label="Current streak" value={`${props.streak} day${props.streak === 1 ? "" : "s"}`} />
      ) : null}
      {v.body(props)}
      <RevizoButton href={REVIZO_DASHBOARD_URL}>{v.cta}</RevizoButton>
    </RevizoEmailShell>
  );
};

export const STREAK_VARIANT_COUNT = variants.length;

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => {
    const idx = Math.max(0, Math.min(variants.length - 1, data?.variant ?? 0));
    return variants[idx].subject;
  },
  displayName: "Streak reminder",
  previewData: { firstName: "Alex", variant: 0, streak: 4, subject: "Maths" },
} satisfies TemplateEntry;

export default Email;
