import { Link } from "@tanstack/react-router";
import {
  AlertTriangle, ArrowRight, Brain, Flame, Loader2, Play, Sparkles, Target, Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { bandLabel, bandDot } from "@/lib/mastery";
import type { RevisionIntel } from "@/hooks/use-revision-intel";

/**
 * TODAY — the first thing a signed-in student sees.
 *
 * Every number here comes from `useRevisionIntel`, the single source of truth
 * shared with Progress, My Mistakes and Atlas, so nothing on this card can
 * contradict another page. With thin evidence it says so and offers a
 * diagnostic instead of inventing a percentage.
 */
export function TodayRevision({ intel }: { intel: RevisionIntel }) {
  const { today, insights, loading, error, refresh, overallMastery, estimatedGrade, progress, openMistakes, topics } = intel;

  if (loading) {
    return (
      <div className="rounded-3xl border border-border/60 bg-card/50 p-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Working out what you should revise today…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-destructive/40 bg-destructive/5 p-6 space-y-3">
        <p className="flex items-center gap-2 text-sm font-medium">
          <AlertTriangle className="h-4 w-4 text-destructive" /> We couldn&apos;t load your revision plan
        </p>
        <p className="text-xs text-muted-foreground">{error}</p>
        <Button size="sm" variant="outline" onClick={() => { void refresh(); }}>Try again</Button>
      </div>
    );
  }


  const t = today.topic;
  const sessionSearch = t ? { subject: t.subject, ...(t.topic ? { topic: t.topic } : {}) } : {};
  const weakest = topics.filter((x) => x.hasEvidence).slice(0, 3);

  return (
    <section className="space-y-4">
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card/60 to-card/30 p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-6">
          {/* ── Priority ────────────────────────────────────────── */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-[11px] uppercase tracking-[0.18em] text-primary/90">Today's revision</span>
              <Badge variant="outline" className="text-[10px] border-border/60">{today.phase.label}</Badge>
              {today.examDays != null && today.examDays >= 0 && (
                <Badge variant="outline" className="text-[10px] border-border/60">
                  {today.examDays} day{today.examDays === 1 ? "" : "s"} to your next exam
                </Badge>
              )}
              {today.priority !== "Diagnostic" && (
                <Badge className="text-[10px]">{today.priority} priority</Badge>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight">
              {t
                ? <>{t.topic ? <>{t.topic}<span className="text-muted-foreground font-normal"> · {t.subject}</span></> : t.subject}</>
                : <>Let's find your weak spots</>}
            </h2>

            <ul className="mt-3 space-y-1.5">
              {today.reasons.map((r) => (
                <li key={r} className="text-sm text-muted-foreground flex gap-2">
                  <span className="text-primary/70 mt-0.5">•</span><span className="min-w-0">{r}</span>
                </li>
              ))}
            </ul>

            {/* 20-minute plan */}
            <div className="mt-5 grid grid-cols-3 gap-2 max-w-md">
              {[
                ["Learn", today.phase.split.learn],
                ["Practise", today.phase.split.practice],
                ["Exam question", today.phase.split.exam],
              ].map(([label, mins]) => (
                <div key={label as string} className="rounded-xl bg-secondary/50 px-3 py-2.5">
                  <div className="text-lg font-semibold tabular-nums">{mins}<span className="text-xs font-normal text-muted-foreground"> min</span></div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground truncate">{label}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Timer className="h-3 w-3" /> {today.phase.focus}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild size="lg" className="min-h-11">
                <Link to="/revise/session" search={sessionSearch}>
                  <Play className="h-4 w-4 mr-2" />
                  {today.needsDiagnostic ? "Start diagnostic session" : "Start today's revision"}
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="min-h-11 glass border-border/60">
                <Link to="/mistakes"><AlertTriangle className="h-4 w-4 mr-2" /> My mistakes{openMistakes.length ? ` (${openMistakes.length})` : ""}</Link>
              </Button>
            </div>
          </div>

          {/* ── Stats rail ──────────────────────────────────────── */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Stat icon={Flame} label="Streak" value={`${progress.streak.current}`} suffix="days" />
              <Stat icon={Timer} label="This week" value={`${progress.weekMinutes}`} suffix="mins" />
              <Stat
                icon={Target} label="Mastery"
                value={overallMastery != null ? `${overallMastery}%` : "—"}
                suffix={overallMastery != null ? "overall" : "keep practising"}
              />
              <Stat
                icon={Sparkles} label="Estimated grade"
                value={estimatedGrade ?? "—"}
                suffix={estimatedGrade ? "at this rate" : "needs more data"}
              />
            </div>

            {weakest.length > 0 && (
              <div className="rounded-2xl border border-border/50 bg-card/40 p-4">
                <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground mb-2">Weakest topics</div>
                <div className="space-y-1.5">
                  {weakest.map((w) => (
                    <Link
                      key={`${w.subject}-${w.topic}`}
                      to="/revise/session"
                      search={{ subject: w.subject, topic: w.topic }}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm hover:text-primary transition-colors"
                    >
                      <span className="truncate">{bandDot(w.band)} {w.topic}</span>
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                        {w.mastery}% · {bandLabel(w.band)}
                      </span>
                    </Link>
                  ))}
                </div>
                <Link to="/revision-tracker" className="mt-3 inline-flex items-center gap-1 text-[11px] text-primary hover:underline">
                  Full progress <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* ── This week's focus ───────────────────────────────── */}
        {today.weekFocus.length > 0 && (
          <div className="mt-6 pt-5 border-t border-border/40">
            <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground mb-3">This week's focus</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {today.weekFocus.map((f) => (
                <Link
                  key={`${f.subject}-${f.topic}`}
                  to="/revise/session"
                  search={{ subject: f.subject, topic: f.topic }}
                  className="rounded-xl border border-border/50 bg-card/40 p-3 hover:border-border transition-colors min-h-11"
                >
                  <div className="text-sm font-medium truncate">{f.topic || f.subject}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{f.subject} · {f.why}</div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Atlas insights (deterministic, from the same engine) ── */}
      {insights.length > 0 && (
        <div className="rounded-2xl border border-border/50 bg-card/40 p-5">
          <div className="text-sm font-semibold flex items-center gap-2 mb-2">
            <Brain className="h-4 w-4 text-primary" /> Atlas noticed
          </div>
          <ul className="space-y-1.5">
            {insights.map((i) => (
              <li key={i} className="text-sm text-muted-foreground flex gap-2">
                <span className="text-primary/70 mt-0.5">•</span><span className="min-w-0">{i}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Stat({
  icon: Icon, label, value, suffix,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string; value: string; suffix?: string;
}) {
  return (
    <div className="rounded-2xl border border-border/50 bg-card/40 p-4">
      <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground flex items-center gap-1.5">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-1.5 text-2xl font-semibold tabular-nums leading-none">{value}</div>
      {suffix && <div className="text-[11px] text-muted-foreground mt-1 truncate">{suffix}</div>}
    </div>
  );
}
