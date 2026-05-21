import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  BookOpen, Calendar, Clock, Download, Flame, GraduationCap,
  LineChart, ListChecks, LogOut, Settings, Sparkles, Target, TrendingUp, Youtube,
} from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { useAuth } from "@/hooks/use-auth";
import { useCountdown } from "@/hooks/use-countdown";
import { useNextExam } from "@/hooks/use-next-exam";
import { pastPapers, predictedPapers, tutors, upcomingExams } from "@/lib/exam-data";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Revizo" },
      { name: "description", content: "Your personal Revizo dashboard: exam countdowns, past papers, progress and study planner." },
    ],
  }),
  component: Dashboard,
});

function Ring({ value, label }: { value: number; label: string }) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="flex items-center gap-3">
      <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
        <circle cx="36" cy="36" r={r} stroke="oklch(1 0 0 / 0.08)" strokeWidth="6" fill="none" />
        <circle cx="36" cy="36" r={r} stroke="url(#g)" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset} />
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.7 0.22 255)" />
            <stop offset="100%" stopColor="oklch(0.65 0.27 295)" />
          </linearGradient>
        </defs>
      </svg>
      <div>
        <div className="text-2xl font-semibold">{value}%</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function CountdownTile({ exam }: { exam: typeof upcomingExams[number] }) {
  const { days, hours, mins } = useCountdown(exam.date);
  return (
    <div className="glass rounded-2xl p-4 flex items-center justify-between">
      <div>
        <div className="text-xs text-muted-foreground">{exam.board} · {exam.qualification}</div>
        <div className="font-semibold mt-0.5">{exam.subject}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{exam.paperName}</div>
      </div>
      <div className="text-right">
        <div className="text-2xl font-semibold font-mono text-gradient tabular-nums">{days}d {String(hours).padStart(2, "0")}h {String(mins).padStart(2, "0")}m</div>
        <div className="text-[10px] text-muted-foreground mt-0.5">
          {new Date(exam.date).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" })}
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const { exam } = useNextExam();
  const { days, hours, mins, secs } = useCountdown(exam.date);
  const name = (user?.user_metadata?.display_name as string | undefined) || user?.email?.split("@")[0] || "there";

  const recommended = useMemo(() => pastPapers.slice(0, 4), []);
  const featuredTutors = useMemo(() => tutors.slice(0, 3), []);

  const subjectShortcuts = ["Mathematics", "Biology", "Chemistry", "Physics", "English Literature", "Computer Science"];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        {/* Hero strip */}
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 glass rounded-3xl p-6 md:p-8 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-brand-gradient opacity-20 blur-3xl" />
            <div className="text-sm text-muted-foreground">Welcome back</div>
            <h1 className="text-2xl md:text-3xl font-semibold mt-1">Hi {name} 👋</h1>
            <p className="text-muted-foreground mt-2 text-sm max-w-md">Here's a calm overview of your next exam, study progress and shortcuts to everything you need today.</p>

            <div className="mt-6 grid grid-cols-4 gap-2 max-w-md">
              {[["DAYS", days], ["HRS", hours], ["MIN", mins], ["SEC", secs]].map(([l, v]) => (
                <div key={l as string} className="glass-strong rounded-xl py-3 text-center">
                  <div className="text-2xl font-semibold font-mono text-gradient tabular-nums">{String(v).padStart(2, "0")}</div>
                  <div className="text-[9px] tracking-widest text-muted-foreground">{l}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-xs text-muted-foreground">Next: {exam.board} {exam.qualification} {exam.subject} — {exam.paperName}</div>
          </div>

          <div className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> Today's goal</div>
              <span className="text-xs text-success">On track</span>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Ring value={62} label="Daily revision" />
              <Ring value={48} label="Weekly target" />
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-warning" /> 7-day streak
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Calendar, label: "Exams tracked", value: upcomingExams.length },
            { icon: BookOpen, label: "Saved subjects", value: subjectShortcuts.length },
            { icon: Download, label: "Recent downloads", value: 12 },
            { icon: TrendingUp, label: "Progress this week", value: "+18%" },
          ].map((s) => (
            <div key={s.label} className="glass rounded-2xl p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary"><s.icon className="h-5 w-5" /></div>
              <div>
                <div className="text-lg font-semibold">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid lg:grid-cols-3 gap-4">
          {/* Upcoming exams */}
          <div className="lg:col-span-2 glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="font-semibold flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> Upcoming exams</div>
              <Link to="/timetable" className="text-xs text-primary hover:underline">View timetable →</Link>
            </div>
            <div className="space-y-3">
              {upcomingExams.map((e) => <CountdownTile key={e.id} exam={e} />)}
            </div>
          </div>

          {/* Performance */}
          <div className="glass rounded-3xl p-6">
            <div className="font-semibold flex items-center gap-2 mb-4"><LineChart className="h-4 w-4 text-primary" /> Performance tracker</div>
            <div className="space-y-3">
              {[["Maths", 78], ["Biology", 65], ["Chemistry", 71], ["Physics", 54], ["English", 82]].map(([s, v]) => (
                <div key={s as string}>
                  <div className="flex items-center justify-between text-sm"><span>{s}</span><span className="text-muted-foreground">{v}%</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-secondary/60 overflow-hidden">
                    <div className="h-full bg-brand-gradient" style={{ width: `${v}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Subject shortcuts */}
        <div className="mt-6 glass rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold flex items-center gap-2"><GraduationCap className="h-4 w-4 text-primary" /> Subject shortcuts</div>
          </div>
          <div className="flex flex-wrap gap-2">
            {subjectShortcuts.map((s) => (
              <Link key={s} to="/past-papers" className="px-3 py-1.5 rounded-full glass text-sm hover:bg-secondary/70 transition-colors">{s}</Link>
            ))}
          </div>
        </div>

        <div className="mt-6 grid lg:grid-cols-3 gap-4">
          {/* Recommended papers */}
          <div className="lg:col-span-2 glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Recommended papers</div>
              <Link to="/past-papers" className="text-xs text-primary hover:underline">Browse all →</Link>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              {recommended.map((p) => (
                <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="glass-strong rounded-2xl p-4 hover:-translate-y-0.5 transition-transform block">
                  <div className="text-xs text-muted-foreground">{p.board} · {p.qualification} · {p.year}</div>
                  <div className="font-semibold mt-1">{p.subject}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{p.paper}</div>
                </a>
              ))}
            </div>
          </div>

          {/* Study planner */}
          <div className="glass rounded-3xl p-6">
            <div className="font-semibold flex items-center gap-2 mb-4"><ListChecks className="h-4 w-4 text-primary" /> Today's plan</div>
            <ul className="space-y-2 text-sm">
              {[
                "25 min — Maths Paper 1 practice",
                "20 min — Biology cell cycle flashcards",
                "15 min — English Lit Macbeth quotes",
                "30 min — Past paper, full timed",
              ].map((t, i) => (
                <li key={i} className="flex items-start gap-2 glass rounded-xl p-3">
                  <input type="checkbox" className="mt-1 accent-[color:var(--neon-purple)]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Featured tutors */}
        <div className="mt-6 glass rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold flex items-center gap-2"><Youtube className="h-4 w-4 text-destructive" /> Featured UK tutors</div>
            <Link to="/tutors" className="text-xs text-primary hover:underline">Open hub →</Link>
          </div>
          <div className="grid md:grid-cols-3 gap-3">
            {featuredTutors.map((t) => (
              <div key={t.name} className="glass-strong rounded-2xl p-4">
                <div className="text-xs text-muted-foreground">{t.category} · {t.level}</div>
                <div className="font-semibold mt-1">{t.name}</div>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{t.description}</p>
                <Button asChild size="sm" variant="outline" className="mt-3 w-full glass border-border/60">
                  <a href={t.channelUrl} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Purchases + settings */}
        <div className="mt-6 grid lg:grid-cols-3 gap-4">
          <div className="glass rounded-3xl p-6">
            <div className="font-semibold mb-3">Purchased predicted papers</div>
            {predictedPapers.slice(0, 2).map((p) => (
              <div key={p.subject} className="glass-strong rounded-xl p-3 mb-2 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{p.subject}</div>
                  <div className="text-xs text-muted-foreground">{p.board}</div>
                </div>
                <Button size="sm" variant="ghost"><Download className="h-3.5 w-3.5 mr-1.5" /> Open</Button>
              </div>
            ))}
            <Button asChild variant="outline" className="mt-2 w-full glass border-border/60">
              <Link to="/predicted">Browse premium papers</Link>
            </Button>
          </div>

          <div className="glass rounded-3xl p-6">
            <div className="font-semibold mb-3">Download history</div>
            <ul className="text-sm space-y-2">
              {recommended.map((p) => (
                <li key={p.id} className="flex items-center justify-between text-muted-foreground">
                  <span className="truncate mr-2">{p.subject} · {p.paper}</span>
                  <span className="text-xs">{p.year}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="glass rounded-3xl p-6">
            <div className="font-semibold mb-3 flex items-center gap-2"><Settings className="h-4 w-4" /> Account</div>
            <div className="text-sm text-muted-foreground break-all">{user?.email}</div>
            <div className="mt-4 flex flex-col gap-2">
              <Button variant="outline" className="glass border-border/60 w-full">Edit profile</Button>
              <Button variant="ghost" className="w-full text-destructive" onClick={() => supabase.auth.signOut()}>
                <LogOut className="h-4 w-4 mr-2" /> Sign out
              </Button>
            </div>
          </div>
        </div>
      </main>
      <SupportWidget />
    </div>
  );
}
