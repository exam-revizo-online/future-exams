import { createFileRoute, Link } from "@tanstack/react-router";
import { SignUp } from "@clerk/tanstack-react-start";
import { Logo } from "@/components/revizo/Logo";

export const Route = createFileRoute("/clerk-sign-up/$")({
  head: () => ({
    meta: [
      { title: "Sign up (Clerk test) — Revizo" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClerkSignUpPage,
});

function ClerkSignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="flex justify-center mb-6">
          <Logo size={44} withWordmark />
        </Link>
        <div className="flex justify-center">
          <SignUp
            routing="path"
            path="/clerk-sign-up"
            signInUrl="/clerk-sign-in"
            fallbackRedirectUrl="/onboarding"
            forceRedirectUrl="/onboarding"
          />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Test route — existing <Link to="/sign-up" className="underline">/sign-up</Link> still works.
        </p>
      </div>
    </div>
  );
}
