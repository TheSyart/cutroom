---
name: subtitle-craft
description: Design, segment, normalize, highlight, style, and export broadcast-grade subtitles in Cutroom — covering ASR hotword/homophone repair, readable ZH/EN line breaks, source-time highlight.words calculation, multi-aspect safe zones, caption presets, and companion .srt verification.
---

# Cutroom Subtitle Craft

Use screenplay captions as suggestions only. Read back existing TTS-bound captions before writing to avoid duplicates. Keep explanatory labels separate.

Compare the actual speech, subtitle timing and timed visual reveal. In sceneReview cite what becomes visible for each new idea, any masking and reading time. Declare intentional holds before making them and verify readable text independently. A moving subtitle alone cannot establish a change in the subject.

Own every caption decision after the spoken audio track is audited clean: ASR transcription & homophone normalization, semantic line breaking, word-level emphasis (`highlight.words`), project-wide caption presets, single-cue style overrides, multi-aspect safe-zone clearance, and companion `.srt` delivery.

Read wording locks, protected facts and reading windows before correcting a cue. Preserve exact approved words and numbers across captions, motion and speech. Recheck composition at each target ratio.

## 1. Scope & Triggers

- Use whenever generating, rewriting, timing, styling, highlighting, fixing product terms in, or exporting subtitles (`.srt`) in a Cutroom project.
- Prerequisite: For real spoken footage, audio MUST first pass `precision-editing` (`video_speech_audit` clean). Subtitles are strictly a faithful presentation layer over verified speech.

## 2. Hard Redlines

- **Proportional verification**:
  - **Wording or timing writes** (`replaceSubtitles`, `addSubtitle`, `updateSubtitle.text/start/end/highlight`): NEVER hide uncut stutters, repeats, or self-corrections by polishing subtitle text; run `video_speech_audit` to confirm `subtitleMismatches === 0` plus inspect rendered frames.
  - **Pure style writes** (`setCaptionStyle` or `updateSubtitle.style` only, with text and timing untouched): do NOT force redundant speech re-audits — verify target scope readback (`effectiveStyle`, inherited vs overridden cues, untouched original audio, undoability) and visually inspect composited frames via `video_inspect_frames({ target: "timeline", times })`.
- **Exact schema fields**: `replaceSubtitles` takes **`cues`** (each `{ start, end, text, highlight? }` — NO `style` field on `cues`; NEVER `subtitles` or `items`). Per-cue styling uses `updateSubtitle.style` (`null` restores project inheritance). `highlight` ALWAYS requires hex `color` (`#RRGGBB`) and monotonic UTF-16 `words` (`[{ from, to, start, end }]`).
- **Single-cue override discipline**: Use `setCaptionStyle` for project-wide caption styling and `updateSubtitle.style` for partial single-cue overrides (`null` restores inheritance); always read back `effectiveStyle`.
- **Never obstruct faces or motion headlines**: Keep captions inside aspect-ratio safe zones and clear of chins, lower-thirds, and platform UI chrome.
- **Verify visually, not just in JSON**: Inspect rendered frames at cue start, highlight peak, and cue end with `video_inspect_frames({ target: "timeline", times })`.

## 3. Editorial / Craft Decision Tree

| Task                                       | Action                                                                                                                                                                     | Reference                                          |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Raw ASR to readable cues                   | Fix homophones & brand casing, split at semantic clauses (14–18 CJK chars/line, max 2 lines, zero orphan trailing characters)                                              | `references/caption-layout-and-highlighting.md#C1` |
| Targeted product-term fix + word highlight | Compute cue-relative highlight seconds from real word source time (`timelineStart + (wordSourceTime - sourceIn) / speed - cueStart`) and apply `updateSubtitle` atomically | `references/caption-layout-and-highlighting.md#C2` |
| Multi-aspect safe zones, presets & `.srt`  | Match `16:9` / `9:16` / `4:3` / `3:4` safe margins, choose preset vs custom style, export verified companion `.srt`                                                        | `references/caption-layout-and-highlighting.md#C3` |

## 4. Execution Loop & Minimal Tool Examples

1. **Read Audio & Captions**: Inspect current timeline clips, `sourceIn`/`timelineStart`/`speed`, existing subtitles, and caption presets via `video_project_read`.
2. **Transcribe or Normalize**: Run `video_transcribe({ assetId, includeTokens: true })` (or reuse `wordTimestamps` / `subtitleCues` / `subtitlesSrt` returned directly by `video_synthesize_speech` for voiceover shorts). Normalize brand terms, numbers, and punctuation without altering spoken meaning.
3. **Apply cues or targeted updates.** Replace the example subtitle ID with the current ID from video_project_read. UTF-16 offsets 8 through 13, with an exclusive end, select the number and unit in this example. See [Mandarin caption fixtures](data/examples.zh-CN.json) for CJK spacing and highlights.
   ```json
   {
     "type": "updateSubtitle",
     "subtitleId": "<subtitle-id>",
     "text": "Latency 9.2 s",
     "highlight": {
       "color": "#FACC15",
       "words": [{ "from": 8, "to": 13, "start": 0.84, "end": 1.42 }]
     }
   }
   ```
4. **Verify Proportionally**:
   - For text/timing/highlight edits: run `video_speech_audit({})` (`subtitleMismatches === 0`) and inspect rendered frames at cue start/highlight peak/end via `video_inspect_frames({ target: "timeline", times: [...] })`.
   - For pure style edits: read back `effectiveStyle` + target scope via `video_project_read`, verify original audio/other cues remain intact, and inspect rendered timeline frames. Verify `video_edit_history({ action: "undo" })` when testing undoability.

## 5. Entry Surfaces (Built-in Agent · Managed CLI · Standalone MCP)

- **Built-in Agent**: Mark the subtitle step with `stage: "captions"` in `todo_write` on multi-step edits (skip unnecessary ceremony for a single direct style tweak). When confirming ambiguous spellings across multiple cues, ask **one `selection_mode: "decision"` question per cue** via `ask_user_question`.
- **Managed CLI (`cli-bridge` turn)**: Same caption commands (`setCaptionStyle`, `replaceSubtitles`, `updateSubtitle`) plus `todo_write` / `ask_user_question` and `video_inspect_frames`.
- **Standalone External MCP (`cutroom-mcp`)**: Read captions via `video_project_read`, preview via `video_edit_preview`, commit via `video_edit_apply`, and inspect real composited caption frames via `video_inspect_frames({ target: "timeline", times })`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] Text/timing edits pass `video_speech_audit` (`subtitleMismatches === 0`); pure style edits verified via `effectiveStyle` scope readback and rendered frames.
- [ ] Every line fits 14–18 CJK chars (or <= 42 Latin chars), max 2 lines, with zero orphan characters or mid-word splits.
- [ ] Brand names, numbers, and mixed ZH/EN spacing are consistent across the whole film.
- [ ] All `highlight.words` (`from`/`to`/`start`/`end`) match the corrected string and audio alignment, verified on rendered frames before/during/after the word.
- [ ] Safe-zone margins verified for the project aspect ratio (`16:9` / `9:16` / `4:3` / `3:4`) and companion `.srt` checked when exported.

**On-demand references** (load via `skill("subtitle-craft", reference="references/file.md#ID")`):

- [references/caption-layout-and-highlighting.md](references/caption-layout-and-highlighting.md) — `#C1` Segmentation & ZH/EN Typography, `#C2` Source-Time `highlight.words` & Term Repair, `#C3` Multi-Aspect Safe Zones, Presets & `.srt`
