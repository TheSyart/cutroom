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
- **No Frankenstein word-borrowing**: Never carve out an isolated `< 0.8s` conjunction (`"但是"`, `"所以"`, `"然后"`) from elsewhere to prepend onto another sentence. Use a complete take that naturally carries its subject and predicate.
- **Keep Q&A and antecedents paired**: A rhetorical or interview question (e.g., `"你们用 Vibe Coding 吗？"`) must stay attached to its answer; a demonstrative statement (`"这种空想……"`) must keep its preceding referent.
- **Audit every splice pair**: After `video_speech_audit` or `video_review_draft`, inspect every entry in `narrativeIssues` and `splicePairs` (adjacent non-contiguous clip boundaries) to confirm smooth logical handoff and zero `narrative_backward_jump`, `narrative_duplicate_source`, `narrative_micro_fragment` (`< 0.55s`), or `subtitle_duplicate_clause`.

### N3 · Pre-Submission Structural Review & Narrative Pagination

1. Read actual project assets, timeline captions, raw source transcripts, and any confirmed `editingBrief`. Mark the true introduction, core steps, conclusion, and user-required quotes in source seconds and pass them as `protectedSections` (`assetId`, `start`, `end`, `label`); in precision runs, also define `speechAnchors` and `beats`.
2. Read the entire host-derived candidate in playback order. Check that the setup introduces the problem, no step is missing, pronouns and connectors (`"所以"`, `"但是"`) link cleanly to prior lines, and the ending resolves the thesis. Audition any interval with unreliable transcription directly on source audio.
3. Preview with `video_edit_preview` (direct editing) or `video_preview_edit` (precision run). Whenever edits reorder segments, add a cold open, bridge cross-asset narrative joins, or remove intro/outro/protected sections, pass the preview's `narrativeReview.proposalId` as `narrativeReviewId` with the exact same command batch. If pending, present the difference once in the current host. Wait for the actual reply, record the decision and re-preview. Reuse the task direction on takeover.
4. In precision runs with `beats`, the first `video_propose_treatment` returns the candidate draft; inspect and repair it, then resubmit with `narrativeReviewId` to confirm both treatment and structure together. Precision runs remap existing captions and per-cue styles onto retained source intervals (check `captionWarnings`); in direct editing, main-track `assembleRoughCut` clears prior subtitles, so include verified `replaceSubtitles` in the same batch when subtitles are required.
5. If a long transcript truncates, paginate via `narrativePage` on `video_project_read` or `video_analyze_workspace` using the current `proposalId` (`section`: `source | candidate | removed | protectedSections | sourceCaptions | candidateCaptions`, stepping from `offset: 0` via `nextOffset` until `null`).
