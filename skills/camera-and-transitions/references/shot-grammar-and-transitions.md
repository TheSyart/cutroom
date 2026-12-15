# Shot Grammar, B-Roll, Transitions & `stage_pip` Manual

Load `#T1` for shot sizes and B-roll cutaway placement, `#T2` for J/L-cut bridges and transitions, and `#T3` for `stage_pip` presenter layout.

## Index

- `#T1` Shot Sizes, Jump-Cut Punch-Ins & B-Roll Cutaways
- `#T2` J-Cuts, L-Cuts & Restrained Transitions
- `#T3` `stage_pip` Presenter Choreography

### T1 · Shot Sizes, Jump-Cut Punch-Ins & B-Roll Cutaways

Plan a path in the subject's space first. Use shot.blocking.beats with increasing at in 0..1, action, focus and marks. Each mark carries subjectId, depth (front, middle, back) and normalized pre-camera x, y, width, height. Name the next subject in transferTo. Tie the actual cameraId to the shot. Check reviewHints for likely occlusion, lost framing and attention mismatches, then inspect actual motion. State an occlusionReason only for a deliberate reveal.

On a new addCameraClip or updateCameraClip use via with enter and exit zero. Each interior point has at, state and optionally passage. Use through to carry velocity across a waypoint, stop to settle, the same state twice to hold, or cut to hold the last state until an instantaneous change. Once any passage is set the path uses time-aware monotone interpolation. Unmarked interior points then flow through. Clip easing sets boundary slopes. Omit passage everywhere to preserve legacy easing. Read actual positions either side of joins with video_project_read cameraIds and cameraTime, then watch playback.

- **Beat-driven punch-ins**: On single-camera talking-head edits, apply a deliberate `1.08–1.18` zoom jump (never subtle `1.03` jitter) across hard editorial cuts or key thesis lines to hide jump cuts and reset viewer attention every 5–10 seconds.
- **B-roll placement**: Place visual proof, UI screenshots, charts, or cutaway footage on a free upper track using `addClip({ placement: "available", timelineStart })` so the underlying speech track stays continuous and unbroken.
- **B-roll duration**: Hold each cutaway `2.0–4.5s` (long enough to absorb, short enough to maintain momentum); cut in right as the speaker names the concept and exit cleanly at a clause boundary.
- **Match energy & color**: Avoid harsh exposure/aspect mismatches on B-roll; frame portrait inserts intentionally inside a styled card or clean crop rather than leaving ugly raw pillarboxes.

### T2 · J-Cuts, L-Cuts & Restrained Transitions

- **J-Cut (Audio leads video by `0.25–0.60s`)**: Let the next speaker or act's voice enter slightly before the picture switches to pull the viewer smoothly across scene boundaries.
- **L-Cut (Audio trails over next shot by `0.30–0.80s`)**: Hold the previous speaker's final phrase over a reaction shot, B-roll reveal, or environment shot to soften abrupt visual cuts.
- **Transition restraint (`setPictureTransition`: `cut` and `dissolve` only)**:
  - Within the same topic/scene: **hard cut** (`kind: "cut"`, 0ms) + `0.02s` audio micro-fades.
  - Across distinct time/location/chapter shifts: clean short cross-dissolve (`kind: "dissolve"`, baseline `0.25–0.60s`, converted on the reported transition timebase).
  - Never promise unsupported wipes or novelty 3D spin transitions.

### T3 · `stage_pip` Presenter Choreography

- **Division of ownership**: `camera-and-transitions` owns the real presenter/screencast camera framing and PiP window geometry (`addCameraClip` / `updateCameraClip` / `updateMotionPip`, read back via `video_project_read({ cameraIds, cameraTime })`); `motion-director` owns the authored 2.5D/3D stage content (`video_motion_*`).
- **Clear visual hierarchy**: In `stage_pip` mode, the authored 2.5D/3D stage owns 75%–85% of visual attention while the real speaker stays present in a crisp inset window.
- **Safe placement**: Anchor the presenter inset in an unobstructed corner or dedicated side rail (typically bottom-right or bottom-left above the subtitle safe line in `16:9`, or top/bottom dedicated band in `9:16`), leaving `>= 4%` edge margin.
- **Zero collision**: Never place motion headlines, key metrics, or captions behind the presenter inset; always reserve the presenter bounding box inside the motion scene's layout design and verify zero overlap with `video_motion_inspect` and `video_inspect_frames({ target: "timeline" })`.
- **Enter/exit smoothly**: Transition between full-frame presenter and `stage_pip` at natural sentence/act boundaries so the speaker never teleports mid-clause.
