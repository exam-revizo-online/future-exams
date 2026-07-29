// Server-only YouTube Data API helpers. Degrades gracefully when no key is set.

export interface YouTubeChannelInfo {
  handle: string;
  channelId: string | null;
  title: string | null;
  avatar: string | null;
  banner: string | null;
  subscribers: number | null;
  videoCount: number | null;
  latestVideoId: string | null;
  latestVideoTitle: string | null;
}

type CacheEntry = { at: number; data: Record<string, YouTubeChannelInfo> };
const TTL = 1000 * 60 * 60 * 6; // 6h
let cache: CacheEntry | null = null;

export function handleFromUrl(url: string): string {
  const m = url.match(/@([A-Za-z0-9._-]+)/);
  return m ? m[1] : url;
}

function empty(handle: string): YouTubeChannelInfo {
  return {
    handle,
    channelId: null,
    title: null,
    avatar: null,
    banner: null,
    subscribers: null,
    videoCount: null,
    latestVideoId: null,
    latestVideoTitle: null,
  };
}

async function fetchChannel(handle: string, key: string): Promise<YouTubeChannelInfo> {
  try {
    const url =
      `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails,brandingSettings` +
      `&forHandle=%40${encodeURIComponent(handle)}&key=${key}`;
    const res = await fetch(url);
    if (!res.ok) return empty(handle);
    const json: any = await res.json();
    const item = json?.items?.[0];
    if (!item) return empty(handle);

    const thumbs = item.snippet?.thumbnails ?? {};
    const info: YouTubeChannelInfo = {
      handle,
      channelId: item.id ?? null,
      title: item.snippet?.title ?? null,
      avatar: thumbs.high?.url ?? thumbs.medium?.url ?? thumbs.default?.url ?? null,
      banner: item.brandingSettings?.image?.bannerExternalUrl ?? null,
      subscribers: item.statistics?.subscriberCount ? Number(item.statistics.subscriberCount) : null,
      videoCount: item.statistics?.videoCount ? Number(item.statistics.videoCount) : null,
      latestVideoId: null,
      latestVideoTitle: null,
    };

    const uploads = item.contentDetails?.relatedPlaylists?.uploads;
    if (uploads) {
      const pRes = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=1&playlistId=${uploads}&key=${key}`,
      );
      if (pRes.ok) {
        const pJson: any = await pRes.json();
        const v = pJson?.items?.[0]?.snippet;
        if (v?.resourceId?.videoId) {
          info.latestVideoId = v.resourceId.videoId;
          info.latestVideoTitle = v.title ?? null;
        }
      }
    }
    return info;
  } catch {
    return empty(handle);
  }
}

export async function getChannels(handles: string[]): Promise<{
  hasKey: boolean;
  channels: Record<string, YouTubeChannelInfo>;
}> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    return {
      hasKey: false,
      channels: Object.fromEntries(handles.map((h) => [h, empty(h)])),
    };
  }

  if (cache && Date.now() - cache.at < TTL && handles.every((h) => h in cache!.data)) {
    return { hasKey: true, channels: cache.data };
  }

  const results = await Promise.all(handles.map((h) => fetchChannel(h, key)));
  const data = Object.fromEntries(results.map((r) => [r.handle, r]));
  cache = { at: Date.now(), data };
  return { hasKey: true, channels: data };
}
