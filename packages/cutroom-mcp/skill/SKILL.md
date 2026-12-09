---
name: cutroom-project
description: 通过本机 Cutroom MCP 直接创建、读取、剪辑、导入图音素材、调用音色库、制作 2.5D/3D 动效、查看合成帧并导出工程；本机凭据即授权，默认不抢桌面焦点，所有写入可撤销。
---

1. 调用 `cutroom_project(action="status")`。未绑定或需切换时用 `list` 取 key，再调 `open`（或用 `create` 新建工程）。默认 `focus: false` 不抢占用户当前正在看的另一工程；仅需把桌面切到当前工程时显式传 `focus: true`。
2. 调用 `video_tree_read` 或 `video_project_read`（大工程传 `detail: "compact"` 避免动效摘要过长）核对素材、片段 ID、时间范围与 revision。支持直接用 `video_import_assets` 导入本地视频（MP4/MOV/M4V/WebM）、音频（WAV/MP3/M4A/AAC/FLAC/OGG）和图片（PNG/JPG/WebP/GIF），导入的图片可直接作为 `video_cover` 的 `references`。
3. 复用全局音色库或素材库时，直接调用 `video_resource_search` / `video_resource_collect` / `video_resource_read` / `video_resource_use`，严禁直接读写本机 SQLite。
4. 配音与生音：标准配音调 `video_synthesize_speech` 并核对回执中的真实 `provider / model / effectiveVoice / warnings`；Seed Audio 1.5 调 `video_generate_sound`（单次上限 360s / 2400 字；`estimatedDurationSec` 仅用于本地估价，语速用原生 `speechRate` + 提示词控制，设 `includeSubtitles: true` 获取官方 SRT/JSONL 字幕）。
5. 剪辑命令先按工具 schema 检查（如字幕替换字段为 `cues`），用 `video_edit_preview` 预演、再用 `video_edit_apply` 提交。空工程装配与纯配音轨替换免叙事弹窗直落盘；删除/重排真实口播原片若命中桌面叙事确认，超过 `approvalTimeoutMs`（默认 60s）会返回 `narrative_confirmation_pending` 而不会永久挂起，可用 `video_edit_preview({ pendingNarrativeAction: "status" | "cancel" })` 查询或取消。
6. 动效走 `video_motion_read` → `video_motion_begin`（上次失败留有活跃草稿可传 `replaceActiveDraft: true` 或先调 `video_motion_cancel`）→ `video_motion_object`（绘制签名 `draw(root,t,frame,gsap,cm)`）→ `video_motion_inspect`（核对 **`audit.issues`**，绝非 `warnings`）→ `video_motion_finish`。外部连接无需先调 `video_motion_propose`。
7. 视觉验收：调用 `video_inspect_frames` 可直接获取 MCP 图像块——既可传 `assetId`/`clipId` 看源帧，也可传 `target: "timeline"` 与 `times` 查看带底片、动效与字幕的实际工程合成帧。
8. 封面管理用 `video_cover`：先单张定稿，再在同一封面集内调用 `action: "expand"`（传 `setId`、`baseVariantId`、`ratios`）补齐其余比例，保留完整版本历史。
9. 导出调 `video_export`（传 `action: "start"` 与核实的 `expectedRevision`）并用 `status`/`list` 核查成功与文件流；发布先调 `platform_list` 再按 `platform-publish` 规范执行，绝不伪造上传。
