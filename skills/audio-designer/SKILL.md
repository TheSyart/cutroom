---
name: audio-designer
description: Create and direct narration, clone character voices on dual-cloud 2026 TTS (Volcengine Doubao Voice Clone 2.0 & Aliyun Qwen-Audio-3.1-TTS-Plus), tune all 16 prosody controls, apply Seed Audio 1.5 for SFX/ambience/expressive audio, protect original dialogue, bind speech to captions, and verify ducking and loudness in Cutroom.
---

# Cutroom Audio Designer

Own every sound layer in the film: voiceover synthesis, voice cloning, prosody direction, SFX/ambience, music ducking, narration binding, and master loudness verification. Always inspect `video_project_read` or `video_analyze_workspace` (`audioUsage`, clip source ranges, tracks) first and use only returned IDs.

## 1. Scope & Triggers

- Use for TTS narration generation, voice cloning, prosody/speed/emotion tuning, SFX/ambience generation, music bed ducking, `gainKeyframes`, `setNarrationBinding` / `retimeNarrationSegment`, and `setMasterLoudness`.
- Distinguish five separate audio layers: **real spoken dialogue**, **synthesized narration**, **room tone/ambience**, **sound effects (SFX)**, and **music beds**.

## 2. Hard Redlines

- **IRON LAW — One-off TTS voiceover NEVER enters the Global Resource Library**: Generated TTS voiceover files belong strictly inside the current project timeline/media pool. ONLY reusable **voice profiles** (`kind: "voice"`), reusable **SFX/BGM** (`kind: "audio"`), and reusable visual props belong in the Global Resource Library. Never archive episodic spoken narration clips into the global catalog.
- **Never fabricate model limits or pricing**: Rely strictly on tool schemas and the verified dual-cloud 2026 facts below.
- **Never recommend retired blind-test losers**: Do NOT use `qwen-audio-3.1-tts-next` (overly slow & theatrical), `cosyvoice-v3.5-flash` (weak voice fidelity), or `qwen-audio-3.0-tts-plus` (superseded by 3.1) for routine narration.
- **No silent `atempo` time-stretching**: Never force-speed generated narration with FFmpeg `atempo` without explicit user consent — tune `speechRate` / `instruct` and re-synthesize instead.
- **No blind SFX spam**: Place sound effects only on earned structural beats (transitions, metric hits, mechanical reveals); avoid cluttering spoken sentences.

## 3. Editorial / Craft Decision Tree

### Designated Dual-Cloud 2026 TTS Stack (Blind-Test Verified)

| Provider & Model | Strengths & Cost | Voice & Auth Contract |
| --- | --- | --- |
| **Volcengine Doubao Voice Clone 2.0 (`seed-icl-2.0`)** *(Primary fast/cost-effective)* | ~`¥0.45–1.35` per 10-min spoken script, RTF `~0.12` (~2.9s for 24s speech) | Requires dedicated **Doubao OpenSpeech API Key** (separate from Ark Key). Reuse existing console `S_xxxx` speaker IDs directly, or train via `/api/v3/tts/voice_clone` (<= 10 MB audio). On postpaid `custom_speaker_id`, pass `demoText` to audition `demo_audio` FREE before first formal synthesis charges the voice slot. |
| **Aliyun `qwen-audio-3.1-tts-plus`** *(Fully automatic clone + ms word timestamps)* | ~`¥0.84` per 10-min spoken script, zero slot fee, native 48 kHz WAV + `word_timestamp_enabled: true` | Single `DASHSCOPE_API_KEY` runs `getPolicy -> temp oss:// -> voice-enrollment -> WebSocket 48kHz WAV`. **Model<->Voice coupling**: `qwen-audio-3.1-tts-plus` / `cosyvoice-v3.5-plus` require their matching cloned voice ID (reject `Cherry` or legacy `long*` presets); fall back to `qwen3-tts-flash` only when no cloned voice exists. |
| **Seed Audio 1.5 (`video_generate_sound`)** *(SFX / Ambience / Expressive only)* | ~`¥1.00/min` (specialized modes: `referenceVideo` ¥6/min, `dubbingVideo` ¥4/min, `separateAudio` ¥0.35/min/track) | Use for SFX (`text_to_audio`, 1–5s), ambience, audio separation, video dubbing, or expressive acting (`performance: "expressive"`). **Exact limits**: max **360s**, Cutroom full prompt max **2,400 chars**, reference audio **2–30s & <= 15 MiB** (48 kHz WAV). `estimatedDurationSec` is cost-estimation only — control speed via `speechRate` (`-50..100`) and get official captions via `includeSubtitles: true`. |

### Full Open Prosody Parameter Surface (`video_synthesize_speech`)

- **Cross-cloud unified**: `speechRate` (`0.5–2.0`, recommended Aliyun `1.08` / Volcengine `1.10–1.15`; also accepts Volcengine `-50..100`), `instruct` (natural-language delivery direction; free on Volcengine), `pitch`, `loudness` (`-50..100`), `language` / `languageHints` (prevents ZH/EN misreads), `sampleRate` (default `48000`), `enableTimestamps` (default `true`).
- **Aliyun-specific**: `seed` (fixed random seed for consistent local retakes), `enableSsml` (fine `<break/>` pauses and heteronym control).
- **Volcengine-specific**: `emotion` / `emotionScale` (`1–5`), `silenceDurationMs` (trailing breath), `disableMarkdownFilter` (default `true` so `*`/`#` are never read aloud), `enableLatexTn` (spoken math normalization).

### Long-Form Narration SOP (Prevent 15-Clip Speed Drift)

1. **Voice source**: Reuse an existing voice profile via `video_resource_search({ kind: "voice" })` (`voiceResourceId`), or extract 10–20s of clean dry speech via `video_resource_collect({ assetId, asVoice: { start, end } })`.
2. **20-Second Opening Audition**: Synthesize ONLY the opening beat first to lock three parameters: timbre fidelity, natural pacing (use `speechRate` + concrete rhythm cues; NEVER write `"语速适中"` or `"播音腔"`, which trigger sluggish announcer delivery), and crisp emphasis.
3. **Full-Script or Chapter Generation**: Once the 20s audition passes, synthesize the full script in one pass (or 2–3 natural chapter passes reusing identical parameters) — NEVER chop a 2-minute script into 15 mismatched fragments.
4. **Verify Receipt & Audio**: Always read back returned `provider`, `model`, `effectiveVoice`, and `warnings`; check duration and silence ratio, then hand timestamps/SRT to `subtitle-craft`.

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
     "instruct": "自然口语分享，节奏明快，重音清晰，不要播音腔",
     "enableTimestamps": true
   }
   ```
   Verify `provider`, `model`, `effectiveVoice`, and `warnings` in the receipt.
3. **Place, Duck & Measure**: Mark dialogue/narration clips with `audioUsage: { role: "narration" | "dialogue" }`, enable `ducking` on music beds (`references/mixing-and-ducking.md#A2`), use source-time `gainKeyframes` (`#A3`) where fine envelopes are needed, measure master loudness via `video_project_read({ measureMasterAudio: true })`, and apply `setMasterLoudness` (`#A1`).

## 5. Built-in Agent vs External MCP

- **Built-in Agent**: Confirm voice choice or major tonal shifts with `ask_user_question`; in precision runs measure loudness via `video_analyze_workspace({ measureMasterAudio: true })` and stage `setMasterLoudness` cleanly.
- **External MCP**: Query global voices/SFX exclusively via `video_resource_search` / `video_resource_read` / `video_resource_use` / `video_resource_collect` (NEVER touch SQLite directly). Place clips via `video_edit_preview` -> `video_edit_apply`, and verify loudness with `video_project_read({ measureMasterAudio: true })`.

## 6. Pre-Delivery Checklist & Reference Index

- [ ] Receipt `provider`, `model`, `effectiveVoice`, and `warnings` verified for every synthesized track.
- [ ] Zero one-off TTS voiceover clips archived into the Global Resource Library.
- [ ] Music beds duck cleanly (`roles: ["narration", "dialogue"]`) with zero pumping or masked speech.
- [ ] Master loudness measured via `measureMasterAudio: true` (`encoded.integratedLufs` near target, `encoded.truePeakDbtp <= -1 dBTP`).
- [ ] Exported AAC stream audited end-to-end with zero clicks, pops, or speed drift.

**On-demand references** (load via `skill("audio-designer", reference="references/file.md#ID")`):
- [references/mixing-and-ducking.md](references/mixing-and-ducking.md) — `#A1` Target Loudness & Levels, `#A2` Music Ducking Parameters, `#A3` Source-Time `gainKeyframes`, `#A4` Narration Binding, Rebind & Undo Verification
