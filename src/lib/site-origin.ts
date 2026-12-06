/**
 * Resolve a trusted site origin for payment return links. A Referer origin is
 * used only when its host is one of Revizo's own domains; anything else falls
 * back to the configured site URL so callers cannot redirect payers elsewhere.
 */
const DEFAULT_ORIGIN = "https://examrevizo.online";

export function isTrustedSiteHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === "examrevizo.online" ||
    h === "www.examrevizo.online" ||
    h === "future-exams.lovable.app" ||
    h.endsWith(".lovable.app") ||
    h.endsWith(".lovableproject.com") ||
    h === "localhost" ||
    h === "127.0.0.1"
  );
}

export function trustedSiteOrigin(referer: string | null | undefined): string {
  if (referer) {
    try {
      const u = new URL(referer);
      if ((u.protocol === "https:" || u.hostname === "localhost") && isTrustedSiteHost(u.hostname)) {
        return u.origin;
      }
    } catch {
      /* fall through */
    }
  }
  return process.env.SITE_URL || process.env.VITE_SITE_URL || DEFAULT_ORIGIN;
}
