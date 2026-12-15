# Mixing, Ducking & Narration Binding Manual

Inspect `audioUsage`, clip source ranges, and active audio tracks via `video_project_read` or `video_analyze_workspace` first, then load `#A1`–`#A4`. Treat all numbers as starting baselines — always verify with measured readback.

## Index

- `#A1` Target Loudness & Track Levels
- `#A2` Music Ducking Parameters
- `#A3` Source-Time `gainKeyframes`
- `#A4` Narration Binding, Rebind & Undo Checklist

### A1 · Target Loudness & Track Levels

- **Project master default**: **`-18.1 LUFS / -1 dBTP`**. `setMasterLoudness` accepts `{ targetLufs, truePeakDbtp }` (`targetLufs` in `-36..-5`, `truePeakDbtp` in `-9..0`, or `null` to restore raw mix).
- **Relative track balance**:
  - Solo voice (dialogue or narration): `-18` to `-14 LUFS`;
  - Music bed under dense speech: `8–15 LU` below voice;
  - Room tone / ambience: `15–20 LU` below voice;
  - SFX peaks: never exceed true-peak ceiling.
- **Platform loudness targets**: Adjust only to explicit user or platform targets (e.g., `-14 LUFS / -1 dBTP` for YouTube). Verify by calling `video_analyze_workspace({ measureMasterAudio: true })` or `video_project_read({ measureMasterAudio: true })`, inspecting `encoded.integratedLufs` and `encoded.truePeakDbtp`, and listening to the exported AAC track.
- **True-peak ceiling**: Keep `<= -1 dBTP` by default. If clipping occurs, reduce bus or clip `volume` first rather than crushing the limiter.

### A2 · Music Ducking Parameters

- Schema on `updateClip.ducking`: `{ roles: ["narration" | "dialogue", ...], gain, attack, release }` where `gain` is ducked level (`0–1`) and `attack`/`release` are ramp seconds (`0–30`).
- **Activation prerequisites**: The music clip is unmuted with `volume > 0`, AND at least one unmuted spoken clip with audible content is tagged via `updateClip({ audioUsage: { role: "narration" | "dialogue", speaker: "..." } })`.
- **Recommended baselines**:
  - Continuous talking-head music bed: `gain: 0.25–0.40`, `attack: 0.15–0.30s`, `release: 0.40–0.80s`;
  - Light ambient bed: `gain: 0.50–0.70`;
  - Fast-paced speech: tighten to `attack: 0.10–0.20s`, `release: 0.40–0.50s`; slow narration: relax to `0.30s / 0.80s`.
- Adjacent spoken clips merge ducking windows automatically. Excessively long `release` traps music down too long; overly short `release` causes audible pumping. Start at `0.2 / 0.6`, inspect `duckingTriggerRanges`, and refine.
- **Verification**: Audition pre-speech, mid-speech, and post-speech transitions to confirm smooth attenuation and recovery with zero pumping; set `ducking: null` to disable.

### A3 · Source-Time `gainKeyframes`

- `updateClip.gainKeyframes` accepts 1–128 points `[{ sourceTime, gain }]` where `sourceTime` is **absolute source media seconds** (NOT clip-relative or timeline seconds), strictly increasing, and `gain` is `0–1`.
- Keep all keyframes inside `[sourceIn, sourceOut]` (playhead before `sourceIn` holds the first point's gain). Example (fade music in and dip before a sentence):
  ```json
  {
    "type": "updateClip",
    "clipId": "music-1",
    "gainKeyframes": [
      { "sourceTime": 12.0, "gain": 0 },
      { "sourceTime": 13.2, "gain": 0.8 },
      { "sourceTime": 38.5, "gain": 0.8 },
      { "sourceTime": 39.5, "gain": 0.35 }
    ]
  }
  ```
- Under clip speed changes, keyframes map onto the timeline via `(sourceTime - sourceIn) / speed` — never rewrite them into timeline seconds. Read back `gainKeyframes` after applying; pass `null` to clear.

### A4 · Narration Binding, Rebind & Undo Checklist

`setNarrationBinding` requires `segmentId`, `scriptText`, `assetId`, `clipId`, `subtitleId`, and `voiceParams: { provider, voice?, rate? }`, with optional `pictureClipIds` and `motionSceneIds`:

- **Validation rules**: Audio must come from a `video_synthesize_speech` receipt (generated audio asset whose provider matches `voiceParams.provider`), `clipId` must reference `assetId`, `subtitleId` must exist (no two segments may share a `clipId` or `subtitleId`), `pictureClipIds` must be images or silent/muted video clips, and `motionSceneIds` must exist.
- **`retimeNarrationSegment`**: Shifts the target segment and every bound narration segment starting at or after it — translating linked `timelineStart`, subtitle `start`/`end`, and listed motion scenes together. Unlisted objects do not move; a motion scene anchored to a clip outside the moved set returns `invalid_edit`.
- **Invalidation & rebind**:
  1. Editing, replacing, or changing `assetId`, `sourceIn`, `sourceOut`, or `speed` automatically drops stale narration bindings; deleted visual/motion IDs are pruned. Always read back `narrationBindings` before assuming a binding still exists.
  2. Confirm the new `clipId`, `subtitleId`, and `motionSceneIds` exist before calling `setNarrationBinding` (same `segmentId` overwrites cleanly).
  3. On `retimeNarrationSegment` errors, fix non-silent picture clips or unmoved motion anchors before retrying — never stack duplicate offsets.
- **Undo / Redo verification**:
  1. Call `video_edit_history({ action: "undo" })` once and read back `revision`.
  2. Verify via `video_project_read` that `timelineStart`, subtitle `start`/`end`, and motion scene starts returned exactly to pre-edit values with no double shift.
  3. Confirm `narrationBindings` contain no dangling IDs, `pictureClipIds` remain silent, and `motionSceneIds` remain valid.
  4. Run `redo` once, read back identical fields, audition the affected range, and re-check loudness.

For full-film review, map each audible cue to an event, the intended anticipation or reaction, and the time the viewer should notice it. Listen across joins and through the final decay. Compare with the recorded intent only after the first viewing. Changing the soundtrack invalidates prior audio and timing judgments even if every picture is identical. Preserve deliberate silence and distinguish missing audio authorization from heard silence.
