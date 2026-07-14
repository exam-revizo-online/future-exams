import { useEffect, useState } from "react";
import { loadPaperProgress, savePaperProgress } from "@/lib/paper-progress";

export function ExtendedResponse({
  paperId,
  questionId,
  guidance,
  rows = 8,
  placeholder = "Write your answer here...",
}: {
  paperId: string;
  questionId: string;
  guidance?: string;
  rows?: number;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");

  useEffect(() => {
    const saved = loadPaperProgress(paperId)?.[questionId];
    if (typeof saved === "string") setValue(saved);
  }, [paperId, questionId]);

  return (
    <div className="mt-3">
      {guidance && <div className="paper-guidance">Tip: {guidance}</div>}
      <textarea
        className="paper-answer-area"
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          savePaperProgress(paperId, { [questionId]: e.target.value });
        }}
      />
    </div>
  );
}
