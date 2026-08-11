import { Backpack } from "lucide-react";
import { useCountdown } from "@/hooks/use-countdown";

// General UK reference date for the 2026 autumn term: Tuesday 1 September 2026,
// 09:00 Europe/London (BST = UTC+1). Individual schools, colleges and sixth
// forms vary, hence the disclaimer below the timer.
export const BACK_TO_SCHOOL_2026_ISO = new Date(Date.UTC(2026, 8, 1, 8, 0, 0)).toISOString();

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/London",
});

/**
 * Back to School 2026 countdown card. Ticks every second, never shows negative
 * values, and once the date has passed the timer is hidden while the event
 * stays listed — no "it's here" messaging.
 */
export function BackToSchoolCountdown({ className = "" }: { className?: string }) {
  const { days, hours, mins, secs, diff } = useCountdown(BACK_TO_SCHOOL_2026_ISO);
  const passed = diff <= 0;

  const units: [string, number][] = [
    ["DAYS", days],
    ["HRS", hours],
    ["MIN", mins],
    ["SEC", secs],
  ];

  return (
    <div
      className={`glass rounded-3xl border border-primary/20 p-4 sm:p-5 transition-shadow duration-500 hover:shadow-[0_0_32px_oklch(0.65_0.22_295/0.28)] ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 shrink-0 rounded-xl glass-strong text-primary flex items-center justify-center">
          <Backpack className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
            UK term dates
          </div>
          <h3 className="text-sm sm:text-base font-semibold leading-tight truncate">
            🎒 Back to School 2026
          </h3>
        </div>
      </div>

      <div className="mt-1.5 text-[11px] sm:text-xs text-muted-foreground">
        {DATE_FMT.format(new Date(BACK_TO_SCHOOL_2026_ISO))}
      </div>

      {!passed && (
        <div
          className="mt-3 grid grid-cols-4 gap-1.5 sm:gap-2"
          role="timer"
          aria-live="off"
          aria-label={`Back to School 2026 in ${days} days ${hours} hours ${mins} minutes ${secs} seconds`}
        >
          {units.map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl bg-secondary/50 border border-border/40 py-2 sm:py-2.5 text-center"
            >
              <div className="text-base sm:text-xl font-semibold font-mono tabular-nums text-gradient">
                {String(Math.max(0, value)).padStart(2, "0")}
              </div>
              <div className="text-[8px] sm:text-[9px] tracking-widest text-muted-foreground">
                {label}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-3 text-[10px] sm:text-[11px] leading-relaxed text-muted-foreground">
        Exact return date varies by school, college and sixth form.
      </p>
    </div>
  );
}
