import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import {
  Calendar, Download, GraduationCap,
  ListChecks, LogOut, Settings, Sparkles, Target, Play,
  Lock, ShieldCheck, Loader2, MessageCircle, Timer, Ruler, Layers,
  ArrowRight, CheckCircle2, Package, FileText, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { SetupPopup } from "@/components/revizo/SetupPopup";
import { GradeVerdict } from "@/components/revizo/GradeVerdict";
import { AtlasIcon } from "@/components/atlas/AtlasIcon";
import { EduOwlEmpty } from "@/components/revizo/EduOwlEmpty";
import { StreakMissions } from "@/components/revizo/StreakMissions";
import { ResultsDayCountdown } from "@/components/revizo/ResultsDayCountdown";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useCountdown } from "@/hooks/use-countdown";
import { useNextExam } from "@/hooks/use-next-exam";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { supabase } from "@/integrations/supabase/client";
import { getPredictedPaperDownloadUrl } from "@/lib/predicted-paper.functions";
import { listMyPurchases } from "@/lib/my-purchases.functions";
import { listMyBundleUnlocks, getBundleItemDownloadUrl, type BundleUnlock } from "@/lib/bundle-access.functions";
import { listBundles, type BundleRow } from "@/lib/bundles.functions";
import { Button } from "@/components/ui/button";

interface Purchase {
  id: string; status: string; amount_pence: number;
  paper_label: string | null; notes: string | null; created_at: string; download_token: string | null;
}

// -- Small helpers ----------------------------------------------------------

// A minimal but genuine weak-topic hint per common subject, so "Today's Focus"
// feels chosen rather than random. We rotate the task based on the day so the
// same subject can suggest different work across the week.
const SUBJECT_WEAK_TOPICS: Record<string, string[]> = {
  Mathematics: ["Algebraic manipulation", "Quadratic equations", "Trigonometry", "Vectors"],
  Biology: ["Cell cycle & mitosis", "Enzymes", "Homeostasis", "Genetics"],
  Chemistry: ["Moles & stoichiometry", "Bonding", "Rates of reaction", "Organic mechanisms"],
  Physics: ["Forces & motion", "Electric circuits", "Waves", "Nuclear physics"],
  "English Literature": ["Macbeth key quotes", "An Inspector Calls themes", "Poetry analysis", "Unseen poetry"],
  "Computer Science": ["Sorting algorithms", "Binary & hex", "SQL queries", "Big-O reasoning"],
  History: ["Source analysis", "Elizabethan England", "Cold War", "Weimar Germany"],
  Geography: ["Coastal processes", "Urban issues", "Ecosystems", "Development gap"],
  Psychology: ["Research methods", "Memory models", "Attachment", "Psychopathology"],
};

const DEFAULT_TASKS = [
  { label: "10-minute flashcard sprint", href: "/flashcards", time: "10 min" },
  { label: "Non-calculator practice", href: "/past-papers", time: "20 min" },
  { label: "Timed exam question", href: "/past-papers", time: "15 min" },
  { label: "Practice paper walkthrough", href: "/predicted", time: "30 min" },
];

function pickTodayFocus(subjects: string[]) {
  const dayIdx = Math.floor(Date.now() / 86_400_000);
  const subject = subjects.length > 0 ? subjects[dayIdx % subjects.length] : null;
  const task = DEFAULT_TASKS[dayIdx % DEFAULT_TASKS.length];
  const weakList = subject ? SUBJECT_WEAK_TOPICS[subject] : null;
  const weak = weakList ? weakList[dayIdx % weakList.length] : null;
  return { subject, task, weak };
}

// -- Layout components ------------------------------------------------------

function QuickAction({
  to, icon: Icon, label,
}: { to: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <Link
      to={to}
      className="glass rounded-2xl p-4 flex items-center gap-3 hover:-translate-y-0.5 hover:bg-secondary/50 transition-all group"
    >
      <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="font-medium text-sm truncate">{label}</div>
        <div className="text-[11px] text-muted-foreground">Open</div>
      </div>
    </Link>
  );
}

function ExamCountdownCard({
  exam, hasExam,
}: {
  exam: ReturnType<typeof useNextExam>["exam"];
  hasExam: boolean;
}) {
  const { days, hours, mins, secs } = useCountdown(exam.date);
  if (!hasExam) {
    // Empty state, do NOT render 00:00:00.
    return (
      <div className="glass rounded-3xl p-6">
        <div className="font-semibold flex items-center gap-2 mb-1">
          <Calendar className="h-4 w-4 text-primary" /> Next exam
        </div>
        <p className="text-sm text-muted-foreground">
          No exams tracked yet. Add your subjects to see personalised countdowns.
        </p>
        <Button asChild size="sm" className="mt-4 bg-brand-gradient border-0">
          <Link to="/timetable">Track an exam</Link>
        </Button>
        <div className="mt-4 pt-4 border-t border-border/40">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
            Meanwhile, results day
          </div>
          <ResultsDayCountdown className="!inline-flex" />
        </div>
      </div>
    );
  }
  return (
    <div className="glass rounded-3xl p-6">
      <div className="font-semibold flex items-center gap-2 mb-1">
        <Calendar className="h-4 w-4 text-primary" /> Next exam
      </div>
      <div className="text-sm">{exam.subject}</div>
      <div className="text-xs text-muted-foreground">
        {exam.board} · {exam.qualification} · {exam.paperName}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {[["DAYS", days], ["HRS", hours], ["MIN", mins], ["SEC", secs]].map(([l, v]) => (
          <div key={l as string} className="glass-strong rounded-xl py-3 text-center">
            <div className="text-2xl font-semibold font-mono text-gradient tabular-nums">
              {String(v).padStart(2, "0")}
            </div>
            <div className="text-[9px] tracking-widest text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-4 border-t border-border/40 flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
          Then, results day
        </span>
        <ResultsDayCountdown className="!inline-flex" />
      </div>
    </div>
  );
}

function SubjectCard({ subject, board }: { subject: string; board: string | null }) {
  const weakList = SUBJECT_WEAK_TOPICS[subject];
  const weak = weakList ? weakList[0] : "Add topics to unlock hints";
  return (
    <div className="glass rounded-2xl p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold truncate">{subject}</div>
          <div className="text-[11px] text-muted-foreground truncate">
            {board ?? "Set exam board in settings"}
          </div>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full glass-strong text-muted-foreground shrink-0">
          0%
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-secondary/60 overflow-hidden">
        <div className="h-full bg-brand-gradient" style={{ width: "0%" }} />
      </div>
      <div className="text-[11px] text-muted-foreground">
        <span className="text-foreground/70">Focus:</span> {weak}
      </div>
      <div className="text-[10px] text-muted-foreground">No activity yet</div>
      <Button asChild size="sm" variant="outline" className="glass border-border/60 mt-auto">
        <Link to="/past-papers">Continue <ArrowRight className="h-3 w-3 ml-1" /></Link>
      </Button>
    </div>
  );
}

function ToolTile({
  to, icon: Icon, label, desc,
}: { to: string; icon: React.ComponentType<{ className?: string }>; label: string; desc: string }) {
  return (
    <Link
      to={to}
      className="glass rounded-2xl p-4 flex flex-col gap-2 hover:-translate-y-0.5 transition-transform"
    >
      <div className="h-9 w-9 rounded-xl glass-strong flex items-center justify-center text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="font-medium text-sm">{label}</div>
      <div className="text-[11px] text-muted-foreground line-clamp-2">{desc}</div>
    </Link>
  );
}

function BundleTeaser({
  bundle, status,
}: { bundle: BundleRow; status: "unlocked" | "recommended" | "not_purchased" }) {
  const badgeStyles = {
    unlocked: "bg-success/15 text-success border-success/30",
    recommended: "bg-primary/15 text-primary border-primary/30",
    not_purchased: "bg-muted/40 text-muted-foreground border-border/50",
  } as const;
  const badgeLabel = {
    unlocked: "Unlocked",
    recommended: "Recommended",
    not_purchased: "Not purchased",
  } as const;
  return (
    <div className="glass-strong rounded-2xl p-5 flex flex-col h-full">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="font-semibold text-sm">{bundle.title}</div>
        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${badgeStyles[status]} shrink-0`}>
          {badgeLabel[status]}
        </span>
      </div>
      <p className="text-xs text-muted-foreground line-clamp-2">{bundle.short_description}</p>
      <div className="mt-auto pt-4 flex items-center justify-between gap-2">
        <div className="text-sm font-semibold">
          {status === "unlocked" ? "Included" : `£${(bundle.price_pence / 100).toFixed(2)}`}
        </div>
        <Button asChild size="sm" variant={status === "unlocked" ? "outline" : "default"}
          className={status === "unlocked" ? "glass border-border/60" : "bg-brand-gradient border-0"}>
          <Link to="/bundles/$slug" params={{ slug: bundle.slug }}>
            {status === "unlocked" ? "Open" : "Buy bundle"}
          </Link>
        </Button>
      </div>
    </div>
  );
}

// -- Main dashboard ---------------------------------------------------------

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard, Revizo" },
      { name: "description", content: "Your Revizo control centre: today's focus, exam countdowns, subjects, unlocked papers and revision tools." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const fetchPurchases = useServerFn(listMyPurchases);
  const fetchUnlocks = useServerFn(listMyBundleUnlocks);
  const fetchBundles = useServerFn(listBundles);
  const { exam, loading: examLoading } = useNextExam();
  const name = profile?.display_name || profile?.username || user?.email?.split("@")[0] || "there";

  const userSubjects = profile?.subjects ?? [];
  const userQualification = profile?.qualification ?? null;
  const userBoard = profile?.exam_board ?? null;

  const hasExam = !examLoading && new Date(exam.date).getTime() > Date.now();
  const focus = useMemo(() => pickTodayFocus(userSubjects), [userSubjects]);

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [unlocks, setUnlocks] = useState<BundleUnlock[]>([]);
  const [loadingUnlocks, setLoadingUnlocks] = useState(true);
  const [bundles, setBundles] = useState<BundleRow[]>([]);
  const [loadingBundles, setLoadingBundles] = useState(true);

  useEffect(() => {
    let cancel = false;
    fetchPurchases()
      .then((d) => { if (!cancel) { setPurchases((d as Purchase[] | null) ?? []); setLoadingPurchases(false); } })
      .catch(() => { if (!cancel) { setPurchases([]); setLoadingPurchases(false); } });
    fetchUnlocks()
      .then((d) => { if (!cancel) { setUnlocks((d as BundleUnlock[] | null) ?? []); setLoadingUnlocks(false); } })
      .catch(() => { if (!cancel) { setUnlocks([]); setLoadingUnlocks(false); } });
    fetchBundles()
      .then((d) => { if (!cancel) { setBundles((d as BundleRow[] | null) ?? []); setLoadingBundles(false); } })
      .catch(() => { if (!cancel) { setBundles([]); setLoadingBundles(false); } });
    return () => { cancel = true; };
  }, [user?.id, fetchPurchases, fetchUnlocks, fetchBundles]);

  // Recommended bundles: exclude ones already unlocked, then rank by relevance
  // to the user's qualification / subjects. Fall back to top 3 by sort_order.
  const unlockedBundleIds = useMemo(() => new Set(unlocks.map((u) => u.bundleId)), [unlocks]);
  const recommendedBundles = useMemo(() => {
    const remaining = bundles.filter((b) => !unlockedBundleIds.has(b.id));
    const qLower = (userQualification ?? "").toLowerCase();
    const subLower = userSubjects.map((s) => s.toLowerCase());
    const scored = remaining
      .map((b) => {
        const hay = `${b.title} ${b.short_description} ${b.who_for} ${b.included_items.join(" ")}`.toLowerCase();
        let score = 0;
        if (qLower && hay.includes(qLower)) score += 3;
        subLower.forEach((s) => { if (s && hay.includes(s)) score += 2; });
        return { b, score };
      })
      .sort((a, z) => z.score - a.score || a.b.sort_order - z.b.sort_order);
    // Only keep positively-matched bundles when the user has a filter set; else fall back to top by sort.
    const filtered = (qLower || subLower.length) ? scored.filter((s) => s.score > 0) : scored;
    return (filtered.length ? filtered : scored).slice(0, 3).map((s) => s.b);
  }, [bundles, unlockedBundleIds, userQualification, userSubjects]);

  const paperPurchases = useMemo(
    () => purchases.filter((p) => !p.notes?.startsWith("bundle:") && p.status === "paid"),
    [purchases],
  );

  const setupIncomplete = !profile?.onboarding_completed_at
    && (!profile?.subjects || profile.subjects.length === 0);

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <div className="aurora pointer-events-none" aria-hidden />
      <Navbar />
      <SetupPopup incomplete={setupIncomplete} />
      {/* Extra bottom padding so the floating Support/EduOwl bubbles never
          overlap the last cards. */}
      <main id="main-content" className="pt-28 pb-40 mx-auto max-w-7xl px-4 md:px-6 space-y-10 relative">

        {/* ── Welcome header ─────────────────────────────────────── */}
        <header className="flex items-end justify-between gap-6 flex-wrap animate-in fade-in slide-in-from-bottom-2 duration-700">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-2">
              Welcome back
            </div>
            <h1 className="text-3xl md:text-5xl font-semibold leading-[1.05] tracking-tight">
              Hi {name},{" "}
              <span className="font-serif italic text-gradient font-normal">
                let's revise.
              </span>
            </h1>
            <p className="text-muted-foreground mt-2 text-sm max-w-lg">
              Your revision control centre, today's focus, countdowns, subjects and tools in one place.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="glass border-border/60">
              <Link to="/timetable"><Calendar className="h-3.5 w-3.5 mr-1.5" /> Timetable</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="glass border-border/60">
              <Link to="/settings"><Settings className="h-3.5 w-3.5 mr-1.5" /> Settings</Link>
            </Button>
          </div>
        </header>

        {/* ── Grade Verdict, the headline insight ───────────────── */}
        <section className="animate-in fade-in slide-in-from-bottom-3 duration-700">
          <GradeVerdict />
        </section>

        {/* ── Bento: Today's Focus (hero) + Exam countdown ─────── */}
        <section className="grid lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-3 duration-700">
          <div className="lg:col-span-2 glass rounded-3xl p-6 md:p-8 relative overflow-hidden card-elevated">
            <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gradient-to-br from-primary/30 to-accent/20 blur-3xl" />
            <div className="absolute top-4 right-4 hidden md:flex h-[78px] w-[78px] items-center justify-center rounded-2xl bg-gradient-to-br from-[hsl(220_90%_35%)] via-[hsl(265_85%_45%)] to-[hsl(295_85%_45%)] opacity-90 shadow-xl">
              <AtlasIcon size={44} />
            </div>
            <div className="relative">
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2 flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-primary" /> Today's Focus
              </div>
              {focus.subject ? (
                <>
                  <div className="text-2xl md:text-4xl font-semibold leading-tight tracking-tight">
                    {focus.subject}
                    <span className="block font-serif italic text-muted-foreground text-lg md:text-2xl mt-1">
                      {focus.task.label}
                    </span>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2 text-xs">
                    <span className="glass-strong rounded-full px-3 py-1 flex items-center gap-1.5">
                      <Timer className="h-3 w-3 text-primary" /> {focus.task.time}
                    </span>
                    {focus.weak && (
                      <span className="glass-strong rounded-full px-3 py-1">
                        <span className="text-muted-foreground">Focus area:</span>{" "}
                        <span className="text-foreground">{focus.weak}</span>
                      </span>
                    )}
                    {userBoard && (
                      <span className="glass-strong rounded-full px-3 py-1 text-muted-foreground">
                        {userBoard}
                      </span>
                    )}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Button asChild size="hero" variant="premium">
                      <Link to={focus.task.href}>
                        <Play className="h-4 w-4 mr-2" /> Start now
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="glass border-border/60">
                      <Link to="/flashcards">Try flashcards instead</Link>
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-2xl md:text-3xl font-semibold leading-tight tracking-tight">
                    Let's personalise your revision.
                  </div>
                  <p className="text-sm text-muted-foreground mt-2 max-w-md">
                    Add your subjects and Revizo will suggest a focused revision task each day.
                  </p>
                  <Button asChild size="hero" variant="premium" className="mt-5">
                    <Link to="/settings">Add your subjects</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
          <ExamCountdownCard exam={exam} hasExam={hasExam} />
        </section>

        {/* ── Quick actions rail ─────────────────────────────── */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <QuickAction to="/past-papers" icon={Play} label="Start revising" />
            <QuickAction to="/flashcards" icon={Layers} label="Flashcards" />
            <QuickAction to="/past-papers" icon={FileText} label="Past papers" />
            <QuickAction to="/predicted" icon={Sparkles} label="Practice papers" />
            <QuickAction to="/dashboard" icon={MessageCircle} label="Ask EduOwl" />
          </div>
        </section>

        <div className="hairline" />

        {/* ── Your subjects ─────────────────────────────────── */}
        <section>
          <div className="flex items-end justify-between mb-4 gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
                Your revision
              </div>
              <h2 className="text-xl md:text-2xl font-semibold tracking-tight flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-primary" /> Subjects
              </h2>
            </div>
            <Link to="/settings" className="text-xs text-primary hover:underline shrink-0">Edit subjects →</Link>
          </div>
          {userSubjects.length === 0 ? (
            <EduOwlEmpty
              title="Let's pick your subjects."
              description="Tell me what you're studying and I'll tailor your dashboard, focus tasks and practice questions."
              action={
                <Button asChild size="sm" className="bg-brand-gradient border-0">
                  <Link to="/settings">Add your subjects</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {userSubjects.map((s) => (
                <SubjectCard key={s} subject={s} board={userBoard} />
              ))}
            </div>
          )}
        </section>

        {/* ── Revision tools ─────────────────────────────── */}
        <section>
          <div className="flex items-end justify-between mb-4 gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
                Everything you need
              </div>
              <h2 className="text-xl md:text-2xl font-semibold tracking-tight flex items-center gap-2">
                <ListChecks className="h-5 w-5 text-primary" /> Revision tools
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <ToolTile to="/flashcards" icon={Layers} label="Flashcards" desc="Spaced-repetition sets for every subject." />
            <ToolTile to="/past-papers" icon={FileText} label="Past papers" desc="Real exam-board papers with mark schemes." />
            <ToolTile to="/past-papers" icon={Timer} label="Timed practice" desc="Simulate real exam conditions." />
            <ToolTile to="/grade-boundaries" icon={Ruler} label="Grade boundaries" desc="Estimate your grade from raw marks." />
            <ToolTile to="/dashboard" icon={MessageCircle} label="Ask EduOwl" desc="AI help for tricky topics." />
          </div>
        </section>

        <div className="hairline" />

        {/* ── Streaks & progress ─────────────────────────── */}
        <section>
          <div className="mb-4">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
              Momentum
            </div>
            <h2 className="text-xl md:text-2xl font-semibold tracking-tight flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Streaks &amp; progress
            </h2>
          </div>
          <StreakMissions />
        </section>

        {/* ── Purchased papers ───────────────────────────── */}
        <section>
          <div className="glass rounded-3xl p-6 card-elevated">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Lock className="h-4 w-4 text-accent" /> My purchased papers
              </h2>
              <Link to="/predicted" className="text-xs text-primary hover:underline">Browse practice papers →</Link>
            </div>
            {loadingPurchases ? (
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading your papers…
              </div>
            ) : paperPurchases.length === 0 ? (
              <EduOwlEmpty
                variant="inline"
                title="No papers unlocked yet."
                description="Practice papers stay in your account forever after purchase, always available for re-download."
                action={
                  <Button asChild size="sm" className="bg-brand-gradient border-0">
                    <Link to="/predicted">Browse practice papers</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {paperPurchases.map((pur) => (
                  <div key={pur.id} className="glass-strong rounded-xl p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{pur.paper_label ?? "Practice Paper"}</div>
                      <div className="text-xs text-muted-foreground truncate">{pur.notes ?? ""}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {new Date(pur.created_at).toLocaleDateString("en-GB")} · £{(pur.amount_pence / 100).toFixed(2)} ·
                        <span className="ml-1 text-success">Paid</span>
                      </div>
                    </div>
                    <DownloadButton purchaseId={pur.id} />
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Digital download, see refund policy for details.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ── Bundles ─────────────────────────────────────── */}
        <section>
          <div className="flex items-end justify-between mb-4 gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
                Level up
              </div>
              <h2 className="text-xl md:text-2xl font-semibold tracking-tight flex items-center gap-2">
                <Package className="h-5 w-5 text-accent" /> Bundles
              </h2>
            </div>
            <Link to="/bundles" className="text-xs text-primary hover:underline shrink-0">Browse all →</Link>
          </div>

          <div className="glass rounded-3xl p-6">
            <div className="text-sm font-medium mb-3">My purchased bundles</div>
            {loadingUnlocks ? (
              <div className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…
              </div>
            ) : unlocks.length === 0 ? (
              <EduOwlEmpty
                variant="inline"
                title="No bundles yet."
                description="Bundles group practice papers, mark schemes and revision extras at a lower price than buying them individually."
                action={
                  <Button asChild size="sm" variant="outline" className="glass border-border/60">
                    <Link to="/bundles">Browse bundles</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {unlocks.map((u) => <BundleUnlockCard key={u.purchaseId} unlock={u} />)}
              </div>
            )}
          </div>

          {!loadingBundles && recommendedBundles.length > 0 && (
            <div className="mt-4">
              <div className="text-sm font-medium mb-3 text-muted-foreground">Recommended for you</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 items-stretch">
                {recommendedBundles.map((b) => (
                  <BundleTeaser key={b.id} bundle={b} status="recommended" />
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ── Account footer ──────────────────────────────── */}
        <section className="glass rounded-3xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl glass-strong flex items-center justify-center shrink-0">
              <Settings className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">Signed in as</div>
              <div className="text-sm font-medium truncate">{user?.email}</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="glass border-border/60">
              <Link to="/timetable">Exam timetable</Link>
            </Button>
            <Button asChild variant="outline" className="glass border-border/60">
              <Link to="/settings">Settings</Link>
            </Button>
            <Button variant="ghost" className="text-destructive"
              onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}>
              <LogOut className="h-4 w-4 mr-2" /> Sign out
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}

// -- Purchase / bundle helpers (unchanged behaviour) ------------------------

function DownloadButton({ purchaseId }: { purchaseId: string }) {
  const [loading, setLoading] = useState(false);
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const getUrl = useServerFn(getPredictedPaperDownloadUrl);
  const onClick = async () => {
    try {
      setLoading(true);
      await ensureClerkSupabaseToken({ action: "dashboard download", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      const res = await getUrl({ data: { purchaseId } });
      window.open(res.url, "_blank", "noopener");
    } catch (e) {
      logProtectedActionError("dashboard download", e);
      toast.error((e as Error).message || "Could not generate download link");
    } finally {
      setLoading(false);
    }
  };
  return (
    <Button size="sm" variant="outline" className="glass border-border/60 shrink-0" onClick={onClick} disabled={loading}>
      {loading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Download className="h-3.5 w-3.5 mr-1.5" />}
      Download
    </Button>
  );
}

function kindLabel(kind: string) {
  switch (kind) {
    case "paper": return "Practice Paper";
    case "mark_scheme": return "Mark Scheme";
    case "checklist": return "Checklist";
    case "model_answers": return "Model Answers";
    case "timetable": return "Timetable";
    default: return "Extra";
  }
}

function BundleUnlockCard({ unlock }: { unlock: BundleUnlock }) {
  const [open, setOpen] = useState(false);
  const isPaid = unlock.status === "paid";
  return (
    <div className="glass-strong rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 p-4 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="min-w-0 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl glass flex items-center justify-center shrink-0">
            {isPaid ? <CheckCircle2 className="h-4 w-4 text-success" /> : <Package className="h-4 w-4 text-accent" />}
          </div>
          <div className="min-w-0">
            <div className="font-medium truncate">{unlock.bundleTitle}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {new Date(unlock.createdAt).toLocaleDateString("en-GB")} ·{" "}
              <span className={isPaid ? "text-success" : unlock.status === "pending" ? "text-warning" : "text-destructive"}>
                {isPaid ? `${unlock.items.length} items unlocked` : unlock.status === "pending" ? "Processing" : "Failed"}
              </span>
            </div>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
      </button>
      {open && (
        <div className="p-4 pt-0 grid sm:grid-cols-2 gap-2">
          {unlock.items.map((item) => (
            <div key={item.itemSlug} className="glass rounded-xl p-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium truncate flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary shrink-0" /> {item.title}
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">{kindLabel(item.kind)}</div>
              </div>
              {isPaid ? (
                <BundleItemDownloadButton purchaseId={unlock.purchaseId} itemSlug={item.itemSlug} />
              ) : (
                <span className="text-xs text-muted-foreground">Locked</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BundleItemDownloadButton({ purchaseId, itemSlug }: { purchaseId: string; itemSlug: string }) {
  const [loading, setLoading] = useState(false);
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const getUrl = useServerFn(getBundleItemDownloadUrl);
  const onClick = async () => {
    try {
      setLoading(true);
      await ensureClerkSupabaseToken({ action: "bundle item download", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      const res = await getUrl({ data: { purchaseId, itemSlug } });
      window.open(res.url, "_blank", "noopener");
    } catch (e) {
      logProtectedActionError("bundle item download", e);
      toast.error((e as Error).message || "Could not generate download link");
    } finally {
      setLoading(false);
    }
  };
  return (
    <Button size="sm" variant="outline" className="glass border-border/60 shrink-0" onClick={onClick} disabled={loading}>
      {loading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Download className="h-3.5 w-3.5 mr-1.5" />}
      Open
    </Button>
  );
}
