---
name: audio-designer
description: Create and place narration, protect original dialogue, bind generated speech to captions, and verify source-keyed gain and speech ducking in Cutroom. Use for local voiceover, pauses in synthetic narration, music and effects, or mix and loudness review.
---

# Cutroom 声音设计

先读 `video_project_read` 或 `video_analyze_workspace` 中的片段源区间、工程区间、`audioUsage` 和实际声音轨。把真人原声、合成旁白、环境声、音效、音乐的用途分清，片段操作只用读回的 ID。

## 参考手册

按需读取，不必整篇加载：[混音与人声闪避](references/mixing-and-ducking.md) 包含 `#A1` 目标响度与电平、`#A2` ducking 参数、`#A3` 源时间 `gainKeyframes`、`#A4` 旁白绑定失效重绑与撤销清单。读取方式：`skill {"name":"audio-designer","reference":"references/mixing-and-ducking.md#A2"}`。

## 操作

- 配音调用 `video_synthesize_speech`：常规长口播严格走当前主力媒体厂商标准 TTS；需要复用角色声音时先用 `video_resource_search({ kind: "voice" })` 查全局角色音色库并传 `voiceResourceId`，或用 `video_resource_collect({ assetId, asVoice: { start, end } })` 从干净人声段提取入库；仅对需要笑声、叹息或强情绪表演的重点单句设 `performance: "expressive"`。macOS 离线配音可选 `engine: "macos-say"`。精剪使用当前 `runId` 和 `generation`，在素材返回后通过 `video_stage_edit` 放到草稿。
- 音效、多参考角色对白、翻配与分轨统一调用 `video_generate_sound`（Seed Audio 1.5 全能模式）：优先自主决策在转场、画面击点与情绪点配 1–5 秒短音效（`mode: "text_to_audio"`，先查 `video_resource_search({ kind: "audio" })` 复用）；禁止未经用户要求对整条长视频盲目发起 `referenceVideo` 贴画拟音（¥6/分）；`referenceVideo`、`dubbingVideo`（30 语种翻配，¥4/分）与 `separateAudio`（最多 6 轨分轨，¥0.35/分/轨）仅在明确需要时按精准片段区间调用。
- 真人说话停顿和剪口先按实际听见的声音处理。合成旁白可用 `setNarrationBinding` 保存分句、配音、片段和字幕的对应关系；需要顺延时用 `retimeNarrationSegment` 并核对已绑定的字幕、无声画面及动效。绑定前置条件、失效重绑和撤销步骤见 `#A4`。原声片段保留原时间。
- `updateClip.gainKeyframes` 使用该素材源时间（秒）和 0–1 增益，关键点必须严格递增且建议落在 `sourceIn`–`sourceOut` 内，示例见 `#A3`。`ducking` 指定 `roles`（`narration`、`dialogue`）、`gain`、`attack` 和 `release`，在当前音乐片段上随有声角色进入和退出；推荐区间与回读方法见 `#A2`。
- 整片响度先用 `video_analyze_workspace({measureMasterAudio:true})` 测量，再用 `setMasterLoudness` 写入目标。导出后完整回听 AAC 轨，确认语音、音乐回升和音效落点，并保留实际真峰值与响度；目标区间见 `#A1`。
