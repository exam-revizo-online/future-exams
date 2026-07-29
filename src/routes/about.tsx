import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, HeartHandshake, Target, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Revizo, Built by students, for students" },
      { name: "description", content: "Revizo is an independent UK revision platform built to tell students exactly what to revise next. Here's who built it and why." },
      { property: "og:title", content: "About Revizo" },
      { property: "og:description", content: "Why Revizo exists, who built it, and how our practice papers actually work." },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/about" }],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-32 pb-24 mx-auto max-w-3xl px-6">
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">About Revizo</div>
        <h1 className="mt-3 text-4xl md:text-5xl font-semibold tracking-tight">
          Revizo tells you what to revise next, <span className="font-serif italic text-gradient">nothing more, nothing less.</span>
        </h1>

        <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
          We started Revizo because sitting down to revise is usually harder than the revision itself. Most students don't
          need another folder of PDFs, they need someone to point at a topic and say "start here".
        </p>

        <section className="mt-12 space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2"><HeartHandshake className="h-5 w-5 text-primary" /> Why Revizo exists</h2>
          <p className="text-muted-foreground leading-relaxed">
            Big revision platforms are built for scale. Revizo is built for the Year 11 student who opens their laptop at 10pm
            and doesn't know where to start. Log what you studied, how you felt, and how you scored, and Revizo tells you
            the single most useful thing to do next.
          </p>
        </section>

        <section className="mt-12 space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2"><Target className="h-5 w-5 text-primary" /> What Revizo is (and isn't)</h2>
          <ul className="space-y-2 text-muted-foreground leading-relaxed list-disc pl-5">
            <li><span className="text-foreground">Is:</span> a free study tracker with past papers, flashcards, an AI helper (Atlas), and grade predictions from your own logged sessions.</li>
            <li><span className="text-foreground">Isn't:</span> an exam board, a leaked paper site, or a replacement for your teachers.</li>
            <li><span className="text-foreground">Practice papers:</span> optional paid practice papers written by us using the official spec and mark schemes as structural references. Not real exam papers.</li>
          </ul>
        </section>

        <section className="mt-12 space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Honesty about the numbers</h2>
          <p className="text-muted-foreground leading-relaxed">
            Revizo is a new platform. We don't publish inflated "millions of users" stats because we don't have them yet, we're
            in early beta and every student that joins genuinely helps shape it. If you find a bug or want a feature, email us and
            we read every message.
          </p>
        </section>

        <div className="mt-14 glass-strong rounded-3xl p-6 md:p-8 text-center">
          <Sparkles className="h-5 w-5 text-primary mx-auto mb-2" />
          <h3 className="text-xl font-semibold">Try Revizo free</h3>
          <p className="text-sm text-muted-foreground mt-1">No sign-up to browse. Free forever for the core tools.</p>
          <Button asChild className="mt-4 bg-brand-gradient text-primary-foreground border-0">
            <Link to="/sign-up">Start free <ArrowRight className="h-4 w-4 ml-1" /></Link>
          </Button>
        </div>

        <p className="mt-10 text-xs text-muted-foreground">
          Questions? Revizo is in early beta, so for now we're using a personal inbox at{" "}
          <a className="underline hover:text-foreground" href="mailto:kadominique11@gmail.com">kadominique11@gmail.com</a>{" "}
          — a real person (usually the owner) will reply. A proper support address is coming soon.
        </p>
      </main>
      <Footer />
    </div>
  );
}
