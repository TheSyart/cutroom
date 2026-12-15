# 3D Modeling & Authentic Official Logo Craft

Battle-tested 3D extrusion, offline `data:` logo pipeline, engine boundaries, and depth-ring anti-clipping math. Load `#L1`–`#L4` on demand.

## Index

- `#L1` Official Logo Acquisition & Offline `data:` CSP Pipeline
- `#L2` 20-Layer CSS `translateZ` Sculpted SVG Logo (`sculptLogo3D`)
- `#L3` CSS `preserve-3d` vs Native `scene3d` vs Banned Canvas2D
- `#L4` 2.5D Depth-Ring Crowd Anti-Clipping Formula

### L1 · Official Logo Acquisition & Offline `data:` CSP Pipeline

Cutroom's paint sandbox (`motion-paint-surface.ts`) enforces strict CSP **`img-src data:`**. Any external `https://...`, `file://`, or `/logos/foo.png` URL renders blank.

1. **Vector first (SVG `<path>`)**: For geometric brand marks (Cutroom, Claude, OpenAI/GPT, Gemini, Codex, GitHub, Meta, Figma), store exact official SVG `<path>` strings in a `LOGO_PATHS` map so they render natively as 3D extrusions with zero "white-box sticker" look.
2. **Raster icons (PNG/WebP)**: Source from local official app icons, repository assets, or `video_import_assets`, then inline into `LOGO_DATA` as offline `data:image/png;base64,...` (or bind via `video_motion_begin.assets` + `cm.asset(key)`).
3. **2× Retina pre-scaling (mandatory)**: If a `1024×341` watermark displays at `76px` tall in 1080p, pre-scale to **2× rendered pixels (`456×152`)** before base64-inlining. This keeps edges razor-sharp while shrinking payload from ~300 KB to ~60 KB so frame rendering never times out.

### L2 · 20-Layer CSS `translateZ` Sculpted SVG Logo (`sculptLogo3D`)

Zero-clipping extruded 3D SVG sculpture verified on full production builds:

```js
function sculptLogo3D(id, size, opts = {}) {
  const {
    rotY = -22,
    rotX = 12,
    depth = 20,
    step = 1.2,
    frontGrad = ['#f6f7f9', '#cfd5df'],
    sideColor = '#4a505c',
    rimColor = 'rgba(255,255,255,0.65)',
  } = opts
  const spec = LOGO_PATHS[id]
  const slices = []
  for (let i = depth; i >= 1; i--) {
    const shade = (0.42 + (1 - i / depth) * 0.46).toFixed(2)
    slices.push(
      `<svg viewBox="${spec.vb}" style="position:absolute;inset:0;width:100%;height:100%;transform:translateZ(${(-i * step).toFixed(1)}px);filter:brightness(${shade});">` +
        `<path d="${spec.d}" fill="${sideColor}" />` +
        `</svg>`,
    )
  }
  const gid = `g_${id}_${Math.round(Math.abs(rotY))}`
  const front =
    `<svg viewBox="${spec.vb}" style="position:absolute;inset:0;width:100%;height:100%;transform:translateZ(0px);">` +
    `<defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%">` +
    `<stop offset="0%" stop-color="${frontGrad[0]}"/><stop offset="100%" stop-color="${frontGrad[1]}"/>` +
    `</linearGradient></defs>` +
    `<path d="${spec.d}" fill="url(#${gid})" stroke="${rimColor}" stroke-width="1.2"/>` +
    `</svg>`
  return (
    `<div style="position:relative;width:${size}px;height:${size}px;perspective:900px;">` +
    `<div style="position:relative;width:100%;height:100%;transform-style:preserve-3d;transform:rotateX(${rotX}deg) rotateY(${rotY}deg);">` +
    slices.join('') +
    front +
    `</div>` +
    `<div style="position:absolute;left:12%;right:12%;bottom:-14px;height:18px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.32),transparent);filter:blur(4px);"></div>` +
    `</div>`
  )
}
```

- **Raster icon hardware plinth**: For full-color raster marks (Conductor, T3, Orca, AGY, ChatCut), mount the `<img>` on a 7–10 slice rounded hardware plinth (`border-radius: 22%`, `translateZ` brushed side edge, subtle top specular highlight) to match extruded SVG marks seamlessly.

### L3 · Dual Native 3D Engines (`preserve-3d` & `cm.webgl` `THREE`) vs Banned Canvas2D

| Approach                                                        | Best Use                                                                                                                         | Guardrails                                                                                                                                                                                                                       |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HTML/SVG + CSS `preserve-3d`** _(Primary 2.5D/UI)_            | Sculpted 20-layer 3D logos, 2.5D product UI, isometric teardowns, 3D phones, living mechanical consoles                          | Native browser compositor depth buffer; razor-sharp typography; interleaves cleanly with 2D annotations. Watch out: `overflow: hidden` on a 3D parent flattens `preserve-3d`!                                                    |
| **Native Offline `cm.webgl` (`THREE` PBR)** _(Primary Full 3D)_ | Continuous 3D PBR sculpture galleries, realistic metallic/glass materials, flying 3D worlds + `view.project()` HTML/SVG HUD pins | Built into Cutroom's offline painter (`three@0.184.0`, zero network). Always call `cm.webgl(canvas, setupFn)` — NEVER instantiate `new THREE.WebGLRenderer()` raw inside `draw()` (`references/sandbox-runtime-contract.md#S3`). |
| **Declarative `scene3d` (`video_scene3d_*`)**                   | Quick standalone pure-geometry 3D backdrops beneath `#stage`                                                                     | Supports 6 base primitives and renders strictly beneath `#stage`. Always `video_scene3d_read` before `video_scene3d_edit`.                                                                                                       |
| **Hand-rolled Canvas2D painter's sort**                         | **BANNED** (except trivial single convex shapes)                                                                                 | Face-centroid depth sorting guarantees Z-fighting and clipping on multi-part or concave objects.                                                                                                                                 |

### L4 · 2.5D Depth-Ring Crowd Anti-Clipping Formula

When characters or props orbit a central monolith or 3D logo:

- Distribute orbit angles `theta` along an ellipse and compute depth scale `depthScale = lerp(0.74, 1.08, (Math.sin(theta) + 1) / 2)`.
- Explicitly split entities into two separate DOM layers: **Back Layer (`sin(theta) < 0`, rendered behind the monolith)** and **Front Layer (`sin(theta) >= 0`, rendered in front)**.
- Apply a `+0.5` rad phase offset so no figure parks squarely inside a logo cutout or center axis; derive converging rail/conduit screen anchors dynamically from the live world camera scale: `altarBaseY = Math.round(worldTop + baseOffset * camScale)`.
