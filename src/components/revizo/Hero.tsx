import { ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { track } from "@/lib/analytics";

export function Hero() {
  const { user } = useAuth();

  return (
    <section className="px-5 py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm text-muted-foreground">GCSE · A-Level · BTEC · T-Level</p>
          <h1 className="mt-4 text-5xl sm:text-6xl font-semibold leading-tight">Revizo</h1>
          <p className="mt-4 text-xl sm:text-2xl font-medium">Know what to revise next.</p>
          <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-muted-foreground">
            Practice papers, revision tools and your progress, all in one place.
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
    </section>
  );
}
