import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import {
  BookOpen, Calendar, CalendarCheck, Clock, Download, Flame, GraduationCap,
  LineChart, ListChecks, LogOut, Settings, Sparkles, Target, TrendingUp, Youtube,
  Lock, ShieldCheck, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { SetupPopup } from "@/components/revizo/SetupPopup";
import { EduOwl3D } from "@/components/revizo/EduOwl3D";
import { StreakMissions } from "@/components/revizo/StreakMissions";
import { ResultsDayCountdown, ResultsDayCompact } from "@/components/revizo/ResultsDayCountdown";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useCountdown } from "@/hooks/use-countdown";
import { useNextExam } from "@/hooks/use-next-exam";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { pastPapers, upcomingExams } from "@/lib/exam-data";
import { channelsForSubjects } from "@/lib/channels";
import { supabase } from "@/integrations/supabase/client";
import { getPredictedPaperDownloadUrl } from "@/lib/predicted-paper.functions";
import { listMyPurchases } from "@/lib/my-purchases.functions";
import { listMyBundleUnlocks, getBundleItemDownloadUrl, type BundleUnlock } from "@/lib/bundle-access.functions";
import { Button } from "@/components/ui/button";
import { Package, FileText, ChevronDown, ChevronUp } from "lucide-react";

interface Purchase {
  id: string; status: string; amount_pence: number;
  paper_label: string | null; notes: string | null; created_at: string; download_token: string | null;
}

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
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const fetchPurchases = useServerFn(listMyPurchases);
  const { exam } = useNextExam();
  const { days, hours, mins, secs } = useCountdown(exam.date);
  const name = profile?.display_name || profile?.username || user?.email?.split("@")[0] || "there";

  const userSubjects = profile?.subjects ?? [];
  const userQualification = profile?.qualification ?? null;
  const userBoard = profile?.exam_board ?? null;

  const personalisedExams = useMemo(() => {
    const now = Date.now();
    // Hide any exam whose date has already passed — those roll over into
    // the results-day countdown instead.
    const future = upcomingExams.filter((e) => new Date(e.date).getTime() > now);
    if (!userSubjects.length) return future;
    const filtered = future.filter((e) =>
      userSubjects.some((s) => e.subject.toLowerCase().includes(s.toLowerCase())) &&
      (!userQualification || e.qualification === userQualification),
    );
    return filtered.length ? filtered : future;
  }, [userSubjects, userQualification]);

  const recommended = useMemo(() => {
    if (!userSubjects.length) return pastPapers.slice(0, 4);
    const filtered = pastPapers.filter((p) =>
      userSubjects.some((s) => p.subject.toLowerCase().includes(s.toLowerCase())),
    );
    return (filtered.length ? filtered : pastPapers).slice(0, 4);
  }, [userSubjects]);

  const featuredChannels = useMemo(
    () => channelsForSubjects(userSubjects.length ? userSubjects : ["Mathematics"], userQualification).slice(0, 3),
    [userSubjects, userQualification],
  );

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [unlocks, setUnlocks] = useState<BundleUnlock[]>([]);
  const [loadingUnlocks, setLoadingUnlocks] = useState(true);
  const fetchUnlocks = useServerFn(listMyBundleUnlocks);
  useEffect(() => {
    let cancel = false;
    (async () => {
      const data = await fetchPurchases();
      if (!cancel) {
        setPurchases((data as Purchase[] | null) ?? []);
        setLoadingPurchases(false);
      }
    })().catch(() => {
      if (!cancel) { setPurchases([]); setLoadingPurchases(false); }
    });
    (async () => {
      const data = await fetchUnlocks();
      if (!cancel) {
        setUnlocks((data as BundleUnlock[] | null) ?? []);
        setLoadingUnlocks(false);
      }
    })().catch(() => {
      if (!cancel) { setUnlocks([]); setLoadingUnlocks(false); }
    });
    return () => { cancel = true; };
  }, [user?.id, fetchPurchases, fetchUnlocks]);

  const subjectShortcuts = userSubjects.length ? userSubjects.slice(0, 8)
    : ["Mathematics", "Biology", "Chemistry", "Physics", "English Literature", "Computer Science"];

  const setupIncomplete = !profile?.onboarding_completed_at
    && (!profile?.subjects || profile.subjects.length === 0);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <SetupPopup incomplete={setupIncomplete} />
      <main className="pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        {/* Hero strip */}
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 glass rounded-3xl p-6 md:p-8 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="absolute top-4 right-4 hidden md:block">
              <EduOwl3D size={110} />
            </div>
            <div className="text-sm text-muted-foreground">Welcome back</div>
            <h1 className="text-2xl md:text-3xl font-semibold mt-1">Hi {name} 👋</h1>
            <p className="text-muted-foreground mt-2 text-sm max-w-md">Here's a calm overview of your next exam, study progress and shortcuts to everything you need today.</p>

            <div className="mt-6 grid grid-cols-4 gap-2 max-w-md">
              {[["DAYS", days], ["HRS", hours], ["MIN", mins], ["SEC", secs]].map(([l, v], i) => (
                <div key={l as string} className="glass-strong rounded-xl py-3 text-center transition-transform hover:scale-105 animate-in fade-in zoom-in-95" style={{ animationDelay: `${i * 80}ms`, animationFillMode: "backwards" }}>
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
              <span className="text-xs text-muted-foreground">Get started</span>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Ring value={0} label="Daily revision" />
              <Ring value={0} label="Weekly target" />
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-warning" /> 0-day streak
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Calendar, label: "Exams tracked", value: personalisedExams.length },
            { icon: BookOpen, label: "Your subjects", value: userSubjects.length },
            { icon: Download, label: "Papers purchased", value: purchases.filter(p => p.status === "paid").length },
            { icon: TrendingUp, label: "Progress this week", value: "0%" },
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

        <div className="mt-6">
          <StreakMissions />
        </div>

        {/* Results day countdown */}
        <div className="mt-6 glass rounded-3xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="font-semibold flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-accent" /> Next Results Day</div>
            <p className="text-xs text-muted-foreground mt-1 max-w-md">
              Once an exam date passes it moves out of Upcoming Exams and into the Results Day countdown here.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ResultsDayCompact className="md:hidden" />
            <ResultsDayCountdown className="!inline-flex" />
          </div>
        </div>

        <div className="mt-6 grid lg:grid-cols-3 gap-4">
          {/* Upcoming exams */}
          <div className="lg:col-span-2 glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="font-semibold flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> Upcoming exams</div>
              <Link to="/timetable" className="text-xs text-primary hover:underline">View timetable →</Link>
            </div>
            {personalisedExams.length === 0 ? (
              <div className="glass-strong rounded-2xl p-4 text-sm text-muted-foreground">
                No upcoming exams right now — see the Results Day countdown above for what's next.
              </div>
            ) : (
              <div className="space-y-3">
                {personalisedExams.map((e) => <CountdownTile key={e.id} exam={e} />)}
              </div>
            )}
          </div>

          {/* Performance */}
          <div className="glass rounded-3xl p-6">
            <div className="font-semibold flex items-center gap-2 mb-4"><LineChart className="h-4 w-4 text-primary" /> Performance tracker</div>
            {userSubjects.length === 0 ? (
              <div className="glass-strong rounded-2xl p-4 text-sm text-muted-foreground">
                Complete your subject setup to start tracking performance.
                <div className="mt-3">
                  <Button asChild size="sm" className="bg-brand-gradient border-0">
                    <Link to="/settings">Choose your subjects</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {userSubjects.map((s) => (
                  <div key={s}>
                    <div className="flex items-center justify-between text-sm"><span>{s}</span><span className="text-muted-foreground">0%</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-secondary/60 overflow-hidden">
                      <div className="h-full bg-brand-gradient" style={{ width: `0%` }} />
                    </div>
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground pt-1">Progress updates as you complete predicted papers, quizzes and revision tasks.</p>
              </div>
            )}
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

        {/* Recommended YouTube channels */}
        <div className="mt-6 glass rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold flex items-center gap-2"><Youtube className="h-4 w-4 text-destructive" /> Recommended UK channels</div>
            <Link to="/tutors" className="text-xs text-primary hover:underline">Open hub →</Link>
          </div>
          {featuredChannels.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add subjects in Settings to see channel recommendations.</p>
          ) : (
            <div className="grid md:grid-cols-3 gap-3">
              {featuredChannels.map((c) => (
                <div key={c.url} className="glass-strong rounded-2xl p-4">
                  <div className="text-xs text-muted-foreground">YouTube</div>
                  <div className="font-semibold mt-1">{c.name}</div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.description}</p>
                  <Button asChild size="sm" variant="outline" className="mt-3 w-full glass border-border/60">
                    <a href={c.url} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Bundle Unlocks (expanded per-item) */}
        <div className="mt-6 glass rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold flex items-center gap-2"><Package className="h-4 w-4 text-accent" /> My Bundles</div>
            <Link to="/bundles" className="text-xs text-primary hover:underline">Browse bundles →</Link>
          </div>
          {loadingUnlocks ? (
            <div className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading your bundles…</div>
          ) : unlocks.length === 0 ? (
            <div className="glass-strong rounded-2xl p-6 text-center text-sm text-muted-foreground">
              You haven't purchased any bundles yet.
              <div className="mt-3">
                <Button asChild size="sm" className="bg-brand-gradient border-0"><Link to="/bundles">Explore revision bundles</Link></Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {unlocks.map((u) => <BundleUnlockCard key={u.purchaseId} unlock={u} />)}
            </div>
          )}
        </div>

        {/* My Purchased Papers + Account */}
        <div className="mt-6 grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="font-semibold flex items-center gap-2"><Lock className="h-4 w-4 text-accent" /> My Purchased Papers</div>
              <Link to="/predicted" className="text-xs text-primary hover:underline">Browse predicted papers →</Link>
            </div>
            {(() => {
              const paperPurchases = purchases.filter((p) => !p.notes?.startsWith("bundle:"));
              if (loadingPurchases) return <div className="text-sm text-muted-foreground">Loading your purchases…</div>;
              if (paperPurchases.length === 0) {
                return (
                  <div className="glass-strong rounded-2xl p-6 text-center text-sm text-muted-foreground">
                    You haven't purchased any predicted papers yet.
                    <div className="mt-3">
                      <Button asChild size="sm" className="bg-brand-gradient border-0"><Link to="/predicted">Browse predicted papers</Link></Button>
                    </div>
                  </div>
                );
              }
              return (
                <div className="space-y-2">
                  {paperPurchases.map((pur) => (
                    <div key={pur.id} className="glass-strong rounded-xl p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{pur.paper_label ?? "Predicted Paper"}</div>
                        <div className="text-xs text-muted-foreground truncate">{pur.notes ?? ""}</div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">
                          {new Date(pur.created_at).toLocaleDateString("en-GB")} · £{(pur.amount_pence / 100).toFixed(2)} ·
                          <span className={`ml-1 ${pur.status === "paid" ? "text-success" : pur.status === "pending" ? "text-warning" : "text-destructive"}`}>
                            {pur.status === "paid" ? "Paid" : pur.status === "pending" ? "Processing" : "Failed"}
                          </span>
                        </div>
                      </div>
                      {pur.status === "paid" ? (
                        <DownloadButton purchaseId={pur.id} />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Digital download — non-refundable.
                  </p>
                </div>
              );
            })()}
          </div>

          <div className="glass rounded-3xl p-6">
            <div className="font-semibold mb-3 flex items-center gap-2"><Settings className="h-4 w-4" /> Account</div>
            <div className="text-sm text-muted-foreground break-all">{user?.email}</div>
            <div className="mt-4 flex flex-col gap-2">
              <Button asChild variant="outline" className="glass border-border/60 w-full">
                <Link to="/timetable">Open exam timetable</Link>
              </Button>
              <Button variant="ghost" className="w-full text-destructive" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}>
                <LogOut className="h-4 w-4 mr-2" /> Sign out
              </Button>
            </div>
            <div className="mt-4 glass-strong rounded-xl p-3 text-xs text-muted-foreground">
              <div className="font-medium text-foreground mb-1 flex items-center gap-1"><Sparkles className="h-3 w-3 text-accent" /> Predicted papers</div>
              Each purchase is delivered by email shortly before your exam and remains in this dashboard for permanent re-download.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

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
    case "paper": return "Predicted Paper";
    case "mark_scheme": return "Mark Scheme";
    case "checklist": return "Checklist";
    case "model_answers": return "Model Answers";
    case "timetable": return "Timetable";
    default: return "Extra";
  }
}

function BundleUnlockCard({ unlock }: { unlock: BundleUnlock }) {
  const [open, setOpen] = useState(true);
  const isPaid = unlock.status === "paid";
  return (
    <div className="glass-strong rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 p-4 hover:bg-white/[0.02] transition-colors text-left"
      >
        <div className="min-w-0">
          <div className="font-semibold truncate flex items-center gap-2">
            <Package className="h-4 w-4 text-accent shrink-0" />
            {unlock.bundleTitle}
          </div>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            {new Date(unlock.createdAt).toLocaleDateString("en-GB")} ·{" "}
            <span className={isPaid ? "text-success" : unlock.status === "pending" ? "text-warning" : "text-destructive"}>
              {isPaid ? `${unlock.items.length} items unlocked` : unlock.status === "pending" ? "Processing payment" : "Failed"}
            </span>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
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
