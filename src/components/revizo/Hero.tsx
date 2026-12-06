import { useEffect, useState } from "react";
import { ArrowRight, Sparkles, ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { track } from "@/lib/analytics";
import { coverUrlForSubject } from "@/lib/paper-cover-urls";
import { cn } from "@/lib/utils";

const HERO_TAGLINES = [
  "A little practice. A lot more confidence.",
  "Mark schemes included with every paper.",
  "Foundation and Higher, your exam style.",
  "Fresh papers added every single week.",
];

/** Cycles through short, honest lines so the opening never feels frozen. */
function RotatingTagline() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setVisible(false);
      window.setTimeout(() => {
        setIndex((v) => (v + 1) % HERO_TAGLINES.length);
        setVisible(true);
      }, 240);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className={cn("home-tagline", !visible && "home-tagline-out")}>
      {HERO_TAGLINES[index]}
    </span>
  );
}

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="home-intro relative overflow-hidden px-5 pt-10 pb-6 sm:pt-12">
      <div className="relative z-10 mx-auto max-w-2xl text-center">
        <p className="inline-flex min-h-5 items-center gap-2 text-xs font-semibold text-primary">
          <Sparkles className="h-4 w-4 shrink-0" />
          <RotatingTagline />
        </p>
        <h1 className="home-title mt-3 text-6xl sm:text-7xl font-extrabold leading-tight text-gradient">
          Revizo
        </h1>
        <p className="mt-3 text-2xl sm:text-3xl font-semibold">
          Your next <span className="home-highlight">“I get it”</span> starts here.
        </p>
        <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-muted-foreground">
          Less guessing. More progress. Practice papers and revision tools for
          whatever comes next.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            asChild
            variant="premium"
            size="hero"
            className="w-full sm:w-auto font-semibold"
          >
            <Link
              to={user ? "/dashboard" : "/sign-up"}
              onClick={() => track("hero_cta_click", { cta: "Start free" })}
            >
              {user ? "Open your dashboard" : "Start free"}
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="hero" className="w-full sm:w-auto">
            <Link to="/predicted">Browse practice papers</Link>
          </Button>
        </div>

        {!user && (
          <p className="mt-5 text-caption text-muted-foreground">
            Free core tools · No credit card needed
          </p>
        )}
      </div>
      <div className="home-paper-fan mx-auto mt-8" aria-label="Original Revizo practice paper covers">
        <span className="home-paper-note hidden sm:flex items-center gap-1 text-sm font-medium text-muted-foreground">
          Made for your next chapter <ArrowUpRight className="h-5 w-5 text-neon-pink" />
        </span>
        {["English", "Mathematics", "Biology"].map((subject, index) => {
          const src = coverUrlForSubject(subject);
          if (!src) return null;
          return (
            <Link
              key={subject}
              to="/predicted"
              className={`home-fan-paper home-fan-paper-${index}`}
              aria-label={`Browse Revizo ${subject} practice papers`}
            >
              <img
                src={src}
                alt={`Revizo ${subject} practice paper cover`}
                width={140}
                height={210}
                className="h-full w-full object-cover"
              />
            </Link>
          );
        })}
      </div>
      <p className="home-boards relative mt-5 text-center text-xs font-medium text-muted-foreground">
        GCSE · A-Level · BTEC · T-Level
      </p>
    </section>
  );
}
