import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";

// GCSE Results Day 2026 — Thursday 20 August 2026, 08:00 Europe/London
// Fixed UTC instant (BST = UTC+1 in August) so both server and client agree.
const TARGET_ISO = "2026-08-20T07:00:00Z";
const TARGET_MS = new Date(TARGET_ISO).getTime();

function useResultsCountdown() {
  // SSR-safe: start at target so initial HTML matches on both sides.
  const [now, setNow] = useState<number>(TARGET_MS);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = TARGET_MS - now;
  const arrived = diff <= 0;
  const abs = Math.max(0, diff);
  return {
    arrived,
    days: Math.floor(abs / 86_400_000),
    hours: Math.floor((abs % 86_400_000) / 3_600_000),
    mins: Math.floor((abs % 3_600_000) / 60_000),
  };
}

/** Desktop pill — sits inline in the navbar. */
export function ResultsDayCountdown({ className = "" }: { className?: string }) {
  const { arrived, days, hours, mins } = useResultsCountdown();
  const label = arrived ? "Results Day is here" : `${days}d ${hours}h ${mins}m`;
  return (
    <div
      aria-label={
        arrived
          ? "GCSE Results Day 2026 is here"
          : `GCSE Results Day 2026 in ${days} days ${hours} hours ${mins} minutes`
      }
      className={`hidden lg:inline-flex items-center gap-2 h-10 px-3 rounded-full border border-primary/25 bg-[oklch(0.2_0.06_270/0.55)] backdrop-blur-md text-xs font-medium transition-shadow duration-300 hover:shadow-[0_0_24px_oklch(0.65_0.22_295/0.45)] ${className}`}
    >
      <CalendarClock className="h-3.5 w-3.5 text-primary shrink-0" />
      <span className="text-muted-foreground whitespace-nowrap">Results Day</span>
      <span className="font-mono tabular-nums text-gradient font-semibold whitespace-nowrap">
        {label}
      </span>
    </div>
  );
}

/** Compact pill — for mobile menu / profile dropdown. */
export function ResultsDayCompact({ className = "" }: { className?: string }) {
  const { arrived, days } = useResultsCountdown();
  return (
    <div
      aria-label={
        arrived ? "GCSE Results Day 2026 is here" : `GCSE Results Day 2026 in ${days} days`
      }
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-primary/25 bg-primary/10 text-[11px] font-medium text-foreground ${className}`}
    >
      <CalendarClock className="h-3 w-3 text-primary" />
      <span className="text-muted-foreground">Results:</span>
      <span className="font-mono tabular-nums text-gradient font-semibold">
        {arrived ? "here" : `${days}d`}
      </span>
    </div>
  );
}
