---
name: camera-and-transitions
description: Direct shot grammar, B-roll cutaways, J/L-cut pacing, transitions, stage_pip presenter choreography, product screencast Cause->Action->Result editing with cameraClips zoom/dwell/exit, and Vlog room-tone/reaction preservation in Cutroom.
---

# Cutroom Camera & Transitions

Own visual continuity, shot framing, camera movement, and editorial transitions across real footage, product screen recordings, Vlog storytelling, and presenter-plus-stage compositions. Always inspect `video_project_read` / `video_tree_read` and real pixel coordinates via `video_inspect_frames` before placing any camera move or overlay.

## 1. Scope & Triggers

- Use for shot selection, B-roll cutaway placement, J-cut / L-cut audio bridges, restrained transitions, `stage_pip` presenter layout, software/product screencast `cameraClips` zooms, and Vlog room-tone & reaction editing.
- Do NOT mix word-level filler cleanup (`precision-editing`), caption typography (`subtitle-craft`), or full 2.5D/3D canvas coding (`motion-director`) into this role.

## 2. Hard Redlines

- **Screencast Cause -> Action -> Result integrity**: NEVER cut in the middle of a UI action or clip off the visible result frame (`references/screencast-and-vlog.md#S1`).
- **Verify real pixels before zooming**: NEVER guess `focusX`/`focusY` or `window` coordinates blindly — inspect the frame first, then read back `cameraIds` + `cameraTime` + `windowPixels` and visually inspect the settled frame.
- **One move per action, zero seasickness**: Never chain back-to-back camera zooms without `>= 0.5s` of settled baseline framing, and avoid `zoom > 2.5` on 1080p UI text (soft/blurry).
- **Cut-first transition discipline**: Use clean hard cuts + J/L-cuts for 90% of edits; reserve dissolves/wipes for explicit time/location/chapter shifts — never spam flashy 3D spin transitions.
- **Protect Vlog room tone & reactions**: Never mute authentic Vlog room tone unless explicitly asked; cross-fade room tone (`fadeIn`/`fadeOut`) across cuts so ambient floor never snaps abruptly.

## 3. Editorial / Craft Decision Tree

| Footage / Need | Core Rule | Load Reference |
| --- | --- | --- |
| Product screencast / SaaS demo | Preserve Cause -> Action -> Result (`0.6–1.0s` result hold); push in `0.3–0.5s` pre-click, dwell `1.0–1.5s`, exit `0.3–0.5s` | `references/screencast-and-vlog.md#S1`, `#S2` |
| Vlog / Documentary / Real reactions | Keep continuous room-tone bed; retain `0.8–2.0s` authentic reaction beat after trigger line; cross-fade music beds | `references/screencast-and-vlog.md#S3` |
| Talking-head B-roll & shot variety | Alternate wide/medium/close or 10%–15% punch-in on emphasis; place B-roll on upper free lane (`placement: "available"`) | `references/shot-grammar-and-transitions.md#T1` |
| Smooth audio/visual bridges | Use J-cut (`0.25–0.6s` audio lead) to pull viewers forward and L-cut (`0.3–0.8s` audio tail) to land reactions | `references/shot-grammar-and-transitions.md#T2` |
| Presenter + Stage PiP (`stage_pip`) | Lock presenter safe corner/side margin, avoid subtitle/chart collisions, verify via `updateMotionPip` + frames | `references/shot-grammar-and-transitions.md#T3` |

## 4. Execution Loop & Minimal Tool Examples

1. **Inspect Media & Target Pixels**: Read clips/revision (`video_project_read`) and inspect target frames (`video_inspect_frames`) to measure exact button/face/subject positions.
2. **Apply Camera or B-Roll Commands**:
   ```json
   {
     "type": "addCameraClip",
     "target": { "kind": "main" },
     "start": 12.4,
     "end": 16.0,
     "from": { "zoom": 1, "focusX": 0.5, "focusY": 0.5 },
     "to": { "zoom": 1.65, "focusX": 0.72, "focusY": 0.34 },
     "enter": 0.45,
     "exit": 0.35,
     "easing": "ease-in-out"
   }
   ```
   - Use `updateCameraClip` (`patch`) to refine existing moves, `convertLegacyZoom` for legacy zoom clips, and `addClip({ placement: "available", timelineStart })` to drop B-roll cleanly on an upper lane.
3. **Read Back & Visually Verify**: Call `video_project_read({ cameraIds, cameraTime })` to check `windowPixels`, then call `video_inspect_frames({ target: "timeline", times: [settleTime] })` to verify the target button/subject is framed cleanly, readable, and clear of subtitles.

## 5. Built-in Agent vs External MCP

- **Built-in Agent**: Preview camera/B-roll batches via `video_edit_preview` (or `video_preview_edit` / `video_stage_edit` inside precision runs); confirm major layout shifts (e.g., `stage_pip` placement or full-screen cutaway coverage) via `ask_user_question`.
- **External MCP**: Execute `addCameraClip`, `updateCameraClip`, `addClip`, and `updateClip` via `video_edit_preview` -> `video_edit_apply`, and verify exact composited pixels using `video_inspect_frames({ target: "timeline", times })`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] Every screencast step retains Cause -> Action -> Result with `>= 0.6s` readable settle hold.
- [ ] Every `cameraClip` starts `0.3–0.5s` pre-action, dwells `>= 0.8s` (recommended `1.0–1.5s`), stays within `zoom <= 2.5`, and was visually verified at its settled frame.
- [ ] Adjacent camera clips keep `>= 0.5s` baseline framing buffer.
- [ ] B-roll, `stage_pip`, and transitions preserve audio continuity, clean room tone, and subtitle legibility.

**On-demand references** (load via `skill("camera-and-transitions", reference="references/file.md#ID")`):
- [references/screencast-and-vlog.md](references/screencast-and-vlog.md) — `#S1` Screencast Cause -> Action -> Result, `#S2` `cameraClips` Zoom/Dwell/Exit Spec, `#S3` Vlog Room Tone & Reactions
- [references/shot-grammar-and-transitions.md](references/shot-grammar-and-transitions.md) — `#T1` Shot Sizes & B-Roll Cutaways, `#T2` J/L-Cuts & Restrained Transitions, `#T3` `stage_pip` Presenter Choreography
