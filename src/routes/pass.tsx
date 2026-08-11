import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { PageHero } from "@/components/revizo/PageHero";
import { PassStatusLine, PassSelectionPrompt } from "@/components/revizo/RevizoPassCard";
import { PassSubjectPicker } from "@/components/revizo/PassSubjectPicker";
import { PassTierLadder } from "@/components/revizo/PassTierLadder";
import { getMyOwnedPapers } from "@/lib/predicted-paper.functions";
import type { PassState } from "@/lib/pass-plan";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/pass")({
  head: () => ({
    meta: [
      { title: "Revizo Pass — Subscribe for GCSE practice papers | ExamRevizo" },
      {
        name: "description",
        content:
          "Four Revizo Pass tiers from £4.99/month. Choose 3 or 8 GCSE subjects, or unlock every subject, with practice papers, mark schemes and revision tools included.",
      },
      { property: "og:title", content: "Revizo Pass — GCSE practice papers by subscription" },
      {
        property: "og:description",
        content:
          "Pick the Revizo Pass that matches how many GCSE subjects you study. Practice papers, mark schemes and revision tools, cancel any time.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PassPage,
});

function PassPage() {
  const { user } = useAuth();
  const isSignedIn = !!user;
  const [pass, setPass] = useState<PassState | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Entitlements are per-user, so only fetch once we know there's a session.
  useEffect(() => {
    if (!isSignedIn) {
      setPass(null);
      setIsAdmin(false);
      return;
    }
    let cancelled = false;
    getMyOwnedPapers()
      .then((res) => {
        if (cancelled) return;
        setPass(res.pass ?? null);
        setIsAdmin(!!res.isAdmin);
      })
      .catch(() => {
        /* Non-fatal: the ladder still renders its public pricing. */
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn]);

  const reload = () =>
    getMyOwnedPapers()
      .then((res) => setPass(res.pass ?? null))
      .catch(() => {});

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-24 pb-20 mx-auto max-w-7xl px-4 md:px-6">
      <PageHero
        eyebrow="Revizo Pass"
        title="Pay for the subjects you actually study"
        description="Four tiers, one price a month. Every tier includes full practice papers, mark schemes, examiner-style feedback and the whole Revizo revision toolkit for the subjects it covers."
      />

      <p className="mt-2 text-sm">
        <PassStatusLine pass={pass} />
      </p>

      <div className="mt-6">
        <PassSelectionPrompt pass={pass} />
      </div>

      <div className="mt-8">
        <PassTierLadder pass={pass} isAdmin={isAdmin} onChooseSubjects={() => setPickerOpen(true)} />
      </div>

      <section className="mt-14 max-w-3xl">
        <h2 className="text-xl font-semibold tracking-tight">Good to know</h2>
        <dl className="mt-4 grid gap-4 text-sm">
          <div>
            <dt className="font-medium">Can I change my subjects later?</dt>
            <dd className="mt-1 text-muted-foreground">
              Yes. On the capped tiers you can swap your picks whenever you like, as often as you
              like.
            </dd>
          </div>
          <div>
            <dt className="font-medium">What happens to papers I've already bought?</dt>
            <dd className="mt-1 text-muted-foreground">
              They stay yours permanently. A subscription ending never removes access to anything you
              bought outright.
            </dd>
          </div>
          <div>
            <dt className="font-medium">I already had a Revizo Pass. Am I losing subjects?</dt>
            <dd className="mt-1 text-muted-foreground">
              No. Existing members keep every GCSE subject at the price they already pay, with no
              subject limit, for as long as the subscription stays active.
            </dd>
          </div>
          <div>
            <dt className="font-medium">Can I get a refund?</dt>
            <dd className="mt-1 text-muted-foreground">
              Subscriptions can be cancelled any time and you keep access until the end of the period
              you've paid for, but payments already taken aren't refunded. Digital revision material
              is delivered immediately, so our no-refund policy applies.
            </dd>
          </div>
        </dl>
      </section>

      {pass && pass.subjectCap !== null && (
        <PassSubjectPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          pass={pass}
          onSaved={reload}
        />
      )}
      </main>
      <Footer />
    </div>
  );
}
