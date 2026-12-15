# Real Presenter, Banter Mascot Rig & Narrative Style Family

Face-safe graphics over real human presenters (`overlay` / `stage_pip`), multi-pose parametric banter mascot rigs for faceless long-form explainers, and documentary/depth-ring crowd staging. Load `#PN1`, `#PN2`, or `#PN3`.

## Index

- `#PN1` Real Presenter Overlay & `stage_pip` Choreography
- `#PN2` Multi-Pose Parametric Banter Mascot Rig & Emotion Bubbles (Faceless Explainers)
- `#PN3` Documentary Archival Framing & Parametric Depth-Ring Crowd

### PN1 · Real Presenter Overlay & `stage_pip` Choreography

- **Face, gesture & subtitle sanctity**: Inspect real source frames first (`video_inspect_frames`) to map the speaker's eyes, mouth, hand-gesture envelope, and active subtitle band. Place callouts, stamps, and stat badges strictly in verified negative space — NEVER cover eyes, mouth, or gestures.
- **Beat-synced entry & clean exit**: Trigger keyword callouts or numeric badges right on the vocal stress word, hold while the thought completes, and dismiss cleanly so stale badges never linger into the next point.
- **`stage_pip` framing**: Give the 2.5D/3D stage 75%–85% of the frame while reserving a clean, unobstructed presenter inset box (`updateMotionPip`); verify zero collision across start, mid, and end frames via `video_motion_inspect` and `video_inspect_frames({ target: "timeline" })`.

### PN2 · Multi-Pose Parametric Banter Mascot Rig & Emotion Bubbles (Faceless Explainers)

**High-priority optional weapon for faceless mid/long-form explainers, teardown guides, and pitfall reviews** (do NOT force onto films that already have a real presenter `stage_pip` or minimalist brand title pieces):

- **Never use static character cutouts**: Build a crisp parametric SVG/2.5D character rig (or user IP rig) whose head tilt, brows, eyes, mouth, torso breathing, and hands are driven purely by `(t, pose)` with zero static sticker feel.
- **8 Expressive Pose State Machine**: Switch deterministically on beat timestamps across distinct readable silhouettes — `pain` (facepalm/groan), `detective` (leaning in with loupe), `typing` (rapid desk rhythm), `shock` (wide eyes + recoil), `eureka` (finger snap + bright glint), `rich` (gleaming celebration), `warn` (desk-slam alert), and `wave` (closing sign-off).
- **Emotion Banter Bubbles & Safe Docking**: Dock the rig cleanly in the bottom-right or bottom-left safe corner (`right: 64px; bottom: 138px` — strictly ABOVE the `y = 876px` subtitle ceiling!) with concise 6–14 CJK-char punchline bubbles color-coded by tone (`default` obsidian `#18191e`, `warn` vermilion `#c8350e`, `rich` emerald `#0e7a46`, `eureka` amber-rimmed `#1e2028`) timed precisely to spoken punchlines.

### PN3 · Documentary Archival Framing & Parametric Depth-Ring Crowd

- **Documentary 4-function pacing**: Define one recurring structural motif (chapter tag, source citation bar, matte framing ratio) and balance **Establish -> Pose Question -> Reveal Evidence -> Callback**; follow every dense sequence with one quiet readable landing beat.
- **Silhouette & Micro-Beat Acting**: Illustrated or pixel characters MUST read cleanly as pure black silhouettes; structure actions as **Anticipation -> Contact -> Overshoot -> Settle** with zero foot-sliding (`image-rendering: pixelated` for pixel art).
- **Orbital Depth-Ring Crowds**: When animating character crowds around a central monolith or 3D logo, split into explicit Back (`sin(theta) < 0`) and Front (`sin(theta) >= 0`) DOM layers with `depthScale` and `+0.5 rad` phase offset (`references/craft-3d-and-logos.md#L4`) to guarantee zero Z-clipping.
