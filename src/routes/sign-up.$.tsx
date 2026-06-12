import { createFileRoute, Link } from "@tanstack/react-router";
import { SignUp } from "@clerk/tanstack-react-start";
import { Logo } from "@/components/revizo/Logo";
import { SupportWidget } from "@/components/revizo/SupportWidget";

export const Route = createFileRoute("/sign-up/$")({
  head: () => ({
    meta: [
      { title: "Sign up — Revizo" },
      { name: "description", content: "Create your Revizo account to track UK exam countdowns and unlock premium revision tools." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    redirect_url: typeof search.redirect_url === "string" ? search.redirect_url : undefined,
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const { redirect_url } = Route.useSearch();
  const target = redirect_url && redirect_url.startsWith("/") ? redirect_url : "/dashboard";
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16 relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-[radial-gradient(circle,oklch(0.55_0.27_295/0.3),transparent_60%)] blur-3xl" />
      <div className="absolute bottom-0 -left-32 h-96 w-96 rounded-full bg-[radial-gradient(circle,oklch(0.6_0.22_255/0.25),transparent_60%)] blur-3xl" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="flex justify-center mb-6">
          <Logo size={44} withWordmark />
        </Link>
        <div className="flex justify-center">
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
            fallbackRedirectUrl={target}
            forceRedirectUrl={target}
          />
        </div>
      </div>
      <SupportWidget />
    </div>
  );
}
