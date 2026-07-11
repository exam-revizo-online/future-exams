import { ArrowRight, FileText, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { track } from "@/lib/analytics";
import { TypewriterHelper } from "./TypewriterHelper";
import { HeroMockup } from "./HeroMockup";

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-28 md:pt-44 md:pb-32">
      <div className="aurora" />
      <div className="absolute inset-0 grid-bg pointer-events-none opacity-40" />

      <div className="relative container-x grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <div className="lg:col-span-7 animate-stagger-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/40 backdrop-blur-md px-3 py-1 text-xs text-muted-foreground">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Free revision hub · GCSE · A-Level · BTEC · T-Level
          </div>

          <h1 className="mt-6 text-display font-semibold">
            Revise smarter.
            <br />
            <span className="font-serif italic text-gradient">Learn every topic.</span>
            <br />
            Walk in exam-ready.
          </h1>

          <div className="mt-5">
            <TypewriterHelper />
          </div>

          <p className="mt-6 max-w-xl text-body-lg text-muted-foreground">
            Free past papers, topic-by-topic notes, flashcards, quizzes and a personal revision dashboard
            — built around your subjects, exam board and exam year.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
            <Button
              asChild
              variant="premium"
              size="hero"
              className="w-full sm:w-auto"
            >
              <Link
                to={user ? "/dashboard" : "/sign-up"}
                onClick={() => track("hero_cta_click", { cta: "Start Revising" })}
              >
                <Sparkles className="mr-1 h-4 w-4" />
                {user ? "Open your dashboard" : "Start revising free"}
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="hero" className="w-full sm:w-auto">
              <Link to="/past-papers" onClick={() => track("hero_cta_click", { cta: "Browse Past Papers" })}>
                <FileText className="mr-1 h-4 w-4" /> Browse past papers
              </Link>
            </Button>
          </div>

          {!user && (
            <p className="mt-5 text-caption">
              No sign-up to browse · Predicted papers are an optional extra
            </p>
          )}
        </div>

        <div className="lg:col-span-5 animate-stagger-in [animation-delay:180ms]">
          <div className="relative">
            <div className="absolute -inset-8 rounded-[2.5rem] bg-brand-gradient opacity-20 blur-3xl -z-10" />
            <HeroMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
