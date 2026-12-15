# Editorial Ink, Whiteboard & Physical Briefing Board Style Family

Warm archival paper, expressive black pen-and-ink storytelling, double-pass pen-tip whiteboard animation, and physical enamel briefing boards. Load `#EI1`, `#EI2`, or `#EI3`.

## Index

- `#EI1` Paper-and-Ink Editorial & Hand-Drawn World
- `#EI2` Double-Pass Marker Whiteboard, Pen-Tip Tracking & Chalkboard
- `#EI3` Physical Enamel Briefing Wall & Engineering Blueprint

### EI1 · Paper-and-Ink Editorial & Hand-Drawn World

- **Palette & paper**: Warm ivory fibrous canvas `#f4f1ea`, crisp near-black ink `#15161a`, restrained charcoal `#4a4e57` cross-hatching, and Signal Vermilion `#e84c1e` strictly for emphasis words, stamps, and focal arrows.
- **Craft**: Layer paper ground (cached once via `mulberry32`), ink contours, hatching shade, and callout highlights separately. Works brilliantly for parametric hand-drawn SVG character crowds, faceted stone monoliths, woodcut accents, or subtle ink-wash bleed fills.
- **Motion & audit**: Animate speed lines, dust puffs, and orbital tribe depth rings (`references/craft-3d-and-logos.md#L4`) deterministically from `t` with zero random jitter between seeks; confirm strong figure-ground separation even in grayscale.

### EI2 · Double-Pass Marker Whiteboard, Pen-Tip Tracking & Chalkboard

Executable stroke-order whiteboard craft (zero flat digital slides):

- **Surface & 2-Color Discipline**: Warm whiteboard `#FBFAF7` with 3–5 faint once-cached dry-erase smudge streaks (`width: 40–90px`, alpha `0.03–0.06`); black marker `#1B1B1B` plus **strictly one** accent color `#E5432B` (title underline, causal arrows, subtitle, marker cap). No third color.
- **Double-Pass Marker Stroke & Fixed Point Jitter**: Pre-perturb polyline vertices once by `±2.5px` using `mulberry32(pointIdx)` (never per-frame!). Render every stroke in two passes (`lineCap = lineJoin = 'round'`): Pass 1 `width: 10px, alpha: 0.93`; Pass 2 `width: 5.5px, alpha: 0.55, offset ±1.5px`.
- **Live Pen-Tip Tracking**: Compute exact active path tip `(tipX, tipY)` from current `progress ∈ [0, 1]` and position a `330px` angled (`55°`) marker graphic so its nib stays locked on the exact growing stroke tip, sliding cleanly offstage once drawing completes.
- **Reveal Causality**: Base frame -> primary diagram paths -> curved directional arrows (arrowhead aligned to tail tangent) -> concise labels ONLY after their arrow lands (`>= 1.0s` settled hold).

### EI3 · Physical Enamel Briefing Wall & Engineering Blueprint

- **Physical Briefing Wall**: One continuous sunlit enamel wall (subtle window falloff, faint erased-marker ghosts, bottom aluminum tray) — NO hard page cuts; the camera rides along connecting lines, projections, and leaders from fact to fact, then pulls back at the climax to show the whole wall.
- **3-Ink Semantic Rule**: Graphite `#1c1e22` for names & rules, blueprint blue `#1d5fa7` for measurements & flow, signal red `#d9381e` strictly for the final decision/verdict; rejected options fade to faint erased ghosts.
- **Real Evidence Only**: Pin real photographs/screenshots a few millimeters off the board with crisp directional shadows — never present a synthetic AI sticker as factual evidence.
- **Cyanotype Blueprint Mode**: Deep Prussian blue `#0f2a47` with `#e8f4ff` orthographic vectors and `#60a5fa` dimension hairlines; trace construction grid (`0–0.3s`) -> orthographic contours (`0.3–0.9s`) -> dimension ticks (`y = 876px`) anchored strictly to geometry during pan/zoom.
