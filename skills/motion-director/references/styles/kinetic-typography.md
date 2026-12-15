# Kinetic Typography & Editorial Magazine Layout Style Family

Authoritative Swiss grids, curated editorial magazine cover palettes, semantic rhythm cuts, split-flap counters, and multi-aspect legibility floors. Load `#KT1`, `#KT2`, or `#KT3`.

## Index

- `#KT1` Swiss Grid & Curated Editorial Magazine Layout Palettes
- `#KT2` Semantic Flash Cuts & Split-Flap Counters
- `#KT3` 1080p & 390px Mobile Typography Floors

### KT1 · Swiss Grid & Curated Editorial Magazine Layout Palettes

- **Structure first**: Lock a strict baseline grid, outer margin rule (`strokeRect(64, 64, 1792, 952)` with header/footer hairlines `y = 148`, `y = 932`), and typographic scale before animating. Pick ONE primary motion variable per beat (clip-path mask reveal, tracking tighten, color/weight emphasis, or baseline slide) — never combine bounce + spin + glow + blur at once.
- **Curated 2–3 Color Editorial Presets (Zero Extra Colors)**:
  - **Biennale Yellow (Art Exhibition Serif)**: Cached paper grain `#F2E9D2` (5000 seeded 1–3px flecks), solar disc + radial glow `#F6C23E`, deep indigo ink & `1.7px` rules `#1D2A68`, paired with oversized two-line serif display (`214px`, italic line 2, tracking `-4px`) and uppercase micro-header (`26px`, tracking `6px`).
  - **Swiss Broadside (High-Contrast Newsprint)**: Warm newsprint `#F5F2EB`, dense black `#141414`, single vermilion accent `#E84C1E`, bold sans headlines (`80–120px`) separated by `2px` architectural column rules.
  - **Noir Monograph (Dark Editorial)**: Deep matte charcoal `#121316`, pure ivory `#F5F4F0`, single brass/emerald accent (`#D4A843` or `#149A58`), generous `>= 45%` negative space.
- **CJK Phrase Grouping**: Group Chinese copy by semantic phrases (never orphan a single character or punctuation onto a new line); complete phrases must read effortlessly within `0.4s`.

### KT2 · Semantic Flash Cuts & Split-Flap Counters

- **Text flash cuts (high-energy hooks & recaps)**: Cut hard on vocal stress beats (minimum `0.35–0.50s` per punch word so eyes actually read it; never trigger epileptic strobe flashes — avoid > 2 rapid bright/dark inversions per second).
- **Split-flap / Live countdown counters**: Use `font-variant-numeric: tabular-nums` inside physical ceramic or obsidian mechanical flip tiles; cross-over at the horizontal hinge edge and hold the settled final figure (`9.2s`, `23×`, `$70+`) for `>= 1.2s`.
- **Clean separation from real subtitles**: Pure kinetic headline cards are motion objects; NEVER duplicate the real bottom subtitle track inside a motion headline.

### KT3 · 1080p & 390px Mobile Typography Floors

Benchmarked on `1920×1080` canvas and verified against Cutroom's `390px` mobile width check:

| Tier                       | Recommended (1080p) | Hard Floor | Rules                                                                               |
| -------------------------- | ------------------- | ---------- | ----------------------------------------------------------------------------------- |
| Hero Headline / Thesis     | `64–96px`           | `48px`     | Bold, tracking `-0.02em`, max 12–14 CJK chars per line                              |
| Subheading / Node Title    | `34–44px`           | `30px`     | Instant scan on 390px phone preview                                                 |
| Labels / Badges / Captions | `28–32px`           | `28px`     | `< 24px` triggers readability warning; replace dense footnotes with visual cues     |
| Top-Right Brand Watermark  | `64–76px` height    | —          | Inset `30–44px` from top/right; shift adjacent `.corner-meta` left (`right: 294px`) |
