## Goal
Two features:
1. **Theme system** — Light / Dark / System with proper Revizo styling in both modes.
2. **Daily Streak upgrade** — up to 365 days, with rank system and progress bar.

---

## 1. Theme System

### Tokens (`src/styles.css`)
- Keep existing dark palette under `:root` (current dark Revizo look).
- Move dark values under `.dark` selector. Add new `:root` (light) values:
  - `--background`: soft off-white pale-blue (`oklch(0.985 0.005 250)`)
  - `--foreground`: deep navy (`oklch(0.18 0.03 260)`)
  - `--card`: `oklch(1 0 0 / 0.7)` (light glass)
  - `--card-border`: `oklch(0.85 0.02 260 / 0.6)`
  - `--muted`, `--muted-foreground`, `--primary` (keep purple/blue), `--primary-glow`, `--input`, `--support-bg`, `--glass-bg`
- Add smooth transition: `* { transition: background-color 250ms ease, border-color 250ms ease, color 250ms ease; }` scoped to `html.theme-transitioning` or always on `body`.
- Update `.glass` utility to use `var(--glass-bg)` and `var(--card-border)` so it works in both modes.

### Provider (`src/components/theme/ThemeProvider.tsx` — new)
- Context with `theme: 'light' | 'dark' | 'system'` and `resolvedTheme`.
- Reads from localStorage key `revizo-theme` (default `system`).
- Listens to `matchMedia('(prefers-color-scheme: dark)')` when `system`.
- Applies `class="dark"` on `<html>`.
- If user signed in: syncs with `profiles.theme_preference` via a `setTheme` server fn. Local always wins on load until profile loads, then reconciles.

### Setting UI
- Add Theme selector (3 cards: Light / Dark / Device) in `src/routes/_authenticated/settings.tsx`.
- Also expose a small toggle in `Navbar`.

### Wire up
- Wrap app in `__root.tsx` with `<ThemeProvider>` (client-only init via script to avoid flash — small inline script in `<head>` setting class before hydration).

### DB
- Migration: add `profiles.theme_preference text` column (`light`|`dark`|`system`, default `system`). Server fn `updateThemePreference` (requires auth) to persist.

---

## 2. Daily Streak with Ranks

### Data
- Migration: add to `profiles` (or new table `user_streaks`):
  - `current_streak int default 0`
  - `longest_streak int default 0`
  - `last_activity_date date`
- Server fn `recordRevisionActivity({ kind })` — increments streak if `last_activity_date = today - 1`, resets if older, no-op if same day. Updates `longest_streak`. Allowed kinds: `flashcards`, `quiz`, `past_paper_view`, `past_paper_download`, `predicted_paper`, `task_revised`.
- Server fn `getStreak()` — returns `{ current, longest, lastDate, rank, nextRank, progress }`.
- Hook call points: flashcards open, past-papers download/preview, predicted paper start, etc. (lightweight `useServerFn` on mount of those pages).

### Ranks (`src/lib/streak-ranks.ts` — new)
Array of `{ days, name }` exactly matching the user's spec (1, 3, 7, 14, 30, 50, 75, 100, 150, 200, 250, 300, 365). Helpers `getRank(days)`, `getNextRank(days)`.

### UI (`src/components/revizo/StreakMissions.tsx` — overhaul existing)
- Card showing:
  - Current streak number (large)
  - Longest streak (small)
  - Rank badge (gradient pill, premium)
  - Next rank line + progress bar (current-prev / next-prev)
  - Celebration confetti / pulse on milestone days (7, 30, 100, 365) — simple CSS animation, no new deps.
- Works in both themes via tokens.

### Reminder emails
- Existing `streak-reminder.tsx` template — update copy to mention current streak + next rank. The existing scheduled job already handles sending; just enrich payload.

---

## Technical notes
- No new deps. Pure CSS transitions + matchMedia.
- All colors via tokens; never hardcode `text-white` / `bg-black`.
- Single migration for both `theme_preference` and streak columns.
- Update `EmailPreferences` page only if needed (no change to preferences).

---

## Files
**New:** `src/components/theme/ThemeProvider.tsx`, `src/components/theme/ThemeToggle.tsx`, `src/lib/streak-ranks.ts`, `src/lib/streak.functions.ts`, `src/lib/theme.functions.ts`
**Edit:** `src/styles.css`, `src/routes/__root.tsx`, `src/routes/_authenticated/settings.tsx`, `src/components/revizo/Navbar.tsx`, `src/components/revizo/StreakMissions.tsx`, `src/lib/email-templates/streak-reminder.tsx`
**Migration:** add `profiles.theme_preference`, `profiles.current_streak`, `profiles.longest_streak`, `profiles.last_activity_date`
