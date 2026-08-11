import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Trophy, Calendar, Plus, Sparkles, BookOpen } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { STREAK_RANKS, getCurrentRank, getNextRank, getRankProgress } from "@/lib/streak-ranks";
import { StudyLogSheet } from "@/components/revizo/StudyLogSheet";
import { PageHero } from "@/components/revizo/PageHero";

import { useProfile } from "@/hooks/use-profile";
import { useProgressSummary } from "@/hooks/use-progress-summary";
import { ReadinessRing, readinessState } from "@/components/revizo/ReadinessRing";
import type { StudySessionRow } from "@/lib/study-log.functions";

export const Route = createFileRoute("/revision-tracker")({
  head: () => ({
    meta: [
      { title: "Revision Tracker, Revizo" },
      { name: "description", content: "Guided study log, capture subject, topic, confidence and past paper scores so Revizo can measure how ready you really are." },
      { property: "og:title", content: "Revision Tracker, Revizo" },
      { property: "og:description", content: "Guided revision log, daily streaks, subject mastery, and honest readiness insights." },
      { property: "og:url", content: "https://examrevizo.online/revision-tracker" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/revision-tracker" }],
  }),
  component: RevisionTrackerPage,
});

function daysAgoISO(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function MiniStat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-secondary/30 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        {icon} {label}
      </div>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function RankBadge({ days }: { days: number }) {
  const cur = getCurrentRank(days);
  const next = getNextRank(days);
  const { pct } = getRankProgress(days);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Current rank</p>
          <p className="text-2xl font-semibold">{cur.name}</p>
        </div>
        <p className="text-sm text-muted-foreground">
          {next ? `Next: ${next.name} at ${next.days} days` : "Max rank"}
        </p>
      </div>
      <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function RevisionTrackerPage() {
  const { user } = useAuth();
  const [logOpen, setLogOpen] = useState(false);
  const [activeDay, setActiveDay] = useState(6);

  // Shared source of truth, identical to the Dashboard and Exam Progress.
  const { profile } = useProfile();
  const summary = useProgressSummary();
  const {
    sessions, readiness, weekMinutes, totalMinutes, refresh,
    streak: { current, longest },
  } = summary;

  /** Last 7 days, oldest first, with the sessions logged on each day. */
  const week = useMemo(() => {
    const byDay = new Map<string, StudySessionRow[]>();
    for (const s of sessions) {
      const iso = s.created_at.slice(0, 10);
      const arr = byDay.get(iso) ?? [];
      arr.push(s);
      byDay.set(iso, arr);
    }
    const todayISO = new Date().toISOString().slice(0, 10);
    const out: {
      iso: string; dayShort: string; label: string; mins: number;
      isToday: boolean; sessions: StudySessionRow[];
    }[] = [];
    for (let i = 6; i >= 0; i--) {
      const iso = daysAgoISO(i);
      const day = byDay.get(iso) ?? [];
      const d = new Date(`${iso}T12:00:00Z`);
      out.push({
        iso,
        dayShort: d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "Europe/London" }),
        label: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "Europe/London" }),
        mins: day.reduce((a, s) => a + s.minutes, 0),
        isToday: iso === todayISO,
        sessions: day,
      });
    }
    return out;
  }, [sessions]);

  const todayMinutes = week[6]?.mins ?? 0;
  const loggedToday = week[6]?.sessions[0] ?? null;

  const heatmap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      const iso = s.created_at.slice(0, 10);
      map.set(iso, (map.get(iso) ?? 0) + s.minutes);
    }
    const days: { iso: string; mins: number }[] = [];
    for (let i = 55; i >= 0; i--) {
      const iso = daysAgoISO(i);
      days.push({ iso, mins: map.get(iso) ?? 0 });
    }
    return days;
  }, [sessions]);


  const recentTopicsBySubject = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const s of sessions) {
      const arr = (map[s.subject] ||= []);
      if (!arr.includes(s.topic)) arr.push(s.topic);
    }
    return map;
  }, [sessions]);

  function shade(mins: number) {
    if (mins <= 0) return "bg-muted/40";
    if (mins < 15) return "bg-primary/20";
    if (mins < 45) return "bg-primary/40";
    if (mins < 90) return "bg-primary/70";
    return "bg-primary";
  }

  const recentSessions = sessions.slice(0, 5);

  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div className="aurora" aria-hidden />
      <Navbar />
      <main id="main-content" className="relative mx-auto max-w-6xl px-4 md:px-6 pt-28 pb-24">
        <PageHero
          eyebrow="Progress"
          title="Revision Tracker"
          description="Log a guided session, Revizo turns your revision into an honest readiness score."
          note={
            !user ? (
              <>
                <Link to="/sign-in" className="font-medium text-primary hover:underline">Sign in</Link> to save sessions across devices.
              </>
            ) : undefined
          }
        />


        {/* ── TODAY ───────────────────────────────────────────────── */}
        <Card className="mt-8 p-6 sm:p-8 border-primary/25 bg-gradient-to-br from-primary/10 via-card/60 to-card/30">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-primary/90">Today</p>
              <h2 className="mt-1.5 text-2xl font-semibold">
                {todayMinutes > 0
                  ? `${todayMinutes} minutes logged today`
                  : "Nothing logged yet today"}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground max-w-prose">
                {todayMinutes > 0
                  ? loggedToday
                    ? `Streak safe. Last session: ${loggedToday.subject} · ${loggedToday.topic}.`
                    : "Streak safe for today."
                  : "One 20 minute guided session keeps your streak alive and updates every score on Revizo."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button onClick={() => setLogOpen(true)} className="bg-brand-gradient border-0 gap-2" disabled={!user}>
                  <Plus className="h-4 w-4" /> {todayMinutes > 0 ? "Log another session" : "Log today's session"}
                </Button>
                <Button asChild variant="outline">
                  <Link to="/exam-progress">See exam progress</Link>
                </Button>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 max-w-md">
                <MiniStat icon={<Flame className="h-3.5 w-3.5 text-orange-400" />} label="Streak" value={`${current}d`} />
                <MiniStat icon={<Trophy className="h-3.5 w-3.5 text-amber-400" />} label="Best" value={`${longest}d`} />
                <MiniStat
                  icon={<Calendar className="h-3.5 w-3.5 text-primary" />}
                  label="This week"
                  value={`${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}m`}
                />
              </div>
            </div>

            <div className="flex flex-col items-center gap-2">
              <ReadinessRing score={readiness.score} label={readinessState(readiness.score).text} sublabel="Readiness" />
              <p className="text-xs text-muted-foreground text-center">
                Grade {readiness.grade} · confidence {readiness.confidence}
              </p>
            </div>
          </div>

          {readiness.reasons.length > 0 && (
            <ul className="mt-6 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
              {readiness.reasons.slice(0, 4).map((r, i) => (
                <li key={i} className="flex gap-2"><span className="text-primary">·</span><span>{r}</span></li>
              ))}
            </ul>
          )}
        </Card>

        {/* ── This week ───────────────────────────────────────────── */}
        <Card className="mt-4 p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">This week</h2>
              <p className="text-sm text-muted-foreground">
                {weekMinutes > 0
                  ? `${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}m across ${week.filter((d) => d.mins > 0).length} day${week.filter((d) => d.mins > 0).length === 1 ? "" : "s"}.`
                  : "No sessions logged this week yet."}
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-muted-foreground shrink-0" />
          </div>

          {/* Desktop: full week side by side */}
          <div className="mt-5 hidden sm:grid grid-cols-7 gap-2">
            {week.map((d) => (
              <div
                key={d.iso}
                className={`rounded-2xl border p-3 text-center ${
                  d.isToday ? "border-primary/50 bg-primary/10" : "border-border/60 bg-secondary/20"
                }`}
              >
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{d.dayShort}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{d.mins}</p>
                <p className="text-[10px] text-muted-foreground">mins</p>
                <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${Math.min(100, (d.mins / 90) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Mobile: day tabs */}
          <div className="mt-5 sm:hidden">
            <div className="grid grid-cols-7 gap-1">
              {week.map((d, i) => (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setActiveDay(i)}
                  className={`rounded-xl border py-2 text-center text-[11px] ${
                    i === activeDay ? "border-primary/60 bg-primary/15 text-foreground" : "border-border/60 text-muted-foreground"
                  }`}
                >
                  {d.dayShort[0]}
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-2xl border border-border/60 bg-secondary/20 p-4">
              <p className="text-sm font-medium">
                {week[activeDay]?.label}
                {week[activeDay]?.isToday ? " · today" : ""}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {week[activeDay]?.mins ?? 0}
                <span className="text-sm text-muted-foreground"> mins</span>
              </p>
              {(week[activeDay]?.sessions.length ?? 0) === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">No session logged on this day.</p>
              ) : (
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {week[activeDay]!.sessions.map((s) => (
                    <li key={s.id}>· {s.subject}: {s.topic} ({s.minutes}m)</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card className="mt-4 p-6">
          <RankBadge days={current} />
        </Card>

        {recentSessions.length > 0 && (
          <Card className="mt-4 p-6">
            <h2 className="text-xl font-semibold flex items-center gap-2"><BookOpen className="h-5 w-5 text-primary" /> Recent sessions</h2>
            <div className="mt-4 divide-y divide-border/60">
              {recentSessions.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{s.subject} · <span className="text-muted-foreground">{s.topic}</span></div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(s.created_at).toLocaleDateString("en-GB")} · {s.minutes}m · conf {s.confidence}/5
                      {s.did_questions ? ` · ${s.questions_correct}/${s.questions_total} qs` : ""}
                      {s.did_past_paper ? ` · paper ${s.past_paper_percent}%` : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="mt-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Last 8 weeks</h2>
            <p className="text-sm text-muted-foreground">Total logged: {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</p>
          </div>
          {/* Fixed-size cells: a 1fr grid stretched them into huge blank blocks. */}
          <div className="mt-4 overflow-x-auto pb-1">
            <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
              {heatmap.map((d) => (
                <div
                  key={d.iso}
                  title={`${d.iso}, ${d.mins}m`}
                  className={`h-3.5 w-3.5 rounded-[3px] ${shade(d.mins)}`}
                />
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <span>Less</span>
            <span className="h-3 w-3 rounded-[3px] bg-muted/40" />
            <span className="h-3 w-3 rounded-[3px] bg-primary/20" />
            <span className="h-3 w-3 rounded-[3px] bg-primary/40" />
            <span className="h-3 w-3 rounded-[3px] bg-primary/70" />
            <span className="h-3 w-3 rounded-[3px] bg-primary" />
            <span>More</span>
          </div>
        </Card>

        <Card className="mt-4 p-6">
          <h2 className="text-xl font-semibold">All ranks</h2>
          <p className="text-sm text-muted-foreground">13 ranks up to 365 days.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {STREAK_RANKS.map((r) => {
              const reached = current >= r.days;
              return (
                <div key={r.days} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${reached ? "border-primary/40 bg-primary/5" : "border-border"}`}>
                  <span className={reached ? "text-foreground" : "text-muted-foreground"}>{r.name}</span>
                  <span className="text-xs text-muted-foreground">{r.days}d</span>
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex gap-3">
            <Button asChild variant="outline"><Link to="/exam-progress">Exam progress</Link></Button>
            <Button asChild><Link to="/past-papers">Practise a paper</Link></Button>
          </div>
        </Card>
      </main>
      <Footer />

      <StudyLogSheet
        open={logOpen}
        onOpenChange={setLogOpen}
        subjects={profile?.subjects ?? []}
        recentTopicsBySubject={recentTopicsBySubject}
        onLogged={refresh}
      />
    </div>
  );
}
