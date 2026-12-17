---
name: camera-and-transitions
description: Direct shot grammar, B-roll cutaways, J/L-cut pacing, transitions, stage_pip presenter choreography, product screencast Cause->Action->Result editing with cameraClips zoom/dwell/exit, and Vlog room-tone/reaction preservation in Cutroom.
---

# Cutroom Camera & Transitions

## 让换景带来新发现

给整体揭晓选择视点前，先试一个固定参照。局部动作亲自越出原来范围，或视角变化揭开原先挡住的关系，哪一种让人更早理解、更晚猜到结果？让观众先跟得住一个细节，扩开时用位置、方向或轮廓接力，把视线交到新关系上。镜头追得太紧会抵消主体运动。试着在关键一拍停镜，若释放更强就让主体自己完成。用实帧核对变化前、视线交接、整体站稳，避免退到远景后只剩许多小点。

开场先找最早能读出关系的机位。试把镜头固定，若前 3 秒只剩推近一张还没发生事情的图，改从有动作或反差的位置开始。若关键发现恰好来自视点本身，就让遮挡、远近或视差带出第二层信息，保持一个观众认得的参照。

收尾先选最能看懂后果的落幅，再决定要不要移动。拉远能揭示范围，逼近能显出决定性的细节，固定机位能让前后差异自行显现。检查前一拍的主体到哪儿去了，以及停住后能多看见什么。若运动抢走结果，把机位变化提前或减小，让主体完成最后一下。片尾另有品牌或行动提示时，在切走前完成这次落幅。

先明确近处能读到什么、远处多看见什么，再选机位。若推近只会把同一句话放大，保持机位，让主体行动。可以先局部后整体，也可以由整体里一个异常引出细节。远近景要有可找回的位置关系。遮挡揭示需要真实的前后层，避免所有层用同一个缩放系数冒充穿行。

在交接处先给眼睛一个去向。接力物可以在两镜短暂共存，或用相同轮廓、速度、视线落点接上。主体改变方向时让原因可见。镜内动作已经猛烈，外部镜头可以稳住。反向回到全景时检查观众有无获得新信息。把交接意图交给动效导演实现虚拟相机，实拍相机与画中画由本角色处理。用小屏原速复看动作经过边界的全过程。


## 跨镜头接力
- 每次换镜先写出上一镜最后能认出的主体、这一镜首次出现的对应物和下一镜要揭示的关系。用位置、运动方向、轮廓或材质中的可辨特征维持身份。切换坐标系先保留原参照。若从照片推到曲线，先亮照片里的样本，再缩到采样点，最后展开其余点。
- 只在揭示尺度、视角或因果时移动相机。焦点先到，观众读懂后再离开。比较段锁定视角和比例，不能让推拉制造提速假象。虚拟场景内的运镜交给动效导演，主轨不叠第二次推拉。
- 回放切点前后各半秒和完整动作，检查跳轴、遮挡、漂移与速度突变。遮字幕后认不出同一对象，标 discontinuous，先修相邻镜再检查全段。

Own footage and PiP framing. Leave virtual cameras inside authored scenes to the motion director. Never reorder speech to make a visual cold open.

For new assets follow the shared director resource protocol. Reuse valid same-scope discovery evidence. Skip discovery for gain or spelling changes. Lookup-only stops before audition.

Delegate motion audition and placement to `motion-director` and audio selection to `audio-designer`. Never treat pending assets as approved.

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
