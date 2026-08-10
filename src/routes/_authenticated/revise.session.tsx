import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  ArrowRight, BookOpen, Brain, Check, CheckCircle2, ChevronRight, Loader2,
  PenLine, Sparkles, Target, Timer, TrendingUp, X,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { MathText } from "@/components/revizo/MathText";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useProfile } from "@/hooks/use-profile";
import { useRevisionIntel } from "@/hooks/use-revision-intel";
import { buildSession, markAnswer, completeSession, type SessionPlan } from "@/lib/session.functions";
import { ACHIEVEMENTS } from "@/lib/achievements";

const SearchSchema = z.object({
  subject: z.string().optional(),
  topic: z.string().optional(),
  concept: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/revise/session")({
  validateSearch: (search) => SearchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "Today's revision session, Revizo" },
      { name: "description", content: "A guided 20-minute Revizo session: learn the topic, practise questions, get marked, and see exactly what to do next." },
      { property: "og:title", content: "Today's revision session, Revizo" },
      { property: "og:description", content: "Learn, practise, get marked, and let Atlas tell you what to revise next." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: SessionPage,
});

type Stage = "loading" | "learn" | "practice" | "complete";

type Marked = {
  correct: boolean;
  awarded: number;
  total: number;
  feedback: string;
  chosen: string;
  concept: string;
};

function StepDots({ stage, index, total }: { stage: Stage; index: number; total: number }) {
  const steps = ["Learn", "Practise", "Mark", "Next"];
  const active = stage === "learn" ? 0 : stage === "practice" ? (index >= total - 1 ? 2 : 1) : 3;
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      {steps.map((s, i) => (
        <span key={s} className="flex items-center gap-1.5">
          <span className={i <= active ? "text-primary font-medium" : ""}>{s}</span>
          {i < steps.length - 1 && <ChevronRight className="h-3 w-3 opacity-50" />}
        </span>
      ))}
    </div>
  );
}

function SessionPage() {
  const { subject: qSubject, topic: qTopic, concept } = Route.useSearch();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const intel = useRevisionIntel();

  const build = useServerFn(buildSession);
  const mark = useServerFn(markAnswer);
  const finish = useServerFn(completeSession);

  const subject = qSubject ?? intel.today.topic?.subject ?? profile?.subjects?.[0] ?? "";
  const topic = qTopic ?? intel.today.topic?.topic ?? "";

  const [stage, setStage] = useState<Stage>("loading");
  const [plan, setPlan] = useState<SessionPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [marking, setMarking] = useState(false);
  const [marked, setMarked] = useState<Marked | null>(null);
  const [results, setResults] = useState<Marked[]>([]);
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof completeSession>> | null>(null);
  const startedAt = useRef(Date.now());
  const requested = useRef(false);

  // Build the session once we know the subject/topic.
  useEffect(() => {
    if (requested.current) return;
    if (intel.loading && !qSubject) return;
    if (!subject || !topic) { setError("Pick a subject and topic to start a session."); setStage("learn"); return; }
    requested.current = true;
    setStage("loading");
    build({
      data: {
        subject,
        topic,
        qualification: profile?.qualification || "GCSE",
        examBoard: profile?.exam_board || undefined,
        questionCount: 5,
        concepts: concept ? [concept] : undefined,
        phase: intel.today.phase.phase,
      },
    })
      .then((p) => { setPlan(p as SessionPlan); setStage("learn"); })
      .catch((e) => { setError((e as Error).message); setStage("learn"); });
  }, [intel.loading, subject, topic]);

  const questions = plan?.questions ?? [];
  const current = questions[index];
  const split = intel.today.phase.split;

  async function submitAnswer() {
    if (!current) return;
    const given = answer.trim();
    if (!given) { toast.error("Have a go before checking the answer."); return; }
    setMarking(true);
    try {
      let result: Marked;
      if (current.type === "mcq") {
        const correct = given.trim().toLowerCase() === current.answer.trim().toLowerCase();
        result = {
          correct,
          awarded: correct ? current.marks : 0,
          total: current.marks,
          feedback: current.explanation,
          chosen: given,
          concept: current.concept,
        };
      } else {
        const m = await mark({
          data: {
            subject, topic,
            question: current.question,
            modelAnswer: current.answer,
            studentAnswer: given,
            marks: current.marks,
          },
        });
        result = {
          correct: m.awarded >= Math.ceil(current.marks * 0.6),
          awarded: m.awarded,
          total: current.marks,
          feedback: m.feedback || current.explanation,
          chosen: given,
          concept: m.misconception || current.concept,
        };
      }
      setMarked(result);
      setResults((r) => [...r, result]);
    } catch (e) {
      toast.error((e as Error).message || "Couldn't mark that answer");
    } finally {
      setMarking(false);
    }
  }

  async function nextQuestion() {
    setMarked(null);
    setAnswer("");
    if (index + 1 < questions.length) { setIndex(index + 1); return; }

    // Session over: persist everything, then show the real numbers.
    const minutes = Math.max(1, Math.min(120, Math.round((Date.now() - startedAt.current) / 60_000)));
    const accuracy = results.length ? results.filter((r) => r.correct).length / results.length : 0;
    try {
      const res = await finish({
        data: {
          subject, topic, minutes,
          confidence: accuracy >= 0.85 ? 5 : accuracy >= 0.7 ? 4 : accuracy >= 0.5 ? 3 : 2,
          attempts: results.map((r, i) => ({
            concept: r.concept || questions[i]?.concept || topic,
            question: questions[i]?.question ?? "Question",
            chosen: r.chosen,
            correct: r.correct,
            marksAwarded: r.awarded,
            marksTotal: r.total,
          })),
        },
      });
      setSummary(res);
      void intel.refresh();
    } catch (e) {
      toast.error((e as Error).message || "Couldn't save your session");
    }
    setStage("complete");
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              {intel.today.phase.label} · {intel.today.examDays != null ? `${intel.today.examDays} days to your exam` : "20-minute session"}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
              {topic || "Revision session"}
            </h1>
            {subject && <p className="text-sm text-muted-foreground mt-0.5">{subject}</p>}
          </div>
          <StepDots stage={stage} index={index} total={questions.length || 1} />
        </div>

        {stage === "loading" && (
          <Card className="mt-6 p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
            <p className="mt-3 text-sm text-muted-foreground">Atlas is building your session…</p>
          </Card>
        )}

        {error && stage !== "loading" && (
          <Card className="mt-6 p-6">
            <p className="text-sm">{error}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild size="sm"><Link to="/dashboard">Back to Today</Link></Button>
              <Button asChild size="sm" variant="outline"><Link to="/settings">Choose subjects</Link></Button>
            </div>
          </Card>
        )}

        {/* LEARN */}
        {stage === "learn" && plan && !error && (
          <div className="mt-6 space-y-4">
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2 text-sm font-medium">
                <BookOpen className="h-4 w-4 text-primary" /> Learn · {split.learn} min
              </div>
              <div className="mt-3 text-sm leading-relaxed text-muted-foreground">
                <MathText>{plan.learn}</MathText>
              </div>
              {plan.keyPoints.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {plan.keyPoints.map((k) => (
                    <li key={k} className="flex gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span><MathText>{k}</MathText></span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {questions.length} questions next · practice {split.practice} min, exam question {split.exam} min
              </p>
              <Button size="lg" className="min-h-11" onClick={() => setStage("practice")}>
                Start practising <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </div>
          </div>
        )}

        {/* PRACTICE + MARK */}
        {stage === "practice" && current && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Question {index + 1} of {questions.length}</span>
              <span className="flex items-center gap-1.5">
                {current.type === "exam" ? <><Target className="h-3.5 w-3.5" /> Exam question</> : <><PenLine className="h-3.5 w-3.5" /> Practice</>}
                {" · "}{current.marks} mark{current.marks === 1 ? "" : "s"}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${(index / questions.length) * 100}%` }} />
            </div>

            <Card className="p-5 sm:p-6">
              <div className="text-base leading-relaxed"><MathText>{current.question}</MathText></div>

              {current.type === "mcq" && current.options.length > 0 ? (
                <div className="mt-4 grid gap-2">
                  {current.options.map((opt) => {
                    const chosen = answer === opt;
                    const isAnswer = marked && opt.trim().toLowerCase() === current.answer.trim().toLowerCase();
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={!!marked}
                        onClick={() => setAnswer(opt)}
                        className={[
                          "text-left rounded-xl border px-4 py-3 min-h-11 text-sm transition-colors",
                          isAnswer ? "border-emerald-500/60 bg-emerald-500/10"
                            : marked && chosen ? "border-destructive/60 bg-destructive/10"
                            : chosen ? "border-primary bg-primary/10" : "border-border hover:border-primary/50",
                        ].join(" ")}
                      >
                        <MathText>{opt}</MathText>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <Textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={!!marked}
                  rows={current.type === "exam" ? 6 : 3}
                  placeholder={current.type === "exam" ? "Write your full exam answer…" : "Your answer…"}
                  className="mt-4"
                />
              )}

              {marked && (
                <div className={`mt-4 rounded-xl border p-4 ${marked.correct ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {marked.correct ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <X className="h-4 w-4 text-amber-400" />}
                    {marked.awarded}/{marked.total} marks
                  </p>
                  <div className="mt-2 text-sm text-muted-foreground"><MathText>{marked.feedback}</MathText></div>
                  {!marked.correct && (
                    <div className="mt-3 text-sm">
                      <span className="text-muted-foreground">Model answer: </span>
                      <MathText>{current.answer}</MathText>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 flex justify-end">
                {marked ? (
                  <Button size="lg" className="min-h-11" onClick={nextQuestion}>
                    {index + 1 < questions.length ? "Next question" : "Finish session"} <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Button>
                ) : (
                  <Button size="lg" className="min-h-11" onClick={submitAnswer} disabled={marking}>
                    {marking ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Marking</> : "Check answer"}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        )}

        {/* COMPLETE */}
        {stage === "complete" && (
          <div className="mt-6 space-y-4">
            <Card className="p-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Session complete</p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: "Questions", value: String(summary?.questions ?? results.length) },
                  { label: "Correct", value: String(summary?.correct ?? results.filter((r) => r.correct).length) },
                  { label: "Score", value: `${summary?.scorePercent ?? Math.round((results.filter((r) => r.correct).length / Math.max(1, results.length)) * 100)}%` },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border border-border p-3">
                    <p className="text-2xl font-semibold">{s.value}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>

              {summary?.masteryDelta != null && (
                <p className="mt-4 flex items-center gap-2 text-sm">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Topic mastery {summary.masteryDelta >= 0 ? "↑" : "↓"} {Math.abs(summary.masteryDelta)}%
                </p>
              )}
              {summary?.masteryDelta == null && (
                <p className="mt-4 text-sm text-muted-foreground">
                  Keep practising this topic and Revizo will start reporting your mastery trend.
                </p>
              )}

              {summary?.newWeakConcept && (
                <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
                  <p className="text-sm font-medium">Weak area identified</p>
                  <p className="text-sm text-muted-foreground mt-1">{summary.newWeakConcept}</p>
                  <p className="text-sm mt-2 flex items-start gap-2">
                    <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span>Atlas recommendation: review {summary.newWeakConcept} tomorrow — it's now in My Mistakes.</span>
                  </p>
                </div>
              )}

              {!!summary?.earned.length && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {summary.earned.map((k) => {
                    const a = ACHIEVEMENTS.find((x) => x.key === k);
                    return <Badge key={k} variant="secondary">{a ? `${a.icon} ${a.title}` : k}</Badge>;
                  })}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-2">
                <Button size="lg" className="min-h-11" onClick={() => navigate({ to: "/dashboard" })}>
                  Continue <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
                <Button size="lg" variant="outline" className="min-h-11" asChild>
                  <Link to="/mistakes"><Brain className="h-4 w-4 mr-1.5" /> My mistakes</Link>
                </Button>
                <Button
                  size="lg" variant="ghost" className="min-h-11"
                  onClick={() => { window.location.reload(); }}
                >
                  <Timer className="h-4 w-4 mr-1.5" /> Another session
                </Button>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
