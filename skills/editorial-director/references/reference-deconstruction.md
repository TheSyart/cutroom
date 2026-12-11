# Reference Film Four-Dimension Deconstruction

A reference film is evidence, never a template to copy blindly. Before editing, write down: source file/link, sampled time range (absolute seconds), borrowed dimension(s), target project range, and immutable original elements. Load `#R1` to isolate dimensions and `#R2` to execute and verify.

## Index

- `#R1` Four-Dimension Reference Matrix
- `#R2` Scoped Execution & Verification

### R1 · Four-Dimension Reference Matrix

| Dimension          | What to Observe & Record                                                   | Translate Into                                                                   | Explicitly Do Not Change                                                |
| ------------------ | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Camera Only**    | Framing start/end, focal zoom, focus target, motion speed, dwell duration  | Independent `cameraClips` (`start`/`end`, `from`/`to`, `enter`/`exit`, `easing`) | Original subtitles, copy, cut rhythm, original audio                    |
| **Subtitles Only** | Font weight, scale, placement, entrance style, word highlight, line breaks | Caption style + per-cue `start`/`end` and `highlight.words`                      | Original picture, camera motion, cut points                             |
| **Pacing Only**    | Shot-length distribution, cut intervals, vocal stresses, beat pauses       | Target footage timeline cut plan & beat sheet                                    | Original camera motion, subtitle styling                                |
| **Full Transfer**  | All four dimensions combined                                               | Complete camera, caption, rhythm, and sound plan                                 | User-named protected originals (footage, voice, copy, or brand palette) |

Always record: reference filename/URL, sampled interval (source seconds), chosen dimension, target interval (timeline seconds), and protected elements. A single reference may supply one dimension in Act 1 and a different dimension in Act 2; never assume "full transfer" just because you watched the whole clip.

### R2 · Scoped Execution & Verification

- **Camera Only**: Build standalone `cameraClips` per target interval without touching captions or cut timing. Capture before/after frames at matching timestamps to verify focus framing, settle position, and motion direction match the reference.
- **Subtitles Only**: Keep picture and audio timeline alignment untouched; modify only caption styling and cue fields. Read back every cue's `start`/`end`, style, and `effectiveStyle` to confirm zero visual drift.
- **Pacing Only**: Measure the reference's cut intervals and stress beats first, then re-cut the user's footage along its own semantic boundaries while preserving existing camera and subtitle design.
- **Full Transfer**: Rebuild all four dimensions while keeping a written list of user-protected elements marked immutable.
- On every revision pass, state which single dimension is being changed, then read back untouched dimensions to confirm zero unintended side effects. When a reference conflicts with user material, the user's explicit dimension wins.
