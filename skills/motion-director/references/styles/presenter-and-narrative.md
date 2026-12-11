# Real Presenter, Documentary & Narrative Character Style Family

Face-safe graphics over real human presenters (`overlay` / `stage_pip`), archival documentary framing, and crisp pose-to-pose character vignettes. Load `#PN1`, `#PN2`, or `#PN3`.

## Index

- `#PN1` Real Presenter Overlay & `stage_pip` Choreography
- `#PN2` Documentary, Archival & Newsreel Narrative Framing
- `#PN3` Character Silhouette, Manga Panel & Micro-Beat Acting

### PN1 · Real Presenter Overlay & `stage_pip` Choreography

- **Face, gesture & subtitle sanctity**: Inspect real source frames first (`video_inspect_frames`) to map the speaker's eyes, mouth, hand-gesture envelope, and active subtitle band. Place callouts, stamps, and stat badges strictly in verified negative space — NEVER cover eyes, mouth, or gestures.
- **Beat-synced entry & clean exit**: Trigger keyword callouts or numeric badges right on the vocal stress word, hold while the thought completes, and dismiss cleanly so stale badges never linger into the next point.
- **`stage_pip` framing**: Give the 2.5D/3D stage 75%–85% of the frame while reserving a clean, unobstructed presenter inset box (`updateMotionPip`); verify zero collision across start, mid, and end frames via `video_motion_inspect` and `video_inspect_frames({ target: "timeline" })`.

### PN2 · Documentary, Archival & Newsreel Narrative Framing

Distilled from documentary investigations, newsreels, silent-film intertitles, and travel-poster chapters:

- **Motif thread**: Define one recurring structural motif across the film (chapter card grid, timestamp/source citation bar, matte framing ratio) so archival quotes, re-enactments, and modern explanations are immediately distinguishable.
- **4-function pacing**: Balance **Establish -> Pose Question -> Reveal Evidence -> Callback**; follow every high-density montage with one quiet readable landing beat.
- **Source honesty**: Keep date stamps, citation tags, and speaker labels crisp and traceable; mute test should still reveal the story's logical handoffs.

### PN3 · Character Silhouette, Manga Panel & Micro-Beat Acting

Distilled from silhouette rhythm, manga panels, and retro/pixel character beats:

- **Silhouette clarity**: Any illustrated or pixel character MUST remain recognizable as a pure black silhouette — structure each micro-action as **Anticipation -> Contact -> Overshoot -> Settle** with zero foot-sliding on ground contact.
- **Pixel & comic hygiene**: For pixel art, lock integer pixel grids (`image-rendering: pixelated`) and fixed palettes with zero half-pixel shimmer; for black-and-white manga panels, use crisp gutters, dynamic panel crops, and restrained speed lines strictly outside readable lettering.
- **Never fake cheap clip-art**: If a scene does not genuinely benefit from character acting, choose `industrial-hardware`, `editorial-ink-paper`, or `live-ui-product` instead.
