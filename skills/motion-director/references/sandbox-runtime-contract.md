# Cutroom Motion Sandbox Runtime Contract

Verify every clause before calling `video_motion_begin` / `video_motion_object` to prevent frame timeouts, flicker, CSP blank images, WebGL context loss, and audit rejections. Load `#S1`–`#S5` on demand.

## Index

- `#S1` Draw Signature, Time Bases & Deterministic `mulberry32(seed)` PRNG
- `#S2` Per-Frame DOM Cloning, CSS Bans & Once-Cached Offscreen Textures
- `#S3` Native Offline `cm.webgl` (`THREE` PBR) Contract
- `#S4` Multi-Aspect Dynamic Safe Zones, Zero-Emoji Gate & Graded Audit
- `#S5` Project Trials and Local Review

### S1 · Draw Signature, Time Bases & Deterministic `mulberry32(seed)` PRNG

- Exact draw function signature: **`draw(root, t, frame, gsap, cm)`** — first parameter is `root` (NOT `el`).
- **Time bases**:
  - Use the supplied `t` and `cm.localTime`. The scene authoring rate is `cm.stage.fps`. Keep trims and fractional frame samples intact.
  - Distinguish original recording cadence, local animation time and output samples. Verify identical times at the intended output rate for trials and final renders.
- **Strict Deterministic PRNG (BAN `Math.random()`)**: Every particle, paper fiber, spark, or line-boil jitter MUST use a seeded PRNG so re-seeking to the same `(t, frame)` renders bit-identical pixels:
  ```js
  function mulberry32(seed) {
    let a = seed >>> 0
    return () => {
      a |= 0
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  ```

### S2 · Per-Frame DOM Cloning, CSS Bans & Once-Cached Offscreen Textures

Cutroom clones templates fresh on every rendered frame (`const root = templates[i].cloneNode(true)`):

1. **ALWAYS prepend `* { transition: none !important; animation: none !important; }`** at the top of scene `style` — otherwise CSS transitions stutter behind deterministic frame seeks.
2. **Zero cross-frame DOM state**: Never store animation state on `root.dataset.prev` or cached DOM references. Every pixel MUST be a pure function of `(t, frame)`.
3. **Once-Cached Static Textures & CSP (`img-src data:`)**:
   - External `http://`, `https://`, `file://`, and relative URLs render blank. Load bitmaps strictly via `video_motion_begin.assets` (`cm.asset(key)`) or 2× Retina pre-scaled `data:image/png;base64,...` mounted **once** inside `<style>` CSS classes in `html` — NEVER inline megabyte base64 strings inside per-frame `draw()`!
   - For Canvas2D paper fibers (2000–5000 flecks), halftone dots, or `destination-out` paper-cut layers, cache the static offscreen canvas ONCE on a module/window key and `drawImage` it per frame so every frame completes well under the **8-second per-frame timeout** (avoid full-screen `filter: blur(>24px)`).
4. **Careful with `cm.stamp()`**: It overwrites `containerEl.style.transform`; animate an inner child element when the wrapper already carries 3D tilt or `cameraPush`.

### S3 · Native Offline `cm.webgl` (`THREE` PBR) Contract

Cutroom's offline painter bundles `three@0.184.0` locally (`window.THREE`) and exposes **`cm.webgl(targetCanvasOrSelector, setupFn)`** whenever `draw` references `cm.webgl` or `THREE`:

```js
// Inside object.draw (html contains <canvas id="gl" width="1920" height="1080"></canvas>):
const view = cm.webgl('#gl', (THREE, ctx) => {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, ctx.aspect, 0.1, 400)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c5, 1.35))
  const key = new THREE.DirectionalLight(0xfff5e8, 1.8)
  key.position.set(12, 18, 14)
  scene.add(key)
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.6, 2.6),
    new THREE.MeshStandardMaterial({
      color: 0xe84c1e,
      metalness: 0.35,
      roughness: 0.38,
    }),
  )
  scene.add(core)
  return {
    scene,
    camera,
    update(t) {
      camera.position.set(Math.sin(t * 0.4) * 1.8, 2.4, 9.5)
      camera.lookAt(0, 0, 0)
      core.rotation.set(t * 0.6, t * 0.9, 0)
    },
  }
})
// Project 3D world landmark -> crisp 1920x1080 HTML/SVG HUD pin:
const pin = view.project(0, 1.8, 0)
```

- **Why `cm.webgl` is mandatory (never call `new THREE.WebGLRenderer` directly in `draw`)**: Cutroom clones `root` on every frame; `cm.webgl` caches ONE offscreen `WebGLRenderer` per object slot across frames, blits onto the cloned 2D `<canvas>` for device-metrics scaling compatibility, propagates `webgl_context_lost` for automatic recovery, and auto-disposes all geometries/materials/textures on scene switch.

### S4 · Multi-Aspect Dynamic Safe Zones, Zero-Emoji Gate & Graded Audit

Never hardcode one landscape coordinate across all ratios — size stage containers dynamically for canvas aspect ratio, active captions, watermark clearance, and `stage_pip` bounds, and ensure **zero system emojis** appear anywhere in DOM text:

| Aspect           | Canvas        | Subtitle / Chrome Clearance                              | Main Stage Content Band                           |
| ---------------- | ------------- | -------------------------------------------------------- | ------------------------------------------------- |
| `16:9` landscape | `1920 × 1080` | Bottom ~`204px` (safe line `y ≈ 876`)                    | Hard clip stage `height: 868px; overflow: hidden` |
| `9:16` portrait  | `1080 × 1920` | Top `160px`, bottom `420px` (captions + platform chrome) | Main content inside `y ∈ [160, 1500]`             |
| `4:3` landscape  | `1440 × 1080` | Bottom ~`204px`                                          | Clip stage to `y <= 868`                          |
| `stage_pip`      | Any ratio     | Also clear the active `pip` presenter rectangle          | Place headlines/charts cleanly outside PiP rect   |

**Graded Multi-Aspect Audit (`audit.issues`, NOT `warnings`)**:

- `video_motion_inspect` grades `bounds_overflow` and `text_below_floor` proportionally to `canvasMinDim = Math.min(width, height)` (`textFloor = Math.round(canvasMinDim * 0.014)`, `severeOverflowPx = Math.max(24, Math.round(canvasMinDim * 0.03))`).
- **`error` (blocks `video_motion_finish`)**: Visible text (`visibleW > 0 && visibleH > 0`) severely clipped beyond `severeOverflowPx` OR `clippedRatio >= 15%`, or font size severely below floor (`< textFloor * 0.75`).
- **`warning` (non-blocking)**: Mild edge touches or slightly small secondary labels.
- **Offscreen pan-track exemption**: Text stops that sit 100% outside the viewport (`visibleW === 0 || visibleH === 0`) on a wide horizontal camera pan world (`width: 5400px`) are automatically exempt and will NOT false-trigger `bounds_overflow`.

### S5 · Project Trials and Local Review

1. Read the bound task, current version and protected speech, motion and sound events. Keep the working source and each playable candidate in the project.
2. Compare different actions or cuts on a short interval with the adjacent shots. Lower resolution when needed while retaining the intended motion cadence. Keep styling deterministic and offline.
3. Inspect key poses and endpoints with `video_motion_inspect`. Verify the result in the composited timeline with `video_inspect_frames` when available. Verify transitions, timing and audio in the playable candidate.
4. Use the returned project review URL. Record the timecoded comparison, chosen version and unresolved gaps. Ask only when crossing the approved direction. Keep the working baseline intact.
