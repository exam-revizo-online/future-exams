import { useEffect, useMemo, useState } from "react";
import { CalendarClock, ChevronDown } from "lucide-react";
import { getNextSeasonEvent } from "@/lib/season-countdown";
import { isResultsDaySeason } from "@/lib/results-day-visibility";

// UK results days, derived dynamically for any year so the countdown never
// goes stale or negative once August passes. Released 08:00 Europe/London
// (BST = UTC+1 in August). A Level results fall on the Thursday between
// 13 and 19 August; GCSE results are the following Thursday.
type ResultsEvent = { id: string; label: string; short: string; iso: string };

function aLevelResultsDay(year: number): Date {
  for (let day = 13; day <= 19; day++) {
    const d = new Date(Date.UTC(year, 7, day, 7, 0, 0));
    if (d.getUTCDay() === 4) return d;
  }
  return new Date(Date.UTC(year, 7, 15, 7, 0, 0));
}

function resultsEventsFor(year: number): ResultsEvent[] {
  const aLevel = aLevelResultsDay(year);
  const gcse = new Date(aLevel.getTime() + 7 * 86_400_000);
  return [
    {
      id: `alevel-${year}`,
      label: "A Level, AS & T Level Results Day",
      short: "A Level Results",
      iso: aLevel.toISOString(),
    },
    {
      id: `gcse-${year}`,
      label: "GCSE Results Day",
      short: "GCSE Results",
      iso: gcse.toISOString(),
    },
  ];
}

/** The current results cycle: this year's if still ahead, otherwise next year's. */
function resultsCycle(nowMs: number): ResultsEvent[] {
  const year = new Date(nowMs).getUTCFullYear();
  const thisYear = resultsEventsFor(year);
  const lastOfCycle = new Date(thisYear[1].iso).getTime();
  return lastOfCycle > nowMs ? thisYear : resultsEventsFor(year + 1);
}

// Stable SSR reference cycle (year only, so server/client agree).
const RESULTS_EVENTS: ResultsEvent[] = resultsEventsFor(new Date().getUTCFullYear());

function pickNextResults(nowMs: number): ResultsEvent | null {
  return resultsCycle(nowMs).find((e) => new Date(e.iso).getTime() > nowMs) ?? null;
}

function useLiveNow(intervalMs = 1000) {
  // SSR-safe: start at a fixed reference so server and first client HTML match.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useResultsDayVisible() {
  const now = useLiveNow(60_000);
  return now !== null && isResultsDaySeason(new Date(now));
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
  const liveNow = useLiveNow(1000);
  const now = liveNow ?? new Date(RESULTS_EVENTS[0].iso).getTime();
  const active: Active = useMemo(() => {
    const next = pickNextResults(now);
    if (next)
      return { kind: "results", label: next.label, short: next.short, iso: next.iso };
    const season = getNextSeasonEvent(new Date(now));
    return { kind: "season", label: season.label, short: season.label, iso: season.date };
  }, [now]);

  const target = new Date(active.iso).getTime();
  const parts = diffParts(target, now);
  return { ...parts, active, now, visible: liveNow !== null && isResultsDaySeason(new Date(liveNow)) };
}

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/London",
});

function fmtCountdown(p: ReturnType<typeof diffParts>) {
  return `${p.days}d ${String(p.hours).padStart(2, "0")}h ${String(p.mins).padStart(2, "0")}m ${String(p.secs).padStart(2, "0")}s`;
}

/** Shared list of both results days, with the live one highlighted. */
function ResultsBreakdown({ nowMs, activeIso }: { nowMs: number; activeIso: string }) {
  return (
    <div className="space-y-2">
      {resultsCycle(nowMs).map((e) => {
        const target = new Date(e.iso).getTime();
        const parts = diffParts(target, nowMs);
        const isPrimary = e.iso === activeIso;
        const passed = parts.arrived;
        return (
          <div
            key={e.id}
            className={`rounded-xl border px-3 py-2.5 transition-colors ${
              isPrimary
                ? "border-primary/40 bg-primary/10"
                : "border-border/50 bg-background/40"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-foreground truncate">{e.short} Day</span>
              {isPrimary && (
                <span className="shrink-0 rounded-full bg-brand-gradient px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary-foreground">
                  Counting down
                </span>
              )}
            </div>
            <div className="mt-1 text-[11px] text-muted-foreground">
              {DATE_FMT.format(new Date(e.iso))}
            </div>
            <div className="mt-1 font-mono tabular-nums text-xs font-semibold text-gradient">
              {passed ? "Results released" : fmtCountdown(parts)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Desktop pill with hover popover, sits inline in the navbar. */
export function ResultsDayCountdown({ className = "" }: { className?: string }) {
  const { days, hours, mins, secs, arrived, active, now, visible } = useActiveCountdown();
  const [open, setOpen] = useState(false);

  if (!visible) return null;

  const value = arrived
    ? `${active.label} is here`
    : `${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;

  return (
    <div
      className={`relative hidden lg:inline-flex ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={
          arrived
            ? `${active.label} is here`
            : `${active.label} in ${days} days ${hours} hours ${mins} minutes ${secs} seconds`
        }
        onClick={() => setOpen((o) => !o)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex items-center gap-2 h-10 px-3 rounded-full border border-primary/25 bg-[oklch(0.2_0.06_270/0.55)] backdrop-blur-md text-xs font-medium transition-shadow duration-300 hover:shadow-[0_0_24px_oklch(0.65_0.22_295/0.45)]"
      >
        <CalendarClock className="h-3.5 w-3.5 text-primary shrink-0" />
        <span className="text-muted-foreground whitespace-nowrap">
          {active.kind === "results" ? `${active.short} Day in` : `${active.label} in`}
        </span>
        <span className="font-mono tabular-nums text-gradient font-semibold whitespace-nowrap">
          {value}
        </span>
        <ChevronDown
          className={`h-3 w-3 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Exam results days"
          className="absolute right-0 top-full z-50 mt-2 w-[19rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-border/60 bg-popover/95 p-3 shadow-2xl backdrop-blur-xl animate-fade-in"
        >
          <div className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Exam Results Countdown
          </div>
          <ResultsBreakdown nowMs={now} activeIso={active.iso} />
          <p className="mt-2 px-1 text-[10px] text-muted-foreground">
            Results are released from 8:00am UK time.
          </p>
        </div>
      )}
    </div>
  );
}

/** Compact pill, tap-to-expand, for mobile menu / profile dropdown. */
export function ResultsDayCompact({ className = "" }: { className?: string }) {
  const { days, arrived, active, now, visible } = useActiveCountdown();
  const [open, setOpen] = useState(false);
  if (!visible) return null;
  const label = active.kind === "results" ? `${active.short} Day in` : `${active.label} in`;

  return (
    <div className={`w-full ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        aria-label={arrived ? `${active.label} is here` : `${active.label} in ${days} days`}
        className="inline-flex w-full items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-foreground"
      >
        <CalendarClock className="h-3 w-3 shrink-0 text-primary" />
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums text-gradient font-semibold">
          {arrived ? "today" : `${days} days`}
        </span>
        <ChevronDown
          className={`ml-auto h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="mt-2 animate-fade-in">
          <ResultsBreakdown nowMs={now} activeIso={active.iso} />
        </div>
      )}
    </div>
  );
}

