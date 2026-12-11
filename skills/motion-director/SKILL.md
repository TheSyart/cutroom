---
name: motion-director
description: Plan, prototype, author, and visually verify Cutroom 2.5D/3D motion graphics — pairing 8 distilled Cutroom-native style families (industrial hardware, editorial ink, live product UI, data telemetry, kinetic typography, tactile collage, mechanical 3D, presenter/narrative) with strict anti-AI-slop guardrails, offline official SVG/PNG logo craft, and multi-aspect graded visual audits.
---

# Cutroom Motion Director

Direct motion graphics that explain ideas through **tactile materiality, authentic official brand marks, progressive causal connections, and deliberate camera choreography** — never generic text cards fading in on dark neon gradients.

## 1. Scope & Triggers

- Use before planning, proposing, authoring, revising, or visually auditing any Cutroom motion scene (`overlay`, `stage`, `stage_pip`, or native `scene3d`).
- First load `references/styles/style-index.md` to pick **one cohesive primary style family** (light/dark alternation within the same family is encouraged), then load only the needed `#ID` style anchor and craft manual via `skill("motion-director", reference="references/...")`.

## 2. Hard Redlines (Blocking Gates vs Aesthetic Defaults)

### Blocking Runtime & Audit Gates (Mandatory — Never Bypass)

1. **Authentic official logos only (offline `data:` CSP)**: Never hand-sketch knockoff logos for real brands (Cutroom, Claude, Codex, GPT, Gemini, GitHub, Meta, Figma, etc.). Use exact official SVG `<path>` vectors (for 20-layer CSS `translateZ` 3D extrusion) or 2× Retina pre-scaled `data:image/png;base64,...` inline assets (`references/craft-3d-and-logos.md#L1`, `#L2`). External URLs are blocked by sandbox CSP (`img-src data:`).
2. **No hand-rolled Canvas2D painter's-algorithm 3D**: Never depth-sort multi-part 3D geometry manually in Canvas2D (guaranteed Z-fighting/clipping). Use **HTML/SVG + CSS `preserve-3d`** as primary 2.5D/3D craft, or Cutroom's native `scene3d` for standalone pure-geometry 3D scenes (`references/craft-3d-and-logos.md#L3`).
3. **Dynamic multi-aspect safe zones & graded audit compliance**: Never hardcode one landscape pixel coordinate blindly; adapt content bounds to canvas ratio (`16:9` / `9:16` / `4:3` / `3:4`), active caption clearance, top-right watermark margin, and `stage_pip` inset. Always read **`audit.issues`** (never `warnings`) from `video_motion_inspect({ includeMobileCheck: true })` and clear every `error` (severe `bounds_overflow` on visible elements or `text_below_floor`; completely offscreen pan-track stops are exempt — `references/sandbox-runtime-contract.md#S4`).
4. **Never ship blind**: Complex or multi-act motion MUST be visually verified across key frames (`video_motion_inspect({ includeMobileCheck: true })` + `video_inspect_frames({ target: "timeline", times })`) before finishing.

### Aesthetic Style Defaults (Unless Explicitly Requested by User Theme)

5. **Avoid cheap AI-slop clichés by default**: Do NOT default to dark backgrounds with purple-blue glowing orbs, stacked `backdrop-filter` glassmorphism cards, neon dashed borders, or meaningless floating particles (only use neon/sci-fi/HUD visual vocabulary when the user's explicit genre or reference requests it).
6. **Avoid static PowerPoint card walls**: Prefer empty physical slots + beat-timed module drops + `growPath` connectors, OR **3D physical apparatus metaphors** (`references/craft-progressive-ui.md#U4`).

## 3. Editorial / Craft Decision Tree

### Orthogonal Policy: `motionIntensity` × Coverage × Form

Always inspect `motionIntensity` first via `video_motion_read` (change only with `video_motion_set_intensity` and read back). Keep three axes strictly independent:

- **`motionIntensity`** (`none` | `low` | `medium` | `high`): controls **visual craft richness ONLY** — NEVER alters requested coverage (a `high`-intensity local highlight keeps its exact requested start/end range and NEVER expands to full film; `high` works for both a single local beat and a full multi-act film).
- **Coverage**: targeted local beat/section vs multi-act full film (always honor explicit user time bounds).
- **Form**: `overlay` (over live footage), `stage` (full-frame authored canvas), `stage_pip` (stage content authored here; real presenter window/camera framing owned by `camera-and-transitions` `cameraClips`/`updateMotionPip`), or native `scene3d`.

Every tier preserves existing subtitles, styles, visibility, and original audio edits.

| `motionIntensity` | Visual Craft Richness (Independent of Coverage)                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `none`            | Author zero motion scenes                                                                                                                            |
| `low`             | Clean keyword emphasis, minimal lower-thirds, crisp data callouts                                                                                    |
| `medium`          | Structured 2.5D UI callouts, schematic diagrams, targeted connectors & badges                                                                        |
| `high`            | Tactile industrial hardware, 20-layer 3D extruded logos, live 2.5D UI, 3D physical metaphors (for either a scoped local beat or multi-act full film) |

### Fast Style Family Routing (Details in `references/styles/style-index.md`)

- **AI tools / hardware / engineering**: `industrial-hardware.md` (`#IH1` Braun ceramic/obsidian + light/dark alternation)
- **Essays / satirical hooks / hand-drawn explainers**: `editorial-ink-paper.md` (`#EI1` ink & paper, `#EI2` stroke-order sketch, `#EI3` blueprint)
- **Software demos / MCP / live workflows**: `live-ui-product.md` (`#UI1` 2.5D live window + cursor, `#UI2` terminal-to-canvas arc)
- **Benchmarks / metrics / maps / pipelines**: `data-telemetry.md` (`#DT1` tabular telemetry, `#DT2` spatial maps, `#DT3` acoustic/circuit flows)
- **Headlines / punchy quotes / countdowns**: `kinetic-typography.md` (`#KT1` Swiss grid, `#KT2` flash cuts & counters, `#KT3` 1080p/390px floor)
- **Archive investigations / layered stories / print**: `tactile-collage-material.md` (`#TC1` risograph/collage, `#TC2` layered pop-up lightbox)
- **Teardowns / layered architecture / devices**: `mechanical-3d-objects.md` (`#M3D1` exploded cutaway, `#M3D3` 3D phone & apparatus)
- **Talking-head packaging / documentaries / characters**: `presenter-and-narrative.md` (`#PN1` `stage_pip` presenter, `#PN2` documentary framing)

## 4. Execution Loop & Minimal Tool Examples

1. **Read State & Lock Audio Timing**: Call `video_motion_read` to inspect `motionIntensity`, `revision`, and `version`. Lock final voiceover/cut timestamps first — never animate against guessed durations.
2. **Choose Style Family & Prepare Assets**: Select 1 primary style family + at most 1–2 restrained accent colors; prepare official SVG `<path>` entries and 2× Retina inline PNGs.
3. **Prototype Multi-Act Scenes in Browser Studio (Recommended for `high` / multi-act)**: Build a deterministic `1920×1080` single-page preview (`renderStageAtAbsTime(absT)` + `?stageOnly=1&t=...`), visually audit key frames in headless Chromium, and fix clipping/overflow/scale issues before compiling.
4. **Author into Cutroom Scenes**:
   - Keep consecutive acts tightly joined (`prev.startFrame + prev.durationFrames === next.startFrame`; set `extendToProjectEnd: true` on the final act when appropriate).
   - Obey `references/sandbox-runtime-contract.md` (`draw(root, t, frame, gsap, cm)`, prepend `* { transition: none !important; animation: none !important; }`, zero cross-frame DOM state). Replace placeholder `<scene-id>`, `expectedVersion`, and `expectedRevision` with values from `video_motion_read`:
   ```json
   {
     "sceneId": "<scene-id>",
     "name": "Act 1 Workbench Reveal",
     "story": "Establish empty ceramic cartridge slots then drop in the 20-layer 3D logo on beat 1.",
     "mode": "stage",
     "startFrame": 0,
     "durationFrames": 180,
     "expectedVersion": 0,
     "expectedRevision": 4,
     "background": "#f4f1ea",
     "designBrief": {
       "look": "Braun industrial hardware ceramic workbench with 20-layer 3D logo reveal and empty-slot drop",
       "palette": ["#f4f1ea", "#131418", "#c84b31"]
     }
   }
   ```
   Call `video_motion_begin` -> `video_motion_object` (with valid `markers`) -> `video_motion_inspect({ includeMobileCheck: true })` -> verify `audit.issues` has zero `error` -> `video_motion_finish` (or `video_motion_cancel`).
5. **Composite Timeline Verification**: After finishing acts, run `video_inspect_frames({ target: "timeline", times: [...] })` to verify the real rendered composition with footage, motion, and subtitles together.

## 5. Entry Surfaces (Built-in Agent · Managed CLI · Standalone MCP)

- **Built-in Agent**: If form (`overlay` / `stage` / `stage_pip` / mixed) or coverage (highlights vs full film) is unspecified, confirm both via `ask_user_question` first, then run `video_motion_propose` before `video_motion_begin`.
- **Managed CLI (`cli-bridge` turn)**: Has the same full motion toolset (`video_motion_read`, `video_motion_propose`, `video_motion_begin..finish`, `video_motion_part_*`, `video_motion_inspect_film`) plus `ask_user_question`.
- **Standalone External MCP (`cutroom-mcp`)**: Exposes `video_motion_set_intensity`, `video_motion_read`, `video_motion_begin`, `video_motion_object`, `video_motion_inspect`, `video_motion_finish`, `video_motion_cancel` (and `video_scene3d_*`), WITHOUT `video_motion_propose` or `video_motion_part_*`. Pass `replaceActiveDraft: true` (or call `video_motion_cancel`) if a prior draft exists. All surfaces receive MCP image blocks from `video_motion_inspect` and `video_inspect_frames({ target: "timeline", times })`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] One cohesive style family with zero cheap AI neon, glassmorphism piles, or static text card walls.
- [ ] All brand logos use official SVG paths or 2× Retina offline `data:` PNGs; zero broken `http:`/`file:` images.
- [ ] `video_motion_inspect({ includeMobileCheck: true })` checked on **`audit.issues`** with 0 blocking `error` items and crisp 390px mobile legibility (`>= 28px` body at 1080p).
- [ ] Real composite timeline frames inspected via `video_inspect_frames({ target: "timeline", times })` verifying zero subtitle or `stage_pip` overlap.

**Style Master Index & 8 Cutroom-Native Style Families** (load via `skill("motion-director", reference="references/styles/file.md#ID")`):

- [references/styles/style-index.md](references/styles/style-index.md) — `#INDEX` Topic/Mood Router & Legacy 14-Archetype Mapping
- [references/styles/industrial-hardware.md](references/styles/industrial-hardware.md) — `#IH1` Braun Ceramic/Obsidian, `#IH2` Glass Product & Clean Light, `#IH3` Accent & Contrast Discipline
- [references/styles/editorial-ink-paper.md](references/styles/editorial-ink-paper.md) — `#EI1` Paper-and-Ink Editorial, `#EI2` Stroke-Order Whiteboard/Chalk/Plotter, `#EI3` Blueprint & Briefing Board
- [references/styles/live-ui-product.md](references/styles/live-ui-product.md) — `#UI1` 2.5D Live Product Window & Cursor, `#UI2` Terminal-to-Canvas MCP Arc, `#UI3` Telestrator & X-Ray Focus
- [references/styles/data-telemetry.md](references/styles/data-telemetry.md) — `#DT1` Telemetry & Animated Charts, `#DT2` Spatial Maps & Flow Fields, `#DT3` Pipelines, Circuits & Acoustic Terrain
- [references/styles/kinetic-typography.md](references/styles/kinetic-typography.md) — `#KT1` Swiss Grid & Broadcast Titles, `#KT2` Flash Cuts & Split-Flap Counters, `#KT3` 1080p & 390px Typography Floors
- [references/styles/tactile-collage-material.md](references/styles/tactile-collage-material.md) — `#TC1` Paper Collage, Risograph & Halftone, `#TC2` Layered Pop-Up Lightbox, `#TC3` Restrained Optical Materials
- [references/styles/mechanical-3d-objects.md](references/styles/mechanical-3d-objects.md) — `#M3D1` Exploded Teardown & Cutaway, `#M3D2` Low-Poly & Isometric Diorama, `#M3D3` 3D Device & Physical Metaphors
- [references/styles/presenter-and-narrative.md](references/styles/presenter-and-narrative.md) — `#PN1` Presenter Overlay & `stage_pip`, `#PN2` Documentary & Archival Narrative, `#PN3` Character Silhouette & Comic Beats

**4 Core Craft Manuals** (load via `skill("motion-director", reference="references/file.md#ID")`):

- [references/craft-3d-and-logos.md](references/craft-3d-and-logos.md) — `#L1` Official Logo Offline Pipeline, `#L2` 20-Layer `sculptLogo3D`, `#L3` CSS 3D vs `scene3d`, `#L4` Depth-Ring Anti-Clipping
- [references/craft-progressive-ui.md](references/craft-progressive-ui.md) — `#U1` `growPath` & Empty-Slot Drop, `#U2` 2.5D Live UI & Cursor, `#U3` Continuous Pan/Zoom World, `#U4` 3D Apparatus Metaphors
- [references/sandbox-runtime-contract.md](references/sandbox-runtime-contract.md) — `#S1` Signature & Time Bases, `#S2` Per-Frame DOM Cloning, `#S3` CSP & 8s Timeout, `#S4` Safe Zones & Batch 3C Audit, `#S5` Browser->Cutroom Pipeline
- [references/motion-patterns-1080p.md](references/motion-patterns-1080p.md) — `#P1` Camera & Transition Patterns 1–6, `#P2` Objects, UI & Data Patterns 7–16
