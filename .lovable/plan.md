# Revizo Premium Platform Upgrade Plan

A large multi-part upgrade. I'll break it into 4 shippable phases so you can review as we go, rather than a single mega-change.

## Phase 1 — Hero, typing effect, cursor glow, qualifications tidy
- **Hero rewrite** (`src/components/revizo/Hero.tsx`): new headline "Revise smarter. Track exams. Unlock predicted papers.", updated subtitle, three CTAs (Start Free / Browse Past Papers / View Predicted Papers), keep dark glass style. Replace countdown-only side card with an **app mockup stack**: countdown + streak + predicted paper + progress % + EduOwl bubble + results day countdown, layered as tilted glass cards.
- **TypewriterHelper** (`src/components/revizo/TypewriterHelper.tsx`): Revizo-original typing line under the headline. Natural type → pause → backspace → next phrase, blinking cursor, fixed min-height so mobile doesn't jump. Uses `prefers-reduced-motion` to fall back to one static phrase.
- **CursorGlow** (`src/components/revizo/CursorGlow.tsx`): soft radial gradient follows the mouse via `requestAnimationFrame` + CSS variables (no re-renders). Blue/purple/cyan blend, stronger in dark mode, disabled on touch + reduced-motion. Mounted once in `__root.tsx`.
- **Qualifications tidy** (`src/components/revizo/Qualifications.tsx`): swap the sprawling grid for a compact, equal-height grid capped at `max-w-6xl` with horizontal-scroll fallback on mobile. Softer hover (border glow + 2px lift, no scale), smaller icons, aligned title/desc/arrow, new intro copy.

## Phase 2 — Feature showcase, social proof, leaderboard, FAQ
- **FeatureShowcase** (`src/components/revizo/FeatureShowcase.tsx`): alternating text+mockup rows for EduOwl, Exam Practice, Flashcards, Streaks & Ranks, Predicted Papers, Past Papers, Dashboard. Each row is a real-looking UI preview card (no external screenshots).
- **SocialProof** (`src/components/revizo/SocialProof.tsx`): "Built for UK students" — 4 short quote cards, no fake verified badges, worded as generic student-style comments.
- **WeeklyLeague** (`src/components/revizo/WeeklyLeague.tsx`): premium card showing Bronze→Obsidian ranks, XP bar, weekly position, streak, next rank target. Uses existing `STREAK_RANKS` where relevant, adds league tiers.
- **FAQ** (`src/components/revizo/FAQ.tsx`): shadcn Accordion with the 8 questions you listed, legally-safe answers.
- **Legal disclaimer**: append the independent-from-exam-boards line to `Footer.tsx` and to the PredictedPapers section.

## Phase 3 — Updates / Changelog page
- **Data file** (`src/lib/updates-data.ts`): central array of update entries (id, title, date, status, summary, items[], tags[]) with all 7 entries you provided (Foundation → Coming Next).
- **Route** (`src/routes/updates.tsx`): two-pane layout — left sidebar list of updates (highlighted selection), right pane full detail with feature cards + tags. Stacks vertically on mobile. Back button, "Revizo Updates" heading, subtitle. URL selection via search param `?id=...`.
- **Navigation**: add "Updates" link to `Footer.tsx` and to the authenticated settings/dashboard menu. Small "New" dot when latest update is within 14 days.

## Phase 4 — Homepage assembly & visual hierarchy pass
- Reorder `src/routes/index.tsx`: Hero → ExamBoardCarousel → Qualifications → FeatureShowcase → WeeklyLeague → PredictedPapers → PastPapers → SocialProof → FAQ → Footer.
- Tighten section paddings (`py-16 md:py-24`), consistent card radii/shadows, smaller icons, ensure mobile spacing.
- Update `index.tsx` meta title/description to match new headline.

## What I will NOT touch
- Existing features (past papers, predicted, flashcards, timetable, grade boundaries, bundles, dashboard, EduOwl, Support, themes, streaks system, checkout, emails).
- Supabase schema — no migrations needed.
- Auto-generated files (`routeTree.gen.ts` regenerates on its own, Supabase client files).

## Technical notes
- Cursor glow uses a single fixed `div` with `background: radial-gradient(...) at var(--x) var(--y)`, updated via `style.setProperty` in a `pointermove` listener throttled with rAF — no React re-renders, no perf hit.
- Typewriter uses a single `useEffect` + `setTimeout` chain, cleaned up on unmount, respects `matchMedia('(prefers-reduced-motion: reduce)')`.
- All new components pure presentational — no server functions, no new DB tables.
- New route `/updates` is public (no auth), so its loader stays free of `requireSupabaseAuth`.

Reply "go" to start Phase 1, or tell me which phases to drop / reorder.
