import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, Youtube, Star, Play, Users, Video, Info, ExternalLink, Music2 } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { tutors, tiktokTutors } from "@/lib/exam-data";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getTutorChannels } from "@/lib/youtube.functions";
import { getTikTokPreviews } from "@/lib/tiktok.functions";


export const Route = createFileRoute("/tutors")({
  head: () => ({
    meta: [
      { title: "UK Study YouTube Tutors, Revizo" },
      { name: "description", content: "A curated hub of the best UK YouTube tutors for GCSE, A-Level and BTEC revision, with channel previews by subject and exam board." },
      { property: "og:title", content: "UK Study YouTube Tutors, Revizo" },
      { property: "og:description", content: "The best UK revision channels, organised by subject and qualification, with video previews." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://examrevizo.online/tutors" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/tutors" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "UK Study YouTube Tutors",
        url: "https://examrevizo.online/tutors",
        description: "Curated UK YouTube tutors for GCSE, A-Level and BTEC revision.",
      }),
    }],
  }),
  component: TutorsPage,
});

const CATEGORIES = ["All", "Maths", "Science", "Computer Science", "English", "Business / Economics", "Geography", "Multi-subject", "Study & Productivity"] as const;

function handleFromUrl(url: string) {
  const m = url.match(/@([A-Za-z0-9._-]+)/);
  return m ? m[1] : url;
}

function compact(n: number) {
  return new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

function Avatar({ src, name, size = "md" }: { src?: string | null; name: string; size?: "md" | "lg" }) {
  const dim = size === "lg" ? "h-16 w-16 text-lg" : "h-12 w-12 text-sm";
  if (src) {
    return (
      <img
        src={src}
        alt={`${name} YouTube channel profile picture`}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`${dim} rounded-full object-cover ring-1 ring-border/60 shrink-0`}
      />
    );
  }
  return (
    <div className={`${dim} rounded-full bg-brand-gradient/80 bg-secondary/70 flex items-center justify-center font-semibold text-foreground/80 ring-1 ring-border/60 shrink-0`}>
      {initials(name)}
    </div>
  );
}

function TrustStats({ subs, videos }: { subs?: number | null; videos?: number | null }) {
  if (!subs && !videos) return null;
  return (
    <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1">
      {subs ? <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{compact(subs)} subscribers</span> : null}
      {videos ? <span className="inline-flex items-center gap-1"><Video className="h-3 w-3" />{compact(videos)} videos</span> : null}
    </div>
  );
}

function TutorsPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");
  const [player, setPlayer] = useState<{ id: string; title: string } | null>(null);
  const [tikTokPlaying, setTikTokPlaying] = useState<string | null>(null);

  const handles = useMemo(() => tutors.map((t) => handleFromUrl(t.channelUrl)), []);
  const tikTokUrls = useMemo(() => tiktokTutors.map((t) => t.videoUrl).filter((u): u is string => !!u), []);

  const { data } = useQuery({
    queryKey: ["youtube-channels"],
    queryFn: () => getTutorChannels({ data: { handles } }),
    staleTime: 1000 * 60 * 30,
  });

  const { data: tikTokData } = useQuery({
    queryKey: ["tiktok-previews"],
    queryFn: () => getTikTokPreviews({ data: { urls: tikTokUrls } }),
    staleTime: 1000 * 60 * 60,
    enabled: tikTokUrls.length > 0,
  });

  const tikTokPreviews = tikTokData?.previews ?? {};

  const channels = data?.channels ?? {};
  const info = (url: string) => channels[handleFromUrl(url)];


  const filtered = useMemo(() => {
    return tutors.filter((t) =>
      (cat === "All" || t.category === cat) &&
      (q === "" || t.name.toLowerCase().includes(q.toLowerCase()) || t.description.toLowerCase().includes(q.toLowerCase()))
    );
  }, [q, cat]);

  const featured = useMemo(() => {
    const favs = tutors.filter((t) => t.favourite);
    const rest = tutors.filter((t) => !t.favourite);
    return [...favs, ...rest].slice(0, 3);
  }, []);

  return (
    <div className="min-h-dvh bg-background text-foreground relative overflow-hidden">
      <div aria-hidden className="aurora" />
      <Navbar />
      <main id="main-content" className="relative pt-28 pb-20 mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-destructive/15 text-destructive flex items-center justify-center"><Youtube className="h-6 w-6" /></div>
          <div className="min-w-0">
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">UK Study YouTube Tutors</h1>
            <p className="text-muted-foreground text-sm">Curated, official channels trusted by UK students.</p>
          </div>
        </div>

        {/* Disclaimer, prominent because we embed video */}
        <div className="mt-6 glass rounded-2xl p-4 border border-border/60 flex gap-3 items-start">
          <Info className="h-4 w-4 mt-0.5 text-primary shrink-0" />
          <p className="text-xs md:text-sm text-muted-foreground">
            <span className="text-foreground font-medium">Revizo does not host, own or claim any of this content.</span>{" "}
            Every channel below is an independent, public YouTube channel. Videos play through YouTube's own official
            embedded player, and all links go to the creators' official YouTube pages. Revizo is not affiliated with or
            endorsed by any of these creators.
          </p>
        </div>

        {/* Featured */}
        <div className="mt-8">
          <h2 className="font-semibold flex items-center gap-2 mb-3"><Star className="h-4 w-4 text-warning" /> Featured</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {featured.map((t) => {
              const c = info(t.channelUrl);
              return (
                <div key={t.name} className="glass rounded-2xl overflow-hidden relative flex flex-col">
                  <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-brand-gradient opacity-20 blur-2xl pointer-events-none" />
                  <div className="aspect-video bg-secondary/40 relative">
                    {c?.latestVideoId ? (
                      <iframe
                        className="h-full w-full"
                        src={`https://www.youtube-nocookie.com/embed/${c.latestVideoId}?rel=0`}
                        title={`${t.name} — video preview on YouTube`}
                        loading="lazy"
                        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <a
                        href={t.channelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-full w-full flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                        style={c?.banner ? { backgroundImage: `url(${c.banner}=w1060)`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
                      >
                        <span className="h-11 w-11 rounded-full bg-destructive/20 text-destructive flex items-center justify-center"><Play className="h-5 w-5" /></span>
                        <span className="text-xs">Watch on YouTube</span>
                      </a>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start gap-3">
                      <Avatar src={c?.avatar} name={t.name} />
                      <div className="min-w-0">
                        <div className="text-[11px] text-muted-foreground truncate">{t.category} · {t.level}</div>
                        <div className="font-semibold truncate">{t.name}</div>
                        {t.favourite && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-warning/15 text-warning">
                            <Star className="h-3 w-3" /> Students' favourite
                          </span>
                        )}
                        <TrustStats subs={c?.subscribers} videos={c?.videoCount} />
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mt-3 flex-1">{t.description}</p>
                    <Button asChild className="mt-4 w-full bg-brand-gradient border-0">
                      <a href={t.channelUrl} target="_blank" rel="noopener noreferrer">
                        Visit channel <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                      </a>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Search & filters */}
        <div className="mt-10 glass rounded-3xl p-4 md:p-5 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search channels (e.g. Maths Genie, Mr Bruff)"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-secondary/40 border border-border/60 text-sm outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`text-xs px-3 py-1.5 rounded-full transition-colors ${cat === c ? "bg-brand-gradient text-primary-foreground" : "glass hover:bg-secondary/70"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((t) => {
            const c = info(t.channelUrl);
            return (
              <div key={t.name} className="glass rounded-2xl p-3.5 sm:p-5 flex flex-col transition-transform hover:-translate-y-0.5">
                <div className="flex flex-col sm:flex-row items-start gap-2 sm:gap-3">
                  <div className="relative group shrink-0">
                    <Avatar src={c?.avatar} name={t.name} size="lg" />
                    {c?.latestVideoId && (
                      <button
                        onClick={() => setPlayer({ id: c.latestVideoId!, title: t.name })}
                        aria-label={`Play a preview video from ${t.name}`}
                        className="absolute inset-0 rounded-full bg-background/70 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        <Play className="h-5 w-5 text-foreground" />
                      </button>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] text-muted-foreground truncate">{t.category}</div>
                        <h3 className="font-semibold truncate">{t.name}</h3>
                        {t.favourite && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-warning/15 text-warning">
                            <Star className="h-3 w-3" /> Students' favourite
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground whitespace-nowrap">{t.level}</span>
                    </div>
                    <TrustStats subs={c?.subscribers} videos={c?.videoCount} />
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground mt-3 flex-1">{t.description}</p>
                <div className="mt-4 flex gap-2">
                  {c?.latestVideoId ? (
                    <Button size="sm" className="flex-1 bg-brand-gradient border-0" onClick={() => setPlayer({ id: c.latestVideoId!, title: t.name })}>
                      <Play className="h-3.5 w-3.5 mr-1.5" /> Preview
                    </Button>
                  ) : (
                    <Button asChild size="sm" className="flex-1 bg-brand-gradient border-0">
                      <a href={t.channelUrl} target="_blank" rel="noopener noreferrer">
                        <Youtube className="h-3.5 w-3.5 mr-1.5" /> Watch
                      </a>
                    </Button>
                  )}
                  <Button asChild size="sm" variant="outline" className="glass border-border/60">
                    <a href={t.channelUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${t.name} on YouTube`}>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                  {t.tiktokUrl && (
                    <Button asChild size="sm" variant="outline" className="glass border-border/60">
                      <a href={t.tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${t.name} on TikTok`}>
                        <Music2 className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="glass border-border/60">Save</Button>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="glass rounded-2xl p-8 mt-6 text-center text-sm text-muted-foreground">No channels match your search.</div>
        )}

        {/* TikTok tutors */}
        <section className="mt-16">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-secondary/60 text-foreground flex items-center justify-center"><Music2 className="h-5 w-5" /></div>
            <div className="min-w-0">
              <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">Popular on TikTok</h2>
              <p className="text-muted-foreground text-sm">Short-form UK revision creators worth a follow.</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 lg:grid-cols-3 gap-3">
            {tiktokTutors.map((t) => {
              const p = t.videoUrl ? tikTokPreviews[t.videoUrl] : undefined;
              const playing = t.videoUrl ? tikTokPlaying === t.videoUrl : false;
              return (
                <div key={t.handle} className="glass rounded-2xl overflow-hidden flex flex-col transition-transform hover:-translate-y-0.5">
                  {p?.videoId && (
                    /* TikTok's v2 embed renders the 9:16 player plus its native
                       like/comment/share rail underneath. Sizing the box to the
                       embed's own 325x750 ratio shows all of it with no internal
                       scrolling and no cropped controls. */
                    <div className="relative bg-secondary/40 aspect-[325/750] w-full max-w-[340px] mx-auto">
                      {playing ? (
                        <iframe
                          className="h-full w-full border-0"
                          src={`https://www.tiktok.com/embed/v2/${p.videoId}`}
                          title={`${t.name} — video preview on TikTok`}
                          allow="encrypted-media; picture-in-picture; fullscreen"
                          scrolling="no"
                          allowFullScreen
                        />
                      ) : (

                        <button
                          type="button"
                          onClick={() => setTikTokPlaying(t.videoUrl!)}
                          aria-label={`Play a preview video from ${t.name} on TikTok`}
                          className="group h-full w-full relative"
                        >
                          {p.thumbnail && (
                            <img
                              src={p.thumbnail}
                              alt={`Thumbnail of a TikTok video by ${t.name}`}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          )}
                          <span className="absolute inset-0 bg-background/40 group-hover:bg-background/25 transition-colors flex items-center justify-center">
                            <span className="h-12 w-12 rounded-full glass-strong flex items-center justify-center">
                              <Play className="h-5 w-5" />
                            </span>
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] text-muted-foreground truncate">{t.category}</div>
                        <h3 className="font-semibold truncate">{t.name}</h3>
                        <div className="text-xs text-muted-foreground truncate">{t.handle}</div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground whitespace-nowrap">{t.level}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-3 flex-1">{t.description}</p>
                    <Button asChild size="sm" className="mt-4 w-full bg-brand-gradient border-0">
                      <a href={t.profileUrl} target="_blank" rel="noopener noreferrer">
                        <Music2 className="h-3.5 w-3.5 mr-1.5" /> View on TikTok
                      </a>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 glass rounded-2xl p-4 border border-border/60 flex gap-3 items-start">
            <Info className="h-4 w-4 mt-0.5 text-primary shrink-0" />
            <p className="text-xs md:text-sm text-muted-foreground">
              TikTok accounts link to creators' official public profiles, and any video preview plays through TikTok's own
              embedded player. Revizo does not host any third-party content and has not vetted these creators the way the
              YouTube list above was checked — please use your judgment.
            </p>
          </div>

        </section>

        <p className="mt-10 text-xs text-muted-foreground max-w-3xl">
          All channels link to their official public YouTube pages. Revizo does not host any third-party video content —
          playback is served by YouTube.
        </p>
      </main>

      <Dialog open={!!player} onOpenChange={(o) => !o && setPlayer(null)}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5">
            <DialogTitle className="text-base">{player?.title}</DialogTitle>
          </DialogHeader>
          <div className="aspect-video w-full">
            {player && (
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${player.id}?rel=0&autoplay=1`}
                title={`${player.title} — video preview on YouTube`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
          <p className="px-5 pb-5 text-[11px] text-muted-foreground">
            Video hosted and served by YouTube. Revizo does not host or own this content.
          </p>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
