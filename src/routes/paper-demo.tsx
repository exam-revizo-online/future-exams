import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import {
  PaperShell,
  PaperCover,
  InstructionsPanel,
  SectionHeader,
  QuestionCard,
  QuestionPart,
  SourceBox,
  DataTable,
  MCQ,
  ExtendedResponse,
  QuestionNav,
  MathBlock,
} from "@/components/paper";

const PAPER_ID = "revizo-demo-2026";

export const Route = createFileRoute("/paper-demo")({
  head: () => ({
    meta: [
      { title: "Sample Paper, Revizo" },
      { name: "description", content: "A sample Revizo exam paper showing the new paper design system: cover, sections, questions, sources and answer areas." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PaperDemo,
});

function PaperDemo() {
  const questions = [
    { id: "q-1", label: "Question 1", marks: 1 },
    { id: "q-2", label: "Question 2", marks: 6 },
    { id: "q-3", label: "Question 3", marks: 4 },
    { id: "q-4", label: "Question 4", marks: 12 },
  ];

  return (
    <PaperShell aside={<QuestionNav paperId={PAPER_ID} questions={questions} />}>
      <div className="paper-no-print flex justify-end mb-4">
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-md border border-[var(--paper-hairline)] bg-white px-3 py-1.5 text-sm text-[var(--paper-ink-soft)] hover:border-[var(--paper-accent)] hover:text-[var(--paper-accent)]"
        >
          <Printer className="h-4 w-4" /> Print / Save as PDF
        </button>
      </div>

      <PaperCover
        subject="Mathematics and English Literature"
        title="Sample Combined Paper"
        paperCode="REV/DEMO/01"
        level="Sample paper"
        timeAllowed="1 hour 30 minutes"
        totalMarks={23}
        session="Summer 2026"
      />

      <InstructionsPanel
        items={[
          "Answer all questions in the spaces provided.",
          "Show your working clearly for full marks.",
          "You may use a calculator in Section B only.",
          "Write in black or blue ink.",
        ]}
        info={[
          "The total mark for this paper is 23.",
          "Marks for each question are shown in brackets [ ].",
          "There are 4 questions in this paper.",
          "Read each question carefully before you begin.",
        ]}
      />

      <SectionHeader label="Section A" title="Multiple choice" totalMarks={1} />

      <QuestionCard number={1} marks={1} id="q-1">
        <p>Which of the following expressions is equivalent to <MathBlock inline tex="(x+3)^2" />?</p>
        <MCQ
          paperId={PAPER_ID}
          questionId="q-1"
          legend="Choose one option"
          options={[
            { label: <MathBlock inline tex="x^2 + 9" />, value: "a" },
            { label: <MathBlock inline tex="x^2 + 6x + 9" />, value: "b" },
            { label: <MathBlock inline tex="x^2 + 3x + 9" />, value: "c" },
            { label: <MathBlock inline tex="x^2 + 6x + 3" />, value: "d" },
          ]}
        />
      </QuestionCard>

      <SectionHeader label="Section B" title="Algebra and data" totalMarks={10} />

      <QuestionCard number={2} marks={6} id="q-2">
        <p>Solve the simultaneous equations.</p>
        <div className="my-3">
          <MathBlock tex={String.raw`\begin{aligned} 2x + 3y &= 12 \\ 4x - y &= 10 \end{aligned}`} />
        </div>
        <QuestionPart letter="a" marks={4}>
          <p>Find the values of <MathBlock inline tex="x" /> and <MathBlock inline tex="y" />.</p>
          <ExtendedResponse paperId={PAPER_ID} questionId="q-2a" rows={4} guidance="Set out your working line by line." />
        </QuestionPart>
        <QuestionPart letter="b" marks={2}>
          <p>Verify your answer by substitution.</p>
          <ExtendedResponse paperId={PAPER_ID} questionId="q-2b" rows={3} />
        </QuestionPart>
      </QuestionCard>

      <QuestionCard number={3} marks={4} id="q-3">
        <p>The table below shows the daily revision time recorded by four students in one week.</p>
        <DataTable
          caption="Revision time in minutes"
          headers={["Student", "Mon", "Tue", "Wed", "Thu", "Fri"]}
          rows={[
            ["Amir", "30", "45", "40", "35", "50"],
            ["Priya", "60", "60", "50", "70", "55"],
            ["Jamie", "20", "35", "30", "25", "40"],
            ["Zara", "45", "50", "60", "55", "65"],
          ]}
        />
        <p className="mt-3">Calculate the mean daily revision time for Zara. Give your answer to the nearest minute.</p>
        <ExtendedResponse paperId={PAPER_ID} questionId="q-3" rows={3} />
      </QuestionCard>

      <SectionHeader label="Section C" title="English literature" totalMarks={12} />

      <QuestionCard number={4} marks={12} id="q-4">
        <p>Read the source below and answer the question that follows.</p>
        <SourceBox attribution="Extract from a modern novel">
          "The library was empty in the way only a library can be, full of voices no one else could hear. She ran her fingers along the spines, listening for the one that would answer back."
        </SourceBox>
        <p>
          How does the writer use language and structure to create atmosphere in this extract?
          Support your response with close reference to the text.
        </p>
        <ExtendedResponse
          paperId={PAPER_ID}
          questionId="q-4"
          rows={12}
          guidance="Comment on word choice, sentence structure, imagery and the overall effect on the reader."
        />
      </QuestionCard>

      <footer className="mt-12 pt-6 border-t border-[var(--paper-hairline)] flex items-center justify-between text-xs text-[var(--paper-muted)]">
        <span>End of paper</span>
        <span>Revizo, {PAPER_ID}</span>
      </footer>
    </PaperShell>
  );
}
