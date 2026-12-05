import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

const DURATION_MS = 1400;

const SYMBOLS = [
  "π", "∑", "√", "∫", "x²", "÷", "≠", "∞", // maths
  "Aa", "“ ”", "¶", // english
  "¿?", "¡Hola!", "ñ", // spanish
  "⚗️", "🧬", "🔬", // science
  "⚛️", "E=mc²", "⚡", // physics
  "⚽", "🏀", "🏃", // sport
  "🌍", "📜", "🎨", "🎵", // geography, history, art, music
];

const QUOTES = [
  "Small steps every day add up to big results.",
  "The expert in anything was once a beginner.",
  "Practise like it's the exam, sit the exam like it's practice.",
  "Don't watch the clock — do what it does. Keep going.",
  "Mistakes are proof you're trying.",
  "Revise smarter, not longer.",
  "Every past paper is a step closer to your grade.",
  "Believe you can and you're halfway there.",
];

export function PageTransitionLoader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const first = useRef(true);
  const [show, setShow] = useState(false);
  const [run, setRun] = useState(0);
  const [quote, setQuote] = useState(QUOTES[0]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (pathname.startsWith("/viewer")) return;
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    setRun((n) => n + 1);
    setShow(true);
    const t = setTimeout(() => setShow(false), DURATION_MS);
    return () => clearTimeout(t);
  }, [pathname]);

  if (!show) return null;

  return (
    <div
      key={run}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-background"
    >
      <div aria-hidden className="absolute inset-0">
        {SYMBOLS.map((s, i) => (
          <span
            key={s}
            className="revizo-float-symbol absolute select-none font-semibold text-primary/40"
            style={{
              left: `${(i * 37) % 95}%`,
              top: `${(i * 53) % 90}%`,
              fontSize: `${18 + ((i * 7) % 22)}px`,
              animationDelay: `${(i % 6) * 0.15}s`,
            }}
          >
            {s}
          </span>
        ))}
      </div>
      <div className="relative flex w-[min(90vw,26rem)] flex-col items-center gap-5 text-center">
        <p className="font-serif text-2xl font-semibold text-foreground">Revizo</p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="revizo-load-bar h-full rounded-full bg-brand-gradient" />
        </div>
        <p className="text-sm italic text-muted-foreground">“{quote}”</p>
      </div>
    </div>
  );
}
