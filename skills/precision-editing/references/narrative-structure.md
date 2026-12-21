# Narrative Continuity & Structural Editing Laws

The goal of editing is telling one coherent story — never chopping every pause until disconnected fragments collide. Load `#N1`, `#N2`, or `#N3` as needed.

## Index

- `#N1` Beat Sheet & Single-Batch Rough Cut
- `#N2` Chronology, Anti-Frankenstein & Splice-Pair Laws
- `#N3` Pre-Submission Structural Review & Narrative Pagination

### N1 · Beat Sheet & Single-Batch Rough Cut

- Build a clear 4-beat skeleton before trimming internal fillers: **Hook/Setup -> Development/Examples -> Turn/Contrast -> Payoff/Conclusion**.
- When substantially trimming or re-sequencing source footage, submit the complete `beats[]` once with `assembleRoughCut`, then remove internal stutters and long silences in one `cutSourceRanges` pass.

### N2 · Chronology, Anti-Frankenstein & Splice-Pair Laws

- **Monotonic source time by default**: Unless the plan explicitly declares `coldOpenHook: true` or `allowNonLinear: true`, every clip from the same source asset must have strictly increasing `sourceIn` (never jump `877s -> 580s -> 891s`).
- **No Frankenstein word-borrowing.** Never transplant an isolated conjunction under 0.8 seconds. Prefer a complete take that naturally carries subject and predicate.
- **Keep questions and antecedents paired.** Preserve a rhetorical or interview question with its answer and a demonstrative with the earlier referent. The examples are in data/speech.zh-CN.json.
- **Audit every splice pair**: After `video_speech_audit` or `video_review_draft`, inspect every entry in `narrativeIssues` and `splicePairs` (adjacent non-contiguous clip boundaries) to confirm smooth logical handoff and zero `narrative_backward_jump`, `narrative_duplicate_source`, `narrative_micro_fragment` (`< 0.55s`), or `subtitle_duplicate_clause`.

### N3 · Pre-Submission Structural Review & Narrative Pagination

1. Read actual project assets, timeline captions, raw source transcripts, and any confirmed `editingBrief`. Mark the true introduction, core steps, conclusion, and user-required quotes in source seconds and pass them as `protectedSections` (`assetId`, `start`, `end`, `label`); in precision runs, also define `speechAnchors` and `beats`.
2. Read the complete candidate in playback order. Verify the setup, steps, pronouns, connectors and final resolution. Audition the source wherever transcription is unreliable.
3. Preview with `video_edit_preview` (direct editing) or `video_preview_edit` (precision run). Whenever edits reorder segments, add a cold open, bridge cross-asset narrative joins, or remove intro/outro/protected sections, pass the preview's `narrativeReview.proposalId` as `narrativeReviewId` with the exact same command batch. If pending, present the difference once in the current host. Wait for the actual reply, record the decision and re-preview. Reuse the task direction on takeover.
4. In precision runs with `beats`, the first `video_propose_treatment` returns the candidate draft; inspect and repair it, then resubmit with `narrativeReviewId` to confirm both treatment and structure together. Precision runs remap existing captions and per-cue styles onto retained source intervals (check `captionWarnings`); in direct editing, main-track `assembleRoughCut` clears prior subtitles, so include verified `replaceSubtitles` in the same batch when subtitles are required.
5. If a long transcript truncates, paginate via `narrativePage` on `video_project_read` or `video_analyze_workspace` using the current `proposalId` (`section`: `source | candidate | removed | protectedSections | sourceCaptions | candidateCaptions`, stepping from `offset: 0` via `nextOffset` until `null`).
