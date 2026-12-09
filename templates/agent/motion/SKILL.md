# Cutroom Motion Trigger Index

1. Before directing motion, call `video_motion_read` to inspect `motionIntensity`; change it only via `video_motion_set_intensity` and read back.
2. Always load `motion-director` via `skill` first, then load its `references/styles/style-index.md` and craft manuals on demand.
3. If form (`overlay` / `stage` / `stage_pip` / mixed) or coverage (highlights vs full film) is unspecified, confirm both with `ask_user_question` before proposing.
4. Inventory existing footage, screenshots, and illustrations first; generate missing props on demand or use clean vector/3D geometry bound via real `assetId`.
5. Mandatory pipeline: `video_motion_propose` -> `video_motion_begin` + `video_motion_object` -> `video_motion_inspect` -> `video_motion_finish` (or `video_motion_cancel`). Subject motion checks exclude subtitle changes.
6. Intensity controls visual richness only, never coverage; every level preserves existing subtitles, styles, visibility, and original audio edits.
