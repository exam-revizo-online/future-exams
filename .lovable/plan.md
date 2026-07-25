## Practice Papers Overhaul — Plan

Large scope, so confirming the approach before I ship. All work stays in frontend + a thin server helper for ownership.

### 1. Ownership model (single source of truth)
New server fn `getMyOwnedPapers` in `src/lib/predicted-paper.functions.ts`:
- Returns `{ ownedProductKeys: string[], bundleOwned: boolean, purchases: [...], isAdmin: boolean }`.
- Admin (`hasAdminEntitlement`) → `isAdmin: true`, treated as owning every product key + bundle.
- Full Pack purchase → `bundleOwned: true`, all 8 GCSE keys unlocked.
- Individual paid purchases → matched to product keys.

Every card/product page reads from this. Buy buttons hide when owned.

### 2. `/predicted` redesign
- New premium hero: gradient background, mesh glow, animated headline, dual CTA (Shop / Get Full Pack), value bullets ("Full paper + separate mark scheme", "Instant download", "Exam-board style").
- Remove the loud "Back to School" banner (merged into hero).
- Toolbar: search input, subject multi-filter chips, exam-board filter, sort dropdown (Newest / A–Z / Subject / Price).
- Redesigned cards with variety (Popular / New / Updated / Included badges, question count, ownership state), hover lift, skeletons on first load.
- Owned card → "Owned" chip replaces price, Download button replaces Buy, Sample button stays.
- Bundle-included cards show "Included in Full Pack" chip when bundle owned.

### 3. New product page `/predicted/$productKey`
- Cover + description + Subject/Board/Pages meta.
- "What's included" list: Question Paper PDF, Mark Scheme PDF, page count.
- Owned → two download buttons (Question Paper, Mark Scheme).
- Not owned → Buy + "Or get all 8 in the Full Pack".
- Related Practice Papers row (3 other subjects).

### 4. Dashboard cleanup (`_authenticated/dashboard.tsx`)
- Remove Processing status from purchased bundles (always show as ready if paid).
- Remove Recommended section entirely.
- Remove empty-state / placeholder cards; rebalance grid.

### 5. Bundle cleanup
- Delete `COMING_SOON_BUNDLES` section from `/bundles`.
- Only Revizo GCSE Full Pack remains.

### 6. Admin
No separate flag needed — `getMyOwnedPapers` returns `isAdmin`. Download server fns (`getPredictedPaperDownloadUrl`, `getBundleItemDownloadUrl`) already accept admin via `hasAdminEntitlement`. Mark scheme download reuses the same flow with a `variant: "mark_scheme"` param on the product page.

### Technical notes
- No schema changes.
- New route `src/routes/predicted.$productKey.tsx`.
- Skeletons via existing `Skeleton` component.
- All colors via existing tokens; no hard-coded palette.

### Out of scope (flagging)
- Mark scheme PDFs currently generate via the same flow as the paper for bundles; individual predicted purchases currently produce a single PDF. Adding a truly separate mark scheme PDF for individual (non-bundle) purchases would need `pdf-ensure.server.ts` changes. **I'll wire the UI for "Download Mark Scheme" but for individual purchases it will call the same endpoint** unless you want me to split the generator too (say the word and I'll extend it).

Reply "go" and I'll execute end-to-end.
