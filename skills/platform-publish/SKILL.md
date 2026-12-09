---
name: platform-publish
description: 检查已授权的开放平台（抖音等），用通用 video_export 出片，并调用平台发布工具或输出平台所需成片与文案。Use when the user asks to publish, post, 发布, 投稿, or prepare a film for a social platform.
order: 125
---

# 平台发布

本 Skill 只做编排，不把任何平台规则塞进导出弹窗。编辑与压制始终使用通用 `video_export`。

## 流程

1. 调 `platform_list`，读取每个平台的 `state`、`currentVersion`、`updateAvailable`、`checkError` 和 `capabilities`。`state=connected` 才表示本机已有授权；`publish=false` 表示当前 CLI 没有发布命令。
2. 若用户指定平台，只处理该平台；未指定时列出已连接且可发布的平台让用户选。
3. 调 `video_export` 生成最终 MP4，记录回执里的 `output.path`、`sizeBytes` 和时长。不要另造平台专用压制预设。
4. 调 `platform_publish`：`platform` 原样使用平台 id，`videoPath` 使用上一步导出路径，`title`/`description`/`topics` 使用用户确认的文案，`coverPath` 可选。
5. 回读回执：`published=true` 才算发布成功；`unavailable=true` 只表示平台能力边界，不是成功。把成片路径与建议文案交给用户，由用户在平台创作者后台手动发布。
6. 发布失败时报告真实错误码，不重试匿名上传，不把本地包说成已发布。

## 硬红线

- 不得调用匿名公网 OSS、第三方图床或任何未在 `platform_list` 注册的通道上传成片。
- 不得伪造 `postId`、截图、二维码或“已发布”回执。
- 不得在未确认 `state=connected` 时声称账号已授权。
- 平台专属规范放在 `references/<platform>.md`，按需读取，不常驻注入。

## 平台

- 抖音：先读 [references/douyin.md](references/douyin.md)。当前官方 CLI 仅开放只读查询，发布由用户手动完成。
- B 站 / YouTube / 小红书 / 抖音多平台规格与文案预检：读 [references/platforms-prep.md](references/platforms-prep.md)。
