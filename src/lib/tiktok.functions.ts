import { createServerFn } from "@tanstack/react-start";

export type TikTokOEmbed = {
  url: string;
  videoId: string | null;
  thumbnail: string | null;
  title: string | null;
  authorName: string | null;
};

const CACHE_MS = 1000 * 60 * 60 * 6;
const cache = new Map<string, { at: number; value: TikTokOEmbed }>();

function videoIdFromUrl(url: string) {
  const m = url.match(/\/video\/(\d{8,25})/);
  return m ? m[1] : null;
}

function isTikTokVideoUrl(url: string) {
  try {
    const u = new URL(url);
    return u.hostname.endsWith("tiktok.com") && /\/video\/\d{8,25}/.test(u.pathname);
  } catch {
    return false;
  }
}

export const getTikTokPreviews = createServerFn({ method: "GET" })
  .inputValidator((data: { urls: string[] }) => ({
    urls: (data?.urls ?? []).filter(isTikTokVideoUrl).slice(0, 12),
  }))
  .handler(async ({ data }) => {
    const previews: Record<string, TikTokOEmbed> = {};

    await Promise.all(
      data.urls.map(async (url) => {
        const hit = cache.get(url);
        if (hit && Date.now() - hit.at < CACHE_MS) {
          previews[url] = hit.value;
          return;
        }
        const fallback: TikTokOEmbed = {
          url,
          videoId: videoIdFromUrl(url),
          thumbnail: null,
          title: null,
          authorName: null,
        };
        try {
          const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
          if (!res.ok) {
            console.error(`TikTok oEmbed failed [${res.status}] for ${url}: ${await res.text()}`);
            previews[url] = fallback;
            return;
          }
          const json = (await res.json()) as Record<string, unknown>;
          const value: TikTokOEmbed = {
            url,
            videoId: videoIdFromUrl(url),
            thumbnail: typeof json.thumbnail_url === "string" ? json.thumbnail_url : null,
            title: typeof json.title === "string" ? json.title : null,
            authorName: typeof json.author_name === "string" ? json.author_name : null,
          };
          cache.set(url, { at: Date.now(), value });
          previews[url] = value;
        } catch (err) {
          console.error(`TikTok oEmbed error for ${url}:`, err);
          previews[url] = fallback;
        }
      })
    );

    return { previews };
  });
