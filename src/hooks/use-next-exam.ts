import { useUpcomingExams } from "@/hooks/use-upcoming-exams";
import type { Exam } from "@/lib/exam-data";

/**
 * Thin wrapper over the shared upcoming-exams source. Returns null when there
 * is genuinely no future exam in the timetable, so callers can render an
 * honest empty state instead of a countdown to placeholder data.
 */
export function useNextExam(): { exam: Exam | null; loading: boolean } {
  const { nextExam, loading } = useUpcomingExams();
  return { exam: nextExam, loading };
}
