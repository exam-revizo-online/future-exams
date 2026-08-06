import { createFileRoute } from "@tanstack/react-router";
import { SignInScreen, resolveAuthTarget } from "@/components/auth/AuthShell";

export const Route = createFileRoute("/sign-in/$")({
  head: () => ({
    meta: [
      { title: "Sign in, Revizo" },
      { name: "description", content: "Sign in to your Revizo account." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { redirect_url?: string } =>
    typeof search.redirect_url === "string" ? { redirect_url: search.redirect_url } : {},
  component: SignInPage,
});

function SignInPage() {
  const { redirect_url } = Route.useSearch();
  return <SignInScreen target={resolveAuthTarget(redirect_url)} />;
}
