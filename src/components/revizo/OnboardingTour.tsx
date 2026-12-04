import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { playStepAdvance, playTourComplete } from "@/lib/sounds";

/**
 * First-login dashboard tour.
 *
 * Spotlights real dashboard elements by `data-tour` attribute, skipping any
 * step whose target isn't on the page (new accounts render fewer sections).
 * Runs once per account, tracked in localStorage, and can be replayed from
 * settings by dispatching `revizo:start-tour`.
 */

export const TOUR_EVENT = "revizo:start-tour";
const SEEN_KEY = "revizo:dashboard-tour:v1";

type Step = { target: string; title: string; body: string };

const STEPS: Step[] = [
  {
    target: "today",
    title: "Start here every day",
    body: "Today tells you the single next thing to revise, picked from your weakest evidence and your closest exam. No blank page, no guessing.",
  },
  {
    target: "verdict",
    title: "Your honest grade verdict",
    body: "This is calculated from logged revision, question accuracy and past paper marks. If the evidence is thin, Revizo says so instead of inventing a grade.",
  },
  {
    target: "quick-actions",
    title: "Jump straight into revision",
    body: "Log a session, run flashcards, open past papers or grab a practice paper, all one tap away.",
  },
  {
    target: "next-exam",
    title: "Your real exam countdown",
    body: "Pulled from the official timetable for your board and subjects, counting down to the minute.",
  },
  {
    target: "progress",
    title: "Progress at a glance",
    body: "Weekly minutes, streak and readiness. Every page on Revizo reads these same numbers, so nothing contradicts.",
  },
  {
    target: "subjects",
    title: "Subject by subject",
    body: "Each subject gets its own score and weakest topic, so you always know which one is holding your grade back.",
  },
  {
    target: "streak",
    title: "Streaks and missions",
    body: "Small daily wins. Ranks run all the way to 365 days, with milestone celebrations on the way.",
  },
  {
    target: "tools",
    title: "Everything else you need",
    body: "Flashcards, timed practice, grade boundaries, and Atlas, your AI revision coach, whenever you're stuck.",
  },
  {
    target: "library",
    title: "Your library and papers",
    body: "Anything you own, plus your subscription unlocks, always downloadable from here.",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

export function OnboardingTour({ enabled = true }: { enabled?: boolean }) {
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [done, setDone] = useState(false);

  // Steps whose target actually exists on this render of the dashboard.
  const [available, setAvailable] = useState<Step[]>([]);

  const collect = useCallback(() => {
    if (typeof document === "undefined") return [];
    return STEPS.filter((s) => document.querySelector(`[data-tour="${s.target}"]`));
  }, []);

  const start = useCallback(() => {
    const steps = collect();
    if (steps.length === 0) return;
    setAvailable(steps);
    setIndex(0);
    setDone(false);
    setRunning(true);
  }, [collect]);

  // Auto-start once per account, after the dashboard has painted its sections.
  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;
    try {
      if (localStorage.getItem(SEEN_KEY) === "1") return;
    } catch {
      return;
    }
    const t = setTimeout(start, 1200);
    return () => clearTimeout(t);
  }, [enabled, start]);

  // Manual replay.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = () => start();
    window.addEventListener(TOUR_EVENT, handler);
    return () => window.removeEventListener(TOUR_EVENT, handler);
  }, [start]);

  const step = available[index];

  const measure = useCallback(() => {
    if (!step) return;
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setRect(rectOf(el));
  }, [step]);

  useLayoutEffect(() => {
    if (!running || !step) return;
    measure();
    const id = setTimeout(measure, 420); // settle after smooth scroll
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      clearTimeout(id);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [running, step, measure]);

  const finish = useCallback((celebrate: boolean) => {
    try { localStorage.setItem(SEEN_KEY, "1"); } catch { /* ignore */ }
    if (celebrate) {
      playTourComplete();
      setDone(true);
      setTimeout(() => { setDone(false); setRunning(false); }, 2600);
    } else {
      setRunning(false);
    }
  }, []);

  const next = useCallback(() => {
    if (index + 1 >= available.length) {
      finish(true);
      return;
    }
    playStepAdvance();
    setIndex((i) => i + 1);
  }, [index, available.length, finish]);

  const tooltipStyle = useMemo(() => {
    if (!rect) return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
    const width = Math.min(360, typeof window !== "undefined" ? window.innerWidth - 32 : 360);
    const below = rect.top + rect.height + 16;
    const spaceBelow = (typeof window !== "undefined" ? window.innerHeight : 800) - below;
    const top = spaceBelow > 220 ? below : Math.max(16, rect.top - 232);
    const left = Math.min(
      Math.max(16, rect.left + rect.width / 2 - width / 2),
      (typeof window !== "undefined" ? window.innerWidth : 1200) - width - 16,
    );
    return { top, left, width };
  }, [rect]);

  if (typeof document === "undefined") return null;

  if (done) {
    return createPortal(
      <div className="fixed inset-0 z-[120] grid place-items-center pointer-events-none" aria-live="polite">
        <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" />
        {Array.from({ length: 22 }).map((_, i) => (
          <span
            key={i}
            className="absolute h-1.5 w-1.5 rounded-full bg-primary animate-welcome-spark"
            style={{
              left: `${50 + (Math.random() - 0.5) * 60}%`,
              top: `${50 + (Math.random() - 0.5) * 44}%`,
              animationDelay: `${Math.random() * 0.5}s`,
            }}
          />
        ))}
        <div className="relative rounded-3xl border border-primary/30 bg-card/80 px-8 py-7 text-center animate-in fade-in zoom-in-95 duration-500">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-primary/15">
            <Check className="h-6 w-6 text-primary" />
          </div>
          <p className="text-xl font-semibold">You&apos;re set up</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Log your first session and Revizo starts scoring you for real.
          </p>
        </div>
      </div>,
      document.body,
    );
  }

  if (!running || !step) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120]" role="dialog" aria-modal="true" aria-label="Dashboard tour">
      {/* Dimmer with a cut-out spotlight */}
      <div
        className="absolute inset-0 bg-background/80 transition-[box-shadow] duration-300"
        style={
          rect
            ? {
                clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${rect.left - 8}px ${rect.top - 8}px, ${rect.left - 8}px ${rect.top + rect.height + 8}px, ${rect.left + rect.width + 8}px ${rect.top + rect.height + 8}px, ${rect.left + rect.width + 8}px ${rect.top - 8}px, ${rect.left - 8}px ${rect.top - 8}px)`,
              }
            : undefined
        }
        onClick={() => finish(false)}
      />
      {rect && (
        <div
          className="absolute rounded-2xl border-2 border-primary/70 pointer-events-none transition-all duration-300"
          style={{
            top: rect.top - 8,
            left: rect.left - 8,
            width: rect.width + 16,
            height: rect.height + 16,
            boxShadow: "0 0 0 1px rgba(255,255,255,0.06), 0 24px 60px -20px rgba(0,0,0,0.7)",
          }}
        />
      )}

      <div
        className="absolute rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
        style={tooltipStyle}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-primary">
              Step {index + 1} of {available.length}
            </p>
            <h3 className="mt-1 text-base font-semibold">{step.title}</h3>
          </div>
          <button
            type="button"
            onClick={() => finish(false)}
            aria-label="Skip tour"
            className="text-muted-foreground hover:text-foreground shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.body}</p>

        <div className="mt-3 flex gap-1">
          {available.map((s, i) => (
            <span
              key={s.target}
              className={`h-1 flex-1 rounded-full ${i <= index ? "bg-primary" : "bg-muted"}`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => finish(false)} className="text-muted-foreground">
            Skip
          </Button>
          <div className="flex gap-2">
            {index > 0 && (
              <Button variant="outline" size="sm" onClick={() => setIndex((i) => Math.max(0, i - 1))}>
                Back
              </Button>
            )}
            <Button size="sm" className="bg-brand-gradient border-0" onClick={next}>
              {index + 1 >= available.length ? "Finish" : "Next"}
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
