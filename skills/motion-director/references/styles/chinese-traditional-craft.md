# Chinese Traditional Craft Style Family

Authentic Chinese paper-cutting, xuan-paper ink wash, Dunhuang mineral pigments, and hinged shadow-puppet craft translated into deterministic, offline-cached HTML/Canvas2D/SVG motion. Load `#CN1`, `#CN2`, or `#CN3`.

## Index

- `#CN1` Layered Polar `destination-out` Paper-Cut & Window-Paper Fibers
- `#CN2` Xuan-Paper Ink Wash, Dry-Brush Stroke & Negative Space
- `#CN3` Dunhuang Mineral Pigments, Blue-White Porcelain & Shadow-Puppet Rigs

### CN1 · Layered Polar `destination-out` Paper-Cut & Window-Paper Fibers

Strict 3-color folk paper-cut craft (zero gold gradients, zero neon glows):

- **Locked 3-Color Palette**: Window paper `#F1E8D4`, primary vermilion paper `#C8102E`, deep crimson backing `#8F0B22`. Use NO fourth color.
- **Once-Cached Offscreen Paper Fibers**: At initialization (never inside per-frame `draw()`), draw `#F1E8D4` onto a cached `1920×1080` offscreen canvas plus `2000` seeded (`mulberry32`) hair-thin fibers (`8–34px`, half `#B9A98A`, half `#FFFAF0`, opacity `0.05–0.11`).
- **N-Fold Polar `destination-out` Cutout Layers**: Build `layerBase` (radius `452`, `#8F0B22` outer rim with 48 punched holes) and `layerTop` (radius `404`, `#C8102E`) on offscreen canvases centered at `(960, 540)` using `globalCompositeOperation = 'destination-out'` rotated `2*Math.PI / N` per ring (48 rim dots, 24 teardrops, 12 major petals, 12 rotated diamonds, 12 inner petals, center medallion with cut-out serif glyph).
- **Motion & Depth**: Composite `layerBase` then `layerTop` with crisp directional drop shadows (`shadowOffsetX: 6, shadowOffsetY: 10, shadowBlur: 12, shadowColor: 'rgba(60,12,18,0.28)'`); unfold symmetrically from folded halves (`scaleX: 0 -> 1`) or rotate nested rings counter-slowly from `t`.

### CN2 · Xuan-Paper Ink Wash, Dry-Brush Stroke & Negative Space

- **Surface & Composition**: Warm aged xuan paper `#F3EDE0` with `>= 45%` breathing negative space (留白); primary ink `#1A1918`, diluted wash layers `#4B4A47` / `#8C8982`, and one seal-red chop accent `#B82925` (small square seal stamp only).
- **Deterministic Ink Bleed**: Never use per-frame `Math.random()`. Pre-generate multi-lobe organic wash blobs using `mulberry32(seed)` radial harmonics `r(θ) = R * (1 + 0.14*sin(3θ+p1) + 0.08*cos(7θ+p2))` and expand radius monotonically with `ease.expoOut` while reducing alpha from `0.55 -> 0.22` at outer rings.
- **Dry-Brush Feibai (飞白)**: Render calligraphic strokes as 5–7 parallel offset micro-strands along a shared bezier centerline with staggered `stroke-dashoffset` gaps so strokes feel brisk and fibrous rather than flat digital ribbons.

### CN3 · Dunhuang Mineral Pigments, Blue-White Porcelain & Shadow-Puppet Rigs

- **Dunhuang Mineral Palette**: Warm plaster wall `#EADBC2`, azurite blue `#2A5C7A`, malachite green `#3D7A68`, cinnabar `#C44832`, ochre `#C99342`, ink line `#231C18` — matte mineral opacity, zero glossy plastic highlights.
- **Blue-White Porcelain (青花)**: Glazed porcelain white `#F6F8FA` with cobalt washes `#1C448E` / `#4A74B8` framed inside concentric geometric bands (key-fret 回纹 / lotus petal borders).
- **Shadow-Puppet Hinged Articulation (皮影)**: Split translucent colored parchment figures into explicit joint groups (`torso`, `upperArm`, `forearm`, `head`) with fixed brass-pin pivot origins (`transform-origin` at exact joint coordinates) backlit softly against a warm linen screen (`#F5E6C8`); animate joint angles cleanly with deterministic phase curves and subtle bamboo control-rod silhouettes.
