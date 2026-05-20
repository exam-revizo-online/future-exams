import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { Logo } from "@/components/revizo/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/verify-email")({
  head: () => ({
    meta: [{ title: "Verify your email — Revizo" }],
  }),
  component: VerifyEmail,
});

function VerifyEmail() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="relative w-full max-w-md text-center">
        <Link to="/" className="flex justify-center mb-6">
          <Logo size={44} withWordmark />
        </Link>
        <div className="glass-strong rounded-3xl p-8 glow-soft">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-brand-gradient flex items-center justify-center glow-blue">
            <Mail className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">Verify your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We've sent a secure verification link to your inbox. Click it to activate your Revizo account and unlock premium features.
          </p>
          <Button asChild className="mt-6 w-full bg-brand-gradient border-0 glow-blue">
            <Link to="/sign-in">I've verified — sign in</Link>
          </Button>
          <p className="mt-4 text-xs text-muted-foreground">Didn't get the email? Check spam, or wait a minute and try again.</p>
        </div>
      </div>
    </div>
  );
}
