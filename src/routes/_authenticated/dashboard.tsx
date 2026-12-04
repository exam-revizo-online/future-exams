import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import {
  Calendar, Download, GraduationCap,
  ListChecks, LogOut, Settings, Sparkles, Play,
  Lock, ShieldCheck, Loader2, MessageCircle, Timer, Ruler, Layers,
  ArrowRight, CheckCircle2, Package, FileText, ChevronDown, ChevronUp, Flame, Target, AlertCircle, Share2, Crown,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { SetupPopup } from "@/components/revizo/SetupPopup";
import { GradeVerdict } from "@/components/revizo/GradeVerdict";
import { StreakMissions } from "@/components/revizo/StreakMissions";
import { ResultsDayCountdown, useResultsDayVisible } from "@/components/revizo/ResultsDayCountdown";
import { BackToSchoolCountdown } from "@/components/revizo/BackToSchoolCountdown";
import { SeasonalPromo } from "@/components/revizo/SeasonalPromo";
import { WelcomeOfferBanner } from "@/components/revizo/WelcomeOfferBanner";

import { PriorityAccessCard } from "@/components/revizo/PriorityAccessCard";
import { TodayRevision } from "@/components/revizo/TodayRevision";
import { OnboardingTour } from "@/components/revizo/OnboardingTour";
import { useRevisionIntel } from "@/hooks/use-revision-intel";

import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useCountdown } from "@/hooks/use-countdown";
import { useUpcomingExams } from "@/hooks/use-upcoming-exams";
import { useProgressSummary } from "@/hooks/use-progress-summary";
import type { Exam } from "@/lib/exam-data";
import { openAtlas, atlasSubjectStarter } from "@/lib/atlas/open-atlas";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { supabase } from "@/integrations/supabase/client";
import { usePaperDownload } from "@/hooks/use-paper-download";
import { listMyPurchases } from "@/lib/my-purchases.functions";
import { getMyOwnedPapers, type OwnedPapers } from "@/lib/predicted-paper.functions";
import { PassActions, PassSelectionPrompt, PassStatusLine } from "@/components/revizo/RevizoPassCard";
import { reconcileMyPendingPurchases } from "@/lib/orders.functions";
import { listMyBundleUnlocks, getBundleItemDownloadUrl, type BundleUnlock } from "@/lib/bundle-access.functions";
import { getBundleLibrary, type BundleLibraryEntry } from "@/lib/paper-viewer.functions";
import { OpenPdfButtons } from "@/components/revizo/OpenPdfButtons";
import { type SubjectBreakdown } from "@/lib/readiness";
import { Button } from "@/components/ui/button";
import { isPePaper, PE_UNAVAILABLE_MESSAGE } from "@/lib/pe-availability";


interface Purchase {
  id: string; status: string; amount_pence: number;
  paper_label: string | null; notes: string | null; created_at: string; download_token: string | null;
}

// -- Small helpers ----------------------------------------------------------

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

/** Plain-English meaning for a subject readiness score, never a bare number. */
function scoreMeaning(score: number, target: string | null) {
  if (score === 0) return "No sessions logged yet, log one to start tracking";
  if (score >= 80) return target ? `comfortably on track for Grade ${target}` : "secure, keep it ticking over";
  if (score >= 60) return target ? `close to Grade ${target}, one or two more papers should do it` : "solid, a couple more papers will lock it in";
  if (score >= 40) return target ? `below your Grade ${target} target, needs regular practice` : "building, needs regular practice";
  return target ? `well below Grade ${target}, make this your priority` : "your weakest area right now, start here";
}

// -- Layout components ------------------------------------------------------

/** Secondary section wrapper: quieter borders, less saturation, smaller radius. */
function SecondaryCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border/50 bg-card/40 p-5 ${className}`}>
      {children}
    </div>
  );
}

function SectionHeading({
  eyebrow, title, icon: Icon, action, secondary,
}: {
  eyebrow?: string; title: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode; secondary?: boolean;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 mb-4">
      <div className="min-w-0">
        {eyebrow && (
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">{eyebrow}</div>
        )}
        <h2 className={`${secondary ? "text-base md:text-lg" : "text-lg md:text-xl"} font-semibold tracking-tight flex items-center gap-2 truncate`}>
          <Icon className={`h-4 w-4 shrink-0 ${secondary ? "text-muted-foreground" : "text-primary"}`} /> {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

/** Placeholder shown instead of an empty chart/section for brand-new users. */
function LockedTeaser({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-card/20 p-5">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Lock className="h-3.5 w-3.5" /> {title}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{description}</p>
      <div className="mt-3 text-[11px] uppercase tracking-[0.16em] text-primary/80">
        Unlocks after your first session
      </div>
    </div>
  );
}

function QuickAction({
  to, icon: Icon, label,
}: { to: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <Link
      to={to}
      className="rounded-2xl border border-border/50 bg-card/40 p-4 flex items-center gap-3 hover:-translate-y-0.5 hover:border-border transition-all group"
    >
      <div className="h-9 w-9 rounded-xl bg-secondary/60 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="font-medium text-sm truncate">{label}</div>
      </div>
    </Link>
  );
}

function ExamCountdownCard({
  exam, examCount, loading,
}: {
  exam: Exam | null;
  examCount: number;
  loading: boolean;
}) {
  const { days, hours, mins, secs } = useCountdown(exam?.date ?? new Date().toISOString());
  const resultsDayVisible = useResultsDayVisible();
  if (loading || !exam) {
    return (
      <SecondaryCard>
        <div className="font-semibold flex items-center gap-2 mb-1 text-sm">
          <Calendar className="h-4 w-4 text-muted-foreground" /> Next exam
        </div>
        <p className="text-sm text-muted-foreground">
          {loading
            ? "Checking the exam timetable…"
            : "No upcoming exams in the timetable. Add your subjects and dates to see personalised countdowns."}
        </p>
        <Button asChild size="sm" variant="outline" className="mt-4 glass border-border/60">
          <Link to="/timetable">Open timetable</Link>
        </Button>
        {resultsDayVisible && <div className="mt-4 pt-4 border-t border-border/40">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
            Meanwhile, results day
          </div>
          <ResultsDayCountdown className="!inline-flex" />
        </div>}
      </SecondaryCard>
    );
  }
  return (
    <SecondaryCard>
      <div className="font-semibold flex items-center gap-2 mb-1 text-sm">
        <Calendar className="h-4 w-4 text-muted-foreground" /> Next exam
      </div>
      <div className="text-sm">{exam.subject}</div>
      <div className="text-xs text-muted-foreground">
        {exam.board} · {exam.qualification} · {exam.paperName}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {[["DAYS", days], ["HRS", hours], ["MIN", mins], ["SEC", secs]].map(([l, v]) => (
          <div key={l as string} className="rounded-xl bg-secondary/50 py-2.5 text-center">
            <div className="text-xl font-semibold font-mono tabular-nums">
              {String(v).padStart(2, "0")}
            </div>
            <div className="text-[9px] tracking-widest text-muted-foreground">{l}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        {examCount > 1
          ? `${examCount} exams in your timetable. `
          : ""}
        That's roughly {Math.max(1, Math.ceil(Number(days) / 7))} week{Number(days) >= 14 ? "s" : ""} of revision left for this paper.
      </p>
      <div className="mt-4 pt-4 border-t border-border/40 flex items-center justify-between gap-2 flex-wrap">
        <Link to="/exam-progress" className="text-[11px] text-primary hover:underline">
          All exams &amp; readiness →
        </Link>
        <ResultsDayCountdown className="!inline-flex" />
      </div>
    </SecondaryCard>
  );
}


function SubjectCard({
  subject, board, breakdown, target,
}: {
  subject: string; board: string | null;
  breakdown: SubjectBreakdown | undefined; target: string | null;
}) {
  const score = breakdown?.score ?? 0;
  const weakList = SUBJECT_WEAK_TOPICS[subject];
  const weak = weakList ? weakList[0] : "Log a session to unlock topic hints";
  return (
    <div className="rounded-2xl border border-border/50 bg-card/40 p-5 flex flex-col gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <div className="font-semibold truncate">{subject}</div>
          <div className="text-[11px] text-muted-foreground truncate">
            {board ?? "Set exam board in settings"}
          </div>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground shrink-0 tabular-nums">
          {score}%
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-secondary/60 overflow-hidden">
        <div className="h-full bg-brand-gradient transition-[width] duration-500" style={{ width: `${score}%` }} />
      </div>
      <div className="text-[11px] text-muted-foreground leading-relaxed">
        {scoreMeaning(score, target)}
      </div>
      <div className="text-[11px] text-muted-foreground">
        <span className="text-foreground/70">Next focus:</span>{" "}
        {breakdown?.status && breakdown.sessions > 0
          ? `${breakdown.uniqueTopics} topic${breakdown.uniqueTopics === 1 ? "" : "s"} tracked · ${breakdown.status}`
          : weak}
      </div>
      <Button asChild size="sm" variant="outline" className="glass border-border/60 mt-auto">
        <Link to="/past-papers">Continue <ArrowRight className="h-3 w-3 ml-1" /></Link>
      </Button>
    </div>
  );
}

/**
 * Condensed read-only summary of the numbers that also appear in full on
 * /revision-tracker and /exam-progress. Same hook, same values, no second
 * implementation of the maths.
 */
function ProgressStrip({ summary }: { summary: ReturnType<typeof useProgressSummary> }) {
  const { readiness, streak, weekMinutes, sessionCount, loading, error } = summary;
  if (error) {
    return (
      <SecondaryCard>
        <div className="text-sm font-medium flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-warning" /> Couldn't load your progress
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{error}</p>
        <Button size="sm" variant="outline" className="mt-3 glass border-border/60" onClick={() => void summary.refresh()}>
          Try again
        </Button>
      </SecondaryCard>
    );
  }
  const stats: Array<{ label: string; value: string; sub: string }> = [
    { label: "Exam readiness", value: `${readiness.score}%`, sub: `Grade ${readiness.grade} · confidence ${readiness.confidence}` },
    { label: "Current streak", value: `${streak.current}`, sub: `Longest ${streak.longest} day${streak.longest === 1 ? "" : "s"}` },
    { label: "This week", value: `${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}m`, sub: `${sessionCount} session${sessionCount === 1 ? "" : "s"} logged` },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {stats.map((s) => (
        <SecondaryCard key={s.label}>
          <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{s.label}</div>
          <div className="mt-2 text-3xl font-semibold tabular-nums">{loading ? "–" : s.value}</div>
          <div className="mt-1 text-xs text-muted-foreground">{loading ? "Loading…" : s.sub}</div>
        </SecondaryCard>
      ))}
    </div>
  );
}

const TILE_CLASS =
  "text-left rounded-2xl border border-border/50 bg-card/40 p-4 flex flex-col gap-2 hover:-translate-y-0.5 hover:border-border transition-all";

function TileInner({
  icon: Icon, label, desc,
}: { icon: React.ComponentType<{ className?: string }>; label: string; desc: string }) {
  return (
    <>
      <div className="h-8 w-8 rounded-xl bg-secondary/60 flex items-center justify-center text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="font-medium text-sm">{label}</div>
      <div className="text-[11px] text-muted-foreground line-clamp-2">{desc}</div>
    </>
  );
}

function ToolTile({
  to, icon, label, desc,
}: { to: string; icon: React.ComponentType<{ className?: string }>; label: string; desc: string }) {
  return (
    <Link to={to} className={TILE_CLASS}>
      <TileInner icon={icon} label={label} desc={desc} />
    </Link>
  );
}

/**
 * Opens the floating Atlas panel with a starter message tailored to the
 * student's subjects. Multiple subjects show a quick picker first; no subjects
 * falls back to a generic starter. Nothing is auto-sent.
 */
function AskAtlasTile({
  subjects, qualification, recentSubject,
}: { subjects: string[]; qualification: string | null; recentSubject: string | null }) {
  const [picking, setPicking] = useState(false);

  const ordered = useMemo(() => {
    if (!recentSubject) return subjects;
    return [recentSubject, ...subjects.filter((s) => s !== recentSubject)];
  }, [subjects, recentSubject]);

  function ask(subject?: string | null) {
    setPicking(false);
    openAtlas({ tab: "ai", prefill: atlasSubjectStarter(subject, qualification) });
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup={ordered.length > 1 ? "menu" : undefined}
        aria-expanded={ordered.length > 1 ? picking : undefined}
        onClick={() => (ordered.length > 1 ? setPicking((p) => !p) : ask(ordered[0] ?? null))}
        className={`${TILE_CLASS} w-full`}
      >
        <TileInner icon={MessageCircle} label="Ask Atlas" desc="AI help for tricky topics." />
      </button>
      {picking && (
        <div
          role="menu"
          className="absolute left-0 right-0 bottom-full z-30 mb-2 rounded-2xl border border-border/60 bg-popover/95 p-2 shadow-2xl backdrop-blur-xl"
        >
          <div className="px-2 pb-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            Which subject?
          </div>
          {ordered.slice(0, 8).map((s, i) => (
            <button
              key={s}
              type="button"
              role="menuitem"
              onClick={() => ask(s)}
              className="w-full text-left rounded-xl px-2 py-1.5 text-xs hover:bg-secondary/60 flex items-center justify-between gap-2"
            >
              <span className="truncate">{s}</span>
              {i === 0 && recentSubject === s && (
                <span className="shrink-0 text-[9px] uppercase tracking-wide text-primary">Recent</span>
              )}
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            onClick={() => ask(null)}
            className="mt-1 w-full text-left rounded-xl px-2 py-1.5 text-xs text-muted-foreground hover:bg-secondary/60"
          >
            Something else
          </button>
        </div>
      )}
    </div>
  );
}


// -- Main dashboard ---------------------------------------------------------

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard, Revizo" },
      { name: "description", content: "Your Revizo control centre: what to revise next, grade prediction, exam countdowns, subjects and revision tools." },
      { property: "og:title", content: "Dashboard, Revizo" },
      { property: "og:description", content: "See what to revise next, your predicted grade and your revision streak in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  const reconcileOrders = useServerFn(reconcileMyPendingPurchases);
  // One shared source of truth for exams and for progress stats, so the
  // dashboard can never disagree with /exam-progress or /revision-tracker.
  const { exams, nextExam, loading: examLoading } = useUpcomingExams();
  // Revision intelligence (mastery, mistakes, today's plan) wraps the same
  // progress summary, so both surfaces read identical numbers.
  const intel = useRevisionIntel();
  const summary = intel.progress;

  const { sessionCount, hasData, loading: summaryLoading } = summary;
  const name = profile?.display_name || profile?.username || user?.email?.split("@")[0] || "there";

  const userSubjects = profile?.subjects ?? [];
  const userBoard = profile?.exam_board ?? null;
  const targetGrades = (profile?.target_grades ?? {}) as Record<string, string>;

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [purchasesError, setPurchasesError] = useState<string | null>(null);
  const [unlocks, setUnlocks] = useState<BundleUnlock[]>([]);
  const [loadingUnlocks, setLoadingUnlocks] = useState(true);
  const [unlocksError, setUnlocksError] = useState<string | null>(null);
  const fetchOwned = useServerFn(getMyOwnedPapers);
  const [owned, setOwned] = useState<OwnedPapers | null>(null);

  // Entitlements drive the Revizo Pass card: status, renewal date and whether
  // subject access currently comes from the subscription.
  useEffect(() => {
    if (!user) return;
    let cancel = false;
    void fetchOwned()
      .then((d) => { if (!cancel) setOwned(d); })
      .catch(() => { if (!cancel) setOwned(null); });
    return () => { cancel = true; };
  }, [user?.id, fetchOwned]);

  useEffect(() => {
    if (!user) return;
    let cancel = false;
    // Watchdog: a request that never settles must not leave the rail spinning.
    const watchdog = setTimeout(() => {
      if (cancel) return;
      setLoadingPurchases((v) => { if (v) setPurchasesError("Timed out loading your papers"); return false; });
      setLoadingUnlocks((v) => { if (v) setUnlocksError("Timed out loading your bundles"); return false; });
    }, 15_000);

    const load = () => {
      fetchPurchases()
        .then((d) => { if (!cancel) { setPurchases((d as Purchase[] | null) ?? []); setPurchasesError(null); } })
        .catch((e) => { if (!cancel) { setPurchases([]); setPurchasesError((e as Error).message || "Could not load your papers"); } })
        .finally(() => { if (!cancel) setLoadingPurchases(false); });
      fetchUnlocks()
        .then((d) => { if (!cancel) { setUnlocks((d as BundleUnlock[] | null) ?? []); setUnlocksError(null); } })
        .catch((e) => { if (!cancel) { setUnlocks([]); setUnlocksError((e as Error).message || "Could not load your bundles"); } })
        .finally(() => { if (!cancel) setLoadingUnlocks(false); });
    };

    // Resolve any abandoned checkouts first so nothing shows "Confirming
    // payment" indefinitely, then load. Reconciliation is best-effort.
    (reconcileOrders as unknown as () => Promise<unknown>)()
      .catch(() => undefined)
      .finally(load);

    return () => { cancel = true; clearTimeout(watchdog); };
  }, [user?.id, fetchPurchases, fetchUnlocks, reconcileOrders]);

  const breakdownBySubject = summary.breakdownBySubject;

  const paperPurchases = useMemo(
    () => purchases.filter((p) => !p.notes?.startsWith("bundle:") && p.status === "paid"),
    [purchases],
  );

  // Only prompt during genuine first-time setup: never once onboarding is
  // complete, and never again after the student has picked subjects.
  const setupIncomplete = !!profile
    && !profile.onboarding_completed_at
    && (!profile.subjects || profile.subjects.length === 0)
    && !profile.username;

  // Progressive reveal, driven by the same `hasData` flag the other pages use.
  const isNewUser = !summaryLoading && !hasData;
  const showSubjects = !isNewUser;
  const showMomentum = !isNewUser;
  const showCommerce = !isNewUser || paperPurchases.length > 0 || unlocks.length > 0;


  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <div className="aurora pointer-events-none" aria-hidden />
      <Navbar />
      <SetupPopup incomplete={setupIncomplete} />
      <OnboardingTour enabled={!setupIncomplete} />
      {/* Extra bottom padding so the floating Atlas bubble never overlaps. */}
      <main
        id="main-content"
        className="pt-24 md:pt-28 pb-40 mx-auto w-full max-w-7xl px-4 sm:px-6 space-y-8 md:space-y-12 relative"
      >

        {/* ── Welcome header ─────────────────────────────────────── */}
        <header className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-end gap-4 animate-in fade-in slide-in-from-bottom-2 duration-700">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1.5">
              Welcome back
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight tracking-tight">
              Hi {name},{" "}
              <span className="font-serif italic text-gradient font-normal">let's revise.</span>
            </h1>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
              <Link to="/timetable"><Calendar className="h-3.5 w-3.5 mr-1.5" /> Timetable</Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
              <Link to="/settings"><Settings className="h-3.5 w-3.5 mr-1.5" /> Settings</Link>
            </Button>
          </div>
        </header>

        {/* ── New Student Offer ──────────────────────────────────── */}
        <WelcomeOfferBanner />

        {/* ── TODAY: what to revise right now ───────────────────── */}
        <div data-tour="today">
          <TodayRevision intel={intel} />
        </div>


        {/* ── Seasonal campaign + priority access ────────────────── */}
        <SeasonalPromo />
        <PriorityAccessCard />


        {/* ── Grade verdict (same shared summary) ────────────────── */}
        <section data-tour="verdict" className="animate-in fade-in slide-in-from-bottom-3 duration-700">
          <GradeVerdict summary={summary} />
        </section>


        {/* ── First-run view ────────────────────────────────────── */}
        {isNewUser ? (
          <>
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SecondaryCard>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Flame className="h-4 w-4 text-muted-foreground" /> Daily streak
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tabular-nums">{summary.streak.current}</span>
                  <span className="text-sm text-muted-foreground">days</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Everyone starts at zero. Log a session today and your streak begins, revise
                  tomorrow and you're already ahead of most people revising for the same paper.
                </p>
              </SecondaryCard>
              <LockedTeaser
                title="Subject-by-subject breakdown"
                description="Once you've logged a session we'll score each subject and show which one is holding your grade back."
              />
              <LockedTeaser
                title="Grade prediction detail"
                description="Your predicted grade, confidence level and the reasons behind it appear here."
              />
              <LockedTeaser
                title="Progress over time"
                description="Weekly minutes, accuracy and topic mastery charts build up as you log sessions."
              />
            </section>

            <section>
              <SectionHeading
                eyebrow="Meanwhile" title="Free tools you can use right now"
                icon={ListChecks} secondary
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <ToolTile to="/flashcards" icon={Layers} label="Flashcards" desc="Spaced-repetition sets for every subject." />
                <ToolTile to="/past-papers" icon={FileText} label="Past papers" desc="Real exam-board papers with mark schemes." />
                <ToolTile to="/timetable" icon={Calendar} label="Exam timetable" desc="Track your real exam dates." />
                <ToolTile to="/grade-boundaries" icon={Ruler} label="Grade boundaries" desc="Turn raw marks into a grade." />
              </div>
            </section>
          </>
        ) : (
          <>
            {/* ── Quick actions + next exam ─────────────────────── */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div data-tour="quick-actions" className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 content-start">
                <QuickAction to="/revision-tracker" icon={Play} label="Log a session" />
                <QuickAction to="/flashcards" icon={Layers} label="Flashcards" />
                <QuickAction to="/past-papers" icon={FileText} label="Past papers" />
                <QuickAction to="/predicted" icon={Sparkles} label="Practice papers" />
                <QuickAction to="/exam-progress" icon={ListChecks} label="Full progress" />
                <QuickAction to="/grade-boundaries" icon={Ruler} label="Grade boundaries" />
              </div>
              <div data-tour="next-exam" className="grid grid-cols-1 gap-4 content-start">
                <ExamCountdownCard exam={nextExam} examCount={exams.length} loading={examLoading} />
                <BackToSchoolCountdown />
              </div>
            </section>


            {/* ── Condensed progress summary (shared source) ────── */}
            <section>
              <SectionHeading
                eyebrow="At a glance" title="Progress summary" icon={Target} secondary
                action={
                  <div className="flex gap-3 shrink-0 text-xs">
                    <Link to="/revision-tracker" className="text-primary hover:underline">Tracker →</Link>
                    <Link to="/exam-progress" className="text-primary hover:underline">Exam progress →</Link>
                  </div>
                }
              />
              <div data-tour="progress"><ProgressStrip summary={summary} /></div>
            </section>



            {/* ── Subjects ─────────────────────────────────────── */}
            {showSubjects && (
              <section data-tour="subjects">
                <SectionHeading
                  eyebrow="Your revision" title="Subject breakdown" icon={GraduationCap}
                  action={<Link to="/settings" className="text-xs text-primary hover:underline shrink-0">Edit subjects →</Link>}
                />
                {userSubjects.length === 0 ? (
                  <LockedTeaser
                    title="No subjects added yet"
                    description="Add your subjects in settings so Revizo can score each one and pick your weakest topic."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {userSubjects.map((s) => (
                      <SubjectCard
                        key={s}
                        subject={s}
                        board={userBoard}
                        breakdown={breakdownBySubject.get(s)}
                        target={targetGrades[s] ?? null}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* ── Momentum ─────────────────────────────────────── */}
            {showMomentum && (
              <section data-tour="streak">
                <SectionHeading
                  eyebrow="Momentum" title="Streak & progress" icon={Sparkles} secondary
                />
                <StreakMissions summary={summary} />
              </section>
            )}

            {/* ── Revision tools ───────────────────────────────── */}
            <section>
              <SectionHeading eyebrow="Everything you need" title="Revision tools" icon={ListChecks} secondary />
              <div data-tour="tools" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <ToolTile to="/flashcards" icon={Layers} label="Flashcards" desc="Spaced-repetition sets for every subject." />
                <ToolTile to="/past-papers" icon={FileText} label="Past papers" desc="Real exam-board papers with mark schemes." />
                <ToolTile to="/past-papers" icon={Timer} label="Timed practice" desc="Simulate real exam conditions." />
                <ToolTile to="/grade-boundaries" icon={Ruler} label="Grade boundaries" desc="Estimate your grade from raw marks." />
                <AskAtlasTile
                  subjects={userSubjects}
                  qualification={profile?.qualification ?? null}
                  recentSubject={summary.sessions[0]?.subject ?? null}
                />

              </div>
            </section>
          </>
        )}

        {/* ── Secondary: purchases & bundles ───────────────────── */}
        {showCommerce && (
          <section data-tour="library" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SecondaryCard>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 mb-3">
                <h2 className="font-semibold text-sm flex items-center gap-2 truncate">
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" /> My practice papers
                </h2>
                <Link to="/predicted" className="text-xs text-primary hover:underline shrink-0">Browse →</Link>
              </div>
              {loadingPurchases ? (
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading your papers…
                </div>
              ) : purchasesError ? (
                <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
                  {purchasesError}. Refresh the page to try again, nothing you've bought is lost.
                </p>
              ) : paperPurchases.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nothing unlocked yet. Practice papers stay in your account forever after purchase,
                  always available to re-download.
                </p>
              ) : (
                <div className="space-y-2">
                  {paperPurchases.map((pur) => (
                    <div key={pur.id} className="rounded-xl bg-secondary/40 p-3 space-y-2">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{pur.paper_label ?? "Practice Paper"}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {new Date(pur.created_at).toLocaleDateString("en-GB")} · £{(pur.amount_pence / 100).toFixed(2)} ·
                            <span className="ml-1 text-success">Paid</span>
                          </div>
                        </div>
                        <DownloadButton purchaseId={pur.id} />
                      </div>
                      <OpenPdfButtons target={{ purchaseId: pur.id }} showPair />
                    </div>
                  ))}

                  <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Digital download, see refund policy for details.
                  </p>
                </div>
              )}
            </SecondaryCard>

            <SecondaryCard>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 mb-3">
                <h2 className="font-semibold text-sm flex items-center gap-2 truncate">
                  <Package className="h-3.5 w-3.5 text-muted-foreground" /> My bundles
                </h2>
                <Link to="/bundles" className="text-xs text-primary hover:underline shrink-0">Browse →</Link>
              </div>
              {loadingUnlocks ? (
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…
                </div>
              ) : unlocksError ? (
                <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
                  {unlocksError}. Refresh the page to try again.
                </p>
              ) : unlocks.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No bundles yet. Bundles group practice papers, mark schemes and revision extras
                  for less than buying them one by one.
                </p>
              ) : (
                <div className="space-y-3">
                  {unlocks.map((u) => <BundleUnlockCard key={u.purchaseId} unlock={u} />)}
                </div>
              )}
            </SecondaryCard>
          </section>
        )}

        {/* ── Revizo Pass ───────────────────────────────────── */}
        <section className="rounded-2xl border border-primary/25 bg-card/40 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-center gap-4">
            <div className="min-w-0">
              <h2 className="font-semibold text-sm flex items-center gap-2">
                <Crown className="h-3.5 w-3.5 text-primary" /> Revizo Pass
              </h2>
              <p className="mt-1 text-xs"><PassStatusLine pass={owned?.pass} /></p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {owned?.isAdmin
                  ? "Admin account, every paper and bundle is unlocked."
                  : owned?.pass?.active
                    ? owned.pass.subjectCap === null
                      ? "Every subject is unlocked while your Pass is active. Papers you bought outright stay yours forever."
                      : `Your Pass covers ${owned.pass.subjectCap} subjects of your choice. Papers you bought outright stay yours forever.`
                    : "Choose a tier for the number of subjects you study, instead of buying papers one at a time. Cancel any time."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <PassActions pass={owned?.pass} isAdmin={owned?.isAdmin} compact />
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                <Link to="/pass">Compare tiers</Link>
              </Button>
            </div>
          </div>
          <PassSelectionPrompt pass={owned?.pass} />
        </section>


        {/* ── Account footer ──────────────────────────────────── */}
        <section className="rounded-2xl border border-border/50 bg-card/30 p-5 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-center gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-secondary/60 flex items-center justify-center shrink-0">
              <Settings className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">Signed in as</div>
              <div className="text-sm font-medium truncate">{user?.email}</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm" className="glass border-border/60">
              <Link to="/settings">Settings &amp; account</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="glass border-border/60 text-destructive">
              <Link to="/settings" hash="danger-zone">Delete my account</Link>
            </Button>
            <Button variant="ghost" size="sm" className="text-muted-foreground"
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
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { download, isBusy, share, canShare, canShareId } = usePaperDownload();
  const loading = isBusy(purchaseId);
  const onClick = async () => {
    try {
      await ensureClerkSupabaseToken({ action: "dashboard download", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      await download(purchaseId);
    } catch (e) {
      logProtectedActionError("dashboard download", e);
      toast.error((e as Error).message || "Could not generate download link");
    }
  };
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button size="sm" variant="outline" className="glass border-border/60" onClick={onClick} disabled={loading}>
        {loading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Download className="h-3.5 w-3.5 mr-1.5" />}
        {loading ? "Preparing…" : "Download"}
      </Button>
      {canShare && canShareId(purchaseId) && (
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => void share(purchaseId)} aria-label="Share or save the paper to Files">
          <Share2 className="h-3.5 w-3.5 mr-1.5" /> Share
        </Button>
      )}
    </div>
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

function stateLabel(s: "stored" | "preparing" | "not_generated" | "n/a") {
  switch (s) {
    case "stored": return <span className="text-success">Stored, opens instantly</span>;
    case "preparing": return <span className="text-warning">Preparing now</span>;
    case "not_generated": return <span className="text-muted-foreground">Not stored yet, opening will prepare it</span>;
    default: return null;
  }
}

function BundleUnlockCard({ unlock }: { unlock: BundleUnlock }) {
  const [open, setOpen] = useState(false);
  const isPaid = unlock.status === "paid";
  const fetchLibrary = useServerFn(getBundleLibrary);
  const [library, setLibrary] = useState<BundleLibraryEntry[] | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !isPaid || library) return;
    let cancel = false;
    fetchLibrary({ data: { purchaseId: unlock.purchaseId } })
      .then((r) => { if (!cancel) setLibrary(r.items); })
      .catch((e) => { if (!cancel) setLibraryError((e as Error).message || "Could not read stored status"); });
    return () => { cancel = true; };
  }, [open, isPaid, library, fetchLibrary, unlock.purchaseId]);

  return (
    <div className="rounded-2xl bg-secondary/40 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="min-w-0 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-background/40 flex items-center justify-center shrink-0">
            {isPaid ? <CheckCircle2 className="h-4 w-4 text-success" /> : <Package className="h-4 w-4 text-accent" />}
          </div>
          <div className="min-w-0">
            <div className="font-medium truncate text-sm">{unlock.bundleTitle}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {new Date(unlock.createdAt).toLocaleDateString("en-GB")} ·{" "}
              <span className={isPaid ? "text-success" : unlock.status === "pending" ? "text-warning" : "text-destructive"}>
                {isPaid ? `${unlock.items.length} items unlocked` : unlock.status === "pending" ? "Confirming payment" : "Failed"}
              </span>
            </div>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
      </button>
      {open && (
        <div className="p-4 pt-0 space-y-2">
          {isPaid && !library && !libraryError && (
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" /> Checking which PDFs are already stored…
            </p>
          )}
          {libraryError && (
            <p className="text-[11px] text-muted-foreground flex items-start gap-1.5">
              <AlertCircle className="h-3 w-3 text-warning shrink-0 mt-0.5" /> {libraryError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {unlock.items.map((item) => {
              const entry = library?.find((e) => e.itemSlug === item.itemSlug) ?? null;
              const pe = isPePaper(item.title) || isPePaper(item.subject);
              const blocked = pe || Boolean(entry?.unavailableReason);
              return (
                <div key={item.itemSlug} className="rounded-xl bg-background/40 p-3 space-y-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-primary shrink-0" /> {item.title}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">{kindLabel(item.kind)}</div>
                    {blocked && (
                      <div className="text-[11px] text-warning mt-1">{entry?.unavailableReason ?? PE_UNAVAILABLE_MESSAGE}</div>
                    )}
                    {!blocked && entry && (
                      <div className="text-[11px] mt-1 space-y-0.5">
                        {entry.paired ? (
                          <>
                            <div>Question paper: {stateLabel(entry.question)}</div>
                            <div>Mark scheme: {stateLabel(entry.markscheme)}</div>
                          </>
                        ) : (
                          <div>Document: {stateLabel(entry.single)}</div>
                        )}
                      </div>
                    )}
                  </div>
                  {blocked ? (
                    <span className="text-xs text-muted-foreground whitespace-nowrap">Coming soon</span>
                  ) : isPaid ? (
                    <div className="space-y-2">
                      <OpenPdfButtons
                        target={{ purchaseId: unlock.purchaseId, itemSlug: item.itemSlug }}
                        showMarkScheme={entry ? entry.paired : item.kind === "paper"}
                      />
                      <BundleItemDownloadButton purchaseId={unlock.purchaseId} itemSlug={item.itemSlug} />
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">Locked</span>
                  )}
                </div>
              );
            })}
          </div>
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
