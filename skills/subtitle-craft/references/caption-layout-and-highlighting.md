# Caption Layout, Highlighting & Safe-Zone Manual

Load `#C1` for segmentation & typography, `#C2` for exact `highlight.words` timing math and targeted term fixes, and `#C3` for aspect-ratio safe zones, presets, and `.srt` export.

## Index

- `#C1` Semantic Segmentation & ZH/EN Typography
- `#C2` Source-Time `highlight.words` & Targeted Term Repair
- `#C3` Multi-Aspect Safe Zones, Presets & Companion `.srt`

### C1 · Semantic Segmentation & ZH/EN Typography

- **Line length**: Target **1 line per cue** (max 2 lines); **14–18 Chinese characters** per line (or `<= 42` English characters). Never leave a 1–2 character orphan on line 2.
- **Clause boundaries**: Break at natural semantic pauses, commas, or breath points — never split inside a compound noun, number + unit (`"9.2 秒"`, `"575 万 token"`), or English product name (`"Qwen-Audio-3.1"`).
- **Minimal clean punctuation**: Drop trailing periods `"。"` and trailing commas `"，"` at cue ends for cleaner broadcast readability; retain question marks `"？"`, exclamation marks `"！"`, and internal commas only when needed for clarity.
- **ZH/EN spacing**: Put a single space between CJK text and Latin words/numbers (`"实测 3 并发 Chromium"`, `"打开 Cutroom 设置"`), and keep product casing uniform across the entire timeline.
- **Minimum cue duration**: Keep each cue visible `>= 0.7s` (prefer `1.2–3.5s`); avoid rapid `< 0.5s` flashes unless intentionally delivering a punchy kinetic word hit.

### C2 · Source-Time `highlight.words` & Targeted Term Repair

When fixing a misrecognized product name or highlighting key spoken words:

1. Obtain the word's true **source timestamp** from word-level ASR (`video_transcribe({ includeTokens: true })` — align against actual audio first if tokens are missing) and inspect the carrying clip's `sourceIn`, `timelineStart`, and `speed`.
2. Convert word source seconds into **cue-local seconds**:
   ```text
   cueLocalTime = clip.timelineStart + (wordSourceTime - clip.sourceIn) / clip.speed - cue.start
   ```
3. Submit a single atomic `updateSubtitle` passing both the corrected `text` and `highlight`:
   - `words[].from` and `words[].to` are 0-based UTF-16 character offsets in the **corrected** `text`;
   - `words[].start` and `words[].end` are the computed cue-local seconds (`>= 0`, `<= cue.end - cue.start`).
4. Verification: Read back the full cue at the same revision, inspect rendered timeline frames **before, during, and after** the highlighted word via `video_inspect_frames`, and (when verifying undoability) confirm a single `undo` restores the original cue cleanly.

### C3 · Multi-Aspect Safe Zones, Presets & Companion `.srt`

- **`16:9` Landscape (`1920×1080`)**: Keep subtitle baseline in the bottom 8%–16% band; leave `>= 5%` horizontal margin and avoid the bottom-right duration badge area when publishing to Bilibili/YouTube.
- **`9:16` Portrait (`1080×1920`)**: Keep captions in the **lower-middle band (roughly 68%–78% down from top)** so Douyin/Xiaohongshu/Shorts bottom captions and right-hand action icons never cover them; keep line width tighter (**10–14 CJK chars**).
- **`4:3` / `3:4`**: Keep `>= 6%` side margins and bottom 10%–18% clearance; prevent collisions with `stage_pip` presenter frames or lower-third cards.
- **Presets & overrides**: Apply cohesive project-wide styling via `setCaptionStyle` first; reserve `updateSubtitle.style` for intentional beat emphasis (pass `style: null` to restore inheritance). Always read back `effectiveStyle`.
- **Companion `.srt`**: When exporting `.srt`, verify sequential 1-based indices, monotonic `HH:MM:SS,mmm --> HH:MM:SS,mmm` timestamps, zero overlapping cues, and exact text parity with the final timeline.
