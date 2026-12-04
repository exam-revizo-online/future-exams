# Presentation conventions

- Keep the public membership catalogue separate from historical subscription keys; retired tiers must not start new checkouts, while existing paid access and management remain intact.

- Keep shared appearance in semantic CSS tokens and Button variants, so simpler presentation applies consistently without changing purchase or paper-generation logic.
- Centralize Results Day visibility in a UK-calendar helper and hide countdowns until client time is available, so desktop, mobile and dashboard displays share the same seasonal rule without hydration flashes.

# Paper data access

- Limit direct catalogue reads to app-provider products and keep release-table reads server-only, so public catalogue tools work without exposing unrestricted release records.