# Multi-Platform Delivery Pre-Flight Matrix

All encoding runs through generic `video_export` (zero platform-specific forms in the export dialog). Load `#PL1` to check aspect ratios, covers, copy, safe zones, and loudness targets before delivering to each platform.

## Index

- `#PL1` Bilibili / YouTube / Xiaohongshu / Douyin Pre-Flight Matrix

### PL1 · Bilibili / YouTube / Xiaohongshu / Douyin Pre-Flight Matrix _(Specs last verified: 2026-12-10; confirm live platform limits if guidelines change)_

| Platform        | Recommended Video Ratio                | Recommended Cover Ratios                   | Copy & Metadata Guidelines                                                                                         | Safe-Zone & Loudness Reminders                                                                   |
| --------------- | -------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| **Bilibili**    | `16:9` (primary landscape)             | `16:9` + `4:3` (feed cards)                | Title `<= 80` chars (first 22 chars drive mobile CTR); suggest channel category + 3–5 core tags                    | Keep small text clear of bottom-right duration badge; target `-16` to `-14 LUFS`                 |
| **YouTube**     | `16:9` / `9:16` (Shorts)               | `16:9` (`1280×720`+)                       | Title `<= 100` chars (first 55 chars visible cleanly); include `00:00` chapter timestamps + concise description    | Keep bottom-right duration corner clear; target `-14 LUFS / -1 dBTP`                             |
| **Xiaohongshu** | `3:4` or `9:16` (also accepts `16:9`)  | `3:4` (primary dual-column feed) or `9:16` | Punchy hook title `<= 20` chars; scannable paragraph body + 3–6 targeted `#tags`                                   | Heavy bottom caption & right engagement chrome — keep subtitles above lower-middle safe band     |
| **Douyin**      | `9:16` (vertical) or `16:9` (mid-form) | `9:16` + `4:3` / `16:9`                    | Follow `references/douyin.md` (`#D1`/`#D2`); official CLI is read-only — hand off for manual Creator Studio upload | Reserve bottom author/caption block and right-side like rail; never pin subtitles to bottom edge |
