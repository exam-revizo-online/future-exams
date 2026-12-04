import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Hero } from "@/components/revizo/Hero";
import { PredictedPapers } from "@/components/revizo/PredictedPapers";
import { Footer } from "@/components/revizo/Footer";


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
      { name: "twitter:card", content: "summary_large_image" },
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
        <Hairline />
        <PredictedPapers />
      </main>
      <Footer />
    </div>
  );
}

