import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { EduOwlBubble } from "@/components/revizo/EduOwlBubble";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { ClerkAuthProvider } from "@/integrations/clerk/provider";
import { getClerkPublishableKey } from "@/lib/clerk-config.functions";
import { ThemeProvider, useTheme } from "@/components/theme/ThemeProvider";
import { CursorGlow } from "@/components/revizo/CursorGlow";
import { CookieBanner } from "@/components/revizo/CookieBanner";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async () => {
    const { publishableKey } = await getClerkPublishableKey();
    return { publishableKey };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Revizo — 100K+ past papers, AI-predicted papers & free progress dashboard" },
      { name: "description", content: "Access 100,000+ official UK past papers, AI-predicted papers aligned to 2026 specs, and a free progress dashboard. GCSE, A-Level, BTEC and T-Level — no sign-up to browse." },
      { name: "author", content: "Revizo" },
      { property: "og:title", content: "Revizo — 100K+ past papers, AI-predicted papers & free progress dashboard" },
      { property: "og:description", content: "Access 100,000+ official UK past papers, AI-predicted papers aligned to 2026 specs, and a free progress dashboard. GCSE, A-Level, BTEC and T-Level — no sign-up to browse." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Revizo" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Revizo — 100K+ past papers, AI-predicted papers & free progress dashboard" },
      { name: "twitter:description", content: "Access 100,000+ official UK past papers, AI-predicted papers aligned to 2026 specs, and a free progress dashboard. GCSE, A-Level, BTEC and T-Level — no sign-up to browse." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/8ebe7093-896a-44a0-9f7f-b7ae6e38b3ac" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/8ebe7093-896a-44a0-9f7f-b7ae6e38b3ac" },
      { name: "google-site-verification", content: "zeTpvd10cGI_VjxpsDKE-FuFKrRtMVfkExPXBZOGwDE" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "preload", as: "style", href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap", fetchpriority: "high" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              name: "Revizo",
              url: "https://examrevizo.online",
              logo: "https://examrevizo.online/favicon.ico",
            },
            {
              "@type": "WebSite",
              name: "Revizo",
              url: "https://examrevizo.online",
              potentialAction: {
                "@type": "SearchAction",
                target: "https://examrevizo.online/past-papers?q={search_term_string}",
                "query-input": "required name=search_term_string",
              },
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('revizo-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var r=(t==='light'||t==='dark')?t:(d?'dark':'light');document.documentElement.classList.toggle('dark',r==='dark');document.documentElement.style.colorScheme=r;}catch(e){document.documentElement.classList.add('dark');}})();`,
          }}
        />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster position="top-center" theme={resolved} />;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { publishableKey } = Route.useLoaderData();

  return (
    <QueryClientProvider client={queryClient}>
      <ClerkAuthProvider publishableKey={publishableKey}>
        <ThemeProvider>
            <CursorGlow />
            <Outlet />
            <EduOwlBubble />
            <SupportWidget />
            <CookieBanner />
            <ThemedToaster />
          </ThemeProvider>
      </ClerkAuthProvider>
    </QueryClientProvider>
  );
}
