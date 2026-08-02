/**
 * Tiny cross-component bridge so any surface (e.g. the dashboard "Ask Atlas"
 * tile) can open the floating Atlas panel and pre-fill the composer without
 * navigating anywhere. The message is only pre-filled, never auto-sent.
 */
export const ATLAS_OPEN_EVENT = "atlas:open";

export type AtlasOpenDetail = {
  /** Text placed in the composer for the student to review/edit before sending. */
  prefill?: string;
  tab?: "ai" | "support";
};

export function openAtlas(detail: AtlasOpenDetail = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<AtlasOpenDetail>(ATLAS_OPEN_EVENT, { detail }));
}

/** Starter prompt tailored to a subject, with a safe generic fallback. */
export function atlasSubjectStarter(subject?: string | null, qualification?: string | null) {
  const s = subject?.trim();
  if (!s) return "Can you help me with a tricky topic?";
  const q = qualification?.trim();
  return `Can you help me with a tricky topic in ${q ? `${q} ` : ""}${s}?`;
}
