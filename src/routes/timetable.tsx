import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { upcomingExams } from "@/lib/exam-data";

export const Route = createFileRoute("/timetable")({
  head: () => ({
    meta: [
      { title: "Exam Timetable — Revizo" },
      { name: "description", content: "Live UK exam timetable across GCSE, A-Level, BTEC and more." },
    ],
  }),
  component: TimetablePage,
});

function TimetablePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-5xl px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl glass-strong text-primary flex items-center justify-center"><CalendarDays className="h-6 w-6" /></div>
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Exam Timetable</h1>
            <p className="text-muted-foreground text-sm">All times shown in UK/London time.</p>
          </div>
        </div>

        <div className="mt-8 glass rounded-3xl overflow-hidden">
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
              {upcomingExams.map((e) => (
                <tr key={e.id} className="border-t border-border/60">
                  <td className="p-3">{new Date(e.date).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" })}<div className="text-xs text-muted-foreground">{new Date(e.date).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })}</div></td>
                  <td className="p-3 font-medium">{e.subject}<div className="text-xs text-muted-foreground">{e.qualification}</div></td>
                  <td className="p-3 hidden md:table-cell">{e.paperName}<div className="text-xs text-muted-foreground">{e.paperCode}</div></td>
                  <td className="p-3">{e.board}</td>
                  <td className="p-3 hidden md:table-cell">{e.durationMins} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">Demo data shown — admin-managed live timetables are loaded from the database when available.</p>
      </main>
      <Footer />
      <SupportWidget />
    </div>
  );
}
