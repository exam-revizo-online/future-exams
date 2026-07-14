import type { ReactNode } from "react";
import { Marks } from "./Marks";

export function QuestionCard({
  number,
  marks,
  children,
  id,
}: {
  number: number | string;
  marks?: number;
  children: ReactNode;
  id?: string;
}) {
  return (
    <article
      id={id ?? `q-${number}`}
      className="paper-question grid grid-cols-[auto_1fr_auto] items-start gap-x-5"
    >
      <div className="paper-q-number pt-1" aria-hidden>{number}</div>
      <div className="paper-q-body min-w-0">{children}</div>
      <div className="pt-1 shrink-0">{typeof marks === "number" ? <Marks value={marks} /> : null}</div>
    </article>
  );
}

export function QuestionPart({
  letter,
  marks,
  children,
}: {
  letter: string;
  marks?: number;
  children: ReactNode;
}) {
  return (
    <div className="paper-question-part grid grid-cols-[auto_1fr_auto] items-start gap-x-4">
      <span className="font-semibold text-[var(--paper-ink-soft)] pt-0.5">({letter})</span>
      <div className="min-w-0">{children}</div>
      <div className="shrink-0 pt-0.5">{typeof marks === "number" ? <Marks value={marks} /> : null}</div>
    </div>
  );
}
