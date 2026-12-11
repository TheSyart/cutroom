# Cutroom Motion Sandbox Runtime Contract

Verify every clause before calling `video_motion_begin` / `video_motion_object` to prevent frame timeouts, flicker, CSP blank images, and audit rejections. Load `#S1`–`#S5` on demand.

## Index

- `#S1` Draw Signature & Time Bases
- `#S2` Per-Frame DOM Cloning & CSS Bans
- `#S3` Sandbox CSP, Inline Images & 8s Frame Timeout
- `#S4` Multi-Aspect Dynamic Safe Zones & Batch 3C Graded Audit
- `#S5` Browser Preview Studio -> Cutroom Compiler Pipeline

### S1 · Draw Signature & Time Bases

- Exact draw function signature: **`draw(root, t, frame, gsap, cm)`** — the first parameter is `root` (NOT `el`).
- **Time bases**:
  - `t === frame / 30` (scene-local absolute seconds; GSAP timelines seek to `frame / 30`).
  - `cm.localTime === (frame - sourceInFrame) / 30`.
  - When compiling multi-act scenes from a browser studio, drive deterministic rendering via `const absT = sceneStartSec + frame / 30` so browser preview and Cutroom native renders match frame-for-frame.

### S2 · Per-Frame DOM Cloning & CSS Bans

Cutroom clones templates fresh on every rendered frame (`const root = templates[i].cloneNode(true)`):

1. **ALWAYS prepend `* { transition: none !important; animation: none !important; }`** at the top of scene `style` — otherwise CSS transitions stutter or lag behind deterministic frame seeks.
2. **Pure deterministic rendering**: Never rely on cross-frame DOM state (`root.dataset.prev`, closure-cached DOM refs, or `Math.random()`). Every pixel MUST be a pure function of `(t, frame)`.
3. **Careful with `cm.stamp()`**: It overwrites `containerEl.style.transform`; if a wrapper already carries `cameraPush` or 3D tilt, animate an inner child element instead.

### S3 · Sandbox CSP, Inline Images & 8s Frame Timeout

- **CSP `img-src data:`**: Blocks all `http://`, `https://`, `file://`, and relative URLs. Load bitmaps strictly via `video_motion_begin.assets` (`cm.asset(key)`) or 2× Retina pre-scaled `data:image/png;base64,...` strings.
- **8-second per-frame hard timeout**: Avoid decoding multi-megabyte raw base64 images inside `draw()` or stacking full-screen heavy blurs (`filter: blur(>24px)`).

### S4 · Multi-Aspect Dynamic Safe Zones & Batch 3C Graded Audit

Never hardcode one landscape coordinate across all ratios — size stage containers dynamically for canvas aspect ratio, active captions, watermark clearance, and `stage_pip` bounds:

| Aspect           | Canvas        | Subtitle / Chrome Clearance                              | Main Stage Content Band                           |
| ---------------- | ------------- | -------------------------------------------------------- | ------------------------------------------------- |
| `16:9` landscape | `1920 × 1080` | Bottom ~`204px` (safe line `y ≈ 876`)                    | Hard clip stage `height: 868px; overflow: hidden` |
| `9:16` portrait  | `1080 × 1920` | Top `160px`, bottom `420px` (captions + platform chrome) | Main content inside `y ∈ [160, 1500]`             |
| `4:3` landscape  | `1440 × 1080` | Bottom ~`204px`                                          | Clip stage to `y <= 868`                          |
| `stage_pip`      | Any ratio     | Also clear the active `pip` presenter rectangle          | Place headlines/charts cleanly outside PiP rect   |

**Batch 3C Multi-Aspect Graded Audit (`audit.issues`, NOT `warnings`)**:

- `video_motion_inspect` grades `bounds_overflow` and `text_below_floor` proportionally to `canvasMinDim = Math.min(width, height)` (`textFloor = Math.round(canvasMinDim * 0.014)`, `severeOverflowPx = Math.max(24, Math.round(canvasMinDim * 0.03))`).
- **`error` (blocks `video_motion_finish`)**: Visible text (`visibleW > 0 && visibleH > 0`) severely clipped beyond `severeOverflowPx` OR `clippedRatio >= 25%`, or font size severely below floor (`< textFloor * 0.75`).
- **`warning` (non-blocking)**: Mild edge touches or slightly small secondary labels.
- **Offscreen pan-track exemption**: Text stops that sit 100% outside the viewport (`visibleW === 0 || visibleH === 0`) on a wide horizontal camera pan world (`width: 5400px`) are automatically exempt and will NOT false-trigger `bounds_overflow`.

### S5 · Browser Preview Studio -> Cutroom Compiler Pipeline

1. Author a single-page `1920×1080` preview exposing `window.renderStageAtAbsTime(absT)` and frameless capture mode `?stageOnly=1&t=12.50`.
2. Batch-capture key frames in headless Chromium and visually inspect every frame to eliminate clipping, text overflow, and scale errors.
3. Compile from the approved HTML into contiguous 30fps Cutroom scenes (`startFrame`, `durationFrames`, optional `extendToProjectEnd: true` on the final act) with offline `LOGO_DATA` and prepended `transition: none`.
4. Submit per act: `video_motion_begin` (passing `expectedRevision`, `expectedVersion`, or `replaceActiveDraft: true` on rework) -> `video_motion_object` (with valid `markers`) -> `video_motion_inspect({ includeMobileCheck: true })` -> check **`audit.issues`** has 0 `error` -> `video_motion_finish`.
5. After all acts commit, run `video_inspect_frames({ target: "timeline", times })` to verify composite frames with real footage and subtitles match the browser studio.
