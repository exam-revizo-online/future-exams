import { useMemo } from "react";
import { ArrowRight, CalendarDays, FileText, LayoutDashboard, LineChart, Sparkles, Wand2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useCountdown } from "@/hooks/use-countdown";
import { useNextExam } from "@/hooks/use-next-exam";
import { useAuth } from "@/hooks/use-auth";
import { track } from "@/lib/analytics";

import { getNextSeasonEvent } from "@/lib/season-countdown";

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="text-4xl md:text-5xl font-semibold font-mono tabular-nums text-gradient">
        {String(value).padStart(2, "0")}
      </div>
      <div className="mt-1 text-[10px] tracking-[0.18em] text-muted-foreground">{label}</div>
    </div>
  );
}

export function Hero() {
  const { exam } = useNextExam();
  const season = useMemo(() => getNextSeasonEvent(), []);
  const { user } = useAuth();

  // If the next real exam is within ~45 days, show it.
  // Otherwise fall back to the season countdown (mocks → real → results → resits → loop).
  const examMs = new Date(exam.date).getTime() - Date.now();
  const useSeason = !(examMs > 0 && examMs < 45 * 86_400_000);

  const targetDate = useSeason ? season.date : exam.date;
  const { days, hours, mins, secs } = useCountdown(targetDate);

  const title = useSeason ? season.label : `${exam.qualification} ${exam.subject} ${exam.paperName}`;
  const subtitle = useSeason ? season.note : `${exam.board} · ${exam.paperCode}`;
  const badge = useSeason ? "Live Countdown" : "Predicted Date";


  return (
    <section className="relative overflow-hidden pt-24 pb-12 sm:pt-32 sm:pb-16 md:pt-44 md:pb-28">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-32 -right-32 h-[320px] w-[320px] sm:h-[480px] sm:w-[480px] rounded-full bg-[radial-gradient(circle,oklch(0.55_0.27_295/0.35),transparent_60%)] blur-3xl" />
      <div className="absolute top-40 -left-32 h-[280px] w-[280px] sm:h-[420px] sm:w-[420px] rounded-full bg-[radial-gradient(circle,oklch(0.6_0.22_255/0.3),transparent_60%)] blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Trusted by UK students nationwide
          </div>

          <h1 className="mt-5 text-4xl sm:text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
            Your exam season,
            <br />
            <span className="text-gradient">organised.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base sm:text-lg text-muted-foreground">
            Live UK exam countdowns, revision tools, official past papers and AI-predicted
            papers — built for GCSE, A-Level, BTEC and T-Level students.
          </p>

          {/* Value-prop chips */}
          <ul className="mt-5 flex flex-wrap gap-2 text-xs sm:text-sm">
            <li className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1.5 text-muted-foreground">
              <FileText className="h-3.5 w-3.5 text-primary" />
              <span><span className="text-foreground font-medium">100K+</span> official past papers</span>
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1.5 text-muted-foreground">
              <Wand2 className="h-3.5 w-3.5 text-primary" />
              <span>AI-predicted papers <span className="text-foreground font-medium">for 2026</span></span>
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1.5 text-muted-foreground">
              <LineChart className="h-3.5 w-3.5 text-primary" />
              <span><span className="text-foreground font-medium">Free</span> progress dashboard</span>
            </li>
          </ul>

          <div className="mt-7 flex flex-col sm:flex-row flex-wrap gap-3">
            <Button asChild size="lg" className="bg-brand-gradient border-0 text-primary-foreground hover:opacity-90 glow-blue h-12 px-6 w-full sm:w-auto">
              {user ? (
                <Link to="/dashboard" onClick={() => track("hero_cta_click", { cta: "Go to Dashboard" })}>
                  <LayoutDashboard className="mr-2 h-4 w-4" /> Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              ) : (
                <Link to="/dashboard-preview" onClick={() => track("hero_cta_click", { cta: "Try Free Dashboard" })}>
                  <LayoutDashboard className="mr-2 h-4 w-4" /> Try Free Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              )}
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 glass border-border/60 w-full sm:w-auto">
              <Link to="/past-papers" onClick={() => track("hero_cta_click", { cta: "Browse Past Papers" })}>
                <FileText className="mr-2 h-4 w-4" /> Browse Past Papers
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="h-12 px-6 w-full sm:w-auto">
              <Link to="/timetable"><CalendarDays className="mr-2 h-4 w-4" /> Exam timetable</Link>
            </Button>
          </div>

          {!user && (
            <p className="mt-3 text-xs text-muted-foreground">
              No sign-up needed — try the dashboard preview or browse past papers free.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 animate-fade-up [animation-delay:120ms]">
          <div className="relative glass rounded-3xl p-5 sm:p-6 md:p-8 glow-soft">
            <div className="absolute -inset-px rounded-3xl bg-brand-gradient opacity-20 blur-xl -z-10" />
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">
                  {useSeason ? "Up Next" : "Next Exam"}
                </div>
                <div className="mt-1 text-xl md:text-2xl font-semibold">
                  {title}
                </div>
                <div className="text-sm text-muted-foreground">{subtitle}</div>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-warning/15 text-warning border border-warning/30">
                {badge}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-4 gap-3">
              <div className="glass-strong rounded-2xl py-4"><Unit value={days} label="DAYS" /></div>
              <div className="glass-strong rounded-2xl py-4"><Unit value={hours} label="HOURS" /></div>
              <div className="glass-strong rounded-2xl py-4"><Unit value={mins} label="MINS" /></div>
              <div className="glass-strong rounded-2xl py-4"><Unit value={secs} label="SECS" /></div>
            </div>

            <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {new Date(targetDate).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
                {" · "}
                {new Date(targetDate).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })} (UK Time)
              </span>
              <span className="rounded-full glass px-2 py-0.5">London Time</span>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
