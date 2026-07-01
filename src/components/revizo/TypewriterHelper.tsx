import { useEffect, useState } from "react";

const PHRASES = [
  "Building your exam plan…",
  "Finding the right past papers…",
  "Turning weak topics into wins…",
  "Getting your next flashcards ready…",
  "Tracking your revision streak…",
  "Helping you revise before it feels too late…",
];

const TYPE_MS = 55;
const DELETE_MS = 25;
const HOLD_MS = 1600;

export function TypewriterHelper({ className = "" }: { className?: string }) {
  const [text, setText] = useState("");
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const h = (e: MediaQueryListEvent) => setReduced(e.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);

  useEffect(() => {
    if (reduced) {
      setText(PHRASES[0]);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const run = (i: number) => {
      const target = PHRASES[i];
      let n = 0;
      const typeStep = () => {
        if (cancelled) return;
        n++;
        setText(target.slice(0, n));
        if (n < target.length) {
          timer = setTimeout(typeStep, TYPE_MS);
        } else {
          timer = setTimeout(() => deleteStep(target.length, i), HOLD_MS);
        }
      };
      const deleteStep = (len: number, currentIdx: number) => {
        if (cancelled) return;
        if (len <= 0) {
          const next = (currentIdx + 1) % PHRASES.length;
          setPhraseIdx(next);
          run(next);
          return;
        }
        setText(target.slice(0, len - 1));
        timer = setTimeout(() => deleteStep(len - 1, currentIdx), DELETE_MS);
      };
      typeStep();
    };

    run(phraseIdx);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return (
    <div
      className={`inline-flex items-center gap-1 min-h-[1.75rem] text-sm sm:text-base text-muted-foreground ${className}`}
      aria-live="polite"
    >
      <span className="tabular-nums">{text}</span>
      <span
        aria-hidden
        className="inline-block w-[2px] h-4 sm:h-5 bg-primary/80 animate-pulse ml-0.5 rounded-sm"
      />
    </div>
  );
}
