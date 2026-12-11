# Douyin Open Platform Reference

Load `#D1` for current CLI capability boundaries & auth checks, and `#D2` for export, manual upload handoff, and security rules.

## Index

- `#D1` Capability Boundary & Authorization Check
- `#D2` Export, Manual Handoff & Security Rules

### D1 · Capability Boundary & Authorization Check _(Last verified: 2026-12-10)_

- `douyin-open-cli 1.0.12` provides local account authorization, published video list, video text, and favorites queries only — its Cutroom adapter currently reports `capabilities.publish === false` (no upload/publish command). Always check live `platform_list` first; never assume publishing is enabled.
- Never replace the official CLI with browser automation, anonymous OSS uploads, third-party hosts, or unregistered channels.
- **Auth check**: Install/update and QR-authorize inside Cutroom Settings -> Open Platform Authorization. On the agent side, call `platform_list` and verify `id === "douyin"`, `state`, and `capabilities.publish`. Built-in sessions (and permitted Managed CLI turns) may query `douyin_video_list`, `douyin_video_text`, and `douyin_favorites`; standalone external MCP clients do not expose personal account read tools.

### D2 · Export, Manual Handoff & Security Rules

1. Export the MP4 via generic `video_export` (no Douyin-only encoder settings).
2. Read back and report the exported local path, file size, and duration.
3. Check `capabilities.publish` from `platform_list`:
   - When `capabilities.publish === false` (current baseline), skip promising automated upload and directly hand the user the verified manual Creator Studio package:
     - Absolute exported MP4 path;
     - Confirmed title, description, and `#topics`;
     - Optional cover image path (`9:16` / `4:3` / `16:9`);
     - Clear note to complete upload and publish confirmation in Douyin Creator Studio.
   - Only call `platform_publish` if a future adapter reports `capabilities.publish === true` (or if the user explicitly asks to verify the live adapter error); on `unavailable: true`, report the capability boundary honestly and deliver the manual package above.
4. **Security**: Never read or emit account tokens, `open_id`, cookies, or raw QR contents; never write local credentials, home paths, or QR images into project files; install/update CLI binaries ONLY from official HTTPS releases with mandatory `SHA256SUMS-<version>` verification (never overwrite an existing binary on checksum failure).
