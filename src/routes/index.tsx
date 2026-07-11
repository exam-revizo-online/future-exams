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
      { title: "Revizo — Free UK revision hub for GCSE, A-Level, BTEC & T-Level" },
      {
        name: "description",
        content:
          "Free past papers, topic notes, flashcards, quizzes and a personal revision dashboard for UK students. GCSE, A-Level, BTEC and T-Level — no sign-up needed to start.",
      },
      { property: "og:title", content: "Revizo — Free UK revision hub for GCSE, A-Level, BTEC & T-Level" },
      { property: "og:description", content: "Free past papers, topic notes, flashcards and a personal revision dashboard. Predicted papers are an optional extra." },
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
