---
name: subtitle-craft
description: Design, segment, normalize, highlight, style, and export broadcast-grade subtitles in Cutroom — covering ASR hotword/homophone repair, readable ZH/EN line breaks, source-time highlight.words calculation, multi-aspect safe zones, caption presets, and companion .srt verification.
---

# Cutroom Subtitle Craft

Own every caption decision after the spoken audio track is audited clean: ASR transcription & homophone normalization, semantic line breaking, word-level emphasis (`highlight.words`), project-wide caption presets, single-cue style overrides, multi-aspect safe-zone clearance, and companion `.srt` delivery.

## 1. Scope & Triggers

- Use whenever generating, rewriting, timing, styling, highlighting, fixing product terms in, or exporting subtitles (`.srt`) in a Cutroom project.
- Prerequisite: For real spoken footage, audio MUST first pass `precision-editing` (`video_speech_audit` clean). Subtitles are strictly a faithful presentation layer over verified speech.

## 2. Hard Redlines

- **Audio fidelity first**: NEVER hide uncut stutters, repeats, or self-corrections by polishing subtitle text; `video_speech_audit` MUST confirm `subtitleMismatches === 0` after every subtitle write.
- **Exact schema field (`cues`)**: `replaceSubtitles` takes **`cues`** (with `start`, `end`, `text`, optional `style` / `highlight`), NEVER `subtitles` or `items`.
- **Single-cue override discipline**: Use `setCaptionStyle` for project-wide caption styling and `updateSubtitle.style` for partial single-cue overrides (`null` restores inheritance); always read back `effectiveStyle`.
- **Never obstruct faces or motion headlines**: Keep captions inside aspect-ratio safe zones and clear of chins, lower-thirds, and platform UI chrome.
- **Verify visually, not just in JSON**: Inspect rendered frames at cue start, highlight peak, and cue end with `video_inspect_frames({ target: "timeline", times })`.

## 3. Editorial / Craft Decision Tree

| Task | Action | Reference |
| --- | --- | --- |
| Raw ASR to readable cues | Fix homophones & brand casing, split at semantic clauses (14–18 CJK chars/line, max 2 lines, zero orphan trailing characters) | `references/caption-layout-and-highlighting.md#C1` |
| Targeted product-term fix + word highlight | Compute cue-relative highlight seconds from real word source time (`timelineStart + (wordSourceTime - sourceIn) / speed - cueStart`) and apply `updateSubtitle` atomically | `references/caption-layout-and-highlighting.md#C2` |
| Multi-aspect safe zones, presets & `.srt` | Match `16:9` / `9:16` / `4:3` / `3:4` safe margins, choose preset vs custom style, export verified companion `.srt` | `references/caption-layout-and-highlighting.md#C3` |

## 4. Execution Loop & Minimal Tool Examples

1. **Read Audio & Captions**: Inspect current timeline clips, `sourceIn`/`timelineStart`/`speed`, existing subtitles, and caption presets via `video_project_read`.
2. **Transcribe or Normalize**: Run `video_transcribe({ assetId, includeTokens: true })` (or reuse official TTS `subtitlesSrt` / `wordTimestamps` for voiceover shorts). Normalize brand terms, numbers, and punctuation without altering spoken meaning.
3. **Apply Cues or Targeted Updates**:
   ```json
   {
     "type": "updateSubtitle",
     "subtitleId": "sub-12",
     "text": "实测响应缩短到 9.2 秒",
     "highlight": {
       "words": [{ "from": 7, "to": 12, "start": 0.84, "end": 1.42 }]
     }
   }
   ```
4. **Audit Sync & Visual Frames**: Run `video_speech_audit({})` (`subtitleMismatches === 0`), read back `effectiveStyle`, and visually inspect rendered frames with `video_inspect_frames({ target: "timeline", times: [...] })`. For targeted fixes, verify one `video_edit_history({ action: "undo" })` cleanly restores the original cue when testing undoability.

## 5. Built-in Agent vs External MCP

- **Built-in Agent**: Mark the subtitle step with `stage: "captions"` in `todo_write`. When confirming ambiguous spellings across multiple cues, ask **one `selection_mode: "decision"` question per cue** via `ask_user_question` (never mix conflicting options for the same cue in a checklist).
- **External MCP**: Read captions via `video_project_read`, preview via `video_edit_preview`, commit via `video_edit_apply`, and inspect real composited caption frames via `video_inspect_frames({ target: "timeline", times })`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] `video_speech_audit` reports `subtitleMismatches === 0`.
- [ ] Every line fits 14–18 CJK chars (or <= 42 Latin chars), max 2 lines, with zero orphan characters or mid-word splits.
- [ ] Brand names, numbers, and mixed ZH/EN spacing are consistent across the whole film.
- [ ] All `highlight.words` (`from`/`to`/`start`/`end`) match the corrected string and audio alignment, verified on rendered frames before/during/after the word.
- [ ] Safe-zone margins verified for the project aspect ratio (`16:9` / `9:16` / `4:3` / `3:4`) and companion `.srt` checked when exported.

**On-demand references** (load via `skill("subtitle-craft", reference="references/file.md#ID")`):
- [references/caption-layout-and-highlighting.md](references/caption-layout-and-highlighting.md) — `#C1` Segmentation & ZH/EN Typography, `#C2` Source-Time `highlight.words` & Term Repair, `#C3` Multi-Aspect Safe Zones, Presets & `.srt`
