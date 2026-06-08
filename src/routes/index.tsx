import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Hero } from "@/components/revizo/Hero";
import { Stats } from "@/components/revizo/Stats";
import { Qualifications } from "@/components/revizo/Qualifications";
import { Features } from "@/components/revizo/Features";
import { PastPapers } from "@/components/revizo/PastPapers";
import { PredictedPapers } from "@/components/revizo/PredictedPapers";
import { ExamBoardCarousel } from "@/components/revizo/ExamBoardCarousel";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { Footer } from "@/components/revizo/Footer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Revizo — Your exam season, organised" },
      {
        name: "description",
        content:
          "Live UK exam countdowns, revision tools, past papers and premium predicted papers for GCSE, A-Level, BTEC and T-Level students.",
      },
      { property: "og:title", content: "Revizo — Your exam season, organised" },
      { property: "og:description", content: "Live UK exam countdowns, revision tools and past papers in one calm dashboard." },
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
        <Qualifications />
        <Features />
        <PastPapers />
        <PredictedPapers />
      </main>
      <Footer />
      <SupportWidget />
    </div>
  );
}
