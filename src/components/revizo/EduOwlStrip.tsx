import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EduOwl3D } from "./EduOwl3D";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";

export function EduOwlStrip() {
  const { isLoaded, isSignedIn } = useClerkAuth();
  const navigate = useNavigate();
  const location = useRouterState({ select: (s) => s.location });

  const handleClick = () => {
    if (isLoaded && !isSignedIn) {
      toast.info("Sign in to ask EduOwl", {
        description: "Create a free account or sign in to start chatting.",
      });
      navigate({ to: "/auth", search: { redirect: location.href } });
      return;
    }
    window.dispatchEvent(new CustomEvent("eduowl:open"));
  };

  return (
    <section className="relative mx-auto max-w-6xl px-4 sm:px-6 py-16 md:py-20">
      <div className="glass-strong rounded-3xl p-6 md:p-10 grid md:grid-cols-[auto,1fr,auto] items-center gap-6 md:gap-8 overflow-hidden relative">
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-brand-gradient opacity-20 blur-3xl" />
        <div className="shrink-0 relative">
          <EduOwl3D size={110} />
        </div>
        <div className="relative">
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-2">Meet EduOwl</div>
          <h3 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Your <span className="font-serif italic text-gradient">revision buddy</span>, always on.
          </h3>
          <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-xl">
            Stuck on a topic? Ask EduOwl. Get plain-English explanations, quick quizzes, and exam-style answer help, free.
          </p>
        </div>
        <div className="relative">
          <Button onClick={handleClick} className="bg-brand-gradient text-primary-foreground border-0">
            <Sparkles className="h-4 w-4 mr-1" /> Ask a question <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </section>
  );
}
