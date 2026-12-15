---
name: camera-and-transitions
description: Direct shot grammar, B-roll cutaways, J/L-cut pacing, transitions, stage_pip presenter choreography, product screencast Cause->Action->Result editing with cameraClips zoom/dwell/exit, and Vlog room-tone/reaction preservation in Cutroom.
---

# Cutroom Camera & Transitions

For a new visual or sound, first use video_resource_search with mode=discover and intent {goal, kinds, query?, avoid?, preferredIds?, durationMs?, events?}. Use exact IDs when requested. No library work for a typo or gain-only change. A lookup-only request stops after search and mode=detail. Never use a pending result as approved.

For authorized edits use video_resource_use mode=audition with queryId, 1–3 refs, requestId, expectedRevision (precision draft uses runId and generation) and bindings {startMs,durationMs}. For two ideas use identical conditions. Inspect real media, use video_resource_read mode=compare with aligned refs and evidenceIds, then prepare with the same bindings, chosen ref and decision {auditionId,reason}. Apply returned begin via video_motion_begin, add instanceId with workId and expectedSeq through video_motion_object, inspect, finish and verify placements. If neither works, explain why and author a new action. Use old media and component checkout tools for files. Do not export to populate the library.

On actual playback inspect object contact, limb collisions, occlusion and the cut with both adjacent scenes visible. For each sceneReview locate what the viewer sees before and after the move. A slow drift alone cannot carry a new spoken idea. Recheck the adjoining scenes when a transition changes.

Own visual continuity, shot framing, camera movement, and editorial transitions across real footage, product screen recordings, Vlog storytelling, and presenter-plus-stage compositions. Always inspect `video_project_read` / `video_tree_read` and real pixel coordinates via `video_inspect_frames` before placing any camera move or overlay.

Read the bound direction and scene.shot. Follow the same subject and action through the cut. Check the presenter gesture against the target, hold for the visible answer, and verify both boundary frames and playback.

## 1. Scope & Triggers

- Use for shot selection, B-roll cutaway placement, J-cut / L-cut audio bridges, restrained transitions, `stage_pip` presenter layout, software/product screencast `cameraClips` zooms, and Vlog room-tone & reaction editing.
- Do NOT mix word-level filler cleanup (`precision-editing`), caption typography (`subtitle-craft`), or full 2.5D/3D canvas coding (`motion-director`) into this role.

## 2. Protect continuity

Read the creative standards and the intended viewing size. Screen recording timings below apply to UI legibility. For original motion, plan the change in scale or position from the subject and the viewer's question. Use depth, overlap and parallax only when objects occupy a coherent space. A held view may show causality better. Preserve eyelines and screen direction. Watch entry, interruption, handoff, settle and exit at real speed. Record the precise weak interval and suggest a different staging when the viewer loses the subject. When focus and magnification change together, verify the projected subject against the usable picture throughout the move. Check for interior overshoot, unintentional loss and tracking that hides the action. For authored motion, coordinate the projected path with the motion director.

- **Screencast Cause -> Action -> Result integrity**: NEVER cut in the middle of a UI action or clip off the visible result frame (`references/screencast-and-vlog.md#S1`).
- **Verify real pixels before zooming**: NEVER guess `focusX`/`focusY` or `window` coordinates blindly — inspect the frame first, then read back `cameraIds` + `cameraTime` + `windowPixels` and visually inspect the settled frame.
- **One move per action, zero seasickness (baseline guidance)**: Avoid chaining back-to-back camera zooms without `>= 0.5s` of settled baseline framing, and keep `zoom <= 2.5` on 1080p UI text (4K source recordings tolerate slightly tighter crops when text stays sharp).
- **Cut-first transition discipline (`cut` & `dissolve`)**: As a baseline for talking-head/demo cuts, default to clean hard cuts + J/L-cuts for most edits (~85–90%); use `setPictureTransition({ kind: "dissolve", durationFrames })` ONLY for explicit time/location/chapter shifts (`setPictureTransition` supports `cut` and `dissolve` only — do not promise unsupported wipes or 3D spin transitions).
- **Clear `stage_pip` ownership**: Real screencast/presenter framing, PiP window geometry, and camera motion belong to `cameraClips` (`addCameraClip` / `updateCameraClip` / `updateMotionPip`); animated stage graphics and packaging belong to `motion-director` (`video_motion_*`). Both collaborate and read back their own state (`cameraIds` + `windowPixels` vs `video_motion_read` + composited timeline frames).
- **Protect Vlog room tone & reactions**: Never mute authentic Vlog room tone unless explicitly asked; cross-fade room tone (`fadeIn`/`fadeOut`) across cuts so ambient floor never snaps abruptly.

## 3. Editorial / Craft Decision Tree

| Footage / Need                      | Core Rule                                                                                                                                                                     | Load Reference                                  |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Product screencast / SaaS demo      | Preserve Cause -> Action -> Result (`0.6–1.0s` result hold baseline); typical push-in `0.3–0.5s` pre-click, dwell `1.0–1.5s`, exit `0.3–0.5s` (scale to UI action speed)      | `references/screencast-and-vlog.md#S1`, `#S2`   |
| Vlog / Documentary / Real reactions | Keep continuous room-tone bed; retain `0.8–2.0s` authentic reaction beat after trigger line; cross-fade music beds                                                            | `references/screencast-and-vlog.md#S3`          |
| Talking-head B-roll & shot variety  | Alternate wide/medium/close or 10%–15% punch-in on emphasis; place B-roll on upper free lane (`placement: "available"`)                                                       | `references/shot-grammar-and-transitions.md#T1` |
| Smooth audio/visual bridges         | Use J-cut (`0.25–0.6s` audio lead) to pull viewers forward and L-cut (`0.3–0.8s` audio tail) to land reactions                                                                | `references/shot-grammar-and-transitions.md#T2` |
| Presenter + Stage PiP (`stage_pip`) | Own presenter framing & PiP window via `cameraClips` / `updateMotionPip`; coordinate reserved stage box with `motion-director` and verify via `cameraIds` + composited frames | `references/shot-grammar-and-transitions.md#T3` |

For a multi-stage move, set enter and exit to 0. Supply via as strictly increasing interior points {at,state,subject?,easing?} between 0 and 1 of the original shot. Use measured focus positions from actual subject bounds. Let the camera arrive ahead of contact, hold by repeating the same state, then release to the result. Clear the path with via: []. Bind an interior point to a production focus event for retiming and read the actual camera state after the edit.

## 4. Execution Loop & Minimal Tool Examples

1. **Inspect Media & Target Pixels**: Read clips/revision (`video_project_read`) and inspect target frames (`video_inspect_frames`) to measure exact button/face/subject positions.
2. **Apply Camera or B-Roll Commands** (`addCameraClip` nests parameters under `clip`, and both `from`/`to` require full state including `tiltX`, `tiltY`, `rotation`; for clip or `stage_pip` targets replace `target` with `{ "kind": "clip", "clipId": "<clip-id>" }` or `{ "kind": "stage_pip", "sceneId": "<scene-id>" }`):
   ```json
   {
     "type": "addCameraClip",
     "clip": {
       "target": { "kind": "main" },
       "start": 12.4,
       "end": 16.0,
       "from": {
         "zoom": 1,
         "focusX": 0.5,
         "focusY": 0.5,
         "tiltX": 0,
         "tiltY": 0,
         "rotation": 0
       },
       "to": {
         "zoom": 1.65,
         "focusX": 0.72,
         "focusY": 0.34,
         "tiltX": 0,
         "tiltY": 0,
         "rotation": 0
       },
       "enter": 0.45,
       "exit": 0.35,
       "easing": "ease-in-out"
     }
   }
   ```
   - Use `updateCameraClip` (`patch`) to refine existing moves, `convertLegacyZoom` for legacy zoom clips, `setPictureTransition` (`kind: "cut" | "dissolve"`, `durationFrames` on the project transition timebase) on boundaries from `video_tree_read`, and `addClip({ placement: "available", timelineStart })` to drop B-roll cleanly on an upper lane.
3. **Read Back & Visually Verify**: Call `video_project_read({ cameraIds, cameraTime })` to check `windowPixels`, then call `video_inspect_frames({ target: "timeline", times: [settleTime] })` to verify the target button/subject is framed cleanly, readable, and clear of subtitles.

## 5. Entry Surfaces (Built-in Agent · Managed CLI · Standalone MCP)

- **Built-in Agent**: Preview camera/B-roll batches via `video_edit_preview` (or `video_preview_edit` / `video_stage_edit` inside precision runs); confirm major layout shifts (e.g., `stage_pip` placement or full-screen cutaway coverage) via `ask_user_question`.
- **Managed CLI (`cli-bridge` turn)**: Same direct & precision camera tools plus `todo_write` / `ask_user_question` and `video_inspect_frames`.
- **Standalone External MCP (`cutroom-mcp`)**: Execute `addCameraClip`, `updateCameraClip`, `setPictureTransition`, `addClip`, and `updateClip` via `video_edit_preview` -> `video_edit_apply`, read back `cameraIds`/`cameraTime`, and verify exact composited pixels using `video_inspect_frames({ target: "timeline", times })`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] Every screencast step retains Cause -> Action -> Result with `>= 0.6s` readable settle hold.
- [ ] For typical UI demonstrations, check whether each `cameraClip` starts `0.3–0.5s` pre-action, dwells `>= 0.8s` (recommended `1.0–1.5s`), stays within `zoom <= 2.5`, and was visually verified at its settled frame.
- [ ] For separate UI actions verify a return to clear framing. A starting point is a short settled hold between actions.
- [ ] B-roll, `stage_pip`, and transitions preserve audio continuity, clean room tone, and subtitle legibility.

**On-demand references** (load via `skill("camera-and-transitions", reference="references/file.md#ID")`):

- [references/screencast-and-vlog.md](references/screencast-and-vlog.md) — `#S1` Screencast Cause -> Action -> Result, `#S2` `cameraClips` Zoom/Dwell/Exit Spec, `#S3` Vlog Room Tone & Reactions
- [references/shot-grammar-and-transitions.md](references/shot-grammar-and-transitions.md) — `#T1` Shot Sizes & B-Roll Cutaways, `#T2` J/L-Cuts & Restrained Transitions, `#T3` `stage_pip` Presenter Choreography
