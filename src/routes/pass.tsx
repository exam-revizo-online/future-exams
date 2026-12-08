import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { PageHero } from "@/components/revizo/PageHero";
import { PassActions, PassStatusLine, PassSelectionPrompt } from "@/components/revizo/RevizoPassCard";
import { PassSubjectPicker } from "@/components/revizo/PassSubjectPicker";
import { PassTierLadder } from "@/components/revizo/PassTierLadder";
import { getMyOwnedPapers } from "@/lib/predicted-paper.functions";
import type { PassState } from "@/lib/pass-plan";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { resolveAuthTarget } from "@/components/auth/AuthShell";

export const Route = createFileRoute("/pass")({
  validateSearch: (search: Record<string, unknown>): { welcome?: boolean; redirect_url?: string } => ({
    welcome: search["welcome"] === "true" || search["welcome"] === true,
    redirect_url: resolveAuthTarget(typeof search["redirect_url"] === "string" ? search["redirect_url"] : undefined),
  }),
  head: () => ({ meta: [
    { title: "Revizo Basic & Revizo Premium | Revizo" },
    { name: "description", content: "Revizo Basic and Revizo Premium: the two Revizo revision plans. Existing purchases and paid access remain available." },
    { property: "og:title", content: "Revizo Basic & Revizo Premium" },
    { property: "og:description", content: "Explore Revizo's two revision plans: Basic and Premium." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PlansPage,
});

function PlansPage() {
  const { welcome, redirect_url } = Route.useSearch();
  const { user } = useAuth();
  const [pass, setPass] = useState<PassState | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  useEffect(() => {
    setPass(null);
    setIsAdmin(false);
    if (!user) return;
    let cancelled = false;
    getMyOwnedPapers().then((res) => {
      if (cancelled) return;
      setPass(res.pass ?? null);
      setIsAdmin(!!res.isAdmin);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [user?.id]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-12 md:px-6">
        <PageHero eyebrow={welcome ? "Welcome to Revizo" : "Revizo plans"} title="Revizo Basic & Revizo Premium" description={welcome ? "A paid plan is optional. Choose one below or continue without buying." : "Two plans. A simpler choice."} />
        {welcome && <div className="mt-5"><Button asChild variant="outline"><a href={redirect_url ?? "/dashboard"}>Skip for now — continue without a plan</a></Button></div>}
        <div className="mt-8"><PassTierLadder pass={pass} isAdmin={isAdmin} onChooseSubjects={() => setPickerOpen(true)} /></div>
        {pass && pass.status !== "none" && (
          <section className="mt-10 space-y-4 border-t border-border pt-6">
            <h2 className="text-lg font-semibold">Your existing subscription</h2>
            <p className="text-sm"><PassStatusLine pass={pass} /></p>
            <PassActions pass={pass} isAdmin={isAdmin} compact />
            <PassSelectionPrompt pass={pass} />
          </section>
        )}
        {pass && pass.subjectCap !== null && <PassSubjectPicker open={pickerOpen} onOpenChange={setPickerOpen} pass={pass} onSaved={() => { getMyOwnedPapers().then((res) => setPass(res.pass ?? null)).catch(() => {}); }} />}
      </main>
      <Footer />
    </div>
  );
}
