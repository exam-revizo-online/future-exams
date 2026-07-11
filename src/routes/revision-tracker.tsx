import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, LineChart, Calendar, Trophy } from "lucide-react";

export const Route = createFileRoute("/revision-tracker")({
  head: () => ({
    meta: [
      { title: "Revision Tracker — Revizo" },
      { name: "description", content: "Track your daily revision streaks, weekly study hours, and consistency across every subject." },
      { property: "og:title", content: "Revision Tracker — Revizo" },
      { property: "og:description", content: "Build unstoppable study streaks and monitor your revision consistency week by week." },
      { property: "og:url", content: "https://examrevizo.online/revision-tracker" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/revision-tracker" }],
  }),
  component: RevisionTrackerPage,
});

function RevisionTrackerPage() {
  const features = [
    { icon: Flame, title: "Daily Streaks", desc: "Log a session every day and grow your streak up to a 365-day rank." },
    { icon: Calendar, title: "Weekly Heatmap", desc: "See exactly which days you've revised and spot the gaps." },
    { icon: LineChart, title: "Hours Over Time", desc: "Watch your total revision hours climb week by week." },
    { icon: Trophy, title: "Milestone Ranks", desc: "Unlock celebratory ranks at 7, 30, 100, 200 and 365 days." },
  ];
  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div className="aurora" aria-hidden />
      <Navbar />
      <main id="main-content" className="container-app pt-28 pb-24 relative">
        <header className="max-w-2xl">
          <p className="hairline text-sm text-muted-foreground mb-4">Progress</p>
          <h1 className="text-display font-serif tracking-tight">Revision Tracker</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Turn revision into a habit. Track your streaks, weekly hours and consistency across every subject in one calm view.
          </p>
          <div className="mt-6 flex gap-3">
            <Button asChild size="lg"><Link to="/dashboard">Open my tracker</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/subjects">Browse subjects</Link></Button>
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
