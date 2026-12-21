---
name: audio-designer
description: Create and direct narration, clone character voices on dual-cloud 2026 TTS (Volcengine Doubao Voice Clone 2.0 & Aliyun Qwen-Audio-3.1-TTS-Plus), tune vendor-validated synthesis controls with explicit units, apply Seed Audio 1.5 for SFX/ambience/expressive audio, protect original dialogue, bind speech to captions, and verify ducking and loudness in Cutroom.
---

# Cutroom Audio Designer

## Direct attention with sound

Establish what is locked. For a fixed mix, mark real attacks, breathing, emphasis and releases. Give the motion and camera roles the audible intervals of key words. Check that a viewer can still see the evidence when the word lands. A subtitle window alone cannot establish speech timing. With locked dialogue, build authorized changes on separate layers and keep the original take recoverable.

Find the first recognizable action and the last audible change. A specific location sound, a gap or an accented syllable can open the scene. Work back from the event the audience is waiting for. Decide what deserves anticipation, contact and decay. A single recurring sound can connect a detail to a wider space through changes in distance, texture or density. Leave room for a reaction and for the next line.

Compare the original, the proposed mix at similar perceived level and the muted picture. If the picture only works when the mix gets louder, ask for a visual revision. Check existing music and effects for duplicates. Move a beat away from an important consonant. Check the last syllable and reverb, then audition in mono. Record the provenance, trigger and exit of every retained sound.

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

- **Voice & mode selection**: `voice`, `voiceResourceId` (reusable profile from `video_resource_search({mode:"discover", intent:{goal:"original character voice", kinds:["voice"]}})`), `performance` (`standard` | `expressive`), `cloneOptions`.
- **Cross-cloud synthesis controls (8 fields + 2 explicit units)**:
  - `speechRate` + `speechRateUnit` (`"multiplier"` `0.5–2.0`, default recommended; or `"percent"` `-50..100` — always pass `speechRateUnit` when outside `0.5–2.0` to avoid ambiguity).
  - `pitch` + `pitchUnit` (`"multiplier"` `0.5–2.0` or `"semitones"` `-12..12` — always pass `pitchUnit` for semitones).
  - `loudness` (`-50..100`, `0` default), `instruct` (natural-language tone/delivery), `language` / `languageHints` (Aliyun uses first entry only), `sampleRate` (`24000` | `48000`, default `48000`), `enableTimestamps` (default `true`).
- **Aliyun-only controls (3 fields)**: `seed` (`0–65535` integer), `enableSsml`, `hotFix` (`{ pronunciation?, replace? }` for technical terms while keeping confirmed script & subtitle text intact).
- **Volcengine-only controls (5 fields)**: `emotion`, `emotionScale` (`1–5`, pair with `emotion`), `silenceDurationMs` (`0–30000`), `disableMarkdownFilter` (default `true`), `enableLatexTn`.
- **Receipt audit**: Always inspect returned `effectiveParams`, `ignoredParams`, `timestampStatus`, `audioFormat`, `subtitleTimingSource`, and `storageScope: "project_only"`.

### Narration SOP (Respecting 2,000-Char Tool Limit)

Use the [performance and listening guide](references/narration.md) across genres. Read N1 before synthesis, N2 for diagnosis, N3 for a pause-only repair, and N4 for a local retake or a synchronized replacement. The localized examples are in [Mandarin dialogue data](data/narration.zh-CN.json).

1. **Voice source**: Reuse an existing voice profile via `video_resource_search({mode:"discover", intent:{goal:"original character voice", kinds:["voice"]}})` (`voiceResourceId`), or extract 10–20s of clean dry speech via `video_resource_collect({ assetId, asVoice: { start, end } })`.
2. **Direct the thought.** Read adjacent lines, identify the listener and the visible change, and choose the emotional turn. Describe the intention, emphasis, breath and release in 'instruct'. Keep only approved words in 'text'.
3. **Generate one take first.** Reuse approved, still applicable takes. For a long script try the opening 15–20 seconds to establish voice, baseline pace and pronunciation. Listen closely to the hardest turn in the first pass. Record coherent breaths together and split long reads at natural boundaries within the tool limit. Avoid restarting the melody on every sentence.
4. **Diagnose by listening.** Check the actual provider, model, effective voice, supported controls and warnings. Listen dry, in context, then at normal speed against picture. If curiosity sounds accusatory, change direction only on that thought. If only a gap is too long, shorten the verified silence. If the problem occurs in the mix, duck the competing layer. Retain both joins and review the result before another attempt.
5. **Subtitle Handoff**: Read back `wordTimestamps` / `subtitleCues` / `subtitlesSrt`. When `addSubtitle: true`, Cutroom uses real `wordTimestamps` or `subtitlesSrt` first (`subtitleTimingSource: "word_timestamps" | "srt_subtitles"`) and falls back to `"estimated"` only when timing is unavailable. Bind narration segments via `setNarrationBinding` when retiming or visual sync is needed (`references/mixing-and-ducking.md#A4`).

## 4. Execution Loop & Minimal Tool Examples

1. **Search Reusable Voice / SFX**:
   ```json
   {
     "mode": "discover",
     "intent": { "goal": "original character voice", "kinds": ["voice"] }
   }
   ```
   via video_resource_search. For effects and music, request the audio kind with the cue objective.
2. **Synthesize Narration (Project-Local Only)**:
   ```json
   {
     "text": "I barely touched it. Oh, how did they all light up?",
     "voiceResourceId": "<voice-profile-id>",
     "speechRate": 1,
     "speechRateUnit": "multiplier",
     "instruct": "Confide in a nearby friend. Stress barely softly. A short, surprised Oh breaks into a smile. Lift all a little, then let the last word settle.",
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
