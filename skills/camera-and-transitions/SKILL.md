---
name: camera-and-transitions
description: Direct shot grammar, B-roll cutaways, J/L-cut pacing, transitions, stage_pip presenter choreography, product screencast Cause->Action->Result editing with cameraClips zoom/dwell/exit, and Vlog room-tone/reaction preservation in Cutroom.
---

# Cutroom Camera & Transitions

## Make the camera reveal information

Try a fixed reference first. What is visible up close and what new relationship appears at a distance? If a push merely magnifies the same sentence, hold the camera and let the subject act. Following too closely can cancel apparent motion. Use real depth layers for a reveal, with a recognizable anchor across scale changes.

Look for the earliest framing that makes the opening relationship legible. If nothing happens in the first three seconds, begin with an action or contrast. Occlusion, distance or parallax can expose the second piece of information. Choose the final framing for its consequence. Let the subject finish, bring the move forward or reduce it when it competes with the result. Preserve the required closing information.

## Carry attention across a cut

Identify the last recognizable subject, its first counterpart and the relationship about to be revealed. Carry position, direction, material, shape or a gaze target through the cut. Let the reason for a reversal appear. When moving from a photograph to a graph, highlight the sample, reduce it to a point, then unfold the other points. Keep a shared scale for the comparison so a push cannot imply false acceleration.

Use a stable shot for readings. Do not stack a second push on an animated camera. Watch the entire action and at least half a second on both sides. Check axis, collisions, occlusion, drift, velocity and the return to the wide view. If the subject cannot be identified with captions hidden, mark discontinuous and repair the adjoining shots first.

Own footage and PiP framing. Leave virtual cameras inside authored scenes to the motion director. Never reorder speech to make a visual cold open.

For new assets follow the shared director resource protocol. Reuse valid same-scope discovery evidence. Skip discovery for gain or spelling changes. Lookup-only stops before audition.

Delegate motion audition and placement to `motion-director` and audio selection to `audio-designer`. Never treat pending assets as approved.

On actual playback inspect object contact, limb collisions, occlusion and the cut with both adjacent scenes visible. For each sceneReview locate what the viewer sees before and after the move. A slow drift alone cannot carry a new spoken idea. Recheck the adjoining scenes when a transition changes.

Own visual continuity, shot framing, camera movement, and editorial transitions across real footage, product screen recordings, Vlog storytelling, and presenter-plus-stage compositions. Always inspect `video_project_read` / `video_tree_read` and real pixel coordinates via `video_inspect_frames` before placing any camera move or overlay.

Read the bound direction and scene.shot. Follow the same subject and action through the cut. Check the presenter gesture against the target, hold for the visible answer, and verify both boundary frames and playback.

## Choose by purpose, then medium and technique

Read the [shot library](references/shot-library.md) by ID, for example references/shot-library.md#CAM08. It covers nine basic and six scene-based spatial demonstrations plus four flat, layered or cross-shot studies. Use the [localized terms](data/shots.zh-CN.json) for display and filter values. For an open brief start with the intended discovery. Use video_resource_search in discover mode with kinds set to ["shot"], then filter by purpose, medium or technique and inspect the versioned result. A request to see examples stops at preview.

- A single photograph or recording permits a crop within visible pixels. Protect resolution and surrounding context. One frontal view cannot supply a hidden side.
- In layered 2D, adjust the relevant layer or surrounding emphasis. Preserve the scale of a quantitative comparison. A layer move and a camera move are separate choices.
- Read a 3D scene with video_scene3d_read and use video_scene3d_edit for an authorized camera change. Read custom objects and versions through video_motion_read. Leave scene cameras to the motion director. Keep footage and picture-in-picture framing separate.
- A match cut or occlusion describes the relation between two shots. Test both endpoints and the handoff, even when the sources use different media.

Adapt the amplitude and duration to the real subject and available speech. Leave white models and preview films in the library. Check timing, locks and bindings. Cite the exact reference and rationale with the motion brief, production pilot or director handoff. Read back from the other side and verify undo.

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
