import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { GUIDES, getGuide, type GuideSection } from "@/lib/guides-content";

export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => {
    const guide = getGuide(params.slug);
    if (!guide) throw notFound();
    return { guide };
  },
  head: ({ loaderData }) => {
    const g = loaderData?.guide;
    return {
      meta: [
        { title: g?.metaTitle ?? "Revision guides | Revizo" },
        { name: "description", content: g?.metaDescription ?? "Exam guides from Revizo." },
        { property: "og:title", content: g?.metaTitle ?? "Revision guides | Revizo" },
        { property: "og:description", content: g?.metaDescription ?? "Exam guides from Revizo." },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  errorComponent: () => <GuideMissing />,
  notFoundComponent: () => <GuideMissing />,
  component: GuidePage,
});

function GuideMissing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-32 pb-24 mx-auto max-w-2xl px-4 text-center space-y-4">
        <h1 className="text-2xl font-semibold">Guide not found</h1>
        <p className="text-sm text-muted-foreground">That guide has moved or no longer exists.</p>
        <Link to="/" className="text-sm text-primary hover:underline">Back to Revizo</Link>
      </main>
    </div>
  );
}

function GuidePage() {
  const { guide } = Route.useLoaderData();
  const others = GUIDES.filter((g) => g.slug !== guide.slug);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-28 pb-24 mx-auto max-w-3xl px-4 sm:px-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Revizo
        </Link>

        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-secondary/60 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <CalendarDays className="h-3 w-3" /> {guide.kicker}
        </span>

        <h1 className="mt-3 font-serif text-3xl sm:text-4xl tracking-tight">{guide.title}</h1>
        <p className="mt-3 text-base text-muted-foreground">{guide.intro}</p>

        <article className="mt-10 space-y-8">
          {guide.sections.map((s: GuideSection) => (
            <section key={s.heading} className="space-y-3">
              <h2 className="text-lg font-semibold">{s.heading}</h2>
              {s.paragraphs?.map((p: string) => (
                <p key={p} className="text-sm leading-relaxed text-muted-foreground">{p}</p>
              ))}
              {s.bullets && (
                <ul className="space-y-2">
                  {s.bullets.map((b: string) => (
                    <li key={b} className="flex gap-2 text-sm text-muted-foreground">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>

        <div className="mt-12 glass rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <h2 className="font-semibold">Turn the plan into practice</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Exam-style practice papers with mark schemes, plus honest progress tracking.
            </p>
          </div>
          <Link
            to="/predicted"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Browse practice papers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <nav className="mt-10" aria-label="More guides">
          <h2 className="text-sm font-semibold mb-3">More guides</h2>
          <ul className="grid sm:grid-cols-2 gap-3">
            {others.map((g) => (
              <li key={g.slug}>
                <Link
                  to="/guides/$slug"
                  params={{ slug: g.slug }}
                  className="block glass rounded-2xl p-4 hover:bg-secondary/40 transition-colors"
                >
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{g.kicker}</div>
                  <div className="text-sm font-medium mt-1">{g.title}</div>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
      <Footer />
    </div>
  );
}
