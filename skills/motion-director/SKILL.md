---
name: motion-director
description: Direct, prototype, author, and visually verify Cutroom 2.5D/3D motion graphics under one unified high-craft standard — combining a 3-axis decoupled system (10 Cutroom-native visual materiality families × continuous camera/physics grammar × strict 2-3 color editorial layout), native offline THREE (cm.webgl) + CSS preserve-3d engines, zero-emoji & clean screencast zoom redlines, and deterministic project playback review.
---

# Cutroom Motion Director (V3 · Unified High-Craft Standard)

## Stage an observable change

Use the director's chosen concept. If it is open, compare possible actions briefly for viewer interest, visible causality and feasibility. Keep small repairs local. Work from script.explanationPlan where available.

1. Block the opening, first consequential action, a critical intermediate state and the result in the same scene. Rehearse the riskiest handoff first. Compare the first and third seconds. The subject should already be doing something that creates an expectation. Avoid spending the opening waiting for ingredients to arrive.
2. Choose a property that stays recognizable as the action spreads, the scale changes or a second subject reacts. Show the contact point or track a quantity through the rearrangement. Give objects individual constraints and outcomes under a common rule. Preserve a way to recover the original example from the wider pattern.
3. Establish depth, occlusion, lighting, direction and settling. Match the mechanism with anticipation, transfer and follow-through. Use secondary motion only when the primary action explains it. Avoid numerical overshoot. Use actual spatial projection when depth carries the claim. Fix the origin and units of a chart. Retain the source of each plotted point.
4. Reserve the strongest change for the evidence. Remove competing motion, let the outcome breathe and test whether it still works without titles, zoom, glow or sound. If the answer appeared early, finish by revealing its cause or cost. Keep only necessary labels, units and orientation cues. Leave the subject and the result readable at phone size.
5. Compare local pilots at the intended aspect and same interval. Check subject identity, editability and physical depth. Watch the start, trigger, intermediate state, result and both joins at speed. With captions hidden, can a viewer still infer why the result changed? Repair the action if only words changed, the variable if decoration moved, or the viewpoint if space broke. Record failures for direction. Verify approved reusable work by rediscovering it in another authorized project.

Reuse `concept-explainer` for a missing causal plan. Own internal scene cameras and demonstration labels. Coordinate one focus with the footage camera. Never repeat narration as a second caption.

For new motion, inspect current material and reusable work through video_resource_search in discover mode. Include recipe, shot, native, component or case as appropriate. Use the intended meaning, medium, requested IDs, available time and events. Inspect shortlisted queryId and refs via video_resource_read in detail mode. Read useHint, palette, craftTier, reference, source and adaptGuide. Follow the approved discovery scope. Skip lookup on a typo, gain-only adjustment or a valid existing same-scope result. Lookup-only stops at detail. Pending items still need review.

Follow the **Dual-Track Motion Library Contract** after `video_resource_read(mode="detail")`:

- **Track A · Direct Reuse (`audition → prepare`)**: For authorized 16:9 `stage` segments where a built-in recipe/port or personal archive fits directly without bespoke script text/data replacement, call `video_resource_use(mode="audition")` on 1–3 refs with identical `bindings {startMs, durationMs}`, inspect real media, call `video_resource_read(mode="compare")`, then `prepare` with `decision {auditionId, reason}` and apply returned `begin` + `instanceId` through `video_motion_begin`/`video_motion_object`/`video_motion_inspect`/`video_motion_finish`.
- **Reference-guided authoring.** For custom charts, speech, brand marks, vertical reframing, overlay or stage_pip, read the candidate reference, its exact source and shared dependencies. Built-ins have no subject or assetId replacement slots. Rebuild for the shot. For an internal scene cite pinned designBrief.references, referenceIds and the adaptation in referenceNote. For a source-based shot supply those references on the pilot or render and explain them in concept. Choose the [production route](references/hybrid-production.md#P1) by the needs of the subject.

- Search by the task even when the creator supplies no ID. [Score columns](references/styles/benchmark.md#EV1) and [Pareto choice](references/styles/benchmark.md#EV2) are always adaptation references. Prefer creator-approved examples over simplified sketches when judging quality. Verify the current model, tier, units, denominator and direction of improvement. Recompute every tie, gap and survivor. Time the reveals to the new recording. Preserve accepted script and audio when facts conflict and flag the discrepancy.

For a reusable declarative movement, each object may contain a single <div class="subject" style="font-size:60px">text</div> or <img class="subject" data-asset="subject"/> with one declared subject image, and one animated .subject part. Only motion values survive extraction. Bind an existing project image via bindings.assetId. Custom scripts remain project-local. After an approved save, nominate a portable scene via video_resource_collect mode=nominate, sceneId, expectedRevision and requestId. Read mode=archive_status. Review the neutral two-input pilot as a candidate through normal self and independent asset checks. Each evidence string must encode JSON with version, scores [communication,motion,visuals,portability,stability] from 0 to 5 and observations on both timed inputs. No proof means no publication.

For `cm.webgl` give each complete root a stable literal name such as `pool.name = "pool"` matching its registered reference. Keep steps, limbs and props under the correct subject. Register grouped decorations under their own named root. The renderer checks roots across frames, including subjects that enter later. Resolve unknown roots before finishing that scene.

Register each complete model or decoration group with `video_handoff_note.registerObjects` (preview first). Use sceneId, a stable id, root reference, parts, viewPilotId and front/side/back times in the isolated pilot. A script may contain several subjects. Verify the source, object views and contact frames in context. Before authoring a deliberate hold record `video_handoff_note.intent` with taskId, epoch, expectedRevision, requestId, start, end, cue, effect and reason. Match one spoken interval and obtain independent confirmation of legibility.

For each new scene, make movement explain a change through staging, contact and timing. Preserve the visual identity of the project. A simple, legible action may be the strongest treatment.

For each new spoken idea record the timed cue, subject and visible action in designBrief.beats. Use video_motion_read with includeSpeechAnchors. Review the action against actual narration. Background motion, subtitle updates and camera drift alone cannot explain new information. Declare intentional reading holds. Isolate each generated model in front, side and production views. Inspect moving joints and contact poses. Self-check, then obtain a fresh independent host child review per asset. Check occlusion and intersections again during composite playback. Keep reusable source, dependencies, parameters and preview with the asset.

For isolated model stills, use video_import_assets and the localized prefix, unique object name and view from data/labels.zh-CN.json#modelViews, separated by spaced middle dots and ending in .png. Verify front, side and production angles on the local review page. Keep these stills off the timeline. A whole-scene frame cannot stand in for an isolated view.

## 1. Scope & 3-Axis Decoupled Design System

- Use before planning, prototyping, authoring, revising, or visually auditing any Cutroom motion scene (`stage`, `overlay`, `stage_pip`, or native `cm.webgl` / `scene3d`).
- Never stack conflicting style prompts monolithically. Separate every film into **3 orthogonal design roles** via `references/styles/style-index.md#INDEX`:
  1. **Axis A · Primary Visual Materiality (1 of 10 Families)**: Pick **one** cohesive material world per film (light/dark luminance alternation inside the same family is encouraged).
  2. **Axis B · Motion & Camera Physics Grammar (`references/motion-patterns-1080p.md`)**: Choose how scenes travel and connect (one-take `camZ`/`camX` flight, match cut, titanium occlusion wipe, seeded particle morphing, pen-tip stroke growth, 3Blue1Brown geometric interpolation, or living mechanical apparatus).
  3. **Axis C · Editorial Layout & 2–3 Color Discipline (`references/styles/kinetic-typography.md#KT1`)**: Lock exact font hierarchy, mobile-safe floors (`>= 28px` body at 1080p), and a restrained hierarchy of accents that preserves meaningful image colors.

## 2. Six Blocking Combat Redlines (Mandatory — Never Bypass)

1. **Authentic official logos only (offline `data:` CSP)**: Never hand-sketch knockoff logos for real brands (Cutroom, Claude, Codex, GPT, Gemini, GitHub, Meta, Figma, Google, YouTube, etc.). Use exact official SVG `<path>` vectors (20-layer CSS `translateZ` extrusion) or 2× Retina pre-scaled `data:image/png;base64,...` inline assets (`references/craft-3d-and-logos.md#L1`, `#L2`). External `http:`/`https:`/`file:` URLs are blocked by sandbox CSP (`img-src data:`).
2. **Strict Zero-Emoji Canvas**: Never render system emojis anywhere on the `1920×1080` or `1080×1920` video stage. Replace every icon, flag, badge, or UI glyph with precision linear SVG vectors or architectural typography badges (`US / JP`, `01..06`).
3. **Clean Screen-Recording Cinema Camera (Zero Callout Boxes/Masks)**: When presenting real desktop, web, or mobile screen recordings, NEVER overlay misaligned red highlight boxes, dark vignette masks, or floating text callouts over the footage. Keep recordings 100% clean and drive smooth edge-clamped zoom/pan camera framing (`cameraClips` / `sampleCam`, `references/styles/live-ui-product.md#UI3`) keeping paired UI elements (e.g., label + action button) cleanly in-frame together.
4. **Purposeful motion and readable results**:
   - NEVER paste static AI-generated PNG stickers pretending to be motion; reserve generated/real raster assets strictly for factual real-world evidence or hero sculptural props.
   - NEVER default to isolated `#0B0F19` dark glass PPT dashboard walls, purple-blue glowing orbs, neon dashed borders, or flat black openers. Choose light or dark from subject contrast, mood and the reveal. Keep the opening readable.
   - Carry the subject and focal point into the next shot, or make an intentional cut. Keep the result still during reading. Record the reason for a hold in designBrief.holds.
5. **Dual Native 3D Depth Engines (Ban Hand-Rolled Canvas2D 3D)**: Never depth-sort multi-part 3D geometry manually in Canvas2D (guaranteed Z-fighting/clipping). Use:
   - **HTML/SVG + CSS `preserve-3d`** for 2.5D live product windows, 20-layer `sculptLogo3D`, isometric teardowns, and mechanical consoles;
   - **Native Offline `cm.webgl(canvas, setup)` (`THREE` PBR)** for continuous 3D sculpture galleries, physical lighting/materials (`MeshStandardMaterial` / `MeshPhysicalMaterial`), and 3D space tunnels paired with `view.project(x, y, z)` razor-sharp HTML/SVG HUD pins (`references/sandbox-runtime-contract.md#S3`, `references/craft-3d-and-logos.md#L3`).
6. **Audio-First Natural Pacing & Graded Visual Verification**: Lock final natural-speed (`0.96×–1.0×`) voiceover timestamps BEFORE animating — never animate against guessed durations. Always read **`audit.issues`** (never `warnings`) from `video_motion_inspect({ includeMobileCheck: true })` clearing every `error`, and verify real composited frames via `video_inspect_frames({ target: "timeline", times })`.

## 3. Orthogonal Scope Decision: Coverage × Form

Every motion request only decides two independent operational axes (existing subtitles, styles, visibility, and raw audio cuts are always preserved):

- **Coverage**: **Scoped Highlight** (honor exact user start/end beat bounds; NEVER expand to full film) vs **Full Multi-Act Film** (tightly joined consecutive acts: `prev.startFrame + prev.durationFrames === next.startFrame`, optional `extendToProjectEnd: true` on the final act).
- **Form**: `stage` (full-frame authored 2.5D/3D canvas), `overlay` (transparent callout over live footage — never occlude active video with an opaque full-frame backdrop), or `stage_pip` (stage authored here; real presenter inset/camera framing owned by `camera-and-transitions` `cameraClips`/`updateMotionPip`).
- **Optional Narrative Weapon for Faceless Long-Form Explainers**: When a mid/long-form explainer or pitfall guide has no real presenter footage, consider mounting a **multi-pose parametric banter mascot rig + crisp emotion bubbles** (`references/styles/presenter-and-narrative.md#PN2`) cleanly docked above the subtitle safe line (`y = 876px`) to sustain warmth and pacing.

### Fast 10-Family Materiality Router (Full Matrix in `references/styles/style-index.md#INDEX`)

- **AI tools / hardware / engineering**: `industrial-hardware.md` (`#IH1` Braun ceramic/obsidian + light/dark alternation)
- **Chinese culture / festive / poetic intros**: `chinese-traditional-craft.md` (`#CN1` `destination-out` paper-cut, `#CN2` xuan ink wash, `#CN3` Dunhuang mineral & shadow puppet)
- **Essays / whiteboard / briefing walls**: `editorial-ink-paper.md` (`#EI1` editorial ink, `#EI2` double-pass pen-tip whiteboard, `#EI3` physical enamel briefing wall)
- **High-impact comic / cel / cinematic noir**: `comic-cel-and-cinematic.md` (`#CC1` hero comic halftone, `#CC2` 12fps cel line boil, `#CC3` 1-point rain/depth cinema)
- **Software demos / MCP / screen recordings**: `live-ui-product.md` (`#UI1` 2.5D live window + cursor, `#UI2` terminal-to-canvas arc, `#UI3` clean `sampleCam` recording zoom)
- **Benchmarks / math / maps / audio terrain**: `data-telemetry.md` (`#DT1` tabular telemetry, `#DT2` spatial maps, `#DT3` 3Blue1Brown morphing & acoustic terrain)
- **Headlines / magazine covers / countdowns**: `kinetic-typography.md` (`#KT1` Swiss grid & magazine palettes, `#KT2` flash cuts & split-flap, `#KT3` 1080p/390px floors)
- **Archive investigations / layered print**: `tactile-collage-material.md` (`#TC1` offscreen grain & risograph, `#TC2` layered pop-up lightbox, `#TC3` optical dither/radar)
- **Teardowns / mechanical stages / 3D worlds**: `mechanical-3d-objects.md` (`#M3D1` CSS 3D living mechanisms, `#M3D2` native `cm.webgl` `THREE` PBR flying gallery, `#M3D3` 3D phone & cutaway)
- **Talking-head packaging / faceless explainers**: `presenter-and-narrative.md` (`#PN1` `stage_pip` presenter, `#PN2` parametric banter mascot rig, `#PN3` archival & depth-ring crowd)

## 4. Project Execution Loop & Tool Contract

1. **Read State & Discover Motion Library**: Call `video_motion_read` to inspect `motionEnabled`, `motionAuthorized`, `canvas`, `revision`, and existing scenes. Lock final voiceover/cut timestamps first. Before drafting any new act, call `video_resource_search(mode="discover", intent:{goal, kinds:["recipe","native","component"]})` and `video_resource_read(mode="detail")` on 1–3 top hits; choose Track A (`audition→prepare`) for direct reuse or Track B (read the returned `reference` and exact `source`, record `designBrief.referenceIds` and `referenceNote`) for custom script-specific adaptation. Always use Track B when `canDirectPrepare=false`.
2. **Select 3-Axis Spec & Prepare Offline Assets**: Pick 1 Materiality Family + 1–2 Motion Grammars + 2–3 Color Tokens; prepare official SVG `<path>` vectors and 2× Retina inline `data:` PNGs. Use deterministic seeded PRNG `mulberry32(seed)` (NEVER `Math.random()`) and cache static paper grains / cutouts once at startup (`references/sandbox-runtime-contract.md#S1`, `#S2`).
3. **Rehearse within the project**. Stage a specific action before decorating the frame. Plan foreground, subject and background in one space. Define contact, resistance, follow-through, settle and the matching camera or sound event where appropriate. For open engines use production cueVariant to drive editable source timing from a named project event, with origin in project seconds and unit frames or seconds. Check the actual render for timing drift. If alternatives share the same weakness, revisit their premise and movement before spending on polish. Read task and scene.shot first. Reuse the project review link for multi-act and local work. Try materially different treatments at key turning points, preserving original timing, gesture targets and fixed sound cues. Continue within authorization without a separate approval for every trial. Follow `references/sandbox-runtime-contract.md#S5`.

For a spatial rehearsal, bind foreground, subject and background to distinct editable identities. Animate a cause, its follow-through and the next attention target on the event clock. Compare physical changes in the two pilots. Preserve individual timing exceptions. Re-check occlusion and continuity against shot.blocking.beats in the rendered camera view. For combined camera travel and scaling, plan the screen path, solve for focus, and check the full projected subject on every frame of the move. See the tracking example in `references/motion-patterns-1080p.md#P1`. If removing the action leaves the same meaning, restage the shot.

- Use `video_motion_propose` only on a host exposing it when motion consent is needed. Then use `video_motion_begin`, `video_motion_object`, `video_motion_inspect({ includeMobileCheck: true })` and `video_motion_finish` after clearing every blocking issue.

4. **Minimal `video_motion_begin` Example** (replace placeholders from `video_motion_read`; prepend `* { transition: none !important; animation: none !important; }`):
   ```json
   {
     "sceneId": "<scene-id>",
     "name": "Act 1 3D Gallery Entry",
     "story": "Continuous camera flies across ceramic PBR exhibits with projected SVG callout pins.",
     "mode": "stage",
     "startFrame": 0,
     "durationFrames": 180,
     "expectedVersion": 0,
     "expectedRevision": 4,
     "background": "#f4f1ea",
     "designBrief": {
       "look": "Braun ceramic 3D PBR continuous gallery with projected HUD pins and zero static cards",
       "palette": ["#f4f1ea", "#15161a", "#e84c1e"],
       "referenceIds": ["IH1", "M3D2"],
       "referenceNote": "Inherited IH1 warm ceramic/obsidian PBR slab lighting and M3D2 continuous camera rail; adapted subjects to script."
     }
   }
   ```
5. **Composite Timeline Verification**: After committing acts, ALWAYS run `video_inspect_frames({ target: "timeline", times: [...] })` to verify footage, motion, `stage_pip`, and subtitles together.

## 5. Entry Surfaces (Built-in Agent · Managed CLI · Standalone MCP)

- **Built-in Agent**: Choose coverage and form within the task. Use `ask_user_question` for an unresolved change of direction and `video_motion_propose` only when consent is needed.
- **Managed CLI (`cli-bridge` turn)**: Full motion toolset (`video_motion_read`, `video_motion_propose`, `video_motion_begin..finish`, `video_motion_part_*`, `video_motion_inspect_film`) plus `ask_user_question`.
- **Standalone External MCP (`cutroom-mcp`, 34 tools)**: Exposes `video_motion_read`, `video_motion_begin`, `video_motion_object`, `video_motion_inspect`, `video_motion_finish`, `video_motion_cancel` (and `video_scene3d_*`), WITHOUT `video_motion_propose` or `video_motion_part_*`. Pass `replaceActiveDraft: true` (or call `video_motion_cancel`) when reworking an active draft.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] 1 cohesive Materiality Family + continuous spatial transitions + living 2.5D/3D mechanisms; zero dark card walls or static AI stickers.
- [ ] Zero system emojis on canvas; zero misaligned callout boxes on screen recordings (clean `sampleCam` / `cameraClips` zoom only).
- [ ] Official SVG `<path>` or 2× Retina `data:` logos only; deterministic `mulberry32(seed)` PRNG (zero `Math.random()`).
- [ ] `video_motion_inspect({ includeMobileCheck: true })` verified on **`audit.issues`** (0 `error`, `>= 28px` body at 1080p) AND `video_inspect_frames({ target: "timeline", times })` verified for zero subtitle / `stage_pip` overlap.

**Master Index & 10 Cutroom-Native Materiality Families** (`skill("motion-director", reference="references/styles/file.md#ID")`):

- [references/styles/style-index.md](references/styles/style-index.md) — `#INDEX` 3-Axis Routing Matrix (10 Families × Motion Grammar × Palettes)
- [references/styles/industrial-hardware.md](references/styles/industrial-hardware.md) — `#IH1` Braun Ceramic/Obsidian, `#IH2` Glass Product & Clean Light, `#IH3` Luminance Alternation
- [references/styles/chinese-traditional-craft.md](references/styles/chinese-traditional-craft.md) — `#CN1` Polar `destination-out` Paper-Cut, `#CN2` Xuan-Paper Ink Wash, `#CN3` Dunhuang Mineral & Shadow Puppet
- [references/styles/editorial-ink-paper.md](references/styles/editorial-ink-paper.md) — `#EI1` Paper-and-Ink World, `#EI2` Double-Pass Pen-Tip Whiteboard, `#EI3` Physical Enamel Briefing Wall
- [references/styles/comic-cel-and-cinematic.md](references/styles/comic-cel-and-cinematic.md) — `#CC1` Hero Comic Halftone & Page-Flip, `#CC2` 12fps Cel Line Boil, `#CC3` 1-Point Atmospheric Rain/Depth Cinema
- [references/styles/live-ui-product.md](references/styles/live-ui-product.md) — `#UI1` 2.5D Live Window & Cursor, `#UI2` Terminal-to-Canvas MCP Arc, `#UI3` Clean `sampleCam` Screen-Recording Zoom
- [references/styles/data-telemetry.md](references/styles/data-telemetry.md) — `#DT1` Tabular Telemetry & FinOps Charts, `#DT2` Spatial Maps & Flow Fields, `#DT3` 3Blue1Brown Morphing & Acoustic Terrain
- [references/styles/kinetic-typography.md](references/styles/kinetic-typography.md) — `#KT1` Swiss Grid & Magazine Cover Palettes, `#KT2` Flash Cuts & Split-Flap Counters, `#KT3` 1080p & 390px Floors
- [references/styles/tactile-collage-material.md](references/styles/tactile-collage-material.md) — `#TC1` Cached Paper Grain & Risograph, `#TC2` Layered Pop-Up Lightbox, `#TC3` Optical Dither & Radar
- [references/styles/mechanical-3d-objects.md](references/styles/mechanical-3d-objects.md) — `#M3D1` CSS `preserve-3d` Living Apparatus Library, `#M3D2` Native `cm.webgl` `THREE` PBR Continuous Gallery, `#M3D3` Cutaway & 3D Phone QA
- [references/styles/presenter-and-narrative.md](references/styles/presenter-and-narrative.md) — `#PN1` `stage_pip` Presenter Framing, `#PN2` Multi-Pose Parametric Banter Mascot Rig, `#PN3` Archival & Depth-Ring Crowd

**4 Core Craft Manuals** (`skill("motion-director", reference="references/file.md#ID")`):

- [references/craft-3d-and-logos.md](references/craft-3d-and-logos.md) — `#L1` Offline Logo Pipeline, `#L2` 20-Layer `sculptLogo3D`, `#L3` Dual 3D Engines (`preserve-3d` vs `cm.webgl` `THREE`), `#L4` Depth-Ring Anti-Clipping
- [references/craft-progressive-ui.md](references/craft-progressive-ui.md) — `#U1` `growPath` & Empty-Slot Drop, `#U2` 2.5D Live UI & `sampleCam` Zoom, `#U3` Continuous World Matrix, `#U4` Physical Apparatus Table
- [references/sandbox-runtime-contract.md](references/sandbox-runtime-contract.md) — `#S1` Signature & `mulberry32(seed)`, `#S2` DOM Cloning & Once-Cached Textures, `#S3` Native `cm.webgl` `THREE` Contract, `#S4` Safe Zones & Graded Audit, `#S5` Project Trials and Local Review
- [references/motion-patterns-1080p.md](references/motion-patterns-1080p.md) — `#P1` One-Take Camera Physics (`camZ`/`camX`, Focal Kick, Shake), `#P2` Seeded Particle Rejection-Sampling & Glyph Morph, `#P3` Living Physical Apparatus & Conduit Patterns

For an exact style, read the `source` path returned by `video_resource_read(mode="detail")` (crafted sharded recipes live in `references/draw-crafted/*.md#<ID>`; base recipes and shared helpers live in [references/draw.md](references/draw.md)), then read `#shared` and each listed part by fragment from `references/draw.md`. Use a 1920×1080 canvas. Concatenate `const params={zoom:1,speed:1};`, shared, ordered parts and the scene body. For project=true prefix the first cm.webgl call with `const view=`. Most demos run for 180 frames. EV1 lasts 270 frames and EV2 lasts 360 frames. Use the native durations below for MF1 and MF2. Adapt timing and subject to the narration and review the new composite.

Read a single drawing volume at the ID returned by detail. For an exact reproduction read the same ID from the [base labels](data/draw.zh-CN.json) or, for draw-crafted, the [crafted labels](data/crafted.zh-CN.json). A token like @{t1} represents a literal glyph run in the drawing. Replace it only with the corresponding literal Han characters or full-width punctuation. Use @{beat1} and subsequent beat labels as display metadata. Omit both lookups for an original adaptation that needs no example copy. [Family names](data/families.zh-CN.json) use family IDs. The [localized display terms](data/labels.zh-CN.json) include search facets and model filenames.

<!-- draw-volumes -->

[benchmark](references/draw-crafted/benchmark.md) · [native-01](references/draw-crafted/native-01.md) · [native-02](references/draw-crafted/native-02.md) · [native-03](references/draw-crafted/native-03.md) · [series-h](references/draw-crafted/series-h.md) · [series-k-01](references/draw-crafted/series-k-01.md) · [series-k-02](references/draw-crafted/series-k-02.md) · [series-k-03](references/draw-crafted/series-k-03.md) · [series-k-04](references/draw-crafted/series-k-04.md) · [series-m-01](references/draw-crafted/series-m-01.md) · [series-m-02](references/draw-crafted/series-m-02.md) · [series-m-03](references/draw-crafted/series-m-03.md) · [series-m-04](references/draw-crafted/series-m-04.md) · [series-o-01](references/draw-crafted/series-o-01.md) · [series-o-02](references/draw-crafted/series-o-02.md) · [series-o-03](references/draw-crafted/series-o-03.md) · [series-o-04](references/draw-crafted/series-o-04.md) · [series-o-05](references/draw-crafted/series-o-05.md) · [series-o-06](references/draw-crafted/series-o-06.md) · [series-o-07](references/draw-crafted/series-o-07.md) · [series-o-08](references/draw-crafted/series-o-08.md) · [series-o-09](references/draw-crafted/series-o-09.md) · [series-o-10](references/draw-crafted/series-o-10.md) · [series-r](references/draw-crafted/series-r.md) · [series-x-01](references/draw-crafted/series-x-01.md) · [series-x-02](references/draw-crafted/series-x-02.md) · [series-x-03](references/draw-crafted/series-x-03.md) · [series-z-1](references/draw-crafted/series-z-1.md) · [series-z-2](references/draw-crafted/series-z-2.md)

<!-- end-draw-volumes -->

**MotionFace.** Read references/draw.md#MF1 for the 900-frame hand-drawn editing vignette or references/draw.md#MF2 for the 60-frame fisheye message with moire and vignette. Both run at 30 fps. MF2 preserves a 1080 by 1102 message plane inside the stage. Preserve that framing.

Use the [localized catalog](data/catalog.zh-CN.json) for original display names, example terms and attribution. Read a single ID. Treat sample prompts as reference material within the current scope.

**Full 342-Style Community Prompt Catalog (376 total including 32 Cutroom native styles and two MotionFace scenes)** — load any exact style ID on demand via `skill("motion-director", reference="references/catalog/<file>#<ID>")` (e.g. `references/catalog/series-ag.md#B6`, `references/catalog/series-z.md#Z5`, `references/catalog/series-m.md#M18`):

- [references/catalog/series-ag.md](references/catalog/series-ag.md) — Series A–G Code Samples + One-Take `#B6` (27 styles: `#A1`..`#G2`, `#B6`)
- [references/catalog/series-m.md](references/catalog/series-m.md) — Series M Dynamic & Explainer Grammar (40 styles: `#M1`..`#M40`)
- [references/catalog/series-k.md](references/catalog/series-k.md) — Series K Cartoon & Character Aesthetics (38 styles: `#K1`..`#K38`)
- [references/catalog/series-z.md](references/catalog/series-z.md) — Series Z Chinese Traditional Craft (15 styles: `#Z1`..`#Z15`)
- [references/catalog/series-h.md](references/catalog/series-h.md) — Series H Ready-Made Editorial Layouts (12 styles: `#H1`..`#H12`)
- [references/catalog/series-l-1.md](references/catalog/series-l-1.md) (`#L1`..`#L7`), [references/catalog/series-l-2.md](references/catalog/series-l-2.md) (`#L8`..`#L17`), [references/catalog/series-l-3.md](references/catalog/series-l-3.md) (`#L18`..`#L29`), [references/catalog/series-l-4.md](references/catalog/series-l-4.md) (`#L30`..`#L41`), [references/catalog/series-l-5.md](references/catalog/series-l-5.md) (`#L42`..`#L52`), [references/catalog/series-l-6.md](references/catalog/series-l-6.md) (`#L53`..`#L59`) — Series L Visual Evidence & Multi-Genre Craft (59 styles)
- [references/catalog/series-v.md](references/catalog/series-v.md) — Series V MG Motion Graphics (15 styles: `#V1`..`#V15`)
- [references/catalog/series-x.md](references/catalog/series-x.md) — Series X Code-Video Motion Styles (31 styles: `#X1`..`#X31`)
- [references/catalog/series-r.md](references/catalog/series-r.md) — Series R Cinematic & Cyberpunk References (7 styles: `#R1`..`#R7`)
- [references/catalog/series-o-1.md](references/catalog/series-o-1.md) (`#O1`..`#O45`), [references/catalog/series-o-2.md](references/catalog/series-o-2.md) (`#O46`..`#O90`), [references/catalog/series-o-3.md](references/catalog/series-o-3.md) (`#O91`..`#O98`) — Series O Classic Cinema Visual Styles (98 styles)
- [references/catalog/attribution.md](references/catalog/attribution.md) — Open-source attribution & free-sharing terms

### Isolate embedded Three.js models

For trusted local copies run node desktop/scripts/extract-three.mjs TIMELINE_JSON NEW_DIRECTORY --blend from the Cutroom repository. Select the representative pose with --frame=N. Inspect manifest.json warnings. Groups are candidates, including nested parts. Verify the standalone createModel(THREE) module in a fresh isolated browser. Register each complete editable .blend together with its .mjs and .glb in production/ as one source, use 24 fps and render [0,0.125) for the three views. Submit pilotId and the exact review digest via video_resource_collect, obtain an independent reviewOnly child check before reuse. Look up approved entries with kind=component. Never promote isolated parts as a complete character or assume a static pose retains its animation rig.
