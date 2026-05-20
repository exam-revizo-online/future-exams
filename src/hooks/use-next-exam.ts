import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { upcomingExams, type Exam } from "@/lib/exam-data";

export function useNextExam(): { exam: Exam; loading: boolean } {
  const [exam, setExam] = useState<Exam>(upcomingExams[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("exam_timetables")
        .select("*")
        .gte("exam_date", new Date().toISOString())
        .order("exam_date", { ascending: true })
        .limit(1);
      if (cancelled) return;
      if (data && data.length > 0) {
        const row = data[0];
        setExam({
          id: row.id,
          board: row.exam_board,
          qualification: row.qualification,
          subject: row.subject,
          paperName: row.paper_name,
          paperCode: row.paper_code,
          date: row.exam_date,
          durationMins: row.duration_mins,
          source: row.source_url ?? "",
          lastUpdated: row.last_updated,
          status: row.status,
        });
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  return { exam, loading };
}
