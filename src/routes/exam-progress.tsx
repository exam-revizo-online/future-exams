import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, BookOpen, AlertTriangle, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/exam-progress")({
  head: () => ({
    meta: [
      { title: "Exam Progress — Revizo" },
      { name: "description", content: "See where you stand for every exam: topic coverage, weak areas, mock scores and predicted grades." },
      { property: "og:title", content: "Exam Progress — Revizo" },
      { property: "og:description", content: "Track topic coverage, weak areas and mock scores across every exam." },
      { property: "og:url", content: "https://examrevizo.online/exam-progress" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/exam-progress" }],
  }),
  component: ExamProgressPage,
});

function ExamProgressPage() {
  const features = [
    { icon: BookOpen, title: "Topic Coverage", desc: "Know exactly which specification topics you've studied and which are still untouched." },
    { icon: AlertTriangle, title: "Weak Topics", desc: "Automatically flag the topics where your answers keep slipping." },
    { icon: TrendingUp, title: "Mock Scores", desc: "Log every past paper attempt and watch your average trend over time." },
    { icon: Target, title: "Predicted Grade", desc: "A live estimate of your grade based on your recent performance." },
  ];
  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div className="aurora" aria-hidden />
      <Navbar />
      <main id="main-content" className="container-app pt-28 pb-24 relative">
        <header className="max-w-2xl">
          <p className="hairline text-sm text-muted-foreground mb-4">Progress</p>
          <h1 className="text-display font-serif tracking-tight">Exam Progress</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            See where you stand for every exam. Topic coverage, weak areas, mock scores and a live predicted grade — all in one honest view.
          </p>
          <div className="mt-6 flex gap-3">
            <Button asChild size="lg"><Link to="/dashboard">See my progress</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/past-papers">Practise past papers</Link></Button>
          </div>
        </header>

        <section className="mt-14 grid gap-4 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="p-6">
              <Icon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
            </Card>
          ))}
        </section>
      </main>
      <Footer />
    </div>
  );
}
