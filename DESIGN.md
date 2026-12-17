# DESIGN.md — Irish Removals Redesign

## Visual World & Reference Architecture
Adapted from the editorial-kinetic visual grammar of `red.org/endstartsnow` and calibrated to **Irish Removals Specialists LTD**'s emerald heritage and 30+ year local, national, UK & worldwide moving craft.

- **Palette Strategy (Committed Warm Stone + Irish Emerald + Obsidian Stage):**
  - Primary Canvas: `#F2EFED` (Warm Alabaster / Bone)
  - Secondary Surface: `#EAE4E0` (Warm Stone)
  - Elevated Card Surface: `#FFFFFF`
  - Dark Showcase & Hero Ground: `#141916` / `#090C0A`
  - Electric Campaign Emerald: `#009A54` (Display accents, stat units, hollow marquee stroke)
  - Vivid Feature Emerald: `#008046` (50/50 split editorial panel — WCAG AA ≥4.9:1 with white text)
  - Heritage Brand Emerald: `#006B3B` (Primary pill CTAs, Quick Quote card, Full-Bleed Footer — WCAG AA ≥5.9:1)
  - Primary Ink: `#1A1E1C`
- **Typography Hierarchy:**
  - Display Condensed Italic: `Barlow Condensed` (800/900 Italic, uppercase, `line-height: 0.86–0.88`, `-0.015em` tracking)
  - Editorial & UI Sans: `Archivo` (400/500/600/700)
  - Technical Metadata Mono: `Azeret Mono` (500/600/700, uppercase, `0.06em` tracking)
- **Motion & Micro-Interactions (`emil-design-eng`):**
  - Strong custom curves: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`, `--ease-nav: cubic-bezier(0.22, 1, 0.36, 1)`
  - Tactile button press feedback (`transform: scale(0.97)` on `:active`), tabular numerals (`font-variant-numeric: tabular-nums`), exact transition properties (never `transition: all`), and full `prefers-reduced-motion` support.
- **Photography Provenance:**
  - 9 bespoke documentary-editorial WebP photographs stored in `assets/` (`hero_corridor`, `hero_dublin_pack`, `hero_piano_move`, `split_uk_london`, `promo_packaging`, `service_office`, `service_storage`, `step_crew_home`, `cork_nationwide`).
