import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Hero } from "@/components/revizo/Hero";
import { HowRevizoHelps } from "@/components/revizo/HowRevizoHelps";

import { FeatureShowcase } from "@/components/revizo/FeatureShowcase";
import { FAQ, FAQS } from "@/components/revizo/FAQ";
import { PredictedPapers } from "@/components/revizo/PredictedPapers";
import { Footer } from "@/components/revizo/Footer";
import { LiveStats } from "@/components/revizo/LiveStats";
import { FounderNote } from "@/components/revizo/FounderNote";
import { Reveal } from "@/components/revizo/Reveal";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Revizo, Know exactly what to revise next" },
      {
        name: "description",
        content:
          "Revizo tracks your topics, predicts your grade, and tells you the single most useful thing to study today. Free for GCSE, A-Level, BTEC and T-Level.",
      },
      { property: "og:title", content: "Revizo, Know exactly what to revise next" },
      { property: "og:description", content: "Revizo tracks your topics, predicts your grade, and tells you the single most useful thing to study today. Free for GCSE, A-Level, BTEC and T-Level." },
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
    <div className="min-h-dvh bg-background text-foreground overflow-x-clip">
      <Navbar />
      <main id="main-content">
        <Hero />
        <LiveStats />
        <Hairline />
        <Reveal><HowRevizoHelps /></Reveal>
        <Hairline />
        <Reveal><div id="ai-tools"><FeatureShowcase kind="ai-tools" /></div></Reveal>
        <Hairline />
        <Reveal><PredictedPapers /></Reveal>
        <Hairline />
        <FounderNote />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}

