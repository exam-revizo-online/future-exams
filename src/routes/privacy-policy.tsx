import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { openCookiePreferences } from "@/components/revizo/CookieBanner";
import { ShieldCheck, Cookie, Lock, CreditCard, Mail, Trash2 } from "lucide-react";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Revizo" },
      {
        name: "description",
        content:
          "How Revizo collects, uses, and protects student data — account info, purchases through Stripe, cookies, and support messages.",
      },
      { property: "og:title", content: "Privacy Policy — Revizo" },
      {
        property: "og:description",
        content:
          "Plain-English privacy policy for Revizo — the UK student revision platform.",
      },
      { property: "og:url", content: "https://examrevizo.online/privacy-policy" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/privacy-policy" }],
  }),
  component: PrivacyPolicyPage,
});

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="glass rounded-2xl p-5 md:p-6">
      <div className="flex items-center gap-3">
        <span className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="text-lg md:text-xl font-semibold">{title}</h2>
      </div>
      <div className="mt-3 space-y-2 text-sm text-muted-foreground leading-relaxed">
        {children}
      </div>
    </section>
  );
}

function PrivacyPolicyPage() {
  const lastUpdated = "4 July 2026";
  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div aria-hidden className="aurora" />
      <Navbar />
      <main id="main-content" className="relative pt-28 pb-20 mx-auto max-w-3xl px-4 md:px-6">
        <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Privacy
        </div>
        <h1 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: {lastUpdated}. Written in plain English for UK
          students. Revizo is an independent revision platform — we take your
          privacy seriously and only collect what we actually need.
        </p>

        <div className="mt-8 space-y-4">
          <Section icon={ShieldCheck} title="What information Revizo collects">
            <p>
              We collect the smallest amount of information needed to run your
              account, deliver the papers you buy, and keep the site working.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong className="text-foreground">Account data</strong> — your
                name, email, and optional profile details (year group, exam
                board, subjects) so we can personalise your dashboard.
              </li>
              <li>
                <strong className="text-foreground">Login &amp; authentication data</strong> — session tokens and sign-in
                metadata used to keep you signed in securely.
              </li>
              <li>
                <strong className="text-foreground">Purchase &amp; payment data</strong> — order records for predicted
                papers and bundles. All card details are handled directly by
                Stripe; Revizo never sees or stores your full card number.
              </li>
              <li>
                <strong className="text-foreground">Cookies &amp; local storage</strong> — essential cookies for login,
                security and checkout, plus optional analytics only if you
                accept them.
              </li>
              <li>
                <strong className="text-foreground">Support messages</strong> — anything you send us via the support
                widget or contact forms, so we can help you.
              </li>
            </ul>
          </Section>

          <Section icon={Lock} title="How we use your data">
            <ul className="list-disc pl-5 space-y-1">
              <li>Give you access to the papers and features on your account.</li>
              <li>Send purchase confirmations and download links.</li>
              <li>Keep the site secure and prevent misuse.</li>
              <li>
                Send you revision reminders and exam updates only if you have
                opted in — you can turn these off any time in Settings.
              </li>
              <li>Improve the platform based on aggregated, anonymous usage data.</li>
            </ul>
            <p>
              We do <strong className="text-foreground">not</strong> sell your
              data, and we do not run third-party ad trackers on Revizo.
            </p>
          </Section>

          <Section icon={CreditCard} title="Payments through Stripe">
            <p>
              Predicted papers and bundles are processed through Stripe, a PCI
              DSS Level 1 payment provider. Stripe handles your card details
              directly and shares only the minimum information back to Revizo
              needed to unlock your purchase (order ID, product, amount, and
              status).
            </p>
          </Section>

          <Section icon={Cookie} title="Cookies">
            <p>
              Revizo uses minimal cookies. Essential cookies are required for
              login, security, purchases and basic site functionality — these
              cannot be turned off. Optional cookies are only used for analytics
              to help us improve pages, and you can accept, reject or change
              them any time.
            </p>
            <p>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="underline hover:text-foreground"
              >
                Open cookie settings
              </button>
              .
            </p>
          </Section>

          <Section icon={Trash2} title="Deleting your account">
            <p>
              You can request account deletion at any time from{" "}
              <Link to="/dashboard" className="underline hover:text-foreground">
                Settings
              </Link>{" "}
              or by emailing our support team. We will permanently delete your
              account data, keeping only the minimum records required for
              accounting and legal reasons (such as VAT invoices for
              purchases).
            </p>
          </Section>

          <Section icon={CreditCard} title="Refunds on digital purchases">
            <p>
              All digital purchases — including predicted papers, bundles and
              downloads — are non-refundable once the content has been
              accessed or delivered, except where required by law. We may
              still consider refunds for duplicate payments, verified
              technical delivery failures, or cases where the purchased
              product was not provided.
            </p>
          </Section>

          <Section icon={Mail} title="Contact">
            <p>
              For privacy questions, data requests, or to report a concern, use
              the support widget on any page. We aim to reply within 3 working
              days.
            </p>
          </Section>
        </div>

        <p className="mt-8 text-xs text-muted-foreground">
          Revizo is an independent UK revision platform and is not affiliated
          with any exam board.
        </p>
      </main>
      <Footer />
    </div>
  );
}
