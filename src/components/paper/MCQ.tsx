import { useEffect, useState, type ReactNode } from "react";
import { loadPaperProgress, savePaperProgress } from "@/lib/paper-progress";

export function MCQ({
  paperId,
  questionId,
  legend,
  options,
}: {
  paperId: string;
  questionId: string;
  legend?: string;
  options: { label: ReactNode; value: string }[];
}) {
  const [value, setValue] = useState<string>("");

  useEffect(() => {
    const saved = loadPaperProgress(paperId)?.[questionId];
    if (typeof saved === "string") setValue(saved);
  }, [paperId, questionId]);

  const onChange = (v: string) => {
    setValue(v);
    savePaperProgress(paperId, { [questionId]: v });
  };

  return (
    <fieldset className="paper-mcq mt-3">
      {legend && <legend className="sr-only">{legend}</legend>}
      {options.map((opt, i) => {
        const letter = String.fromCharCode(65 + i);
        const id = `${paperId}-${questionId}-${opt.value}`;
        return (
          <label key={opt.value} htmlFor={id}>
            <input
              id={id}
              type="radio"
              name={`${paperId}-${questionId}`}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
            />
            <span className="option-letter">{letter}</span>
            <span className="flex-1">{opt.label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
