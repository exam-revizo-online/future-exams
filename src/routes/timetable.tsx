import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Archive, Calendar } from "lucide-react";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/revizo/Navbar";
import { BackToSchoolCountdown } from "@/components/revizo/BackToSchoolCountdown";
import { Footer } from "@/components/revizo/Footer";
import { type Exam } from "@/lib/exam-data";
import { getResultsDayExams } from "@/lib/season-countdown";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/timetable")({
  head: () => ({
    meta: [
      { title: "Exam Timetable, Revizo" },
      { name: "description", content: "Live UK exam timetable across GCSE, A-Level, BTEC, T-Level and more. Past exams auto-archived." },
      { property: "og:title", content: "Exam Timetable, Revizo" },
      { property: "og:description", content: "Live UK exam timetable for GCSE, A-Level, BTEC and T-Level, always up to date." },
      { property: "og:url", content: "https://examrevizo.online/timetable" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/timetable" }],
  }),
  component: TimetablePage,
});

function TimetablePage() {
  const [tab, setTab] = useState<"upcoming" | "archived">("upcoming");
  const [exams, setExams] = useState<Exam[]>(() => getResultsDayExams());
  const [archived, setArchived] = useState<Exam[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const now = new Date().toISOString();
      const [upcomingRes, archivedRes] = await Promise.all([
        supabase.from("exam_timetables").select("*").eq("archived", false).gte("exam_date", now).order("exam_date", { ascending: true }),
        supabase.from("exam_timetables").select("*").or(`archived.eq.true,exam_date.lt.${now}`).order("exam_date", { ascending: false }).limit(50),
      ]);
      if (cancelled) return;
      const mapRow = (row: any): Exam => ({
        id: row.id, board: row.exam_board, qualification: row.qualification, subject: row.subject,
        paperName: row.paper_name, paperCode: row.paper_code, date: row.exam_date,
        durationMins: row.duration_mins, source: row.source_url ?? "", lastUpdated: row.last_updated, status: row.status,
      });
      setExams(upcomingRes.data && upcomingRes.data.length > 0 ? upcomingRes.data.map(mapRow) : getResultsDayExams());
      if (archivedRes.data) setArchived(archivedRes.data.map(mapRow));
    })();
    return () => { cancelled = true; };
  }, []);

  const list = tab === "upcoming" ? exams : archived;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-5xl px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl glass-strong text-primary flex items-center justify-center"><CalendarDays className="h-6 w-6" /></div>
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Exam Timetable</h1>
            <p className="text-muted-foreground text-sm">All times shown in UK/London time. Past exams are automatically archived.</p>
          </div>
        </div>

        <BackToSchoolCountdown className="mt-6 max-w-md" />

        <div className="mt-6 inline-flex glass rounded-full p-1">
          {(["upcoming", "archived"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-xs rounded-full transition-colors flex items-center gap-1.5 ${tab === t ? "bg-brand-gradient text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t === "upcoming" ? <Calendar className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
              {t === "upcoming" ? "Upcoming" : "Archived"}
            </button>
          ))}
        </div>

        <div className="mt-4 glass rounded-3xl overflow-hidden">
          {list.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {tab === "upcoming" ? "No upcoming exams loaded yet." : "No archived exams yet, they'll appear here once their exam date passes."}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-muted-foreground">
                <tr>
                  <th className="text-left p-3">Date</th>
                  <th className="text-left p-3">Subject</th>
                  <th className="text-left p-3 hidden md:table-cell">Paper</th>
                  <th className="text-left p-3">Board</th>
                  <th className="text-left p-3 hidden md:table-cell">Duration</th>
                </tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.id} className="border-t border-border/60">
                    <td className="p-3">
                      {new Date(e.date).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/London" })}
                      <div className="text-xs text-muted-foreground">{new Date(e.date).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })}</div>
                    </td>
                    <td className="p-3 font-medium">{e.subject}<div className="text-xs text-muted-foreground">{e.qualification}</div></td>
                    <td className="p-3 hidden md:table-cell">{e.paperName}<div className="text-xs text-muted-foreground">{e.paperCode}</div></td>
                    <td className="p-3">{e.board}</td>
                    <td className="p-3 hidden md:table-cell">{e.durationMins} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <p className="mt-6 text-xs text-muted-foreground">Sourced from official board timetables (AQA, Pearson Edexcel, OCR, WJEC, Eduqas, CCEA). Always confirm with your school or college.</p>
      </main>
      <Footer />
    </div>
  );
}
