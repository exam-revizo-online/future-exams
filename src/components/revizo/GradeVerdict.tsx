import { useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Target, ArrowRight, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AtlasIcon } from "@/components/atlas/AtlasIcon";
import { type StudySessionRow } from "@/lib/study-log.functions";
import { computeReadiness } from "@/lib/readiness";
import { useProfile } from "@/hooks/use-profile";
import { useNextExam } from "@/hooks/use-next-exam";
import { useStudySessions } from "@/hooks/use-study-sessions";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";

/**
 * The Grade Verdict is the dashboard's hero. It turns raw study sessions into
 * one plain-English sentence: on-target percentage, predicted grade, the
 * weakest subject/topic, and one concrete next action.
 *
 * Sessions can be passed in by the dashboard (which already loads them to
 * decide how much of the page to reveal) to avoid a duplicate fetch.
 */
export function GradeVerdict({
  sessions: sessionsProp,
  loading: loadingProp,
}: {
  sessions?: StudySessionRow[];
  loading?: boolean;
} = {}) {
  const { profile } = useProfile();
  const { exam, loading: examLoading } = useNextExam();
  const own = useStudySessions();
  const provided = sessionsProp !== undefined;
  const sessions = provided ? sessionsProp! : own.sessions;
  const loading = provided ? (loadingProp ?? false) : own.loading;

  const subjects = profile?.subjects ?? [];
  const targetGrades = (profile?.target_grades ?? {}) as Record<string, string>;

  const result = useMemo(
    () => computeReadiness(sessions, {
      subjects,
      examDateISO: examLoading ? null : (exam?.date ?? null),
    }),
    [sessions, subjects, exam, examLoading],
  );

  const weakSubject = result.weakSubjects[0] ?? null;
  const weakTopic = result.weakTopics[0]?.topic ?? null;
  const target = weakSubject && targetGrades[weakSubject] ? targetGrades[weakSubject] : null;
  const headlineGrade = target ?? result.grade;

  // Rough "papers to go" heuristic: 3 for building, 2 for high, 5 for low.
  const papersToGo = result.confidence === "High" ? 2 : result.confidence === "Low" ? 5 : 3;

  const empty = sessions.length === 0;

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-primary/30 bg-gradient-to-br from-primary/20 via-accent/10 to-background p-6 sm:p-8 md:p-12 card-elevated shadow-[0_30px_80px_-40px_oklch(0.65_0.22_255/0.6)]">
      <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full bg-gradient-to-br from-primary/40 to-accent/25 blur-3xl" aria-hidden />
      <div className="absolute top-5 right-5 hidden md:flex h-[84px] w-[84px] items-center justify-center rounded-2xl bg-gradient-to-br from-[hsl(220_90%_35%)] via-[hsl(265_85%_45%)] to-[hsl(295_85%_45%)] opacity-90 shadow-xl">
        <AtlasIcon size={46} />
      </div>
      <div className="relative">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-3 flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5 text-primary" /> What to revise next
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm py-8">
            <Loader2 className="h-4 w-4 animate-spin" /> Reading your recent sessions…
          </div>
        ) : empty ? (
          <>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight tracking-tight max-w-2xl">
              Log your first session and Revizo will tell you exactly what to revise next.
            </h2>
            <p className="mt-3 text-sm text-muted-foreground max-w-xl">
              It takes about 60 seconds. Here's the quickest way in:
            </p>
            <ol className="mt-5 space-y-3 max-w-xl">
              {[
                { t: "Pick a subject and topic you revised recently", d: "Anything counts, even 15 minutes of notes." },
                { t: "Say how confident you felt, 1 to 5", d: "This is what powers your weak-topic tracking." },
                { t: "Add any questions or past paper scores", d: "Optional, but it sharpens your grade prediction." },
              ].map((s, i) => (
                <li key={s.t} className="flex gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{s.t}</span>
                    <span className="block text-xs text-muted-foreground">{s.d}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-7 flex flex-col sm:flex-row flex-wrap gap-2">
              <Button asChild size="hero" variant="premium" className="w-full sm:w-auto">
                <ProtectedLink to="/revision-tracker">
                  <Sparkles className="h-4 w-4 mr-1" /> Log my first session
                </ProtectedLink>
              </Button>
              <Button asChild variant="outline" className="glass border-border/60 w-full sm:w-auto">
                <ProtectedLink to="/onboarding">Finish setting up my subjects</ProtectedLink>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Your streak, readiness score and topic mastery all unlock from this first log.
            </p>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <span className="text-5xl sm:text-6xl md:text-7xl font-semibold tracking-tight tabular-nums text-gradient leading-none">
                {result.score}%
              </span>
              <span className="text-xl sm:text-2xl md:text-3xl font-semibold tracking-tight leading-tight">
                on target for{" "}
                <span className="font-serif italic font-normal">Grade {headlineGrade}</span>
              </span>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
              Based on your last {sessions.length} logged {sessions.length === 1 ? "session" : "sessions"}
              {subjects.length ? <> across {subjects.length} {subjects.length === 1 ? "subject" : "subjects"}</> : null}
              {" "}· confidence: {result.confidence}
            </p>

            <p className="mt-5 text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              {target && weakSubject ? (
                <>To secure <span className="text-foreground font-medium">Grade {target}</span> in <span className="text-foreground font-medium">{weakSubject}</span>, </>
              ) : weakSubject ? (
                <>To push higher, focus on <span className="text-foreground font-medium">{weakSubject}</span>, </>
              ) : (
                <>Keep the momentum going, </>
              )}
              {weakTopic ? (
                <>start with <span className="text-foreground font-medium">{weakTopic}</span> and </>
              ) : null}
              complete <span className="text-foreground font-medium">{papersToGo} more past papers</span> this week.
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              {result.strongSubjects[0] && (
                <span className="glass-strong rounded-full px-3 py-1">
                  <span className="text-muted-foreground">Strongest right now:</span>{" "}
                  <span className="text-foreground">{result.strongSubjects[0]}</span>
                </span>
              )}
              {result.reasons[0] && (
                <span className="glass-strong rounded-full px-3 py-1 text-muted-foreground">
                  {result.reasons[0]}
                </span>
              )}
            </div>

            <div className="mt-7 flex flex-col sm:flex-row flex-wrap gap-2">
              <Button asChild size="hero" variant="premium" className="w-full sm:w-auto">
                <ProtectedLink to="/revision-tracker">
                  Log next session <ArrowRight className="h-4 w-4 ml-1" />
                </ProtectedLink>
              </Button>
              <Button asChild variant="outline" className="glass border-border/60 w-full sm:w-auto">
                <ProtectedLink to="/exam-progress">See full breakdown</ProtectedLink>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
