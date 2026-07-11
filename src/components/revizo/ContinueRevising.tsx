import { ArrowRight, PlayCircle, Sparkles, Bookmark } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { ProtectedLink } from "@/components/revizo/ProtectedLink";

const GUEST_PICKS = [
  { icon: PlayCircle, title: "Try the dashboard preview", desc: "Take a live tour with sample subjects, streaks and Today's Focus.", to: "/dashboard-preview" },
  { icon: Bookmark, title: "Pick your qualification", desc: "GCSE, A-Level, BTEC or T-Level, we tailor everything after that.", to: "/#qualifications" },
  { icon: Sparkles, title: "Meet EduOwl", desc: "Ask any topic in plain English. Get exam-ready answers back.", to: "/#ai-tools" },
];

export function ContinueRevising() {
  const { user } = useAuth();
  const heading = user ? "Continue where you left off" : "Start in seconds";

  return (
    <section className="relative container-x section-y">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
        <div className="max-w-xl">
          <div className="text-label">{user ? "Pick up again" : "First 60 seconds"}</div>
          <h2 className="mt-3 text-h1 font-semibold">
            {heading.split(" ").slice(0, -1).join(" ")}{" "}
            <span className="font-serif italic text-gradient">{heading.split(" ").slice(-1)}</span>
          </h2>
          <p className="mt-4 text-body-lg text-muted-foreground">
            {user
              ? "Your last topic, next flashcard set and the exam you're closest to, one tap away."
              : "No sign-up to browse. Explore Revizo the way a real student would use it, then create an account when you're ready."}
          </p>
        </div>
        {user ? (
          <Button asChild size="lg" variant="premium">
            <ProtectedLink to="/dashboard">Open dashboard <ArrowRight className="h-4 w-4" /></ProtectedLink>
          </Button>
        ) : (
          <Button asChild size="lg" variant="premium">
            <Link to="/sign-up">Create a free account <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-4" data-stagger>
        {GUEST_PICKS.map(({ icon: Icon, title, desc, to }) => (
          <Link
            key={title}
            to={to}
            className="card-elevated p-6 flex flex-col gap-3 group"
          >
            <div className="h-11 w-11 rounded-xl bg-brand-gradient/20 border border-primary/20 flex items-center justify-center text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div className="text-h3">{title}</div>
            <p className="text-sm text-muted-foreground">{desc}</p>
            <div className="mt-auto pt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
              Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
