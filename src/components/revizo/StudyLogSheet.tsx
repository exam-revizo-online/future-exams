import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { logStudySession, type StudySessionRow } from "@/lib/study-log.functions";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  subjects: string[];
  recentTopicsBySubject?: Record<string, string[]>;
  recentSessions?: StudySessionRow[]; // unused, reserved for smart defaults
  onLogged?: () => void;
};

type FormState = {
  subject: string;
  topic: string;
  minutes: number;
  confidence: number;
  did_questions: boolean;
  questions_total: number;
  questions_correct: number;
  did_past_paper: boolean;
  past_paper_percent: number;
  used_flashcards: boolean;
  remind_later: boolean;
};

const INITIAL: FormState = {
  subject: "", topic: "", minutes: 25, confidence: 3,
  did_questions: false, questions_total: 0, questions_correct: 0,
  did_past_paper: false, past_paper_percent: 60,
  used_flashcards: false, remind_later: false,
};

const STEP_TITLES = [
  "Which subject?",
  "Which topic?",
  "How long did you revise?",
  "How confident do you feel now?",
  "Practice questions",
  "Past paper",
  "Wrap-up",
];

export function StudyLogSheet({ open, onOpenChange, subjects, recentTopicsBySubject, onLogged }: Props) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [saving, setSaving] = useState(false);
  const save = useServerFn(logStudySession);

  const subjectList = subjects.length ? subjects : [
    "Mathematics", "Biology", "Chemistry", "Physics", "English Literature",
  ];
  const topicSuggestions = useMemo(
    () => (form.subject && recentTopicsBySubject?.[form.subject]) || [],
    [form.subject, recentTopicsBySubject],
  );

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function reset() { setForm(INITIAL); setStep(0); }

  const canAdvance = (() => {
    switch (step) {
      case 0: return !!form.subject;
      case 1: return form.topic.trim().length > 1;
      case 2: return form.minutes > 0;
      default: return true;
    }
  })();

  async function submit() {
    setSaving(true);
    try {
      await save({
        data: {
          subject: form.subject,
          topic: form.topic.trim(),
          minutes: form.minutes,
          confidence: form.confidence,
          did_questions: form.did_questions,
          questions_total: form.did_questions ? form.questions_total : 0,
          questions_correct: form.did_questions ? Math.min(form.questions_correct, form.questions_total) : 0,
          did_past_paper: form.did_past_paper,
          past_paper_percent: form.did_past_paper ? form.past_paper_percent : null,
          used_flashcards: form.used_flashcards,
          remind_later: form.remind_later,
        },
      });
      toast.success("Session logged. Keep going!");
      reset();
      onLogged?.();
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message || "Could not save your session.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!saving) onOpenChange(v); }}>
      <SheetContent side="right" className="w-full sm:max-w-md glass border-border/60 overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-serif text-2xl">Log your session</SheetTitle>
          <SheetDescription>{STEP_TITLES[step]}</SheetDescription>
        </SheetHeader>

        {/* Progress dots */}
        <div className="flex gap-1.5 mt-4 mb-6">
          {STEP_TITLES.map((_, i) => (
            <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= step ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>

        <div className="space-y-4">
          {step === 0 && (
            <div className="grid gap-2">
              {subjectList.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => { set("subject", s); setStep(1); }}
                  className={`text-left rounded-xl border px-4 py-3 transition-colors ${form.subject === s ? "border-primary bg-primary/10" : "border-border hover:bg-secondary/50"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <Label htmlFor="topic">Topic</Label>
              <Input
                id="topic"
                autoFocus
                value={form.topic}
                onChange={(e) => set("topic", e.target.value)}
                placeholder="e.g. Quadratic equations"
              />
              {topicSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-xs text-muted-foreground w-full">Recent:</span>
                  {topicSuggestions.slice(0, 6).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set("topic", t)}
                      className="text-xs px-2.5 py-1 rounded-full border border-border hover:bg-secondary"
                    >{t}</button>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-5xl font-serif tabular-nums">{form.minutes}<span className="text-lg text-muted-foreground"> min</span></div>
              </div>
              <input
                type="range" min={5} max={180} step={5} value={form.minutes}
                onChange={(e) => set("minutes", Number(e.target.value))}
                className="w-full accent-[hsl(var(--primary))]"
                aria-label="Minutes revised"
              />
              <div className="flex gap-2 justify-center flex-wrap">
                {[15, 25, 45, 60, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => set("minutes", m)}
                    className={`px-3 py-1.5 text-sm rounded-full border ${form.minutes === m ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}
                  >{m}m</button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">1 = not confident · 5 = exam ready</p>
              <div className="flex gap-2 justify-between">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => set("confidence", n)}
                    className={`h-14 flex-1 rounded-xl border text-lg font-semibold transition-colors ${form.confidence === n ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-secondary"}`}
                    aria-label={`Confidence ${n}`}
                  >{n}</button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                <div>
                  <div className="font-medium text-sm">Practice questions?</div>
                  <div className="text-xs text-muted-foreground">Toggle if you did any.</div>
                </div>
                <Switch checked={form.did_questions} onCheckedChange={(v) => set("did_questions", v)} />
              </div>
              {form.did_questions && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="qt">How many?</Label>
                    <Input id="qt" type="number" min={0} value={form.questions_total}
                      onChange={(e) => set("questions_total", Math.max(0, Number(e.target.value)))} />
                  </div>
                  <div>
                    <Label htmlFor="qc">Correct</Label>
                    <Input id="qc" type="number" min={0} value={form.questions_correct}
                      onChange={(e) => set("questions_correct", Math.max(0, Number(e.target.value)))} />
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                <div>
                  <div className="font-medium text-sm">Did a past paper?</div>
                  <div className="text-xs text-muted-foreground">Timed or untimed both count.</div>
                </div>
                <Switch checked={form.did_past_paper} onCheckedChange={(v) => set("did_past_paper", v)} />
              </div>
              {form.did_past_paper && (
                <div>
                  <Label htmlFor="pp">Score: <span className="tabular-nums">{form.past_paper_percent}%</span></Label>
                  <input
                    id="pp"
                    type="range" min={0} max={100} step={5} value={form.past_paper_percent}
                    onChange={(e) => set("past_paper_percent", Number(e.target.value))}
                    className="w-full accent-[hsl(var(--primary))]"
                  />
                </div>
              )}
            </div>
          )}

          {step === 6 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                <div className="font-medium text-sm">Used flashcards</div>
                <Switch checked={form.used_flashcards} onCheckedChange={(v) => set("used_flashcards", v)} />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                <div>
                  <div className="font-medium text-sm">Remind me to revisit this topic</div>
                  <div className="text-xs text-muted-foreground">We'll surface it in recommendations.</div>
                </div>
                <Switch checked={form.remind_later} onCheckedChange={(v) => set("remind_later", v)} />
              </div>

              <div className="rounded-xl bg-secondary/40 p-3 text-xs text-muted-foreground">
                <div><strong className="text-foreground">{form.subject}</strong> · {form.topic}</div>
                <div className="mt-0.5">{form.minutes} min · confidence {form.confidence}/5{form.did_questions ? ` · ${form.questions_correct}/${form.questions_total} correct` : ""}{form.did_past_paper ? ` · paper ${form.past_paper_percent}%` : ""}</div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-8">
          <Button
            type="button"
            variant="ghost"
            disabled={step === 0 || saving}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          {step < STEP_TITLES.length - 1 ? (
            <Button
              type="button"
              disabled={!canAdvance}
              onClick={() => setStep((s) => Math.min(STEP_TITLES.length - 1, s + 1))}
              className="bg-brand-gradient border-0"
            >
              Next <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button type="button" disabled={saving} onClick={submit} className="bg-brand-gradient border-0">
              {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Check className="h-4 w-4 mr-1" />}
              Save session
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
