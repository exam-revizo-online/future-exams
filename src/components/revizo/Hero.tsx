import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { track } from "@/lib/analytics";
import { HeroMockup } from "./HeroMockup";

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-24 md:pt-44 md:pb-28">
      <div className="aurora" />
      <div className="absolute inset-0 grid-bg pointer-events-none opacity-40" />

      <div className="relative container-x grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <div className="lg:col-span-7 animate-stagger-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/40 backdrop-blur-md px-3 py-1 text-xs text-muted-foreground">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            UK revision · GCSE · A-Level · BTEC · T-Level
          </div>

          <h1 className="mt-6 text-display font-semibold leading-[1.02] tracking-tight">
            Know exactly{" "}
            <span className="font-serif italic text-gradient">what to revise next.</span>
          </h1>

          <p className="mt-6 max-w-xl text-body-lg text-muted-foreground">
            Revizo tracks your topics, predicts your grade, and tells you the single most useful thing to study today, 
            not a wall of PDFs.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center flex-wrap gap-3 sm:gap-5">
            <Button
              asChild
              variant="premium"
              size="hero"
              className="w-full sm:w-auto cta-pulse font-semibold"
            >
              <Link
                to={user ? "/dashboard" : "/sign-up"}
                onClick={() => track("hero_cta_click", { cta: "Start free" })}
              >
                <Sparkles className="mr-1 h-4 w-4" />
                {user ? "Open your dashboard" : "Start free"}
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Link
              to="/about"
              onClick={() => track("hero_cta_click", { cta: "How it works" })}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors story-link self-center sm:self-auto"
            >
              How it works <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>


          {!user && (
            <p className="mt-5 text-caption text-muted-foreground">
              Free forever for the core tools · No credit card · Built by UK students in beta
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
