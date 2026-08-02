import { CalendarClock, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";
import { getResultsDayExams } from "@/lib/season-countdown";

/** Next dates that matter: real future entries only, never a passed date. */
function nextWindows() {
  return getResultsDayExams().map((e) => ({
    label: e.subject,
    iso: e.date,
    tag: new Date(e.date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Europe/London" }),
  }));
}

function useNow(seedIso: string) {
  const [now, setNow] = useState(() => new Date(seedIso).getTime());
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function fmtDelta(target: number, now: number) {
  const diff = Math.max(0, target - now);
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff / 3_600_000) % 24);
  return { d, h };
}

export function UpcomingExams() {
  const windows = useMemo(nextWindows, []);
  const now = useNow(windows[0]?.iso ?? new Date().toISOString());
  const items = windows
    .map((e) => ({ ...e, target: new Date(e.iso).getTime() }))
    .filter((e) => e.target > now)
    .slice(0, 3);


  return (
    <section className="relative container-x section-y">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
        <div className="max-w-xl">
          <div className="text-label">Upcoming</div>
          <h2 className="mt-3 text-h1 font-semibold">
            The next dates <span className="font-serif italic text-gradient">that matter</span>
          </h2>
          <p className="mt-4 text-body-lg text-muted-foreground">
            Sign in to see your personal exam timetable, days, hours and minutes counted for every paper you sit.
          </p>
        </div>
        <Button asChild variant="outline" size="lg">
          <ProtectedLink to="/timetable">
            Open exam timetable <ArrowRight className="h-4 w-4" />
          </ProtectedLink>
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-4" data-stagger>
        {items.map((e) => {
          const { d, h } = fmtDelta(e.target, now);
          return (
            <div key={e.iso} className="card-elevated p-6 group">
              <div className="flex items-center justify-between text-label">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" /> {e.tag}
                </span>
              </div>
              <div className="mt-4 text-h3">{e.label}</div>
              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-5xl font-semibold text-gradient tabular-nums">{d}</span>
                <span className="text-sm text-muted-foreground">days</span>
                <span className="ml-3 text-2xl font-semibold tabular-nums text-foreground/80">{h}</span>
                <span className="text-sm text-muted-foreground">hrs</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
