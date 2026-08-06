import { createFileRoute } from "@tanstack/react-router";
import { SignUpScreen, resolveAuthTarget } from "@/components/auth/AuthShell";

export const Route = createFileRoute("/sign-up/")({
  head: () => ({
    meta: [
      { title: "Create your Revizo account" },
      { name: "description", content: "Create a free Revizo account to track UK exam countdowns and unlock premium practice papers." },
      { property: "og:title", content: "Create your Revizo account" },
      { property: "og:description", content: "Create a free Revizo account to track UK exam countdowns and unlock premium practice papers." },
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
  return <SignUpScreen target={resolveAuthTarget(redirect_url)} />;
}
