import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Hero } from "@/components/revizo/Hero";
import { Qualifications } from "@/components/revizo/Qualifications";
import { UpcomingExams } from "@/components/revizo/UpcomingExams";
import { ContinueRevising } from "@/components/revizo/ContinueRevising";
import { FeatureShowcase } from "@/components/revizo/FeatureShowcase";
import { SocialProof } from "@/components/revizo/SocialProof";
import { FAQ } from "@/components/revizo/FAQ";
import { PastPapers } from "@/components/revizo/PastPapers";
import { PredictedPapers } from "@/components/revizo/PredictedPapers";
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

function Hairline() {
  return (
    <div className="container-x">
      <hr className="hairline" />
    </div>
  );
}

function Index() {
  return (
    <div className="min-h-dvh bg-background aurora text-foreground overflow-x-hidden">
      <Navbar />
      <main id="main-content">
        <Hero />
        <Hairline />
        <Qualifications />
        <Hairline />
        <UpcomingExams />
        <ContinueRevising />
        <Hairline />
        <PastPapers />
        <PredictedPapers />
        <Hairline />
        <div id="ai-tools"><FeatureShowcase kind="ai-tools" /></div>
        <FeatureShowcase kind="progress" />
        <Hairline />
        <SocialProof />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
