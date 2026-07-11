import { ArrowRight, FileText, Sparkles, Wand2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { track } from "@/lib/analytics";
import { TypewriterHelper } from "./TypewriterHelper";
import { HeroMockup } from "./HeroMockup";

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative overflow-hidden pt-24 pb-16 sm:pt-32 sm:pb-20 md:pt-40 md:pb-28">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-32 -right-32 h-[320px] w-[320px] sm:h-[480px] sm:w-[480px] rounded-full bg-[radial-gradient(circle,oklch(0.55_0.27_295/0.35),transparent_60%)] blur-3xl" />
      <div className="absolute top-40 -left-32 h-[280px] w-[280px] sm:h-[420px] sm:w-[420px] rounded-full bg-[radial-gradient(circle,oklch(0.6_0.22_255/0.3),transparent_60%)] blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Free revision hub for UK students · GCSE · A-Level · BTEC · T-Level
          </div>

          <h1 className="mt-5 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.05]">
            Revise smarter.
            <br />
            Learn every topic.
            <br />
            <span text-gradient="true" className="text-gradient">Walk in exam-ready.</span>
          </h1>

          <div className="mt-4">
            <TypewriterHelper />
          </div>

          <p className="mt-4 max-w-xl text-base sm:text-lg text-muted-foreground">
            Free past papers, topic-by-topic notes, flashcards, quizzes and a personal revision dashboard —
            built around your subjects, exam board and exam year. No paywall to start.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row flex-wrap gap-3">
            <Button asChild size="lg" className="bg-brand-gradient border-0 text-primary-foreground hover:opacity-90 glow-blue h-12 px-6 w-full sm:w-auto">
              <Link
                to={user ? "/dashboard" : "/sign-up"}
                onClick={() => track("hero_cta_click", { cta: "Start Revising" })}
              >
                <Sparkles className="mr-2 h-4 w-4" /> Start Revising Free <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 glass border-border/60 w-full sm:w-auto">
              <Link to="/past-papers" onClick={() => track("hero_cta_click", { cta: "Browse Past Papers" })}>
                <FileText className="mr-2 h-4 w-4" /> Browse Past Papers
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="h-12 px-6 w-full sm:w-auto text-muted-foreground">
              <Link to="/predicted" onClick={() => track("hero_cta_click", { cta: "See Predicted Papers" })}>
                <Wand2 className="mr-2 h-4 w-4" /> See predicted papers
              </Link>
            </Button>
          </div>


          {!user && (
            <p className="mt-3 text-xs text-muted-foreground">
              Everything you need to revise is free — predicted papers are an optional extra.
            </p>
          )}

        </div>

        <div className="lg:col-span-5 animate-fade-up [animation-delay:120ms]">
          <HeroMockup />
        </div>
      </div>
    </section>
  );
}
