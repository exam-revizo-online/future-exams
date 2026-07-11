import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, CalendarClock, TrendingUp, ArrowRight, Sparkles } from "lucide-react";
import { upcomingExams } from "@/lib/exam-data";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { listMyStudySessions, type StudySessionRow } from "@/lib/study-log.functions";
import { computeReadiness } from "@/lib/readiness";

export const Route = createFileRoute("/exam-progress")({
  head: () => ({
    meta: [
      { title: "Exam Progress — Revizo" },
      { name: "description", content: "Live countdowns to every upcoming exam and an automatic readiness score based on your revision log." },
      { property: "og:title", content: "Exam Progress — Revizo" },
      { property: "og:description", content: "Track how ready you are for each exam with live countdowns and an auto-calculated readiness score." },
      { property: "og:url", content: "https://examrevizo.online/exam-progress" },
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
  const { profile } = useProfile();
  const fetchSessions = useServerFn(listMyStudySessions);
  const [sessions, setSessions] = useState<StudySessionRow[]>([]);

  useEffect(() => {
    if (!user) return;
    let cancel = false;
    fetchSessions().then((rows) => { if (!cancel) setSessions(rows); }).catch(() => undefined);
    return () => { cancel = true; };
  }, [user, fetchSessions]);

  const exams = useMemo(
    () => upcomingExams
      .map((e) => ({ ...e, target: new Date(e.date).getTime() }))
      .filter((e) => e.target > now)
      .sort((a, b) => a.target - b.target),
    [now],
  );

  const nextExam = exams[0];
  const nextDelta = nextExam ? delta(nextExam.target, now) : null;

  const readiness = useMemo(
    () => computeReadiness(sessions, {
      subjects: profile?.subjects ?? [],
      examDateISO: nextExam?.date ?? null,
    }),
    [sessions, profile?.subjects, nextExam?.date],
  );

  function label(v: number) {
    if (v >= 80) return { text: "Exam ready", tone: "text-emerald-400" };
    if (v >= 50) return { text: "On track", tone: "text-primary" };
    if (v >= 25) return { text: "Needs work", tone: "text-amber-400" };
    return { text: "Not started", tone: "text-muted-foreground" };
  }

  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div className="aurora" aria-hidden />
      <Navbar />
      <main id="main-content" className="container-app pt-28 pb-24 relative">
        <header className="max-w-2xl">
          <p className="hairline text-sm text-muted-foreground mb-4">Progress</p>
          <h1 className="text-display font-serif tracking-tight">Exam Progress</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Automatic readiness — calculated from your revision log, not guessed.
          </p>
          {!user && (
            <p className="mt-3 text-sm text-muted-foreground">
              <Link to="/sign-in" className="text-primary hover:underline">Sign in</Link> to see your personalised score.
            </p>
          )}
        </header>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Card className="p-6 md:col-span-2">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <CalendarClock className="h-4 w-4 text-primary" /> Next exam
            </div>
            {nextExam && nextDelta ? (
              <>
                <p className="mt-2 text-2xl font-semibold">{nextExam.subject} — {nextExam.paperName}</p>
                <p className="text-sm text-muted-foreground">{nextExam.board} {nextExam.qualification} · {nextExam.paperCode}</p>
                <div className="mt-4 flex items-baseline gap-4 tabular-nums">
                  <div><span className="text-3xl font-semibold">{nextDelta.d}</span><span className="text-muted-foreground text-sm"> d</span></div>
                  <div><span className="text-3xl font-semibold">{nextDelta.h}</span><span className="text-muted-foreground text-sm"> h</span></div>
                  <div><span className="text-3xl font-semibold">{nextDelta.m}</span><span className="text-muted-foreground text-sm"> m</span></div>
                </div>
              </>
            ) : (
              <p className="mt-3 text-muted-foreground">No upcoming exams in the timetable.</p>
            )}
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Target className="h-4 w-4 text-emerald-400" /> Exam readiness
            </div>
            <p className="mt-2 text-4xl font-semibold">{readiness.score}%</p>
            <p className="text-sm text-muted-foreground">Grade {readiness.grade} · {readiness.confidence}</p>
            <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${readiness.score}%` }} />
            </div>
            {readiness.reasons[0] && (
              <p className="mt-3 text-xs text-muted-foreground">{readiness.reasons[0]}</p>
            )}
          </Card>
        </div>

        <Card className="mt-4 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Subject readiness</h2>
              <p className="text-sm text-muted-foreground">Calculated from your logged sessions — no self-rating needed.</p>
            </div>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="mt-6 space-y-5">
            {readiness.perSubject.length === 0 && (
              <p className="text-sm text-muted-foreground">Log a few study sessions in the <Link to="/revision-tracker" className="text-primary hover:underline">Revision Tracker</Link> to see your subject readiness.</p>
            )}
            {readiness.perSubject.map((s) => {
              const l = label(s.score);
              return (
                <div key={s.subject} className="grid gap-2 sm:grid-cols-[220px_1fr_auto] sm:items-center">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium truncate">{s.subject}</span>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">{s.status}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary transition-all" style={{ width: `${s.score}%` }} />
                    </div>
                    <span className="tabular-nums text-sm w-10 text-right text-muted-foreground">{s.score}%</span>
                  </div>
                  <span className={`text-xs justify-self-end sm:justify-self-start sm:ml-3 ${l.tone}`}>{l.text}</span>
                </div>
              );
            })}
          </div>
        </Card>

        {(readiness.strongSubjects.length > 0 || readiness.weakSubjects.length > 0) && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Card className="p-6">
              <h3 className="font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-emerald-400" /> Strong topics</h3>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {readiness.strongSubjects.length === 0 && <li>Keep logging sessions to unlock this.</li>}
                {readiness.strongSubjects.map((s) => <li key={s}>· {s}</li>)}
                {readiness.strongTopics.map((t) => <li key={t.subject + t.topic}>· {t.subject}: {t.topic}</li>)}
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-amber-400" /> Needs more revision</h3>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {readiness.weakSubjects.length === 0 && readiness.weakTopics.length === 0 && <li>Nothing flagged yet — nice work.</li>}
                {readiness.weakSubjects.map((s) => <li key={s}>· {s}</li>)}
                {readiness.weakTopics.map((t) => <li key={t.subject + t.topic}>· {t.subject}: {t.topic}</li>)}
              </ul>
            </Card>
          </div>
        )}

        <Card className="mt-4 p-6">
          <h2 className="text-xl font-semibold">Upcoming exams</h2>
          <p className="text-sm text-muted-foreground">Every paper counted down to the minute.</p>
          <div className="mt-4 grid gap-3">
            {exams.length === 0 && (
              <p className="text-sm text-muted-foreground">Nothing scheduled — check back once the next series opens.</p>
            )}
            {exams.map((e) => {
              const d = delta(e.target, now);
              return (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
                  <div>
                    <p className="font-medium">{e.subject} · <span className="text-muted-foreground">{e.paperName}</span></p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {e.board} {e.qualification} · {e.paperCode} · {new Date(e.date).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <div className="tabular-nums text-sm text-muted-foreground">
                    <span className="text-foreground font-semibold">{d.d}</span>d
                    <span className="ml-2 text-foreground font-semibold">{d.h}</span>h
                    <span className="ml-2 text-foreground font-semibold">{d.m}</span>m
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex gap-3">
            <Button asChild variant="outline"><Link to="/timetable">Full timetable <ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild><Link to="/revision-tracker">Log a session</Link></Button>
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
