import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CheckCircle2, Circle, ExternalLink, AlertTriangle, Mail } from "lucide-react";

export const Route = createFileRoute("/debug/clerk-emails")({
  head: () => ({
    meta: [
      { title: "Clerk email troubleshooting — Revizo" },
      { name: "description", content: "Debug checklist for missing Clerk signup and password-reset emails." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ClerkEmailDebugPage,
});

type Item = {
  id: string;
  title: string;
  why: string;
  how: string;
  link?: { href: string; label: string };
};

const SECTIONS: { heading: string; items: Item[] }[] = [
  {
    heading: "1. Clerk instance / test-mode allowlist",
    items: [
      {
        id: "dev-allowlist",
        title: "Recipient is on the dev-instance allowlist",
        why: "Clerk development instances only deliver email to addresses you've explicitly added. Anything else is silently dropped.",
        how: "Clerk Dashboard → Users → Add the test email, or switch to a production instance for unrestricted delivery.",
        link: { href: "https://dashboard.clerk.com", label: "Open Clerk Dashboard" },
      },
      {
        id: "prod-instance",
        title: "Using the production instance for real users",
        why: "Dev keys are throttled and restricted. Real users on examrevizo.online should be hitting the prod instance.",
        how: "Check VITE_CLERK_PUBLISHABLE_KEY starts with pk_live_… in production, not pk_test_….",
      },
    ],
  },
  {
    heading: "2. Email templates enabled",
    items: [
      {
        id: "verify-template",
        title: "Verification code / link template is ON",
        why: "If disabled, signups complete but no verification email goes out.",
        how: "Clerk Dashboard → Customization → Emails → 'Verification code' (or 'Verification link') → toggle Enabled.",
      },
      {
        id: "reset-template",
        title: "Password reset template is ON",
        why: "Forgot-password flow silently fails if the template is disabled.",
        how: "Clerk Dashboard → Customization → Emails → 'Reset password code' → toggle Enabled.",
      },
      {
        id: "magic-link",
        title: "Magic link template matches your sign-in strategy",
        why: "If you've enabled email-link sign-in, the magic-link template must also be enabled.",
        how: "Clerk Dashboard → Customization → Emails → 'Magic link' → toggle Enabled.",
      },
    ],
  },
  {
    heading: "3. Custom domain & DKIM verification",
    items: [
      {
        id: "clk-dkim",
        title: "CNAME clk._domainkey is verified",
        why: "Without DKIM, Clerk falls back to a fallback sender — which Gmail/Outlook often drop.",
        how: "Clerk Dashboard → Domains → check status. Re-add CNAME at your DNS provider if missing.",
      },
      {
        id: "clk2-dkim",
        title: "CNAME clk2._domainkey is verified",
        why: "Second DKIM selector — both are required for Clerk's signing rotation.",
        how: "Same place as above. Status must be 'Verified'.",
      },
      {
        id: "clkde-dkim",
        title: "CNAME clkde._domainkey is verified",
        why: "Used for European routing and improves deliverability.",
        how: "Same place as above.",
      },
      {
        id: "mail-cname",
        title: "CNAME mail.<yourdomain> is verified",
        why: "This is the Return-Path / bounce domain. Without it, Clerk can't track bounces and providers down-rank the mail.",
        how: "Add the CNAME shown in Clerk → Domains.",
      },
    ],
  },
  {
    heading: "4. Recipient-side checks",
    items: [
      {
        id: "spam",
        title: "Check Spam / Junk folder",
        why: "Default Clerk sender domains (e.g. accounts.<app>.clerk.accounts.dev) trip basic spam filters.",
        how: "Ask the user to search their inbox for 'Revizo' or the Clerk sender address.",
      },
      {
        id: "promotions",
        title: "Check Gmail 'Promotions' / 'Updates' tabs",
        why: "Gmail tabs frequently hide transactional email from new senders.",
        how: "Search 'in:anywhere from:noreply'.",
      },
      {
        id: "typo",
        title: "Email address is correct",
        why: "Most 'I never got it' reports are typos at signup.",
        how: "Confirm the address in Clerk Dashboard → Users → <user>.",
      },
      {
        id: "blocked",
        title: "Address isn't on Clerk's suppression list",
        why: "Hard bounces and prior 'mark as spam' clicks suppress future delivery.",
        how: "Clerk Dashboard → Users → <user> → check email status. Remove suppression if needed.",
      },
    ],
  },
  {
    heading: "5. Code-side sanity checks",
    items: [
      {
        id: "signin-component",
        title: "Using <SignIn /> and <SignUp /> components",
        why: "These expose 'Forgot password?' and verification flows out of the box.",
        how: "Confirmed in src/routes/sign-in.$.tsx and src/routes/sign-up.$.tsx.",
      },
      {
        id: "redirect-urls",
        title: "Sign-in / sign-up redirect URLs are configured",
        why: "Misconfigured redirects can short-circuit the verification flow before Clerk triggers the email.",
        how: "Clerk Dashboard → Paths → ensure /sign-in and /sign-up are set.",
      },
    ],
  },
];

function ClerkEmailDebugPage() {
  const allIds = useMemo(() => SECTIONS.flatMap((s) => s.items.map((i) => i.id)), []);
  const [checked, setChecked] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = window.localStorage.getItem("revizo.debug.clerkEmails");
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem("revizo.debug.clerkEmails", JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const total = allIds.length;
  const done = allIds.filter((id) => checked.has(id)).length;

  return (
    <main className="min-h-screen px-4 py-12 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <Link to="/" className="text-sm text-muted-foreground hover:underline">
            ← Back to home
          </Link>
        </div>

        <header className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="rounded-xl bg-primary/10 p-2.5">
              <Mail className="h-6 w-6 text-primary" aria-hidden />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Clerk email troubleshooting</h1>
          </div>
          <p className="text-muted-foreground">
            Use this checklist when a user reports they didn't get a signup verification or
            password-reset email. Work top to bottom — most issues are caught in steps 1–3.
          </p>

          <div className="mt-6 rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                Progress: {done} / {total}
              </span>
              <button
                type="button"
                onClick={() => {
                  setChecked(new Set());
                  try {
                    window.localStorage.removeItem("revizo.debug.clerkEmails");
                  } catch {
                    /* ignore */
                  }
                }}
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                Reset
              </button>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${total ? (done / total) * 100 : 0}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" aria-hidden />
            <p>
              Revizo auth is handled by <strong>Clerk</strong>. Clerk sends these emails directly
              — Lovable Cloud cannot intercept or resend them. All fixes below live in the Clerk Dashboard.
            </p>
          </div>
        </header>

        <div className="space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.heading}>
              <h2 className="mb-3 text-lg font-semibold">{section.heading}</h2>
              <ul className="space-y-2">
                {section.items.map((item) => {
                  const isDone = checked.has(item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggle(item.id)}
                        className={`w-full rounded-lg border p-4 text-left transition-colors hover:bg-accent/50 ${
                          isDone ? "bg-accent/30 border-primary/30" : "bg-card"
                        }`}
                        aria-pressed={isDone}
                      >
                        <div className="flex items-start gap-3">
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" aria-hidden />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className={`font-medium ${isDone ? "line-through opacity-60" : ""}`}>
                              {item.title}
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                              <span className="font-medium text-foreground/80">Why:</span> {item.why}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              <span className="font-medium text-foreground/80">How:</span> {item.how}
                            </p>
                            {item.link && (
                              <a
                                href={item.link.href}
                                target="_blank"
                                rel="noreferrer noopener"
                                onClick={(e) => e.stopPropagation()}
                                className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                              >
                                {item.link.label}
                                <ExternalLink className="h-3 w-3" aria-hidden />
                              </a>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <footer className="mt-12 rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
          Still nothing arriving after working through all five sections? Switch the user to
          password-based sign-in temporarily and email support directly so they can recover
          access while you investigate Clerk delivery logs.
        </footer>
      </div>
    </main>
  );
}
