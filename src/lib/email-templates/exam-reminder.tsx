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
  subject?: string;
  examBoard?: string;
  daysUntilExam?: number;
  examDate?: string;
}

const Email: React.FC<Props> = ({ firstName, subject, examBoard, daysUntilExam, examDate }) => {
  const dayLabel =
    typeof daysUntilExam === "number"
      ? daysUntilExam <= 0
        ? "Today"
        : daysUntilExam === 1
        ? "Tomorrow"
        : `${daysUntilExam} days away`
      : "Coming up";

  return (
    <RevizoEmailShell preview={`${subject ?? "Your next exam"} — ${dayLabel}`}>
      <RevizoBadge tone="accent">Exam reminder</RevizoBadge>
      <RevizoHeading>
        {firstName ? `${firstName}, your exam is ${dayLabel.toLowerCase()}` : `Your exam is ${dayLabel.toLowerCase()}`}
      </RevizoHeading>
      <RevizoText>
        Use the days you have left wisely. One focused session today is worth more than
        cramming the night before.
      </RevizoText>
      {subject ? <RevizoInfoBox label="Subject" value={`${subject}${examBoard ? ` · ${examBoard}` : ""}`} /> : null}
      {examDate ? <RevizoInfoBox label="Exam date" value={examDate} /> : null}
      <RevizoText>
        Open your dashboard to review your weak topics, practise an exam-style question,
        or run a flashcard set for {subject ?? "your subject"}.
      </RevizoText>
      <RevizoButton href={REVIZO_DASHBOARD_URL}>Open My Dashboard</RevizoButton>
    </RevizoEmailShell>
  );
};

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => {
    const days = data?.daysUntilExam;
    const subj = data?.subject ?? "Your exam";
    if (typeof days === "number" && days <= 1) return `${subj} is ${days === 1 ? "tomorrow" : "today"}`;
    return `${subj} — ${days ?? "exam"} day${days === 1 ? "" : "s"} to go`;
  },
  displayName: "Exam reminder",
  previewData: { firstName: "Alex", subject: "Maths", examBoard: "AQA", daysUntilExam: 7, examDate: "Wed 14 May" },
} satisfies TemplateEntry;

export default Email;
