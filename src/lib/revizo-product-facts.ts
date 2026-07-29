/**
 * Single source of truth for "how Revizo currently works" facts that Atlas
 * (both the tutoring side and the support side) must answer with.
 * Keep this in sync whenever product behaviour changes — Atlas does not read
 * the live pages.
 */
export const REVIZO_PRODUCT_FACTS = `# Current Revizo product facts (last updated 29 July 2026 — treat as ground truth over older assumptions)

## Dashboard (/dashboard)
- Rebuilt with a clear hierarchy. The hero card is the student's **estimated grade prediction**, with a short supporting line explaining what the estimate is based on (logged study, readiness sliders, papers completed).
- Brand-new students see a **first-time empty state**: a short guided 3-step setup that progressively reveals the rest of the dashboard as steps are completed, instead of showing empty widgets.
- Secondary cards (streak, upcoming exams, revision plan, purchases) are visually muted below the hero so the page reads top-down.
- Navigation has stronger active states, stats have plain-English microcopy, and the layout reflows properly on mobile.
- **Account deletion** is now easy to find in Settings. Deletion is a 30-day pending state; students can undo it at /reactivate before the 30 days is up.

## Guest checkout (practice papers)
- Signed-out students **can buy individual practice papers without an account**. Email at checkout is optional — if given, the download link is emailed; otherwise the paper is available on the /thank-you page straight after payment.
- Guests are capped at **3 guest purchases**; after that an account is required so purchases can be tracked.
- **Bundles still require an account** (they unlock many papers and need a place to live).
- Signed-in purchases always appear under "My Purchases" on /dashboard.

## Support contact
- Support currently goes to a **personal inbox: kadominique11@gmail.com**. This is intentional and temporary during early beta — Revizo is a small independent project, and a proper support address will replace it later. Say this honestly if asked; don't apologise excessively or pretend it's a big support desk.

## /tutors page
- Rebuilt as a visual directory. The YouTube section pulls **live data from the YouTube Data API** — real channel avatars, banners, subscriber and video counts — and embeds a representative video for Featured channels.
- New **"Popular on TikTok"** section lists independent UK revision creators with click-to-play TikTok embeds.
- Important caveat to repeat if asked: the **TikTok creators have NOT been independently vetted** the way the YouTube list was. Revizo hosts none of this content; it all plays through the creators' official embeds.`;
