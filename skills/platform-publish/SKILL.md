---
name: platform-publish
description: Inspect authorized open platforms via platform_list, export the final MP4 with generic video_export, run platform_publish or deliver verified video/cover/copy handoff packets for Douyin, Bilibili, YouTube, and Xiaohongshu with zero fabricated uploads.
order: 125
---

# Cutroom Platform Publish

Orchestrate final export verification, multi-platform delivery prep, and official platform publishing without polluting Cutroom's generic export panel with platform-specific codec forms.

## 1. Scope & Triggers

- Use ONLY when the user asks to export-and-publish, post, submit, or prepare platform metadata/copy/safe-zone checks for Douyin, Bilibili, YouTube, Xiaohongshu, or other connected platforms.
- All video encoding strictly uses Cutroom's generic `video_export` — never invent platform-only codec presets.

## 2. Hard Redlines

- **Never fabricate uploads or receipts**: Never invent a `postId`, screenshot, QR code, or "published" status. Only `published === true` from `platform_publish` means published; `unavailable === true` is a truthful capability boundary, NEVER a success.
- **Never bypass registered channels**: Never upload a user's film to anonymous public OSS, third-party image hosts, browser-scraping hacks, or any channel not registered in `platform_list`.
- **Verify live auth first**: Never claim an account is authorized unless `platform_list` reports `state === "connected"`.
- **Protect secrets**: Never read, print, or store account tokens, `open_id`, cookies, or raw QR data in project files or chat output.

## 3. Editorial / Craft Decision Tree

| User Request | Path | Load Reference |
| --- | --- | --- |
| Publish to Douyin | Check `platform_list` (`id: "douyin"`, `state: "connected"`) -> generic `video_export` -> call `platform_publish` -> on `unavailable: true`, deliver verified MP4 path + copy + cover for manual Creator Studio upload | `references/douyin.md#D1`, `#D2` |
| Prepare for Bilibili / YouTube / Xiaohongshu / multi-platform | Run generic `video_export`, verify aspect ratio, cover ratios, title length, tags/chapters, safe zones, and loudness targets | `references/platforms-prep.md#PL1` |
| Unspecified target platform | Call `platform_list`, present connected/publishable platforms (or prep options), and let the user pick | `references/platforms-prep.md#PL1` |

## 4. Execution Loop & Minimal Tool Examples

1. **Inspect Platforms**: Call `platform_list({})` and inspect `state`, `currentVersion`, `updateAvailable`, `checkError`, and `capabilities` (`publish: boolean`).
2. **Export Final MP4**: Call `video_export({ action: "start", expectedRevision })` and wait/verify via `status` / `list`, recording exact `output.path`, `sizeBytes`, and duration.
3. **Publish or Hand Off**:
   ```json
   {
     "platform": "douyin",
     "videoPath": "/abs/path/to/exported.mp4",
     "title": "User-confirmed title",
     "description": "User-confirmed description",
     "topics": ["Cutroom", "AI剪辑"],
     "coverPath": "/abs/path/to/cover.png"
   }
   ```
   - If `published === true`: report the real receipt.
   - If `unavailable === true`: clearly state the platform CLI capability boundary and hand the user the exact MP4 path, cover path, confirmed title/description/topics, and manual upload instructions.
   - On failure: report the real error code; never retry through unregistered channels.

## 5. Built-in Agent vs External MCP

- **Built-in Agent**: Confirm title/topics/platform selection with `ask_user_question` when unspecified; personal read tools (e.g., `douyin_video_list` / `douyin_video_text` / `douyin_favorites`) are available only in built-in ACP sessions.
- **External MCP**: Calls `platform_list`, `video_export`, and `platform_publish` directly against the bound project; personal Douyin account read tools remain intentionally isolated from external MCP clients.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] `platform_list` inspected before making any authorization or capability claim.
- [ ] Generic `video_export` completed and `output.path`, `sizeBytes`, and duration verified.
- [ ] Title, description, topics, cover ratio, and safe zones match target platform norms (`references/platforms-prep.md#PL1`).
- [ ] Real `platform_publish` receipt reported verbatim (or exact error/manual handoff packet provided).

**On-demand references** (load via `skill("platform-publish", reference="references/file.md#ID")`):
- [references/douyin.md](references/douyin.md) — `#D1` Capability Boundary & Auth, `#D2` Export, Handoff & Security Rules
- [references/platforms-prep.md](references/platforms-prep.md) — `#PL1` Multi-Platform Delivery Pre-Flight Matrix
