/**
 * Atlas guest AI message limit.
 *
 * Guests can send up to ATLAS_GUEST_AI_LIMIT messages to the AI tab per
 * browser before being prompted to sign in. Support tab is unlimited.
 */

export const ATLAS_GUEST_AI_LIMIT = 5;
const KEY = "atlas.guest.aiCount";

export function getGuestAiCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function incrementGuestAiCount(): number {
  const next = getGuestAiCount() + 1;
  try {
    window.localStorage.setItem(KEY, String(next));
  } catch {
    // ignore
  }
  return next;
}

export function guestRemaining(): number {
  return Math.max(0, ATLAS_GUEST_AI_LIMIT - getGuestAiCount());
}
