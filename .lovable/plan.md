# Revizo Pass + one central entitlement system

Scope: Practice Papers, Bundles, purchasing, permissions and downloads only. No brand or site-wide redesign.

## What already exists (reused, not rebuilt)

- `purchases` table + Stripe one-time checkout for individual papers (`checkout.functions.ts`), bundles (`bundles.functions.ts`) and guests (`guest-checkout.functions.ts`).
- `bundles` / `bundle_items` with `product_key` already mapping bundles to subject product keys — no duplicated PDFs.
- `getMyOwnedPapers` already resolves admin + bundle + individual ownership.
- Signed, server-verified downloads via `bundle-access.functions.ts` and `paper-jobs.functions.ts` (master PDFs in the `predicted-papers` bucket).
- Ultimate GCSE Bundle already replaces "Full Pack", with `price_pence` / `list_price_pence` / `sale_ends_at` stored in the DB.

So the gap is: **a subscription product, and one shared entitlement resolver that every page calls.**

## 1. Database (one migration)

- `subscriptions` — user id, Stripe customer/subscription ids, price id, status, `current_period_end`, `cancel_at_period_end`, `environment`. RLS: user reads own row; service role manages.
- `product_subjects` — view/table mapping bundle slug → subject product key, backed by the existing `bundle_items.product_key` so there is a single source of truth.
- Add `higher-tier-bundle` and `foundation-tier-bundle` rows, containing only subjects that genuinely have tiers (Maths, Combined Science, Biology, Chemistry, Physics). Non-tiered subjects are not labelled.
- Ultimate: confirm £59.99 list / £49.99 sale with a stored `sale_ends_at` 30 days out (countdown reads the stored timestamp, never resets on refresh).
- No purchase rows are altered, so existing customers keep exactly what they bought.

## 2. Stripe

- New product **Revizo Pass**, price `revizo_pass_monthly` = £4.99/month (recurring), quantity locked to 1.
- New `createPassCheckout` server fn (subscription mode) and `createPassPortalSession` (manage/cancel), both resolving the env server-side with the existing `resolveCheckoutEnv()`.
- Webhook (`api/public/payments/webhook.ts`) gains: `customer.subscription.created/updated/deleted`, `invoice.paid`, `invoice.payment_failed`. Cancelled subs keep access until `current_period_end`; permanent purchases are never touched by subscription events.

## 3. One entitlement resolver

New `src/lib/entitlements.server.ts` + a thin `entitlements.functions.ts` exposing `getMyEntitlements()`:

```text
admin  >  active Revizo Pass  >  Ultimate owner  >  bundle owner  >  individual owner  >  none
```

Returns, per subject product key: `hasAccess` and `source` (`admin` | `pass` | `ultimate` | `bundle` | `purchase`), plus pass status (`active` / `cancelling` / `expired` / `none`) and next billing date.

Every consumer is switched to it: `predicted.tsx`, `predicted.$productKey.tsx`, `bundles.tsx`, `bundles.$slug.tsx`, dashboard, `paper-jobs.functions.ts`, `bundle-access.functions.ts`. Download server fns re-check entitlement before signing a URL — no page keeps its own logic.

## 4. UI (existing design language)

- Practice Papers + subject pages: locked state shows cover, paper info, Sample Preview, and the buy options (subject / relevant bundle / Revizo Pass / Ultimate). Unlocked shows download + share.
- Bundles: no Sample Preview buttons; each bundle lists its subjects linking to the subject pages.
- New compact **Revizo Pass** section on `/predicted` and `/bundles` (not a new full storefront).
- Dashboard "My Library": Pass status card (active / cancelling / expired) with next billing date and Manage subscription, and subject tiles badged Owned / Revizo Pass / Bundle / Admin.
- Admins never see locked states or Stripe checkout anywhere.

## 5. Papers content pass

Practice Paper and Mark Scheme stay separate PDFs from one master file per subject. Fix numbering/marks/answer-alignment issues in the generation prompts and templates, keep print-friendly internals with subtle branding, and keep PE blocked server-side until its paper exists.

## 6. Verification

Typecheck, then Playwright runs for: signed-out preview, locked subject page, bundle page, dashboard library, and a Stripe sandbox Pass checkout + webhook-driven unlock. Download links are checked for correct PDF MIME/response on desktop and mobile viewports.

## Notes / assumptions

- Revizo Pass unlocks papers, mark schemes and revision extras but grants no permanent ownership, exactly as specified.
- PE remains "not available yet" until its paper is authored; it is still listed and included in Options/Ultimate at no extra cost.
