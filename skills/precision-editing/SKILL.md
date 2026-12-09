---
name: precision-editing
description: Execute broadcast-clean talking-head and narrative video editing in Cutroom — detect and atomically cut fillers, misspoken self-corrections, repeated sentences, stutters, and long dead-air silences using word-level ASR timestamps, enforce narrative continuity, and verify zero high-confidence residuals with post-cut speech audits.
---

# Cutroom Precision Editing

Deterministic spoken-word editing workflow for talking-head, review, interview, and narrative footage. Two core principles govern every cut: **(1) Narrative continuity beats mechanical chopping** — preserve chronological causal arcs and never stitch `< 0.8s` stolen words; **(2) Deterministic speech tools locate defects and exact boundaries** — clean the real audio track first, audit to zero high-confidence residuals, and hand caption styling/highlighting off to `subtitle-craft`.

## 1. Scope & Triggers

- Use for rough cuts, fine cuts, filler/stutter/misspoken/repeat/dead-air cleanup, narrative restructuring, or reworking messy spoken segments (e.g., "clean up 1:00–1:16").
- Do NOT mix caption layout/safe-zone styling or motion authoring here: once audio is audited clean, delegate caption craft to `subtitle-craft`, camera/B-roll to `camera-and-transitions`, and graphics to `motion-director`.

## 2. Hard Redlines

- **Zero "clean subtitle, dirty audio" (`subtitle_audio_mismatch`)**: NEVER rewrite captions cleanly to mask uncut repeats, stutters, or self-corrections on the audio track.
- **Never guess cut timestamps from coarse sentences**: Always inspect word-level `speechIssues` / `includeTokens: true` before cutting.
- **Atomic source-coordinate cuts**: Use `cutSourceRanges` (immutable source seconds) in one batch — NEVER chain dozens of shifting `splitClip` + `rippleDeleteRange` calls.
- **Mandatory post-cut audit loop**: A spoken cut is NEVER done until `video_speech_audit` reports `summary.highIssues === 0`, `summary.longPauses === 0`, and `summary.subtitleMismatches === 0`.
- **No undocumented backward jumps or Frankenstein splicing**: Source `sourceIn` must stay monotonically increasing unless `coldOpenHook: true` or `allowNonLinear: true` is declared; never splice isolated `< 0.55s` fragments or `< 0.8s` borrowed conjunctions.

## 3. Editorial / Craft Decision Tree

### The 5 Speech Defect Classes to Eliminate

1. **Fillers (`filler`)**: Standalone meaningless particles (`"嗯"`, `"啊"`, `"呃"`, `"额"`, `"诶"`, `"哎"`, `"哦"`, `"嘶"`) and stuttered hedges (`"那那"`, `"就是就是"`, `"那个那个"`, `"但是但是"`). Keep substantive words (`"那个方案"`, `"这就是原因"` — see `references/speech-cleanup-sop.md#P1`).
2. **Misspoken Self-Corrections (`misspoken`)**:
   - Explicit corrections (`"不对"`, `"说错了"`, `"重来"`, `"不是"`, `"等等"`) MUST remove both the cue word and the entire mistaken preceding phrase.
   - **Implicit rapid restarts** (e.g. `"kimi q -> kimi k3 -> kimi k3.1 pro"`, `"月持不 -> 月持不住 -> 月持不够"`, `"撞到 pro 限额 -> 撞到 pro 限制"`): keep ONLY the final clean delivery.
3. **Repeated Sentences (`sentence_repeat`)**: Consecutive repeated or paraphrased takes (even across ASR periods/question marks or breaths) — keep the single clearest, most fluent delivery (usually the last take).
4. **Long Dead-Air Silences (`long_pause`)**: Tighten internal pauses `>= 0.55s` down to a natural `0.18–0.24s` breath (preserve intentional dramatic pauses `0.35–0.50s` only when earned).
5. **Stutters & False Starts (`stutter` / `false_start`)**: Unpunctuated restarts (e.g. `"那你可以在那你可以在一个套餐..."`) and abandoned half-sentences.

### Structural vs In-Order Cleanup Routing

- **In-order cleanup** (removing defects while preserving chronology and meaning): execute directly via `cutSourceRanges` — no narrative structure confirmation card needed.
- **Structural edits** (reordering, cold opens, cross-asset narrative joins, or deleting intro/outro/protected sections): protect real ranges via `protectedSections` / `speechAnchors`, read the full host-derived candidate in playback order (`references/narrative-structure.md#N3`), repair gaps/dangling pronouns, and submit the exact commands with the preview's `narrativeReviewId`.

## 4. Execution Loop & Minimal Tool Examples

1. **Diagnose at Word Level**:
   - Direct editing: `video_transcribe({ assetId, detectIssues: true, includeTokens: false })` (add `start`, `end`, `includeTokens: true` for 10ms boundary checks).
   - Autonomous precision run: `video_analyze_workspace({})` first.
2. **Semantic Triage**: Include all `confidence: "high"` defects; evaluate `medium` sentence-initial connectors (`"那"`, `"就是"`, `"然后"`, `"其实"`) by semantic necessity; catch cross-sentence paraphrases algorithms miss.
3. **Batch Cut in Source Coordinates**:
   ```json
   {
     "type": "cutSourceRanges",
     "assetId": "<asset-uuid>",
     "ranges": [
       { "start": 127.58, "end": 129.12 },
       { "start": 133.26, "end": 134.10 }
     ],
     "guardSeconds": 0.025,
     "fadeSeconds": 0.02
   }
   ```
4. **Mandatory Audit & Re-Cut Loop**: Call `video_speech_audit({})` immediately after applying cuts. Inspect `summary.highIssues`, `splicePairs`, and `narrativeIssues`. If any residual or newly created cross-splice stutter exists, run a follow-up `cutSourceRanges` pass and re-audit until clean.
5. **Hand Off to Captions & Final Verify**: Generate/align subtitles (following `subtitle-craft`) only after the audio passes audit, then run one final `video_speech_audit({})` to confirm `subtitleMismatches === 0`. Report verified cuts with clickable timestamps (e.g., `[01:02.40](#ve-cut-62.40)`).

## 5. Built-in Agent vs External MCP

- **Built-in Agent**: Call `todo_write` upfront with a 1–2 sentence `approach` and ordered steps. When asking the user about ambiguous spoken phrases or strategy tradeoffs, use `ask_user_question` (`selection_mode: "decision"` per target; `"independent_checklist"` only for disjoint `target_ids`). For whole-film autonomous runs, call `video_start_precision_edit` and carry `runId` / `generation` through `video_stage_edit` and `video_review_draft`.
- **External MCP**: Inspect via `video_project_read` + `video_transcribe`, preview with `video_edit_preview`, and apply with `video_edit_apply`. If a structural cut triggers desktop narrative confirmation and returns `narrative_confirmation_pending`, manage it via `video_edit_preview({ pendingNarrativeAction: "status" | "cancel" })` without hanging.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] `video_speech_audit` reports `highIssues === 0`, `longPauses === 0`, and `subtitleMismatches === 0`.
- [ ] All `splicePairs` checked for causal continuity and zero dangling pronouns (`"这种"`, `"他"`, `"这件事"`).
- [ ] Zero `narrative_backward_jump`, `narrative_duplicate_source`, `narrative_micro_fragment` (`< 0.55s`), or `subtitle_duplicate_clause`.
- [ ] Any user-flagged segment (e.g., `1:00–1:16`) verified clean at 10ms token resolution.

**On-demand references** (load via `skill("precision-editing", reference="references/file.md#ID")`):
- [references/narrative-structure.md](references/narrative-structure.md) — `#N1` Beat Sheet & Rough Cut, `#N2` Continuity & Splice-Pair Laws, `#N3` Pre-Submission Structural Review
- [references/speech-cleanup-sop.md](references/speech-cleanup-sop.md) — `#P1` Fillers & Substantive Whitelist, `#P2` Explicit & Implicit Self-Corrections, `#P3` Repeated Take Selection, `#P4` Dead-Air & Breath Formula, `#P5` Anti-Pop Guards & Micro-Fragments
- [references/review-and-pacing.md](references/review-and-pacing.md) — `#Q1` Mandatory Audit Loop, `#Q2` Targeted Segment Rework SOP, `#Q3` Audio-Subtitle Fidelity & Pacing Targets
