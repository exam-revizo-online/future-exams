import { createFileRoute } from "@tanstack/react-router";
import { SignInScreen, resolveAuthTarget } from "@/components/auth/AuthShell";

export const Route = createFileRoute("/sign-in/")({
  head: () => ({
    meta: [
      { title: "Sign in, Revizo" },
      { name: "description", content: "Sign in to your Revizo account to open your practice papers and revision dashboard." },
      { property: "og:title", content: "Sign in, Revizo" },
      { property: "og:description", content: "Sign in to your Revizo account to open your practice papers and revision dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { redirect_url?: string } =>
    typeof search.redirect_url === "string" ? { redirect_url: search.redirect_url } : {},
  component: Page,
});

function Page() {
  const { redirect_url } = Route.useSearch();
  return <SignInScreen target={resolveAuthTarget(redirect_url)} />;
}
