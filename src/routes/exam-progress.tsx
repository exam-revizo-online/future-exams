import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, CalendarClock, TrendingUp, ArrowRight } from "lucide-react";
import { upcomingExams } from "@/lib/exam-data";
import { SUBJECTS } from "@/lib/subjects-data";

export const Route = createFileRoute("/exam-progress")({
  head: () => ({
    meta: [
      { title: "Exam Progress — Revizo" },
      { name: "description", content: "Live countdowns to every upcoming exam, self-rated readiness per subject, and an overall exam-ready score." },
      { property: "og:title", content: "Exam Progress — Revizo" },
      { property: "og:description", content: "Track how ready you are for each exam with live countdowns and a readiness score." },
      { property: "og:url", content: "https://examrevizo.online/exam-progress" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/exam-progress" }],
  }),
  component: ExamProgressPage,
});

const READY_KEY = "revizo:readiness"; // { [subjectSlug]: 0..100 }

function readMap(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(READY_KEY) || "{}"); } catch { return {}; }
}
function writeMap(m: Record<string, number>) {
  try { localStorage.setItem(READY_KEY, JSON.stringify(m)); } catch { /* ignore */ }
}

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
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff / 3_600_000) % 24);
  const m = Math.floor((diff / 60_000) % 60);
  return { d, h, m };
}

function ExamProgressPage() {
  const now = useNow();
  const [ready, setReady] = useState<Record<string, number>>({});

  useEffect(() => { setReady(readMap()); }, []);

  const exams = useMemo(
    () => upcomingExams
      .map((e) => ({ ...e, target: new Date(e.date).getTime() }))
      .filter((e) => e.target > now)
      .sort((a, b) => a.target - b.target),
    [now],
  );

  const overall = useMemo(() => {
    const vals = Object.values(ready);
    if (!vals.length) return 0;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }, [ready]);

  const nextExam = exams[0];
  const nextDelta = nextExam ? delta(nextExam.target, now) : null;

  function setValue(slug: string, v: number) {
    const m = { ...ready, [slug]: v };
    setReady(m); writeMap(m);
  }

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
            Honest, one-glance view: how close is each exam and how ready are you for it?
          </p>
        </header>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Card className="p-6 md:col-span-2">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <CalendarClock className="h-4 w-4 text-primary" /> Next exam
            </div>
            {nextExam && nextDelta ? (
              <>
                <p className="mt-2 text-2xl font-semibold">
                  {nextExam.subject} — {nextExam.paperName}
                </p>
                <p className="text-sm text-muted-foreground">
                  {nextExam.board} {nextExam.qualification} · {nextExam.paperCode}
                </p>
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
              <Target className="h-4 w-4 text-emerald-400" /> Overall readiness
            </div>
            <p className="mt-2 text-4xl font-semibold">{overall}%</p>
            <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${overall}%` }} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Average of your self-rated confidence across subjects below.
            </p>
          </Card>
        </div>

        <Card className="mt-4 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Subject readiness</h2>
              <p className="text-sm text-muted-foreground">Rate how confident you feel. Saved locally to this device.</p>
            </div>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="mt-6 space-y-5">
            {SUBJECTS.map((s) => {
              const v = ready[s.slug] ?? 0;
              const l = label(v);
              return (
                <div key={s.slug} className="grid gap-2 sm:grid-cols-[220px_1fr_auto] sm:items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{s.emoji}</span>
                    <span className="font-medium">{s.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range" min={0} max={100} step={5} value={v}
                      onChange={(e) => setValue(s.slug, Number(e.target.value))}
                      aria-label={`${s.name} readiness`}
                      className="w-full accent-[hsl(var(--primary))]"
                    />
                    <span className="tabular-nums text-sm w-10 text-right text-muted-foreground">{v}%</span>
                  </div>
                  <span className={`text-xs justify-self-end sm:justify-self-start sm:ml-3 ${l.tone}`}>{l.text}</span>
                </div>
              );
            })}
          </div>
        </Card>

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
                  <div className="flex items-center gap-4">
                    <div className="tabular-nums text-sm text-muted-foreground">
                      <span className="text-foreground font-semibold">{d.d}</span>d
                      <span className="ml-2 text-foreground font-semibold">{d.h}</span>h
                      <span className="ml-2 text-foreground font-semibold">{d.m}</span>m
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex gap-3">
            <Button asChild variant="outline"><Link to="/timetable">Full timetable <ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild><Link to="/past-papers">Practise a paper</Link></Button>
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
