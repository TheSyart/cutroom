# Post-Cut Audit Loop, Targeted Rework & Pacing Standards

Load `#Q1` for the mandatory audit loop, `#Q2` for user-flagged segment rework, and `#Q3` for audio-subtitle fidelity and spoken pacing benchmarks.

## Index

- `#Q1` Mandatory Post-Cut Audit Loop
- `#Q2` Targeted Segment Rework SOP
- `#Q3` Audio-Subtitle Fidelity & Spoken Pacing Targets

### Q1 · Mandatory Post-Cut Audit Loop

Never stop immediately after `cutSourceRanges` or `video_edit_apply` succeeds:

1. **First batch cut**: Execute one atomic `cutSourceRanges` batch from `video_transcribe({ detectIssues: true })`.
2. **First hard audit**: Immediately call `video_speech_audit({})` across all retained clips and check:
   - `summary.highIssues` (remaining repeats, self-corrections, stutters, fillers);
   - `summary.longPauses` (remaining `>= 0.55s` dead air);
   - Newly introduced boundary collisions across splices (tail word colliding with next clip's leading word).
3. **Second surgical pass**: While `highIssues > 0`, apply the returned `cutRanges` via `cutSourceRanges` and re-run `video_speech_audit({})` until `highIssues === 0`.
4. **Caption alignment & final check**: After updating subtitles via `subtitle-craft`, run `video_speech_audit({})` one more time to confirm `summary.subtitleMismatches === 0`.

### Q2 · Targeted Segment Rework SOP

When a user flags a specific window (e.g., `"1:00–1:16 still sounds messy"`), never guess timestamps from coarse sentences:

1. Run `video_speech_audit({ timelineStart: targetStart - 5, timelineEnd: targetEnd + 5 })` to inspect exact retained spoken tokens, remaining defects, and exact `cutRanges`.
2. For sub-second surgical boundaries, call `video_transcribe({ assetId, start: clipSourceIn, end: clipSourceOut, includeTokens: true, detectIssues: true })` to inspect 10ms word `start`/`end` times.
3. Remove every defect in that window with one `cutSourceRanges` batch and update only the affected captions.
4. Re-run `video_speech_audit({ timelineStart, timelineEnd })` until clean, then report the exact removed timecodes and phrases.

### Q3 · Audio-Subtitle Fidelity & Spoken Pacing Targets

- **Subtitles mirror retained speech faithfully**: When `video_speech_audit` flags `subtitle_audio_mismatch`, fix the timeline audio clips — NEVER shorten subtitle text to silence the warning.
- **Permitted caption normalization.** Verify ASR homophones against actual speech and source vocabulary. Standardize casing, number formatting and punctuation without changing meaning. Consult data/speech.zh-CN.json#normalized for examples.
- **Spoken density targets**: Informational/review talking-head targets **220–260 effective Chinese chars/min** (`0.18–0.25s` inter-sentence pause); reflective/emotional storytelling allows **`0.35–0.50s`** dramatic beats.
