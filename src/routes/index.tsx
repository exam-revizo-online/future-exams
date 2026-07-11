import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Hero } from "@/components/revizo/Hero";
import { Stats } from "@/components/revizo/Stats";
import { Qualifications } from "@/components/revizo/Qualifications";
import { Subjects } from "@/components/revizo/Subjects";
import { BuiltForStudents } from "@/components/revizo/BuiltForStudents";

import { FeatureShowcase } from "@/components/revizo/FeatureShowcase";
import { SocialProof } from "@/components/revizo/SocialProof";
import { WeeklyLeague } from "@/components/revizo/WeeklyLeague";
import { FAQ } from "@/components/revizo/FAQ";
import { PastPapers } from "@/components/revizo/PastPapers";
import { PredictedPapers } from "@/components/revizo/PredictedPapers";
import { ExamBoardCarousel } from "@/components/revizo/ExamBoardCarousel";
import { Footer } from "@/components/revizo/Footer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Revizo — 100K+ past papers, AI-predicted papers & free progress dashboard" },
      {
        name: "description",
        content:
          "Access 100,000+ official UK past papers, AI-predicted papers aligned to 2026 specs, and a free progress dashboard. GCSE, A-Level, BTEC and T-Level — no sign-up to browse.",
      },
      { property: "og:title", content: "Revizo — 100K+ past papers, AI-predicted papers & free dashboard" },
      { property: "og:description", content: "100K+ official past papers, AI-predicted 2026 papers and a free progress dashboard. No sign-up needed to browse." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://examrevizo.online/" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/" }],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <Navbar />
      <main>
        <Hero />
        <ExamBoardCarousel />
        <Stats />
        <BuiltForStudents />
        <Qualifications />
        <Subjects />
        <FeatureShowcase />
        <PastPapers />
        <WeeklyLeague />
        <SocialProof />
        <PredictedPapers />
        <FAQ />


      </main>
      <Footer />
    </div>
  );
}
