import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, FileText, Flame, LineChart, Lock, Sparkles, Target,
  TrendingUp, BookOpen, GraduationCap,
} from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { track } from "@/lib/analytics";

export const Route = createFileRoute("/dashboard-preview")({
  head: () => ({
    meta: [
      { title: "Free Dashboard Preview — Revizo" },
      { name: "description", content: "Try the Revizo dashboard free — no sign-up. Preview papers completed, topics practised, weak areas and grade trajectory with sample data." },
      { property: "og:title", content: "Free Dashboard Preview — Revizo" },
      { property: "og:description", content: "See how Revizo tracks revision progress. Free preview, no sign-up required." },
      { property: "og:url", content: "https://examrevizo.online/dashboard-preview" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/dashboard-preview" }],
  }),
  component: DashboardPreview,
});

const sample = {
  papersThisMonth: 12,
  papersGoal: 20,
  topicsPractised: [
    { name: "Algebraic fractions", count: 14 },
    { name: "Trigonometric identities", count: 9 },
    { name: "Mechanics – moments", count: 7 },
    { name: "Organic chemistry", count: 6 },
    { name: "Macroeconomics", count: 5 },
  ],
  weakAreas: [
    { name: "Differential equations", accuracy: 42 },
    { name: "Required practicals (Bio)", accuracy: 51 },
    { name: "Essay structure (English Lit)", accuracy: 57 },
  ],
  focus: [
    { name: "Proof by induction", reason: "Appeared in 3 of last 5 papers" },
    { name: "Electrolysis calculations", reason: "Weak area · high yield" },
    { name: "Macbeth – Act 1 imagery", reason: "Predicted theme for 2026" },
  ],
  grade: { current: "B", projected: "A", trajectory: [62, 64, 67, 71, 74, 78] },
};

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Flame; label: string; value: string; hint?: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-4 w-4 text-primary" />
        {label}
      </div>
      <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

function DashboardPreview() {
  useEffect(() => {
    track("dashboard_open", { mode: "preview" });
  }, []);

  const pct = Math.round((sample.papersThisMonth / sample.papersGoal) * 100);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="relative pt-24 pb-16 sm:pt-28 md:pt-32">
        <div className="absolute -top-24 -right-24 h-[320px] w-[320px] sm:h-[480px] sm:w-[480px] rounded-full bg-[radial-gradient(circle,oklch(0.55_0.27_295/0.3),transparent_60%)] blur-3xl pointer-events-none" />
        <div className="absolute top-40 -left-24 h-[260px] w-[260px] sm:h-[400px] sm:w-[400px] rounded-full bg-[radial-gradient(circle,oklch(0.6_0.22_255/0.25),transparent_60%)] blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          {/* Preview banner */}
          <div className="glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="inline-flex items-center gap-2 self-start rounded-full bg-primary/10 px-3 py-1 text-xs text-primary border border-primary/20">
              <Sparkles className="h-3.5 w-3.5" /> Preview mode · sample data
            </div>
            <p className="text-sm text-muted-foreground flex-1">
              This is a free preview of the Revizo dashboard. Create an account to track your real progress.
            </p>
            <Button asChild size="sm" className="bg-brand-gradient border-0 text-primary-foreground hover:opacity-90 w-full sm:w-auto">
              <Link to="/sign-up">Create free account <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
            </Button>
          </div>

          <header className="mt-8">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight">
              Your <span className="text-gradient">revision dashboard</span>
            </h1>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-2xl">
              A snapshot of what Revizo tracks for you: papers done, topics practised, weak areas and where to focus next.
            </p>
          </header>

          {/* Top stats */}
          <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat icon={FileText} label="Papers this month" value={`${sample.papersThisMonth}/${sample.papersGoal}`} hint={`${pct}% of monthly goal`} />
            <Stat icon={BookOpen} label="Topics practised" value={String(sample.topicsPractised.length)} hint="Across 4 subjects" />
            <Stat icon={Flame} label="Current streak" value="7 days" hint="Best: 14 days" />
            <Stat icon={GraduationCap} label="Projected grade" value={sample.grade.projected} hint={`From ${sample.grade.current} · trending up`} />
          </section>

          {/* Main grid */}
          <section className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Topics practised */}
            <div className="glass rounded-2xl p-5 lg:col-span-1">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" /> Topics practised</h2>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Last 30d</span>
              </div>
              <ul className="mt-4 space-y-3">
                {sample.topicsPractised.map((t) => (
                  <li key={t.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate pr-2">{t.name}</span>
                      <span className="text-muted-foreground tabular-nums">{t.count}</span>
                    </div>
                    <Progress value={(t.count / 14) * 100} className="mt-1.5 h-1.5" />
                  </li>
                ))}
              </ul>
            </div>

            {/* Weak areas */}
            <div className="glass rounded-2xl p-5 lg:col-span-1">
              <h2 className="font-semibold flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> Weak areas</h2>
              <ul className="mt-4 space-y-3">
                {sample.weakAreas.map((w) => (
                  <li key={w.name} className="rounded-xl bg-foreground/[0.03] p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate pr-2">{w.name}</span>
                      <span className="text-warning tabular-nums">{w.accuracy}%</span>
                    </div>
                    <Progress value={w.accuracy} className="mt-2 h-1.5" />
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended focus */}
            <div className="glass rounded-2xl p-5 lg:col-span-1">
              <h2 className="font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Recommended focus</h2>
              <ul className="mt-4 space-y-3">
                {sample.focus.map((f) => (
                  <li key={f.name} className="rounded-xl border border-border/60 p-3">
                    <div className="text-sm font-medium">{f.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{f.reason}</div>
                  </li>
                ))}
              </ul>
              <div className="mt-4 rounded-xl bg-primary/5 border border-primary/15 p-3 flex items-start gap-2 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                <span>Personalised recommendations unlock with a free account.</span>
              </div>
            </div>
          </section>

          {/* Grade trajectory */}
          <section className="mt-4 glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2"><LineChart className="h-4 w-4 text-primary" /> Estimated grade trajectory</h2>
              <span className="inline-flex items-center gap-1 text-xs text-success"><TrendingUp className="h-3.5 w-3.5" /> +12% over 6 weeks</span>
            </div>
            <div className="mt-5 flex items-end gap-2 h-32 sm:h-40">
              {sample.grade.trajectory.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full rounded-t-lg bg-brand-gradient/80" style={{ height: `${v}%` }} />
                  <span className="text-[10px] text-muted-foreground">W{i + 1}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>Current: <span className="text-foreground font-medium">{sample.grade.current}</span></span>
              <span>Projected: <span className="text-foreground font-medium">{sample.grade.projected}</span></span>
            </div>
          </section>

          {/* CTAs */}
          <section className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button asChild size="lg" className="bg-brand-gradient border-0 text-primary-foreground hover:opacity-90 glow-blue h-12 px-6 w-full sm:w-auto">
              <Link to="/sign-up">Get the real dashboard — free <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 glass border-border/60 w-full sm:w-auto">
              <Link to="/past-papers"><FileText className="mr-2 h-4 w-4" /> Browse past papers</Link>
            </Button>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
