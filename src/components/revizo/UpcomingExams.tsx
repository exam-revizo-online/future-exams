import { CalendarClock, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";
import { useUpcomingExams } from "@/hooks/use-upcoming-exams";

function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function UpcomingExams() {
  const { exams, loading } = useUpcomingExams();
  const now = useNow();
  const items = exams.slice(0, 3);

  return (
    <section className="relative container-x section-y">
      <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <div className="text-label">Upcoming</div>
          <h2 className="mt-3 text-h1 font-semibold">Your next exams</h2>
          <p className="mt-4 text-body-lg text-muted-foreground">
            Add your own dates and Revizo will keep the countdown and revision reminders together.
          </p>
        </div>
        <Button asChild variant="outline" size="lg">
          <ProtectedLink to="/timetable">Open my exam timetable <ArrowRight className="h-4 w-4" /></ProtectedLink>
        </Button>
      </div>

      {loading || now === 0 ? (
        <p className="text-sm text-muted-foreground">Loading your exam dates…</p>
      ) : items.length === 0 ? (
        <div className="card-elevated p-6">
          <p className="font-medium">No upcoming exams saved</p>
          <p className="mt-1 text-sm text-muted-foreground">Add your own schedule so you do not lose track of revision.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3" data-stagger>
          {items.map((exam) => {
            const target = new Date(exam.date).getTime();
            const diff = Math.max(0, target - now);
            const days = Math.floor(diff / 86_400_000);
            const hours = Math.floor((diff / 3_600_000) % 24);
            return (
              <article key={exam.id} className="card-elevated p-6">
                <div className="flex items-center gap-1.5 text-label">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" />
                  {new Date(exam.date).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Europe/London" })}
                </div>
                <h3 className="mt-4 text-h3">{exam.subject}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{[exam.tier, exam.board].filter(Boolean).join(" · ") || (exam.source === "personal" ? "Your exam" : "General exam date")}</p>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-5xl font-semibold text-gradient tabular-nums">{days}</span>
                  <span className="text-sm text-muted-foreground">days</span>
                  <span className="ml-3 text-2xl font-semibold tabular-nums">{hours}</span>
                  <span className="text-sm text-muted-foreground">hrs</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
