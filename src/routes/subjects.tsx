import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Subjects } from "@/components/revizo/Subjects";

export const Route = createFileRoute("/subjects")({
  head: () => ({
    meta: [
      { title: "Subjects — Revizo" },
      { name: "description", content: "Browse every core UK GCSE, A-Level and BTEC subject on Revizo. Past papers, predicted papers, flashcards, quizzes and recommended tutors — filtered by your exam board." },
      { property: "og:title", content: "Subjects — Revizo" },
      { property: "og:description", content: "GCSE, A-Level and BTEC subject hub for UK students." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://examrevizo.online/subjects" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/subjects" }],
  }),
  component: SubjectsPage,
});

function SubjectsPage() {
  return (
    <div className="min-h-dvh bg-background aurora text-foreground overflow-x-hidden">
      <Navbar />
      <main id="main-content" className="pt-20">
        <Subjects />
      </main>
      <Footer />
    </div>
  );
}
