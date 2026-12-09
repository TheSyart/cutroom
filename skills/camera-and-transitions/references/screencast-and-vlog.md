# Screencast & Vlog Editing Manual

Retention rules and surgical camera choreography for real software screen recordings and Vlog footage. Inspect the project and source frames first, then load `#S1`, `#S2`, or `#S3`.

## Index

- `#S1` Screencast Cause -> Action -> Result Retention
- `#S2` Local `cameraClips` Framing, Dwell & Verification
- `#S3` Vlog Room Tone & Reaction Shot Rules

### S1 · Screencast Cause -> Action -> Result Retention

- Every valid demonstration must retain three visible beats in continuity: **pre-action state (Cause)** -> **click/typing gesture (Action)** -> **visible UI feedback (Result)**. Never cut inside that triad.
- Retain loading spinners or progress frames whenever they prove the action actually triggered; cut only motionless dead waiting with zero state change. Never trim away the exact frames where the result appears.
- Hold the settled result frame for **0.6–1.0s** so viewers can read it; if narration is still explaining that result, hold until the sentence finishes.
- Split multi-step workflows as "one step, one result"; verify exact button coordinates and timestamps per step before adding `cameraClips`. After editing any single annotation or zoom, read back adjacent clips, captions, and audio to confirm intact causality.
- When trimming duplicate attempts, retain the first clean successful execution; keep a failed attempt only if the narration explicitly teaches troubleshooting.

### S2 · Local `cameraClips` Framing, Dwell & Verification

`addCameraClip` operates in absolute timeline seconds (`start`/`end`). Supported targets: `{ kind: "main" }`, `{ kind: "clip", clipId }`, or `{ kind: "presenter", sceneId }`. `from`/`to` define start and settled framing; `enter`/`exit` set ramp durations; `easing` accepts `linear | ease-in | ease-out | ease-in-out`.

- **Landing**: Keep `from` at current baseline composition; set `to` cleanly on the final readable target — never land mid-pan.
- **Timing**: Begin push-in `0.3–0.5s` before the click with `enter: 0.4–0.6s`; hold settled dwell (`end - exit - (start + enter)`) for **at least `0.8s`**, ideally **`1.0–1.5s`**; release with `exit: 0.3–0.5s` only after the result reads clearly.
- **Parameter safe bounds**: `zoom` `1–20` (**recommended `1.4–1.8`** on 1080p UI; `> 2.5` softens small text); `focusX`/`focusY` normalized `0–1`; `tiltX`/`tiltY` `±30`; `rotation` `±180`; `perspective` `1–8`.
- **Window & crop**: Reposition framing with normalized `window { x, y, width, height }` (`x + width <= 1`, `y + height <= 1`); trim edges with `crop` (`0–0.6` per side, opposing sides sum `<= 0.85`).
- **Spacing**: Assign at most one camera move per action and leave `>= 0.5s` of baseline composition between adjacent `cameraClips`. Update existing clips via `updateCameraClip` (`patch`), and migrate old zooms via `convertLegacyZoom`.
- **Verification**: Read back settled frame state and `windowPixels` via `video_project_read({ cameraIds, cameraTime })`, then visually verify the settled frame with `video_inspect_frames` — confirm target centered, text crisp, and no buttons clipped off-edge.

### S3 · Vlog Room Tone & Reaction Shot Rules

- Inventory candidate clips with genuine reactions or continuous physical actions first, noting whether room tone stays consistent; stay on one continuous room bed within a scene to avoid jarring ambient jumps at cuts.
- Retain **0.8–2.0s** of clear facial expression, gesture, or physical payoff immediately after a trigger line or event; when multiple similar reactions exist, keep the single strongest beat.
- When a reaction overlaps speech, prefer keeping "speech + reaction" in frame together; if cutting away, return on the next natural semantic beat rather than stranding half a reaction mid-sentence.
- Room sound carries Vlog authenticity — never mute it unless explicitly requested. When introducing music, leave `0.2–0.4s` of ambient bed or cross-fade cleanly with clip `fadeIn`/`fadeOut` to eliminate hard audio edges.
- **Verification**: Audition 3 seconds before and after every cut to confirm continuous room floor, synced reaction timing, and unobstructed dialogue.
