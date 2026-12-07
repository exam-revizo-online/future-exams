import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Target, CalendarClock, TrendingUp, ArrowRight, Sparkles, Loader2,
  AlertTriangle, Clock, BookOpen, Flame,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useUpcomingExams } from "@/hooks/use-upcoming-exams";
import { useProgressSummary } from "@/hooks/use-progress-summary";
import { ReadinessRing, readinessState } from "@/components/revizo/ReadinessRing";
import { PageHero } from "@/components/revizo/PageHero";


export const Route = createFileRoute("/exam-progress")({
  head: () => ({
    meta: [
      { title: "Exam Progress, Revizo" },
      { name: "description", content: "Live countdowns to every upcoming exam and an automatic readiness score based on your revision log." },
      { property: "og:title", content: "Exam Progress, Revizo" },
      { property: "og:description", content: "Track how ready you are for each exam with live countdowns and an auto-calculated readiness score." },
      { property: "og:url", content: "https://examrevizo.online/exam-progress" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/exam-progress" }],
  }),
  component: ExamProgressPage,
});

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function delta(target: number, now: number) {
  const diff = Math.max(0, target - now);
  return {
    d: Math.floor(diff / 86_400_000),
    h: Math.floor((diff / 3_600_000) % 24),
    m: Math.floor((diff / 60_000) % 60),
  };
}

function ExamProgressPage() {
  const now = useNow();
  const { user } = useAuth();
  // Same shared sources as the Dashboard and Revision Tracker: one timetable
  // query, one readiness calculation, so the pages cannot contradict.
  const { exams: timetable, loading: examsLoading } = useUpcomingExams();
  const summary = useProgressSummary();
  const { readiness, hasData, loading, error, breakdownBySubject, streak } = summary;

  const exams = useMemo(
    () => timetable
      .map((e) => ({ ...e, target: new Date(e.date).getTime() }))
      .filter((e) => e.target > now)
      .sort((a, b) => a.target - b.target),
    [timetable, now],
  );

  /** First upcoming paper per subject, so a subject card can say what's next. */
  const nextBySubject = useMemo(() => {
    const map = new Map<string, (typeof exams)[number]>();
    for (const e of exams) {
      const key = e.subject.toLowerCase();
      if (!map.has(key)) map.set(key, e);
    }
    return map;
  }, [exams]);

  const nextExam = exams[0];
  const nextDelta = nextExam ? delta(nextExam.target, now) : null;
  const state = readinessState(readiness.score);

  /** What to revise next: weakest subjects first, weighted by nearest exam. */
  const nextUp = useMemo(() => {
    const weakSet = new Set(readiness.weakSubjects.map((s) => s.toLowerCase()));
    return [...readiness.perSubject]
      .sort((a, b) => {
        const wa = weakSet.has(a.subject.toLowerCase()) ? -1 : 0;
        const wb = weakSet.has(b.subject.toLowerCase()) ? -1 : 0;
        if (wa !== wb) return wa - wb;
        return a.score - b.score;
      })
      .slice(0, 3);
  }, [readiness]);

  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div className="aurora" aria-hidden />
      <Navbar />
      <main id="main-content" className="relative mx-auto max-w-6xl px-4 md:px-6 pt-28 pb-24 space-y-4">
        <PageHero
          eyebrow="Progress"
          title="Exam Progress"
          description="Automatic readiness, calculated from your revision log, not guessed."
          note={
            !user ? (
              <>
                <Link to="/sign-in" className="font-medium text-primary hover:underline">Sign in</Link> to see your personalised score.
              </>
            ) : undefined
          }
        />


        {error && (
          <Card className="p-5 border-destructive/40 bg-destructive/5">
            <p className="flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="h-4 w-4 text-destructive" /> We couldn&apos;t load your progress
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => { void summary.refresh(); }}>
              Try again
            </Button>
          </Card>
        )}

        {/* ── Readiness hero ─────────────────────────────────────── */}
        <Card className="p-6 sm:p-8 border-primary/25 bg-gradient-to-br from-primary/10 via-card/60 to-card/30">
          <div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
            <div className="flex items-center gap-5">
              {user && loading && !hasData ? (
                <div className="h-[168px] w-[168px] grid place-items-center rounded-full border border-border/60">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <ReadinessRing
                  score={readiness.score}
                  label={state.text}
                  sublabel="Readiness"
                />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-border/60 text-[10px]">
                  Estimated grade {readiness.grade}
                </Badge>
                <Badge variant="outline" className="border-border/60 text-[10px]">
                  Confidence {readiness.confidence}
                </Badge>
                <Badge variant="outline" className="border-border/60 text-[10px]">
                  <Flame className="h-3 w-3 mr-1 text-orange-400" /> {streak.current} day streak
                </Badge>
              </div>

              <h2 className={`mt-3 text-2xl font-semibold ${state.tone}`}>
                {hasData ? state.text : "No evidence yet"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground max-w-prose">
                {hasData
                  ? "This score moves only when you log real revision, questions or past paper marks."
                  : "Log one guided session and Revizo can score every subject honestly instead of guessing."}
              </p>

              {readiness.reasons.length > 0 && (
                <ul className="mt-4 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
                  {readiness.reasons.slice(0, 4).map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-primary">·</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild className="bg-brand-gradient border-0">
                  <Link to="/revision-tracker">
                    Log a session <ArrowRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/mistakes">Review my mistakes</Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* ── Next exam + what to revise next ───────────────────── */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-1">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <CalendarClock className="h-4 w-4 text-primary" /> Next exam
            </div>
            {nextExam && nextDelta ? (
              <>
                <p className="mt-2 text-xl font-semibold leading-snug">{nextExam.subject}</p>
                <p className="text-sm text-muted-foreground">{nextExam.paperName}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {nextExam.board} {nextExam.qualification} · {nextExam.paperCode}
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2 tabular-nums">
                  {([["d", nextDelta.d], ["h", nextDelta.h], ["m", nextDelta.m]] as const).map(([u, v]) => (
                    <div key={u} className="rounded-xl border border-border/60 bg-secondary/30 py-3 text-center">
                      <div className="text-2xl font-semibold">{v}</div>
                      <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{u}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                {examsLoading ? "Checking the exam timetable…" : "No upcoming exams saved yet."}
              </p>
            )}
            {!examsLoading && !nextExam && (
              <Button asChild size="sm" variant="outline" className="mt-4"><Link to="/timetable">Add my exams</Link></Button>
            )}
          </Card>

          <Card className="p-6 lg:col-span-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" /> What to revise next
                </h2>
                <p className="text-sm text-muted-foreground">
                  Ordered by weakest evidence, then by which exam lands first.
                </p>
              </div>
            </div>

            {nextUp.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Nothing to rank yet. Log a session in the{" "}
                <Link to="/revision-tracker" className="text-primary hover:underline">Revision Tracker</Link>{" "}
                and this fills in immediately.
              </p>
            ) : (
              <ol className="mt-4 space-y-3">
                {nextUp.map((s, i) => {
                  const st = readinessState(s.score);
                  const ex = nextBySubject.get(s.subject.toLowerCase());
                  const days = ex ? delta(ex.target, now).d : null;
                  const weakTopic = readiness.weakTopics.find(
                    (t) => t.subject.toLowerCase() === s.subject.toLowerCase(),
                  );
                  return (
                    <li
                      key={s.subject}
                      className="grid gap-3 rounded-2xl border border-border/60 bg-secondary/20 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] tabular-nums text-muted-foreground">{i + 1}</span>
                          <span className="font-medium truncate">{s.subject}</span>
                          <span className={`text-[11px] ${st.tone}`}>{st.text}</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {weakTopic ? `Start with ${weakTopic.topic}. ` : ""}
                          {days != null ? `${days} day${days === 1 ? "" : "s"} until ${ex?.paperName}.` : "No exam date set yet."}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline" className="sm:justify-self-end">
                        <Link
                          to="/revise/session"
                          search={weakTopic ? { subject: s.subject, topic: weakTopic.topic } : { subject: s.subject }}
                        >
                          Revise <ArrowRight className="h-3.5 w-3.5 ml-1" />
                        </Link>
                      </Button>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>

        {/* ── Subject readiness cards ───────────────────────────── */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Subject readiness</h2>
              <p className="text-sm text-muted-foreground">
                Calculated from your logged sessions, no self-rating needed.
              </p>
            </div>
            <TrendingUp className="h-5 w-5 text-muted-foreground shrink-0" />
          </div>

          {readiness.perSubject.length === 0 ? (
            <p className="mt-5 text-sm text-muted-foreground">
              Log a few study sessions in the{" "}
              <Link to="/revision-tracker" className="text-primary hover:underline">Revision Tracker</Link>{" "}
              to see your subject readiness.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {readiness.perSubject.map((s) => {
                const st = readinessState(s.score);
                const ex = nextBySubject.get(s.subject.toLowerCase());
                const days = ex ? delta(ex.target, now).d : null;
                const bd = breakdownBySubject.get(s.subject);
                return (
                  <div
                    key={s.subject}
                    className={`rounded-2xl border ${st.ring} bg-card/40 p-4`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{s.subject}</p>
                        <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                          {s.status}
                        </p>
                      </div>
                      <span className="text-2xl font-semibold tabular-nums">{s.score}</span>
                    </div>

                    <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full ${st.bar} transition-all`} style={{ width: `${s.score}%` }} />
                    </div>

                    <div className="mt-3 grid gap-1 text-xs text-muted-foreground">
                      <span className={st.tone}>{st.text}</span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        {Math.floor((bd?.totalMinutes ?? s.totalMinutes) / 60)}h{" "}
                        {(bd?.totalMinutes ?? s.totalMinutes) % 60}m logged · {s.sessions} session
                        {s.sessions === 1 ? "" : "s"}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="h-3 w-3" />
                        {s.avgPastPaper != null
                          ? `Past papers averaging ${Math.round(s.avgPastPaper)}%`
                          : s.accuracy != null
                            ? `Question accuracy ${Math.round(s.accuracy * 100)}%`
                            : "No marks logged yet"}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <CalendarClock className="h-3 w-3" />
                        {days != null
                          ? `${days} day${days === 1 ? "" : "s"} to ${ex?.paperName}`
                          : "No exam scheduled"}
                      </span>
                    </div>

                    <Button asChild size="sm" variant="ghost" className="mt-3 px-0 h-auto text-primary hover:bg-transparent">
                      <Link to="/revise/session" search={{ subject: s.subject }}>
                        Revise this subject <ArrowRight className="h-3.5 w-3.5 ml-1" />
                      </Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {(readiness.strongSubjects.length > 0 || readiness.weakSubjects.length > 0 || readiness.weakTopics.length > 0) && (
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-6">
              <h3 className="font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-400" /> Strongest right now
              </h3>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {readiness.strongSubjects.length === 0 && readiness.strongTopics.length === 0 && (
                  <li>Keep logging sessions to unlock this.</li>
                )}
                {readiness.strongSubjects.map((s) => <li key={s}>· {s}</li>)}
                {readiness.strongTopics.map((t) => <li key={t.subject + t.topic}>· {t.subject}: {t.topic}</li>)}
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold flex items-center gap-2">
                <Target className="h-4 w-4 text-amber-400" /> Needs more revision
              </h3>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {readiness.weakSubjects.length === 0 && readiness.weakTopics.length === 0 && (
                  <li>Nothing flagged yet, nice work.</li>
                )}
                {readiness.weakSubjects.map((s) => <li key={s}>· {s}</li>)}
                {readiness.weakTopics.map((t) => <li key={t.subject + t.topic}>· {t.subject}: {t.topic}</li>)}
              </ul>
            </Card>
          </div>
        )}

        {/* ── Upcoming exams ────────────────────────────────────── */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold">Upcoming exams</h2>
          <p className="text-sm text-muted-foreground">Every paper counted down to the minute.</p>
          <div className="mt-4 grid gap-3">
            {exams.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {examsLoading ? "Loading exams…" : "Nothing scheduled yet. Add your own dates in the exam timetable."}
              </p>
            )}
            {exams.map((e) => {
              const d = delta(e.target, now);
              return (
                <div
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-secondary/20 p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {e.subject} · <span className="text-muted-foreground">{e.paperName}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {e.board} {e.qualification} · {e.paperCode} ·{" "}
                      {new Date(e.date).toLocaleDateString("en-GB", {
                        weekday: "short", day: "numeric", month: "short", year: "numeric",
                        timeZone: "Europe/London",
                      })}
                    </p>
                  </div>
                  <p className="text-sm tabular-nums text-muted-foreground shrink-0">
                    {d.d}d {d.h}h {d.m}m
                  </p>
                </div>
              );
            })}
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
