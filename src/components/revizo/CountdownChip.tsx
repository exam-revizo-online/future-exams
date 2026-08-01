import { Clock } from "lucide-react";
import { useCountdown } from "@/hooks/use-countdown";
import { useNextExam } from "@/hooks/use-next-exam";

export function CountdownChip() {
  const { exam, loading } = useNextExam();
  const { days, hours, mins, secs, urgency } = useCountdown(exam?.date ?? new Date().toISOString());

  // No future exam in the timetable, so show nothing rather than a countdown
  // to placeholder data.
  if (loading || !exam) return null;

  const tone =
    urgency === "critical"
      ? "border-destructive/50 text-destructive shadow-[0_0_24px_oklch(0.65_0.25_22_/_0.45)]"
      : urgency === "near"
      ? "border-warning/50 text-warning shadow-[0_0_24px_oklch(0.8_0.18_75_/_0.35)]"
      : "border-primary/40 text-foreground shadow-[0_0_24px_oklch(0.65_0.22_265_/_0.35)]";

  return (
    <div
      className={`hidden md:inline-flex items-center gap-3 rounded-full glass-strong px-4 py-2 text-sm font-medium ${tone} animate-pulse-glow`}
    >
      <Clock className="h-4 w-4 text-primary" />
      <span className="text-muted-foreground">Next Exam:</span>
      <span className="text-foreground">{exam.qualification} {exam.subject} {exam.paperName.split(" ").slice(0, 2).join(" ")}</span>
      <span className="font-mono tabular-nums text-gradient font-semibold">
        {String(days).padStart(2, "0")}d {String(hours).padStart(2, "0")}h {String(mins).padStart(2, "0")}m {String(secs).padStart(2, "0")}s
      </span>
    </div>
  );
}
