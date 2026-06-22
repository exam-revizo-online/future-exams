import { useMemo } from "react";
import { ArrowRight, CalendarDays, FileText, LayoutDashboard, LineChart, Sparkles, Wand2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useCountdown } from "@/hooks/use-countdown";
import { useNextExam } from "@/hooks/use-next-exam";
import { useAuth } from "@/hooks/use-auth";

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
    <section className="relative overflow-hidden pt-36 pb-20 md:pt-44 md:pb-28">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-32 -right-32 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,oklch(0.55_0.27_295/0.35),transparent_60%)] blur-3xl" />
      <div className="absolute top-40 -left-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,oklch(0.6_0.22_255/0.3),transparent_60%)] blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-6 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Trusted by UK students nationwide
          </div>

          <h1 className="mt-6 text-5xl md:text-7xl font-semibold tracking-tight leading-[1.05]">
            Your exam season,
            <br />
            <span className="text-gradient">organised.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Track live UK exam countdowns, plan revision, download past papers and unlock
            premium predicted papers — all in one calm dashboard.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-brand-gradient border-0 text-primary-foreground hover:opacity-90 glow-blue h-12 px-6">
              {user ? (
                <Link to="/dashboard"><LayoutDashboard className="mr-2 h-4 w-4" /> Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" /></Link>
              ) : (
                <Link to="/sign-up">Get Started <ArrowRight className="ml-2 h-4 w-4" /></Link>
              )}
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 glass border-border/60">
              <Link to="/timetable"><CalendarDays className="mr-2 h-4 w-4" /> View Exam Timetable</Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5 animate-fade-up [animation-delay:120ms]">
          <div className="relative glass rounded-3xl p-6 md:p-8 glow-soft">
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
