/**
 * GCSE PE availability.
 *
 * The PE practice paper is still being written, so it must never be
 * downloadable and buyers of the bundles that list it need to be told up front.
 */
export const PE_UNAVAILABLE_MESSAGE = "The PE practice paper is not available yet.";

/** Wording used before purchase, matching the copy requested for checkout. */
export const PE_PRE_PURCHASE_NOTICE = "The PE practice paper isn't available yet.";

/** Bundles that advertise a PE paper. */
export const PE_BUNDLE_SLUGS = ["gcse-ultimate-bundle", "gcse-options-bundle"];

export function bundleIncludesPe(slug: string | null | undefined): boolean {
  return !!slug && PE_BUNDLE_SLUGS.includes(slug);
}

/**
 * True when a product key, paper label or item title refers to GCSE PE.
 * Matches "PE" as a whole word plus the spelled-out subject.
 */
export function isPePaper(value: string | null | undefined): boolean {
  if (!value) return false;
  return /(^|[^a-z])pe([^a-z]|$)/i.test(value) || /physical\s*education/i.test(value);
}
