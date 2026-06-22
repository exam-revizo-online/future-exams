// Lightweight analytics shim. Routes events to window.dataLayer (GTM),
// window.analytics (Segment), or window.plausible if present. No-ops otherwise.
// Safe to call from SSR — guards on typeof window.
export type AnalyticsProps = Record<string, string | number | boolean | null | undefined>;

export function track(event: string, props: AnalyticsProps = {}) {
  if (typeof window === "undefined") return;
  try {
    const w = window as typeof window & {
      dataLayer?: Array<Record<string, unknown>>;
      analytics?: { track?: (e: string, p?: AnalyticsProps) => void };
      plausible?: (e: string, opts?: { props?: AnalyticsProps }) => void;
    };
    w.dataLayer?.push({ event, ...props });
    w.analytics?.track?.(event, props);
    w.plausible?.(event, { props });
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug("[analytics]", event, props);
    }
  } catch {
    /* swallow */
  }
}
