export const STALE_CLAIM_MS = 3 * 60_000;

export function isPaperClaimStale(claimedAt: string | null | undefined, now = Date.now()): boolean {
  if (!claimedAt) return true;
  const timestamp = Date.parse(claimedAt);
  return !Number.isFinite(timestamp) || now - timestamp > STALE_CLAIM_MS;
}

/** Recover historical credit failures once; new failures use an explicit remedy. */
export function canRecoverHistoricalFailure(error: string | null): boolean {
  return error === "Paper generation is temporarily unavailable. Our team has been notified.";
}

export function mustPausePaperPreparation(message: string): boolean {
  return message.startsWith("Paper preparation is paused:") || message.startsWith("Paper preparation stopped safely.");
}