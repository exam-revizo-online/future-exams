import coreCover from "@/assets/bundles/gcse-core-bundle.png.asset.json";
import scienceCover from "@/assets/bundles/gcse-science-bundle.png.asset.json";
import humanitiesCover from "@/assets/bundles/gcse-humanities-bundle.png.asset.json";
import languagesCover from "@/assets/bundles/gcse-languages-bundle.png.asset.json";
import businessTechCover from "@/assets/bundles/gcse-business-tech-bundle.png.asset.json";
import optionsCover from "@/assets/bundles/gcse-options-bundle.png.asset.json";
import ultimateCover from "@/assets/bundles/gcse-ultimate-bundle.png.asset.json";

export const ULTIMATE_BUNDLE_SLUG = "gcse-ultimate-bundle";

const covers: Record<string, string> = {
  "gcse-core-bundle": coreCover.url,
  "gcse-science-bundle": scienceCover.url,
  "gcse-humanities-bundle": humanitiesCover.url,
  "gcse-languages-bundle": languagesCover.url,
  "gcse-business-tech-bundle": businessTechCover.url,
  "gcse-options-bundle": optionsCover.url,
  [ULTIMATE_BUNDLE_SLUG]: ultimateCover.url,
};

export function getBundleCover(slug: string): string | null {
  return covers[slug] ?? null;
}

export const ultimateBundleCover = ultimateCover.url;

/** Formats pence as a GBP price string, e.g. 4999 -> "£49.99". */
export function formatPence(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

/** Days remaining until an ISO date, floored at 0. Null when no date. */
export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.max(0, Math.ceil(ms / 86_400_000));
}
