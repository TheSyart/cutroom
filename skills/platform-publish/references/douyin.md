# Douyin Open Platform Reference

Load `#D1` for current CLI capability boundaries & auth checks, and `#D2` for export, manual upload handoff, and security rules.

## Index

- `#D1` Capability Boundary & Authorization Check
- `#D2` Export, Manual Handoff & Security Rules

### D1 · Capability Boundary & Authorization Check

- `douyin-open-cli 1.0.12` provides local account authorization, published video list, video text, and favorites queries only — it currently has **no upload/publish command**. `platform_publish` returns `unavailable: true`, which is a truthful capability boundary, NOT a successful publish.
- Never replace the official CLI with browser automation, anonymous OSS uploads, third-party hosts, or unregistered channels.
- **Auth check**: Install/update and QR-authorize inside Cutroom Settings -> Open Platform Authorization. On the agent side, call `platform_list` and verify `id === "douyin"` and `state === "connected"`. Built-in ACP sessions may query `douyin_video_list`, `douyin_video_text`, and `douyin_favorites`; external MCP clients do not expose personal account read tools.

### D2 · Export, Manual Handoff & Security Rules

1. Export the MP4 via generic `video_export` (no Douyin-only encoder settings).
2. Read back and report the exported local path, file size, and duration.
3. Call `platform_publish`; upon receiving the `unavailable: true` capability receipt, hand the user:
   - Absolute exported MP4 path;
   - Confirmed title, description, and `#topics`;
   - Optional cover image path (`9:16` / `4:3` / `16:9`);
   - Clear note to complete upload and publish confirmation in Douyin Creator Studio.
4. **Security**: Never read or emit account tokens, `open_id`, cookies, or raw QR contents; never write local credentials, home paths, or QR images into project files; install/update CLI binaries ONLY from official HTTPS releases with mandatory `SHA256SUMS-<version>` verification (never overwrite an existing binary on checksum failure).
