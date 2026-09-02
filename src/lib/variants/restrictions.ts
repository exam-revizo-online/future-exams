/**
 * TEMPORARY practice-paper restrictions.
 *
 * Central feature flags used by BOTH the selector UI and the server-side
 * variant validation (checkout + downloads), so a temporarily disabled option
 * can never be reached through a direct URL or a tampered request.
 *
 * To restore everything: set `active: false`. Nothing else needs to change —
 * products, prices, bundles, PDFs, entitlements and purchase records are all
 * left untouched, so existing bundle owners regain access automatically.
 */
import type { BoardStyle, Tier } from "./catalogue";

export const PAPER_RESTRICTIONS = {
  /** Master switch. Flip to false to restore every board style, tier and paper. */
  active: false,
  /** Board styles buyers may select while restricted. */
  allowedBoards: ["AQA-style"] as BoardStyle[],
  /**
   * Tier selection is suspended: while restricted, tiered subjects are served
   * in a single untiered form and no tier is recorded against entitlements.
   */
  allowedTier: null as Tier | null,
  /** Only the "Paper 1" equivalent of each subject is available. */
  allowedPaperIds: ["paper-1", "biology-1", "reading"] as string[],
} as const;

/** Short label shown on greyed-out options. */
export const TEMPORARILY_UNAVAILABLE_LABEL = "Temporarily unavailable";

/** Notice shown on every bundle and practice-paper product. */
export const RESTRICTION_NOTICE =
  "Currently available in AQA style only. Other exam-board styles will return once they have been fixed.";

export function restrictionsActive(): boolean {
  return PAPER_RESTRICTIONS.active;
}

export function isBoardRestricted(board: BoardStyle | string): boolean {
  if (!PAPER_RESTRICTIONS.active) return false;
  return !(PAPER_RESTRICTIONS.allowedBoards as readonly string[]).includes(board);
}

/** True when the Foundation/Higher choice is temporarily suspended. */
export function tierSelectionSuspended(): boolean {
  return PAPER_RESTRICTIONS.active && PAPER_RESTRICTIONS.allowedTier === null;
}

export function isTierRestricted(tier: Tier | string): boolean {
  if (!PAPER_RESTRICTIONS.active) return false;
  return PAPER_RESTRICTIONS.allowedTier !== tier;
}

export function isPaperRestricted(paperId: string): boolean {
  if (!PAPER_RESTRICTIONS.active) return false;
  return !(PAPER_RESTRICTIONS.allowedPaperIds as readonly string[]).includes(paperId);
}
