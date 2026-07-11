import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Trophy, Calendar, Plus, Check } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getMyStreak } from "@/lib/streak.functions";
import { STREAK_RANKS, getCurrentRank, getNextRank, getRankProgress } from "@/lib/streak-ranks";

export const Route = createFileRoute("/revision-tracker")({
  head: () => ({
    meta: [
      { title: "Revision Tracker — Revizo" },
      { name: "description", content: "Track your daily revision streak, weekly consistency and rank progress. Log a session in one tap." },
      { property: "og:title", content: "Revision Tracker — Revizo" },
      { property: "og:description", content: "Daily streaks, weekly heatmap and rank progress — track your revision the smart way." },
      { property: "og:url", content: "https://examrevizo.online/revision-tracker" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/revision-tracker" }],
  }),
  component: RevisionTrackerPage,
});

const LOG_KEY = "revizo:tracker:log";        // { [YYYY-MM-DD]: minutes }
const LOCAL_STREAK = "revizo:streak:local:v2"; // shared with StreakMissions

function today() { return new Date().toISOString().slice(0, 10); }
function daysAgoISO(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function readLog(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); } catch { return {}; }
}
function writeLog(l: Record<string, number>) {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(l)); } catch { /* ignore */ }
}
function bumpLocalStreak() {
  try {
    const raw = localStorage.getItem(LOCAL_STREAK);
    const prev = raw ? JSON.parse(raw) : { current: 0, longest: 0, lastISO: "" };
    if (prev.lastISO === today()) return prev;
    const y = daysAgoISO(1);
    const current = prev.lastISO === y ? (prev.current ?? 0) + 1 : 1;
    const next = { current, longest: Math.max(prev.longest ?? 0, current), lastISO: today() };
    localStorage.setItem(LOCAL_STREAK, JSON.stringify(next));
    return next;
  } catch { return { current: 1, longest: 1, lastISO: today() }; }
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
  const fetchStreak = useServerFn(getMyStreak);
  const [current, setCurrent] = useState(0);
  const [longest, setLongest] = useState(0);
  const [log, setLog] = useState<Record<string, number>>({});
  const [minutes, setMinutes] = useState(25);

  useEffect(() => {
    setLog(readLog());
    if (!user) {
      try {
        const raw = localStorage.getItem(LOCAL_STREAK);
        if (raw) { const p = JSON.parse(raw); setCurrent(p.current ?? 0); setLongest(p.longest ?? 0); }
      } catch { /* ignore */ }
      return;
    }
    let cancel = false;
    fetchStreak().then((s) => {
      if (cancel) return;
      setCurrent(s.current); setLongest(s.longest);
    }).catch(() => undefined);
    return () => { cancel = true; };
  }, [user, fetchStreak]);

  const heatmap = useMemo(() => {
    // Last 8 weeks (56 days), oldest first, in weekly columns.
    const days: { iso: string; mins: number }[] = [];
    for (let i = 55; i >= 0; i--) {
      const iso = daysAgoISO(i);
      days.push({ iso, mins: log[iso] ?? 0 });
    }
    return days;
  }, [log]);

  const weekMinutes = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += log[daysAgoISO(i)] ?? 0;
    return sum;
  }, [log]);

  const totalMinutes = useMemo(
    () => Object.values(log).reduce((a, b) => a + (b || 0), 0),
    [log],
  );

  function logSession() {
    const l = { ...readLog() };
    l[today()] = (l[today()] ?? 0) + Math.max(1, Math.min(600, minutes));
    writeLog(l);
    setLog(l);
    const s = bumpLocalStreak();
    if (!user) { setCurrent(s.current); setLongest(s.longest); }
  }

  function shade(mins: number) {
    if (mins <= 0) return "bg-muted/40";
    if (mins < 15) return "bg-primary/20";
    if (mins < 45) return "bg-primary/40";
    if (mins < 90) return "bg-primary/70";
    return "bg-primary";
  }

  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div className="aurora" aria-hidden />
      <Navbar />
      <main id="main-content" className="container-app pt-28 pb-24 relative">
        <header className="max-w-2xl">
          <p className="hairline text-sm text-muted-foreground mb-4">Progress</p>
          <h1 className="text-display font-serif tracking-tight">Revision Tracker</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Log a session, keep the streak alive, and watch the heatmap fill in.
          </p>
        </header>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Card className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Flame className="h-4 w-4 text-orange-400" /> Current streak
            </div>
            <p className="mt-2 text-4xl font-semibold">{current}<span className="text-lg text-muted-foreground"> days</span></p>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Trophy className="h-4 w-4 text-amber-400" /> Longest streak
            </div>
            <p className="mt-2 text-4xl font-semibold">{longest}<span className="text-lg text-muted-foreground"> days</span></p>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Calendar className="h-4 w-4 text-primary" /> This week
            </div>
            <p className="mt-2 text-4xl font-semibold">
              {Math.floor(weekMinutes / 60)}h <span className="text-2xl">{weekMinutes % 60}m</span>
            </p>
          </Card>
        </div>

        <Card className="mt-4 p-6">
          <RankBadge days={current} />
        </Card>

        <Card className="mt-4 p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Log a revision session</h2>
              <p className="text-sm text-muted-foreground">Quick log — updates today's streak and the heatmap.</p>
            </div>
            <div className="flex items-center gap-2">
              {[15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  onClick={() => setMinutes(m)}
                  className={`px-3 py-1.5 rounded-full text-sm border ${minutes === m ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"}`}
                >
                  {m}m
                </button>
              ))}
              <Button onClick={logSession} className="gap-2">
                {log[today()] ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                Log {minutes}m
              </Button>
            </div>
          </div>
          {log[today()] ? (
            <p className="mt-3 text-sm text-muted-foreground">
              You've logged <span className="text-foreground font-medium">{log[today()]}m</span> today. Keep going.
            </p>
          ) : null}
        </Card>

        <Card className="mt-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Last 8 weeks</h2>
            <p className="text-sm text-muted-foreground">Total logged: {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</p>
          </div>
          <div className="mt-4 grid grid-flow-col grid-rows-7 gap-1.5" style={{ gridAutoColumns: "minmax(0, 1fr)" }}>
            {heatmap.map((d) => (
              <div
                key={d.iso}
                title={`${d.iso} — ${d.mins}m`}
                className={`aspect-square rounded-[4px] ${shade(d.mins)}`}
              />
            ))}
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
    </div>
  );
}
