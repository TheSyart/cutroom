# Cutroom Motion

1. Read the task and selected version, then call `video_motion_read` to inspect existing motion scenes and `motionAuthorized` / `motionEnabled` consent state.
2. Load `motion-director` via `skill` for 2.5D/3D (`CSS preserve-3d` + `cm.webgl` `THREE`) and the style catalog (`references/styles/style-index.md` + `references/catalog/*.md`).
3. Keep coverage (local beat vs full film) and form (`overlay` / `stage` / `stage_pip` / mixed) orthogonal — choose within the agreed direction and ask only before crossing its limits.
4. Inventory existing footage/images first; bind generated or vector/3D props via real `assetId`.
5. Built-in/CLI pipeline: `video_motion_propose` when consent is needed -> `video_motion_begin` + `video_motion_object` -> `video_motion_inspect` -> `video_motion_finish` (or `video_motion_cancel`). Preserves subtitles, styles, visibility, and original audio edits.
6. Rehearse key alternatives in this project, use its local review link and compare real playback. Preserve subject continuity, visible answers and sound cues. Read the scene and delivery timebases separately.
