import { createFileRoute } from "@tanstack/react-router";
import { SignUpScreen, resolveAuthTarget } from "@/components/auth/AuthShell";

export const Route = createFileRoute("/sign-up/$")({
  head: () => ({
    meta: [
      { title: "Sign up, Revizo" },
      { name: "description", content: "Create your Revizo account to track UK exam countdowns and unlock premium revision tools." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { redirect_url?: string } =>
    typeof search.redirect_url === "string" ? { redirect_url: search.redirect_url } : {},
  component: SignUpPage,
});

function SignUpPage() {
  const { redirect_url } = Route.useSearch();
  return <SignUpScreen target={resolveAuthTarget(redirect_url)} />;
}
