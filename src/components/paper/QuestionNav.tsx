import { useEffect, useState } from "react";
import { loadPaperProgress } from "@/lib/paper-progress";

export function QuestionNav({
  paperId,
  questions,
}: {
  paperId: string;
  questions: { id: string; label: string; marks?: number }[];
}) {
  const [progress, setProgress] = useState<Record<string, unknown>>({});

  useEffect(() => {
    const read = () => setProgress(loadPaperProgress(paperId) ?? {});
    read();
    const onStorage = (e: StorageEvent) => { if (e.key === `paper:${paperId}`) read(); };
    window.addEventListener("storage", onStorage);
    const interval = window.setInterval(read, 1500);
    return () => { window.removeEventListener("storage", onStorage); window.clearInterval(interval); };
  }, [paperId]);

  const answered = questions.filter((q) => {
    const v = progress[q.id];
    return typeof v === "string" && v.trim().length > 0;
  }).length;

  return (
    <nav className="paper-nav" aria-label="Question navigation">
      <div className="mb-3">
        <p className="paper-eyebrow mb-1" style={{ color: "var(--paper-ink-soft)" }}>Progress</p>
        <p className="text-sm font-medium text-[var(--paper-ink)]">
          {answered} / {questions.length} answered
        </p>
        <div className="mt-2 h-1.5 rounded-full bg-[var(--paper-hairline)] overflow-hidden">
          <div
            className="h-full bg-[var(--paper-accent)]"
            style={{ width: `${(answered / Math.max(1, questions.length)) * 100}%` }}
          />
        </div>
      </div>
      <ul className="space-y-1">
        {questions.map((q) => {
          const v = progress[q.id];
          const isAnswered = typeof v === "string" && v.trim().length > 0;
          return (
            <li key={q.id}>
              <a
                href={`#${q.id}`}
                className="paper-nav-item"
                data-status={isAnswered ? "answered" : "unanswered"}
              >
                <span className="flex items-center gap-2">
                  <span className="dot" aria-hidden />
                  {q.label}
                </span>
                {typeof q.marks === "number" && <span className="text-xs text-[var(--paper-muted)]">[{q.marks}]</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
