import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { ShieldCheck, Lock, Database, Trash2, Mail } from "lucide-react";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security & data, Revizo" },
      { name: "description", content: "Plain-English summary of how Revizo handles your account, your data, and account deletion." },
      { property: "og:title", content: "Security & data, Revizo" },
      { property: "og:description", content: "How Revizo handles your account, your data, and account deletion." },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/security" }],
  }),
  component: SecurityPage,
});

function SecurityPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-32 pb-24 mx-auto max-w-3xl px-6">
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Security & data</div>
        <h1 className="mt-3 text-4xl md:text-5xl font-semibold tracking-tight">
          Your account, in <span className="font-serif italic text-gradient">plain English</span>.
        </h1>
        <p className="mt-6 text-lg text-muted-foreground">
          This page is maintained by the Revizo team to answer common questions about how we handle student accounts and data.
          It describes current, enabled controls, it isn't an independent audit or certification.
        </p>

        <section className="mt-10 space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2"><Lock className="h-5 w-5 text-primary" /> Sign-in</h2>
          <p className="text-muted-foreground leading-relaxed">
            Sign-in is handled by Clerk. Passwords are hashed and never seen by Revizo. You can sign in with Google or email/password.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2"><Database className="h-5 w-5 text-primary" /> What we store</h2>
          <ul className="space-y-2 text-muted-foreground list-disc pl-5 leading-relaxed">
            <li>Your profile: display name, username, exam board, subjects, year group, target grades.</li>
            <li>Your study sessions: subject, topic, minutes, confidence, past paper results (when you enter them).</li>
            <li>Purchases and download tokens for any practice papers you buy.</li>
          </ul>
          <p className="text-muted-foreground leading-relaxed">
            Data is stored in an encrypted managed Postgres database. Only your own account can read your study data.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2"><Trash2 className="h-5 w-5 text-primary" /> Deleting your account</h2>
          <p className="text-muted-foreground leading-relaxed">
            You can request deletion from your Settings page. Your account is marked for deletion and permanently removed after
            30 days. During that window you can sign back in and reactivate. After 30 days, personal data is deleted; some
            purchase records may be retained for accounting/legal reasons.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="text-2xl font-semibold flex items-center gap-2"><Mail className="h-5 w-5 text-primary" /> Reporting a problem</h2>
          <p className="text-muted-foreground leading-relaxed">
            Found a security issue? Revizo is in early beta, so for now we're using a personal inbox at{" "}
            <a className="underline hover:text-foreground" href="mailto:kadominique11@gmail.com">kadominique11@gmail.com</a>{" "}
            — a real person (usually the owner) will reply. We'll respond within 72 hours and a proper support address is coming soon.
          </p>
        </section>

        <div className="mt-14 flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-success" />
          See also our <Link to="/privacy-policy" className="underline hover:text-foreground">privacy policy</Link>.
        </div>
      </main>
      <Footer />
    </div>
  );
}
