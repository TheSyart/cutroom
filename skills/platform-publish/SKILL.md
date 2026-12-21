---
name: platform-publish
description: Inspect authorized open platforms via platform_list, export the final MP4 with generic video_export, run platform_publish only when capabilities.publish is true, or deliver verified video/cover/copy handoff packets for Douyin, Bilibili, YouTube, and Xiaohongshu with zero fabricated uploads.
---

# Cutroom Platform Publish

Reuse the verified delivery of the requested format and hash. Reject alternate hooks, private notes and unverified demonstration claims from platform copy.

Read the active task delivery and match the delivered candidate, file and digest before proposing a publish step. Stop on preview, pending feedback, missing per-scene review or a changed file. Delivery approval and authorization to publish are separate decisions.

Orchestrate final export verification, multi-platform delivery prep, and official platform publishing without polluting Cutroom's generic export panel with platform-specific codec forms.

Use the confirmed delivery receipt and selected version. Editing or managed delivery alone grants no publication permission. Check explicit platform authorization and any requested stop before submission.

## 1. Scope & Triggers

- Use ONLY when the user asks to export-and-publish, post, submit, or prepare platform metadata/copy/safe-zone checks for Douyin, Bilibili, YouTube, Xiaohongshu, or other connected platforms.
- All video encoding strictly uses Cutroom's generic `video_export` — never invent platform-only codec presets.

## 2. Hard Redlines

- **Never fabricate uploads or receipts**: Never invent a `postId`, screenshot, QR code, or "published" status. Only `published === true` from `platform_publish` means published; `unavailable === true` is a truthful capability boundary, NEVER a success.
- **Never bypass registered channels**: Never upload a user's film to anonymous public OSS, third-party image hosts, browser-scraping hacks, or any channel not registered in `platform_list`.
- **Verify live auth first**: Never claim an account is authorized unless `platform_list` reports `state === "connected"`.
- **Protect secrets**: Never read, print, or store account tokens, `open_id`, cookies, or raw QR data in project files or chat output.

## 3. Editorial / Craft Decision Tree

| User Request                                                  | Path                                                                                                                                                                                                                                                                                                                                  | Load Reference                     |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Publish to Douyin (or any connected platform)                 | Always inspect `platform_list` first for live `state` AND `capabilities.publish` -> run generic `video_export` -> call `platform_publish` ONLY if `capabilities.publish === true`; when `capabilities.publish === false` (current Douyin adapter baseline), deliver verified MP4 path + copy + cover for manual Creator Studio upload | `references/douyin.md#D1`, `#D2`   |
| Prepare for Bilibili / YouTube / Xiaohongshu / multi-platform | Run generic `video_export`, verify aspect ratio, cover ratios, title length, tags/chapters, safe zones, and loudness targets (specs last verified 2026-12-10)                                                                                                                                                                         | `references/platforms-prep.md#PL1` |
| Unspecified target platform                                   | Call `platform_list`, present connected/publishable platforms (or prep options), and let the user pick                                                                                                                                                                                                                                | `references/platforms-prep.md#PL1` |

## 4. Execution Loop & Minimal Tool Examples

1. **Inspect Live Capabilities**: Call `platform_list({})` and read `state`, `currentVersion`, `updateAvailable`, `checkError`, and `capabilities.publish`. Never assume `capabilities.publish` from memory.
2. **Export Final MP4**: Call `video_export({ action: "start", expectedRevision })` and wait/verify via `status` / `list`, recording exact `output.path`, `sizeBytes`, and duration.
3. **Publish (when `capabilities.publish === true`) or Deliver Manual Handoff (when `capabilities.publish === false`)**:
   ```json
   {
     "platform": "<platform-id-with-publish-true>",
     "videoPath": "/abs/path/to/exported.mp4",
     "title": "User-confirmed title",
     "description": "User-confirmed description",
     "topics": ["Cutroom", "AI editing"],
     "coverPath": "/abs/path/to/cover.png"
   }
   ```
   - If `capabilities.publish === false` (e.g., current Douyin read-only CLI adapter): do NOT promise automated upload; hand the user the verified MP4 path, cover path, confirmed title/description/topics, and manual Creator Studio instructions directly.
   - If `capabilities.publish === true`: call `platform_publish` and report the real receipt verbatim (`published === true` only); on `unavailable === true` or failure, report the exact error code and fall back to manual handoff without using unregistered channels.

## 5. Entry Surfaces (Built-in Agent · Managed CLI · Standalone MCP)

- **Built-in Agent**: Confirm title/topics/platform selection with `ask_user_question` when unspecified; personal read tools (`douyin_video_list` / `douyin_video_text` / `douyin_favorites`) are available in built-in sessions.
- **Managed CLI (`cli-bridge` turn)**: Same `platform_list`, `video_export`, `platform_publish`, `ask_user_question`, and personal read tools when permitted.
- **Standalone External MCP (`cutroom-mcp`)**: Calls `platform_list`, `video_export`, and `platform_publish` directly against the bound project; personal Douyin account read tools remain intentionally isolated from external MCP clients.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] `platform_list` inspected before making any authorization or capability claim.
- [ ] Generic `video_export` completed and `output.path`, `sizeBytes`, and duration verified.
- [ ] Title, description, topics, cover ratio, and safe zones match target platform norms (`references/platforms-prep.md#PL1`).
- [ ] Real `platform_publish` receipt reported verbatim (or exact error/manual handoff packet provided).

**On-demand references** (load via `skill("platform-publish", reference="references/file.md#ID")`):

- [references/douyin.md](references/douyin.md) — `#D1` Capability Boundary & Auth, `#D2` Export, Handoff & Security Rules
- [references/platforms-prep.md](references/platforms-prep.md) — `#PL1` Multi-Platform Delivery Pre-Flight Matrix

Use the [localized topic examples](data/topics.zh-CN.json) only when relevant to the actual post.
