import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Trophy, Calendar, Plus, Sparkles, BookOpen } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getMyStreak } from "@/lib/streak.functions";
import { STREAK_RANKS, getCurrentRank, getNextRank, getRankProgress } from "@/lib/streak-ranks";
import { listMyStudySessions, type StudySessionRow } from "@/lib/study-log.functions";
import { StudyLogSheet } from "@/components/revizo/StudyLogSheet";
import { useProfile } from "@/hooks/use-profile";
import { computeReadiness } from "@/lib/readiness";

export const Route = createFileRoute("/revision-tracker")({
  head: () => ({
    meta: [
      { title: "Revision Tracker — Revizo" },
      { name: "description", content: "Guided study log — capture subject, topic, confidence and past paper scores so Revizo can measure how ready you really are." },
      { property: "og:title", content: "Revision Tracker — Revizo" },
      { property: "og:description", content: "Guided revision log — daily streaks, subject mastery, and honest readiness insights." },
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
  const { profile } = useProfile();
  const fetchStreak = useServerFn(getMyStreak);
  const fetchSessions = useServerFn(listMyStudySessions);
  const [current, setCurrent] = useState(0);
  const [longest, setLongest] = useState(0);
  const [sessions, setSessions] = useState<StudySessionRow[]>([]);
  const [logOpen, setLogOpen] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const [s, ss] = await Promise.all([fetchStreak(), fetchSessions()]);
      setCurrent(s.current); setLongest(s.longest);
      setSessions(ss);
    } catch { /* ignore */ }
  }, [user, fetchStreak, fetchSessions]);

  useEffect(() => { void refresh(); }, [refresh]);

  const readiness = useMemo(
    () => computeReadiness(sessions, { subjects: profile?.subjects ?? [] }),
    [sessions, profile?.subjects],
  );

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

  const weekMinutes = useMemo(() => {
    const cutoff = Date.now() - 7 * 86_400_000;
    return sessions.filter((s) => new Date(s.created_at).getTime() >= cutoff)
      .reduce((a, s) => a + s.minutes, 0);
  }, [sessions]);

  const totalMinutes = useMemo(
    () => sessions.reduce((a, s) => a + s.minutes, 0),
    [sessions],
  );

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
      <main id="main-content" className="container-app pt-28 pb-24 relative">
        <header className="max-w-2xl">
          <p className="hairline text-sm text-muted-foreground mb-4">Progress</p>
          <h1 className="text-display font-serif tracking-tight">Revision Tracker</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Log a guided session — Revizo turns your revision into an honest readiness score.
          </p>
          {!user && (
            <p className="mt-3 text-sm text-muted-foreground">
              <Link to="/sign-in" className="text-primary hover:underline">Sign in</Link> to save sessions across devices.
            </p>
          )}
        </header>

        <div className="mt-8">
          <Button size="lg" onClick={() => setLogOpen(true)} className="bg-brand-gradient border-0 gap-2" disabled={!user}>
            <Plus className="h-4 w-4" /> Log a study session
          </Button>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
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
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Sparkles className="h-4 w-4 text-primary" /> Exam readiness
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <p className="text-5xl font-semibold">{readiness.score}%</p>
            <span className="text-sm text-muted-foreground">Estimated grade <span className="text-foreground font-medium">{readiness.grade}</span> · confidence {readiness.confidence}</span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: `${readiness.score}%` }} />
          </div>
          {readiness.reasons.length > 0 && (
            <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
              {readiness.reasons.map((r, i) => <li key={i}>· {r}</li>)}
            </ul>
          )}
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
