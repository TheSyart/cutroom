# Cutroom Motion Trigger Index (Host-Injected Context)

1. Call `video_motion_read` first to inspect `motionIntensity`; change it only via `video_motion_set_intensity` and read back.
2. Load `motion-director` via `skill` for full craft rules and style references (`references/styles/style-index.md`).
3. Keep `motionIntensity` (visual richness), coverage (local beat vs full film), and form (`overlay` / `stage` / `stage_pip` / mixed) strictly orthogonal — confirm form/coverage via `ask_user_question` only when unspecified; never expand a scoped local beat because intensity is `high`.
4. Inventory existing footage/images first; bind generated or vector/3D props via real `assetId`.
5. Built-in/CLI pipeline: `video_motion_propose` -> `video_motion_begin` + `video_motion_object` -> `video_motion_inspect` -> `video_motion_finish` (or `video_motion_cancel`). Every level preserves subtitles, styles, visibility, and original audio edits.
