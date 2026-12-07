import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHero } from "@/components/revizo/PageHero";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { addMyExam, deleteMyExam, listMyExams, type UserExam } from "@/lib/user-exams.functions";
import { daysUntilExam, notifyExamsChanged, revisionReminderForDays } from "@/lib/exam-schedule";
import { ArrowRight, BellRing, CalendarClock, CalendarPlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface ExamEntry {
  id: string;
  subject: string;
  board: string | null;
  exam_date: string;
  tier: string | null;
  notes: string | null;
}

export const Route = createFileRoute("/timetable")({
  head: () => ({
    meta: [
      { title: "My Exam Timetable, Revizo" },
      { name: "description", content: "Add your own exams, see every countdown and get revision reminders in Revizo and by email." },
      { property: "og:title", content: "My Exam Timetable, Revizo" },
      { property: "og:description", content: "Keep your exam dates together and revise with timely reminders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TimetablePage,
});

function TimetablePage() {
  const { user, loading: authLoading } = useAuth();
  const [entries, setEntries] = useState<ExamEntry[]>([]);
  const [myExams, setMyExams] = useState<UserExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [paperName, setPaperName] = useState("");
  const [examBoard, setExamBoard] = useState("");
  const [examDate, setExamDate] = useState("");
  const [trainForExam, setTrainForExam] = useState(true);

  const fetchMyExams = useServerFn(listMyExams);
  const addExam = useServerFn(addMyExam);
  const removeExam = useServerFn(deleteMyExam);

  const refreshMyExams = useCallback(async () => {
    if (!user) {
      setMyExams([]);
      return;
    }
    try {
      setMyExams(await fetchMyExams());
    } catch {
      setFormError("Your saved exams could not be loaded. Please try again.");
    }
  }, [fetchMyExams, user]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const loadGeneral = async () => {
      const { data } = await supabase
        .from("exam_timetables")
        .select("id, subject, exam_board, paper_name, exam_date, source_url")
        .gt("exam_date", new Date().toISOString())
        .order("exam_date", { ascending: true })
        .limit(60);
      if (!cancelled) setEntries((data ?? []).map((row) => ({
        id: row.id,
        subject: row.subject,
        board: row.exam_board,
        exam_date: row.exam_date,
        tier: row.paper_name,
        notes: row.source_url,
      })));
    };
    void Promise.all([loadGeneral(), refreshMyExams()]).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [authLoading, refreshMyExams]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsedDate = new Date(examDate);
    if (!subject.trim() || !examDate || Number.isNaN(parsedDate.getTime())) {
      setFormError("Add a subject and a valid exam date and time.");
      return;
    }
    if (parsedDate.getTime() <= Date.now()) {
      setFormError("Choose a future exam date and time.");
      return;
    }
    setSaving(true);
    try {
      await addExam({ data: {
        subject: subject.trim(),
        paper_name: paperName.trim() || null,
        exam_board: examBoard.trim() || null,
        exam_date: parsedDate.toISOString(),
        train_for_exam: trainForExam,
      } });
      setSubject("");
      setPaperName("");
      setExamBoard("");
      setExamDate("");
      setTrainForExam(true);
      await refreshMyExams();
      notifyExamsChanged();
      toast.success("Exam saved. Your revision reminders are ready.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save your exam.");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id: string) => {
    setDeleting(id);
    try {
      await removeExam({ data: { id } });
      setMyExams((current) => current.filter((exam) => exam.id !== id));
      notifyExamsChanged();
      toast.success("Exam removed");
    } catch {
      toast.error("Could not remove that exam. Please try again.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-28 md:px-6">
        <PageHero
          eyebrow="Your dates"
          title="My exam timetable"
          description="Add each exam yourself, see what is next and get a useful revision nudge before the day."
        />

        {!user && (
          <section className="mt-8 rounded-2xl border border-border/60 bg-card p-6 text-center">
            <CalendarPlus className="mx-auto h-7 w-7 text-primary" />
            <h2 className="mt-3 text-xl font-semibold">Keep your own exam schedule</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
              Sign in to save exam dates, see countdowns on your dashboard and receive revision reminders in the app and by email.
            </p>
            <Button asChild className="mt-5 bg-brand-gradient border-0">
              <Link to="/sign-in">Sign in to add exams <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </section>
        )}

        {user && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <section className="rounded-2xl border border-border/60 bg-card p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <CalendarPlus className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Add an exam</h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Use the date and start time on your exam statement.</p>
              <form className="mt-5 space-y-4" onSubmit={onSubmit}>
                <div>
                  <Label htmlFor="exam-subject">Subject</Label>
                  <Input id="exam-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Mathematics" maxLength={100} required />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="exam-paper">Paper <span className="font-normal text-muted-foreground">(optional)</span></Label>
                    <Input id="exam-paper" value={paperName} onChange={(e) => setPaperName(e.target.value)} placeholder="Paper 1 Higher" maxLength={100} />
                  </div>
                  <div>
                    <Label htmlFor="exam-board">Exam board <span className="font-normal text-muted-foreground">(optional)</span></Label>
                    <Input id="exam-board" value={examBoard} onChange={(e) => setExamBoard(e.target.value)} placeholder="AQA" maxLength={50} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="exam-date">Date and start time</Label>
                  <Input id="exam-date" type="datetime-local" value={examDate} onChange={(e) => setExamDate(e.target.value)} required />
                </div>
                <div className="flex items-start justify-between gap-4 rounded-xl border border-border/60 p-3">
                  <div>
                    <Label htmlFor="train-for-exam" className="font-medium">Help me prepare</Label>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Show revision prompts and send exam reminder emails when your email reminders are enabled.</p>
                  </div>
                  <Switch id="train-for-exam" checked={trainForExam} onCheckedChange={setTrainForExam} />
                </div>
                {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
                <Button type="submit" disabled={saving} className="w-full bg-brand-gradient border-0">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarPlus className="mr-2 h-4 w-4" />}
                  {saving ? "Saving exam…" : "Save exam"}
                </Button>
              </form>
            </section>

            <section className="rounded-2xl border border-border/60 bg-card p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <BellRing className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Your saved exams</h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">In-app reminders appear here and on your dashboard. Email reminders arrive at 14, 7, 3 and 1 day before, and on exam day.</p>
              <div className="mt-5 space-y-3">
                {loading ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading your exams…</div>
                ) : myExams.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center">
                    <p className="font-medium">No exams saved yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">Add your first exam and Revizo will help you keep track.</p>
                  </div>
                ) : myExams.map((exam) => {
                  const days = daysUntilExam(exam.exam_date);
                  return (
                    <article key={exam.id} className="rounded-xl border border-border/60 bg-background/60 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">{exam.subject}</h3>
                          <p className="mt-0.5 text-xs text-muted-foreground">{[exam.paper_name, exam.exam_board].filter(Boolean).join(" · ") || "Personal exam"}</p>
                        </div>
                        <Button type="button" variant="ghost" size="icon" onClick={() => void onDelete(exam.id)} disabled={deleting === exam.id} aria-label={`Remove ${exam.subject} exam`}>
                          {deleting === exam.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </Button>
                      </div>
                      <p className="mt-3 text-sm">{new Date(exam.exam_date).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/London" })}</p>
                      <p className="mt-2 text-sm font-medium text-primary">{days >= 0 ? revisionReminderForDays(days, exam.subject) : "This exam has taken place."}</p>
                      {exam.train_for_exam && days >= 0 && days <= 14 && (
                        <Button asChild variant="outline" size="sm" className="mt-3">
                          <Link to="/flashcards">Revise {exam.subject} <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
                        </Button>
                      )}
                    </article>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">You can change optional emails in <Link to="/settings" className="text-primary hover:underline">Settings</Link>.</p>
            </section>
          </div>
        )}

        {entries.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold">General exam dates</h2>
            <p className="mt-1 text-sm text-muted-foreground">Published dates are separate from your personal schedule. Check your school statement for your exact paper and time.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry) => (
                <article key={entry.id} className="rounded-xl border border-border/60 bg-card p-4">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  <h3 className="mt-2 font-semibold">{entry.subject}</h3>
                  <p className="text-xs text-muted-foreground">{[entry.board, entry.tier].filter(Boolean).join(" · ")}</p>
                  <p className="mt-2 text-sm">{new Date(entry.exam_date).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Europe/London" })}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
