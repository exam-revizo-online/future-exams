# Revizo Practice Paper Variants, Bundles, Entitlements & Email Upgrade

This is a large change. It reuses what already works: the `paper_jobs` multi-stage
generator (which already accepts `examBoardStyle` + `tier`), the central
entitlement resolver, the Stripe checkout with server-validated metadata, and the
queued email system. Nothing existing is deleted.

## What exists today (verified)

- One Stripe product per subject, but the product key hardcodes a board
  (`predicted_gcse_maths_aqa`). No tier or paper choice.
- `resolveEntitlements` already implements Admin > Pass > Ultimate > Bundle >
  Purchase, keyed on `product_key` only.
- Paper generation (`specFromLabel` -> `ai-paper.server`) already takes subject,
  board style, tier and marks, and caches output per `library_key`.
- Purchase confirmation email exists but only shows a paper label.

## Phase 1 — Variant catalogue (config, no UI yet)

New config module `src/lib/variants/catalogue.ts`:

- `subject -> { boards[], tiers[], papers[], comingSoon }`, one entry per GCSE
  subject already in `gcseStorefront`. Board styles are labelled
  "AQA-style", "Pearson Edexcel-style", "OCR-style", "WJEC/Eduqas-style".
- Only genuinely tiered subjects (Maths, the sciences, Combined Science, French,
  Spanish) expose Foundation/Higher; the rest hide the tier selector.
- `variantId(subject, board, tier, paper)` — the canonical id stored on
  purchases and used for download mapping.
- `resolveVariant()` returns `available | coming_soon | invalid`; invalid and
  coming-soon combinations can never reach checkout.

Existing board-suffixed product keys stay as the *product* key (one product per
subject); the board/tier lives in the variant, not the product.

## Phase 2 — Database

One migration:

- `paper_variants` — subject, product_key, board_style, tier, paper_label,
  academic_year, active, library_key. Public read of active rows only.
- `entitlement_variants` — purchase_id, user_id, product_key, variant_id,
  board_style, tier, paper_label, source, created_at. This is the exact
  "what did they buy" record for individual, bundle and Ultimate purchases.
- `bundle_configurations` — purchase_id + per-subject board/tier JSON.
- `question_bank` — question metadata (subject, topic, board_style, tier, paper,
  assessment_objective, question_type, marks, command_word, difficulty,
  diagram_required, content hash) so variants can be de-duplicated and validated.
- Grants + RLS on every new table; owner-scoped reads, service-role writes.

Existing `purchases` rows are untouched.

## Phase 3 — Variant configurator UI

- `VariantConfigurator` component used on `predicted.$productKey`: board style
  cards, tier cards (hidden when not applicable), paper selector where
  applicable, then a "YOUR SELECTION" summary with the includes list,
  `VIEW SAMPLE` and `BUY PRACTICE PAPER`.
- Selection changes update summary, availability, sample and checkout metadata
  with no reload. Unavailable combinations render disabled with "Coming soon".
- Sample preview is generated for the exact selection (reuses the existing
  sample viewer). Bundles get no sample preview.
- Mobile: stacked selectable cards, no horizontal overflow.
- Independence disclaimer line under the selector; existing Revizo cover art and
  branding unchanged.

## Phase 4 — Bundles & Ultimate

- One product per bundle. `BundleConfigurator` lists each included subject with
  its own board/tier selectors, plus "apply board style to all compatible
  subjects" and "use Higher/Foundation where available" shortcuts that skip
  subjects where the option does not exist.
- Review panel lists every subject line before purchase; config is sent as
  checkout metadata and re-validated server-side.
- Ultimate uses the same configurator. Future subjects added later appear locked
  to a one-time "choose your version" step for existing Ultimate owners.
- After purchase: Download All returns only the selected variants, plus
  per-subject downloads.

## Phase 5 — Checkout, entitlements and downloads

- Checkout takes `{ productKey, variant }` (or bundle config), re-derives and
  re-validates the variant server-side, and refuses coming-soon/invalid
  combinations. Frontend values are never trusted.
- Stripe catalogue is unchanged — variant data travels in session metadata.
- Webhook/confirmation path writes `entitlement_variants` rows alongside the
  existing purchase unlock, keyed for idempotency on the Stripe session.
- `assertPaperEntitlement` gains a variant argument: entitlement is checked, then
  the requested board/tier/paper must match a stored variant row (or, for Pass
  and admin, any supported variant). Wrong-tier and wrong-board requests are
  rejected before a signed URL is issued.
- Practice Paper and Mark Scheme remain separate PDFs, generated per variant
  library key, so a mark scheme can never come from another variant.
- Revizo Pass holders can switch board/tier freely before opening a paper;
  permanent owners keep the exact version they bought. Pass expiry leaves
  permanent purchases intact.
- Admin never reaches Stripe Checkout and can open every variant.

## Phase 6 — Board-specific question generation

- `src/lib/variants/blueprint.ts` builds an assessment blueprint per
  (subject, board style, tier, paper): topics, assessment objectives, question
  types, command-word patterns, mark distribution, scaffolding level, diagram
  needs, difficulty progression, extended-response shape.
- Blueprints differ per board and per tier — different question counts, staging,
  scaffolding, data/diagram usage and context, not relabelled prompts. Subject
  families (maths, sciences, English lang/lit, humanities, languages, CS,
  business, PE) each get their own blueprint rules.
- The generator receives the blueprint plus an explicit originality instruction:
  original Revizo questions only, no copying or close paraphrase of official
  questions, mark schemes, extracts or diagrams; original diagrams described in
  the paper spec.
- A validation step before publishing checks total marks, numbering, tier
  demand, mark-scheme/question alignment, and question-hash overlap against the
  question bank and against sibling board variants. Failing variants are not
  published.

## Phase 7 — Email event system

`src/lib/email/events.server.ts` — one central dispatcher with an event union:
`ACCOUNT_CREATED`, `PRACTICE_PAPER_PURCHASED`, `BUNDLE_PURCHASED`,
`ULTIMATE_PURCHASED`, `REVIZO_PASS_STARTED | RENEWED | PAYMENT_FAILED |
CANCELLED | EXPIRED | REACTIVATED`, `REFUND_COMPLETED`, `VARIANT_SELECTED`,
`SUPPORT_STATUS_CHANGED`, `EXAM_APPROACHING`, `WEEKLY_SUMMARY_READY`.

- Every send goes through the dispatcher with an idempotency key derived from the
  triggering event id, so a Stripe webhook retry cannot send a duplicate.
- New premium templates (dark navy, blue→purple gradient, "Learn. Practice.
  Succeed.", email-safe HTML only) for: exact-variant purchase confirmation,
  bundle configuration, Ultimate welcome, the six Pass lifecycle emails, refund
  states, variant selection, support status. Purchase emails print the exact
  board style, tier, paper, access type and included resources.
- Preferences split essential/transactional from optional study/marketing;
  optional ones respect the existing `email_preferences` flags.
- Delivery status: surface queued/sending/sent/delivered/deferred/bounced/
  suppressed/failed with the recorded reason, keeping the admin "Suppressed"
  state visible. Permanent failures are not retried.

## Phase 8 — Migration for existing customers

- Owners with no stored variant see a one-time "Choose your Practice Paper
  version" step in My Library, free of charge; the choice writes an
  `entitlement_variants` row and sends `VARIANT_SELECTED`.
- No board/tier is ever auto-assigned. Existing bundle, Ultimate and subject
  access is preserved exactly.

## Phase 9 — Verification

Browser-driven passes through: Maths AQA-style Foundation → Higher sample swap,
checkout metadata, entitlement creation, My Library variant display, correct
paper + matching mark scheme download, wrong-tier rejection, non-tiered subject
hiding the tier selector, coming-soon blocked at checkout, Science Bundle with
mixed boards, Download All contents, Pass switching, admin free access, and
mobile/desktop download behaviour. Emails inspected in the preview renderer.

## Suggested sequencing

Phases 1–2 first (config + migration), then 3–5 (UI, checkout, downloads),
then 6 (generation), 7 (emails), 8 (migration of existing owners), 9 (tests).
I'll work through them in order and report after each so you can steer.
