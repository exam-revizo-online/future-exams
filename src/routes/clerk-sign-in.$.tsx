import { createFileRoute, Link } from "@tanstack/react-router";
import { SignIn } from "@clerk/tanstack-react-start";
import { Logo } from "@/components/revizo/Logo";

export const Route = createFileRoute("/clerk-sign-in/$")({
  head: () => ({
    meta: [
      { title: "Sign in (Clerk test) — Revizo" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClerkSignInPage,
});

function ClerkSignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="flex justify-center mb-6">
          <Logo size={44} withWordmark />
        </Link>
        <div className="flex justify-center">
          <SignIn
            routing="path"
            path="/clerk-sign-in"
            signUpUrl="/clerk-sign-up"
            fallbackRedirectUrl="/onboarding"
            forceRedirectUrl="/onboarding"
          />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Test route — existing <Link to="/sign-in" className="underline">/sign-in</Link> still works.
        </p>
      </div>
    </div>
  );
}
