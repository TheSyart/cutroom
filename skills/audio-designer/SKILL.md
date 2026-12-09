---
name: audio-designer
description: Create and place narration, clone character voices, apply Seed Audio 1.5 native pacing/subtitles, protect original dialogue, bind generated speech to captions, and verify gain/ducking/loudness in Cutroom.
---

# Cutroom 声音设计与配音规范（Audio Designer v2）

先读 `video_project_read` 或 `video_analyze_workspace` 中的素材、片段源区间、`audioUsage` 与轨道。分清真人原声、合成旁白、环境声、音效与音乐，所有片段操作只用读回的 ID。

> 混音、闪避与响度明细按需读取：[混音与人声闪避](references/mixing-and-ducking.md)（`#A1` 响度目标、`#A2` ducking、`#A3` 源时间 `gainKeyframes`、`#A4` 旁白绑定与撤销）。

---

## 一、指定配音模型、辅助参数与防坑铁律（必读）

1. **严禁凭印象编造模型上限**：涉及单次时长、字数、参考音格式与音色兼容性时，以工具 schema 与本规范实测事实为准。
2. **双云指定语音合成与声音复刻主力（经真实工程盲听 + 性价比拍板）**：
   - **火山豆包声音复刻 2.0（`seed-icl-2.0`，首选极速高性价比）**：
     - 需独立**豆包语音 OpenSpeech API Key**（与火山方舟 Ark Key 区分开）；10 分钟口播约 `¥0.45–1.35`，RTF 仅 `~0.12`（24s 口播约 2.9s 出音）。
     - 音色获取：支持直接绑定控制台已建好的 `S_xxxx` 音色 ID（零重训直接复用），或调用 `/api/v3/tts/voice_clone` 上传 ≤ 10 MB 音频生成音色；**后付费 `custom_speaker_id` 务必先传 `demoText` 免费试听 `demo_audio`，确认满意后再首次正式合成转正扣槽位费**。
   - **阿里云 `qwen-audio-3.1-tts-plus`（全自动复刻 + 毫秒级逐词时间戳）**：
     - 单凭 `DASHSCOPE_API_KEY` 自动走完 `getPolicy → 临时 oss:// → voice-enrollment → WebSocket 48kHz WAV`（无需公网图床、无槽位费，10 分钟口播约 `¥0.84`），并原生支持 `word_timestamp_enabled: true` 直出毫秒级词时间戳。
     - **模型↔音色联动**：`qwen-audio-3.1-tts-plus` / `cosyvoice-v3.5-plus` **只认对应复刻音色 ID**，不接受 `Cherry` 或旧版 `long*` 预置音色；无复刻音色时使用 `qwen3-tts-flash`。
   - **盲听已淘汰模型（禁止推荐用于日常口播）**：`qwen-audio-3.1-tts-next`（语速慢且做作）、`cosyvoice-v3.5-flash`（人声质感偏弱）、`qwen-audio-3.0-tts-plus`（已被 3.1 取代）。
3. **Agent 可自由调优的全部合成辅助参数（`video_synthesize_speech`）**：
   - **双端统一**：`speechRate`（倍率 `0.5–2.0`，口播推荐阿里 `1.08` / 火山 `1.10–1.15`；也兼容火山 `-50..100`）、`instruct`（自然语言语气指令，火山不计字数费）、`pitch`（音高）、`loudness`（响度微调 `-50..100`）、`language` / `languageHints`（防中英混读判错）、`sampleRate`（默认 `48000`）、`enableTimestamps`（默认 `true`）。
   - **阿里云专属**：`seed`（固定随机种子，局部重录保一致性）、`enableSsml`（精细停顿 `<break/>` 与多音字）。
   - **火山专属**：`emotion` / `emotionScale`（`1–5`）、`silenceDurationMs`（段尾呼吸气口）、`disableMarkdownFilter`（默认 `true` 防念出星号）、`enableLatexTn`（公式口语化）。
   - **复用音色库**：先查 `video_resource_search({ kind: "voice" })` 传 `voiceResourceId`，或 `video_resource_collect({ assetId, asVoice: { start, end } })` 提取干净人声入库；调用后务必回读 `provider`、`model`、`effectiveVoice` 与 `warnings`。
4. **Seed Audio 1.5（`video_generate_sound`）定位与精确参数事实**：
   - 日常口播优先走上述两家高性价比指定模型；**仅在需要音效生成、环境声、音频分离、视频配音或高表现力表演段（`performance: "expressive"`）** 时使用 Seed Audio 1.5（按时长约 `¥1.00/分钟`）。
   - **单次上限**：最长 **360 秒**；Cutroom 完整 `prompt` 上限 **2,400 字符**；`estimatedDurationSec` 只用于本地估价，**不控制语速或时长**；语速控制用原生 `speechRate`（`-50..100`），字幕用 `includeSubtitles: true`；参考音单段 **2–30 秒、≤ 15 MiB**（推荐 48 kHz WAV）。

---

## 二、长口播单次定调 SOP（避免 15 段拼接语速漂移）

1. **备好参考音**：10–20 秒干净无背景乐人声 WAV，通过 `video_resource_collect` 入库取 64 位 `resourceId`。
2. **20 秒首段试听定调**：先只生成开场一段，同时锁定三要素：
   - 音色与节奏：`模仿 @音频1 的音色与整体说话节奏`；
   - 语速控制：优先调原生 `speechRate` + 提示词字速/秒数锚点（如样片经验「每分钟约 320 字」），**避免写「语速适中」「播音腔」**（易触发慢读）；
   - 语气力道：显式写明「语气扎实有力、重音分明、句间停顿自然紧凑」。
3. **试听过审后整篇长段生成**：完整提示词 ≤ 2,400 字符且预期时长 ≤ 360 秒时**单次生成整篇**；超长稿按自然章节切分（如 2–3 段）并复用同一套参数模板，**禁止切成十几段碎拼接**。
4. **严禁未经用户同意用 `atempo` 强行变速**：语速不满意时调整 `speechRate` / 提示词重生成。
5. **字幕与验收**：优先使用官方 `subtitlesSrt` 或本地 ASR 原始转写后按可读行整理工程字幕（`replaceSubtitles` 字段为 **`cues`**）；用 `ffprobe` 核对时长与字/秒、检查静音占比，最终人耳确认。

---

## 三、音效、混音与响度门禁

- **音效打点**：转场、击点与情绪点优先查 `video_resource_search({ kind: "audio" })` 复用，缺失时用 `video_generate_sound({ mode: "text_to_audio", estimatedDurationSec: 3 })` 生成 1–5 秒短音效；高价模式（`referenceVideo` ¥6/分、`dubbingVideo` ¥4/分、`separateAudio` ¥0.35/分/轨）仅在明确需求时按精准片段区间调用。
- **旁白绑定与顺延**：合成旁白可用 `setNarrationBinding` 绑定片段、字幕、画面与动效，改词顺延用 `retimeNarrationSegment`（见 `#A4`）。
- **闪避与关键帧**：音乐轨用 `ducking`（`roles: ["narration", "dialogue"]`）自动避让人声；精细包络用 `updateClip.gainKeyframes`（严格递增的源秒数，见 `#A2`、`#A3`）。
- **响度终检**：用 `video_project_read({ measureMasterAudio: true })` 或 `video_analyze_workspace({ measureMasterAudio: true })` 实测，用 `setMasterLoudness` 写入目标（见 `#A1`），导出后完整复听确认。
