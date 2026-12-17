---
name: audio-designer
description: Create and direct narration, clone character voices on dual-cloud 2026 TTS (Volcengine Doubao Voice Clone 2.0 & Aliyun Qwen-Audio-3.1-TTS-Plus), tune vendor-validated synthesis controls with explicit units, apply Seed Audio 1.5 for SFX/ambience/expressive audio, protect original dialogue, bind speech to captions, and verify ducking and loudness in Cutroom.
---

# Cutroom Audio Designer

## 声音怎样牵引注意力

想让局部在整体里被认出，可保留一个有来源的声音线索，让它的距离、密度、质地或空间响应随画面改变。也可让声音突然收窄，留出真实反应。比较有声和静音，若只有音量上冲才显得壮观，反馈给导演修画面。原声锁定时只标记能借力的重音和换气，不改声轨。独立混音保护词头、关键词和余音，另做单声道复听。

先标出头一个能听清的动作和最后一次听感改变。开场能用有辨识度的现场声、节奏缺口或第一句的重音引人注意，避免用通用起势声盖掉识别线索。结尾先试减法，给决定性动作腾出听觉空间，再决定留下撞击、自然尾音、环境声或安静。检查最后一个字、余响和下一段起音，强度来自前后差异，避免单靠抬高母带。

锁整轨时把关键字实际说出的区间交回动效和运镜。逐项核对重音响起时对应结果是否仍能看见，尤其是提前出现的标注和刚移出画面的对象。画面可以先制造预期，但不能让关键词追着已消失的证据跑。听不清时记录不确定性，不凭字幕时窗臆测语音落点。

先分清锁整轨、锁人声和允许重新设计的层。整轨锁定时只标记已有声音的起音、停顿与尾音，让动作去配合它。另获授权制作混音时，从相同画面和人声另建音层，原版可回退。核对起止、语速、同步和画面逐帧一致。没有重配授权就不改原声。

从画面最值得等待的事件往前听。选择需要预告的变化、真正接触的瞬间和需要留下余韵的结果。配乐安排张力与释放，音效说明物体的材质、距离、方向或尺度。一个动作可以只有尾声，一次突变也可以突然安静。不要给每个字幕、切点和镜头移动配同样的扫频。节拍与重要辅音冲突时先让配乐或效果避让。

沿用下方检索与授权范围。原声已有音乐或音效时先查重，避免重复撞击和节拍冲突。按接近的听感音量对比原声与混音，闭眼听人声、再看动作同步，最后检查小扬声器或单声道。若只是更响、暴露剪口或掩盖信息，减掉那层。记录每个保留声音的来源、触发点与退场位置。


Use only approved script.spoken or exact segment speech. Never read notes or rejected hooks. Reuse existing caption bindings and cue IDs.

For new assets follow the shared director resource protocol. Reuse valid same-scope discovery evidence. Skip discovery for gain or spelling changes. Lookup-only stops before audition.

For SFX, compare the original dialogue first. Prefer reviewed local audio. On a genuine miss with permission to go online, repeat discovery with kinds=["audio"], localOnly=false and generic sound terms only. Freesound CC0 previews require real listening. Use mode=audition and compare the mix to baseline, then prepare only the chosen original. Re-audition the original and obtain independent review before reuse. Keep the original or silence if better. Never treat auth, quota or network failure as permission to pay. Use only host-confirmed free Freesound access and CC0 recordings. If unavailable, keep the original or silence. Never fall back from Freesound to paid generation.

Audition each new cue in isolation and submit its exact hash for a separate host review. Archive reusable alternatives even when unused. In sceneReview locate the audible onset and tail against picture time, ducking and speech. Recheck both sides of a transition and every scene affected by a music change. Meter readings never certify listening.

Own every sound layer in the film: voiceover synthesis, voice cloning, prosody direction, SFX/ambience, music ducking, narration binding, and master loudness verification. Always inspect `video_project_read` or `video_analyze_workspace` (`audioUsage`, clip source ranges, tracks) first and use only returned IDs.

Read the active direction and shot sound cues. Shortening or changing caption layout never grants redubbing. Keep original speech and fixed cues. Verify event timing and distinguish actual listening from measured loudness.

## 1. Scope & Triggers

- Use for TTS narration generation, voice cloning, prosody/speed/emotion tuning, SFX/ambience generation, music bed ducking, `gainKeyframes`, `setNarrationBinding` / `retimeNarrationSegment`, and `setMasterLoudness`.
- Distinguish five separate audio layers: **real spoken dialogue**, **synthesized narration**, **room tone/ambience**, **sound effects (SFX)**, and **music beds**.

## 2. Hard Redlines

- **IRON LAW — One-off TTS voiceover NEVER enters the Global Resource Library**: Generated TTS voiceover files belong strictly inside the current project timeline/media pool. ONLY reusable **voice profiles** (`kind: "voice"`), reusable **SFX/BGM** (`kind: "audio"`), and reusable visual props belong in the Global Resource Library. Never archive episodic spoken narration clips into the global catalog.
- **Never fabricate model limits, pricing, or listening test claims**: Rely strictly on tool schemas, returned receipts (`effectiveParams`, `ignoredParams`, `audioFormat`, `timestampStatus`), and dated vendor contracts below. Always verify real prosody and timbre on a short sample audition rather than assuming fixed outcomes.
- **Avoid deprecated/superseded TTS models**: Prefer the designated dual-cloud models (`seed-icl-2.0` / `seed-tts-2.0` on Volcengine; `qwen-audio-3.1-tts-plus` on Aliyun) over legacy `qwen-audio-3.0-tts-plus` or `cosyvoice-v3.5-flash` unless the user explicitly specifies them.
- **No silent `atempo` time-stretching**: Never force-speed generated narration with FFmpeg `atempo` without explicit user consent — tune `speechRate` (with explicit `speechRateUnit`) / `instruct` and re-synthesize instead.
- **No blind SFX spam**: Place sound effects only on earned structural beats (transitions, metric hits, mechanical reveals); avoid cluttering spoken sentences.

## 3. Editorial / Craft Decision Tree

### Designated Dual-Cloud 2026 TTS Stack _(Contract checked 2026-12-10; verify live pricing/latency in vendor console)_

| Provider & Model                                                                 | Audio / Protocol Contract                                                                                                                                                                                                                                                                                                                                     | Voice & Auth Contract                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Volcengine Doubao 2.0 (`seed-icl-2.0` / `seed-tts-2.0`)**                      | V3 unidirectional HTTP (`/api/v3/tts/unidirectional`) using `enable_subtitle` for 2.0 word timestamps (`enable_timestamp` is legacy 1.0 only). Production requests **24 kHz MP3** upstream and transcodes locally to **48 kHz WAV** (inspect receipt `audioFormat` to distinguish upstream vs output format; never mistake transcoded WAV for native 48 kHz). | Requires dedicated **Doubao OpenSpeech API Key** (separate from Ark Key). Reuse existing `S_xxxx` speaker IDs directly, or train via `/api/v3/tts/voice_clone` (`<= 10 MB` audio). Optional `cloneOptions.demoText` auditions during explicit voice enrollment; `instruct` (`context_texts`) applies on 2.0 resources only.               |
| **Aliyun `qwen-audio-3.1-tts-plus`**                                             | DashScope duplex WebSocket returning native **48 kHz WAV** + millisecond word timestamps (`word_timestamp_enabled`). `seed` is strictly `[0, 65535]`; `language_hints` processes ONLY the first element; supports `hot_fix` pronunciation/replacement overrides without altering project subtitle text.                                                       | Single `DASHSCOPE_API_KEY` runs `getPolicy -> temp oss:// -> voice-enrollment -> WebSocket`. When `voice` & `voiceResourceId` are omitted, defaults to official system voice `longanhuan_v3.1` (also supports `longanlingxin_v3.1` and matching enrolled clones). Rejects legacy `Cherry` / `longanyang` / cross-model clone IDs locally. |
| **Seed Audio 1.5 (`video_generate_sound`)** _(SFX / Ambience / Expressive only)_ | Use for SFX (`text_to_audio`, 1–5s), ambience, audio separation, video dubbing, or expressive acting (`performance: "expressive"`). **Hard limits**: max **360s**, Cutroom full prompt max **2,400 chars**, reference audio **2–30s & <= 15 MiB** (48 kHz WAV).                                                                                               | `estimatedDurationSec` is cost-estimation only — control speed via `speechRate` (`-50..100`) and request official captions via `includeSubtitles: true`.                                                                                                                                                                                  |

### Synthesis Control Surface (`video_synthesize_speech` — max 2,000 chars/call)

- **Voice & mode selection**: `voice`, `voiceResourceId` (reusable profile from `video_resource_search({ kind: "voice" })`), `performance` (`standard` | `expressive`), `cloneOptions`.
- **Cross-cloud synthesis controls (8 fields + 2 explicit units)**:
  - `speechRate` + `speechRateUnit` (`"multiplier"` `0.5–2.0`, default recommended; or `"percent"` `-50..100` — always pass `speechRateUnit` when outside `0.5–2.0` to avoid ambiguity).
  - `pitch` + `pitchUnit` (`"multiplier"` `0.5–2.0` or `"semitones"` `-12..12` — always pass `pitchUnit` for semitones).
  - `loudness` (`-50..100`, `0` default), `instruct` (natural-language tone/delivery), `language` / `languageHints` (Aliyun uses first entry only), `sampleRate` (`24000` | `48000`, default `48000`), `enableTimestamps` (default `true`).
- **Aliyun-only controls (3 fields)**: `seed` (`0–65535` integer), `enableSsml`, `hotFix` (`{ pronunciation?, replace? }` for technical terms while keeping confirmed script & subtitle text intact).
- **Volcengine-only controls (5 fields)**: `emotion`, `emotionScale` (`1–5`, pair with `emotion`), `silenceDurationMs` (`0–30000`), `disableMarkdownFilter` (default `true`), `enableLatexTn`.
- **Receipt audit**: Always inspect returned `effectiveParams`, `ignoredParams`, `timestampStatus`, `audioFormat`, `subtitleTimingSource`, and `storageScope: "project_only"`.

### Long-Form Narration SOP (Respecting 2,000-Char Tool Limit)

1. **Voice source**: Reuse an existing voice profile via `video_resource_search({ kind: "voice" })` (`voiceResourceId`), or extract 10–20s of clean dry speech via `video_resource_collect({ assetId, asVoice: { start, end } })`.
2. **Short Opening Audition (~15–20s)**: Synthesize ONLY the opening beat first to lock timbre fidelity, natural pacing (`speechRate` + `speechRateUnit` + concrete rhythm cues; avoid vague `"播音腔"`), and technical term pronunciation (use Aliyun `hotFix` if needed).
3. **Chapter-Scale Generation (`<= 2,000` chars/call)**: Once the audition passes, synthesize short scripts in one call, or split scripts exceeding 2,000 characters along natural chapter/paragraph boundaries reusing identical voice and prosody parameters — avoid chopping a 2-minute script into 15 tiny mismatched fragments.
4. **Verify Receipt & Subtitle Handoff**: Always read back `provider`, `model`, `effectiveVoice`, `effectiveParams`, `ignoredParams`, `audioFormat`, `timestampStatus`, and `wordTimestamps` / `subtitleCues` / `subtitlesSrt`. When `addSubtitle: true`, Cutroom uses real `wordTimestamps` or `subtitlesSrt` first (`subtitleTimingSource: "word_timestamps" | "srt_subtitles"`) and falls back to `"estimated"` only when timing is unavailable. Bind narration segments via `setNarrationBinding` when retiming or visual sync is needed (`references/mixing-and-ducking.md#A4`).

## 4. Execution Loop & Minimal Tool Examples

1. **Search Reusable Voice / SFX**:
   ```json
   { "kind": "voice", "query": "creator" }
   ```
   via `video_resource_search` (and `kind: "audio"` for reusable SFX/BGM).
2. **Synthesize Narration (Project-Local Only)**:
   ```json
   {
     "text": "实测三并发无头渲染，六张重型三维帧只用了九点二秒。",
     "voiceResourceId": "<voice-profile-id>",
     "speechRate": 1.12,
     "speechRateUnit": "multiplier",
     "instruct": "自然口语分享，节奏明快，重音清晰，不要播音腔",
     "enableTimestamps": true,
     "insertAtTime": 0,
     "addSubtitle": true
   }
   ```
   Verify `provider`, `model`, `effectiveVoice`, `effectiveParams`, `ignoredParams`, `timestampStatus`, `subtitleTimingSource`, `audioFormat`, and `storageScope` in the receipt.
3. **Place, Bind, Duck & Measure**: Mark dialogue/narration clips with `audioUsage: { role: "narration" | "dialogue" }`, enable `ducking` on music beds (`references/mixing-and-ducking.md#A2`), use source-time `gainKeyframes` (`#A3`) where fine envelopes are needed, record `setNarrationBinding` (`#A4`) for retimable narration segments, measure master loudness via `video_project_read({ measureMasterAudio: true })`, and apply `setMasterLoudness` (`#A1`).

## 5. Entry Surfaces (Built-in Agent · Managed CLI · Standalone MCP)

- **Built-in Agent**: Confirm voice choice or major tonal shifts with `ask_user_question`; in precision runs register narration first, then place into the draft via `video_stage_edit`, and measure loudness via `video_analyze_workspace({ measureMasterAudio: true })`.
- **Managed CLI (`cli-bridge` turn)**: Same `video_synthesize_speech`, `video_generate_sound`, `video_resource_*`, and precision/direct editing tools plus `ask_user_question`.
- **Standalone External MCP (`cutroom-mcp`)**: Query global voices/SFX exclusively via `video_resource_search` / `video_resource_read` / `video_resource_use` / `video_resource_collect` (NEVER touch SQLite directly). Synthesize directly into the bound project, place clips via `video_edit_preview` -> `video_edit_apply`, and verify loudness with `video_project_read({ measureMasterAudio: true })`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] Receipt `provider`, `model`, `effectiveVoice`, `effectiveParams`, `ignoredParams`, `timestampStatus`, `audioFormat`, and `warnings` verified for every synthesized track.
- [ ] Zero one-off TTS voiceover clips archived into the Global Resource Library (`storageScope === "project_only"`).
- [ ] Music beds duck cleanly (`roles: ["narration", "dialogue"]`) with zero pumping or masked speech.
- [ ] Master loudness measured via `measureMasterAudio: true` (`encoded.integratedLufs` near target, `encoded.truePeakDbtp <= -1 dBTP`).
- [ ] Exported AAC stream audited end-to-end with zero clicks, pops, or speed drift.

**On-demand references** (load via `skill("audio-designer", reference="references/file.md#ID")`):

- [references/mixing-and-ducking.md](references/mixing-and-ducking.md) — `#A1` Target Loudness & Levels, `#A2` Music Ducking Parameters, `#A3` Source-Time `gainKeyframes`, `#A4` Narration Binding, Rebind & Undo Verification
