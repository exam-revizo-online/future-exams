import { useEffect, useMemo, useState } from "react";
import { CalendarClock } from "lucide-react";
import { getNextSeasonEvent } from "@/lib/season-countdown";

// 2026 UK results days — fixed to 08:00 Europe/London (BST = UTC+1 in August).
type ResultsEvent = { id: string; label: string; short: string; iso: string };

const RESULTS_EVENTS: ResultsEvent[] = [
  {
    id: "alevel-2026",
    label: "A Level, AS & T Level Results Day",
    short: "A Level Results",
    iso: "2026-08-13T07:00:00Z",
  },
  {
    id: "gcse-2026",
    label: "GCSE Results Day",
    short: "GCSE Results",
    iso: "2026-08-20T07:00:00Z",
  },
];

function pickNextResults(nowMs: number): ResultsEvent | null {
  return (
    RESULTS_EVENTS.find((e) => new Date(e.iso).getTime() > nowMs) ?? null
  );
}

function useLiveNow(intervalMs = 1000) {
  // SSR-safe: start at a fixed reference so server and first client HTML match.
  const [now, setNow] = useState<number>(() =>
    new Date(RESULTS_EVENTS[0].iso).getTime(),
  );
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function diffParts(targetMs: number, nowMs: number) {
  const abs = Math.max(0, targetMs - nowMs);
  return {
    days: Math.floor(abs / 86_400_000),
    hours: Math.floor((abs % 86_400_000) / 3_600_000),
    mins: Math.floor((abs % 3_600_000) / 60_000),
    secs: Math.floor((abs % 60_000) / 1000),
    arrived: targetMs - nowMs <= 0,
  };
}

type Active =
  | { kind: "results"; label: string; short: string; iso: string }
  | { kind: "season"; label: string; short: string; iso: string };

function useActiveCountdown() {
  const now = useLiveNow(1000);
  const active: Active = useMemo(() => {
    const next = pickNextResults(now);
    if (next)
      return { kind: "results", label: next.label, short: next.short, iso: next.iso };
    const season = getNextSeasonEvent(new Date(now));
    return { kind: "season", label: season.label, short: season.label, iso: season.date };
  }, [now]);

  const target = new Date(active.iso).getTime();
  const parts = diffParts(target, now);
  return { ...parts, active };
}

/** Desktop pill — sits inline in the navbar. */
export function ResultsDayCountdown({ className = "" }: { className?: string }) {
  const { days, hours, mins, secs, arrived, active } = useActiveCountdown();

  const shortLabel =
    active.kind === "results"
      ? (active.event as ResultsEvent).short
      : active.event.label;
  const fullLabel =
    active.kind === "results" ? (active.event as ResultsEvent).label : active.event.label;

  const value = arrived
    ? `${fullLabel} is here`
    : `${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;

  return (
    <div
      aria-label={
        arrived
          ? `${fullLabel} is here`
          : `${fullLabel} in ${days} days ${hours} hours ${mins} minutes ${secs} seconds`
      }
      className={`hidden lg:inline-flex items-center gap-2 h-10 px-3 rounded-full border border-primary/25 bg-[oklch(0.2_0.06_270/0.55)] backdrop-blur-md text-xs font-medium transition-shadow duration-300 hover:shadow-[0_0_24px_oklch(0.65_0.22_295/0.45)] ${className}`}
    >
      <CalendarClock className="h-3.5 w-3.5 text-primary shrink-0" />
      <span className="text-muted-foreground whitespace-nowrap">{shortLabel}</span>
      <span className="font-mono tabular-nums text-gradient font-semibold whitespace-nowrap">
        {value}
      </span>
    </div>
  );
}

/** Compact pill — for mobile menu / profile dropdown. */
export function ResultsDayCompact({ className = "" }: { className?: string }) {
  const { days, arrived, active } = useActiveCountdown();
  const label =
    active.kind === "results" ? (active.event as ResultsEvent).short : "Next";
  return (
    <div
      aria-label={
        arrived
          ? `${active.event.label} is here`
          : `${active.event.label} in ${days} days`
      }
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-primary/25 bg-primary/10 text-[11px] font-medium text-foreground ${className}`}
    >
      <CalendarClock className="h-3 w-3 text-primary" />
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-mono tabular-nums text-gradient font-semibold">
        {arrived ? "here" : `${days}d`}
      </span>
    </div>
  );
}
