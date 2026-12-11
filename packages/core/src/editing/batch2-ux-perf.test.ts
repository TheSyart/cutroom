import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { ExternalMcpSession } from '../bridge/external-mcp-session'
import { MediaSuiteConfigService } from '../media-gen/media-suite-config'
import { SeedAudioService } from '../media-gen/seed-audio-service'
import {
  DEFAULT_QWEN_AUDIO_31_SYSTEM_VOICE,
  VoiceSuiteService,
  parseVolcUnidirectionalStream,
  resolveAliyunTtsVoice,
  resolveLoudness,
  resolvePitch,
  resolveSpeechRate,
} from '../media-gen/voice-suite-service'
import { buildSubtitlesFromSpeechTiming } from './analysis/captions'
import { validCaptionHighlight } from './caption-highlight'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { isProjectOnlyVoiceoverAsset } from '../media/resource-library-scan'
import { applyVideoProjectCommand } from './commands'
import { queryTimeline } from './timeline-query'
import type { VideoProject } from './types'

function makeProject(): VideoProject {
  const now = new Date().toISOString()
  return {
    schemaVersion: 2,
    projectId: 'proj-b2',
    name: 'Batch2 Demo',
    revision: 1,
    createdAt: now,
    updatedAt: now,
    canvas: {
      width: 1920,
      height: 1080,
      aspectRatio: '16:9',
      fit: 'contain',
      background: '#111316',
    },
    tracks: [
      { id: 'v0', kind: 'video', name: '主画面', index: 0 },
      { id: 'a1', kind: 'audio', name: '配音', index: 1 },
    ],
    assets: [
      {
        id: 'aud-1',
        kind: 'audio',
        path: 'assets/aud-1.wav',
        displayName: 'narration.wav',
        duration: 25.0,
        width: null,
        height: null,
      },
    ],
    clips: [],
    subtitles: [],
    annotations: [],
    motionScenes: [
      {
        id: 'sc-1',
        name: 'Act 1',
        story: 'Long story text',
        mode: 'stage',
        version: 2,
        startFrame: 0,
        durationFrames: 300,
        sourceInFrame: 0,
        style: '.very-large-css { color: red; }',
        designBrief: {
          look: 'industrial',
          palette: ['#f4f1ea', '#131418'],
          beats: [
            {
              cue: '00:01',
              action: 'drop in logo',
              frame: 30,
              subject: 'logo',
            },
          ],
        },
        objects: [
          {
            id: 'obj-1',
            name: 'Logo',
            html: '<div>hello</div>',
            draw: '',
            bounds: { x: 0, y: 0, width: 1920, height: 868 },
            layer: 'stage',
            markers: [{ frame: 0, label: 'start' }],
          },
        ],
      },
    ],
  }
}

describe('Batch 2: UX, Performance & Focus (A7, M8, M10, M12)', () => {
  it('A7: defaults Aliyun TTS to designated qwen-audio-3.1-tts-plus and rejects incompatible Cherry/long* on cosyvoice-v3.5-plus', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-b2-a7-'))
    try {
      const suite = new MediaSuiteConfigService(dir)
      const defaults = suite.loadRaw()
      expect(defaults.aliyun.ttsModel).toBe('qwen-audio-3.1-tts-plus')
      expect(defaults.aliyun.asrModel).toBe(
        'qwen-audio-3.1-asr-flash-filetrans',
      )

      suite.saveConfig({
        activeProvider: 'aliyun',
        aliyun: {
          apiKey: 'sk-test-aliyun',
          ttsModel: 'cosyvoice-v3.5-plus',
          ttsVoice: 'Cherry',
        },
      })
      const library = new GeneratedResourceLibrary(dir)
      const seedAudio = new SeedAudioService(dir, suite)
      const voiceSuite = new VoiceSuiteService(dir, suite, library, seedAudio)

      await expect(
        voiceSuite.synthesize({ text: '测试音色校验' }),
      ).rejects.toMatchObject({ code: 'tts_voice_model_mismatch' })

      await expect(
        voiceSuite.synthesize({ text: '测试音色校验', voice: 'longanyang' }),
      ).rejects.toMatchObject({ code: 'tts_voice_model_mismatch' })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('M8: queryTimeline detail=compact strips heavy motion style/designBrief metadata', () => {
    const project = makeProject()
    const full = queryTimeline(project, { detail: 'full' })
    const compact = queryTimeline(project, { detail: 'compact' })

    expect('style' in full.motionScenes[0]!).toBe(true)
    expect('designBrief' in full.motionScenes[0]!).toBe(true)
    expect('style' in compact.motionScenes[0]!).toBe(false)
    expect('designBrief' in compact.motionScenes[0]!).toBe(false)
    expect(compact.motionScenes[0]).toMatchObject({
      id: 'sc-1',
      name: 'Act 1',
      mode: 'stage',
      startFrame: 0,
      durationFrames: 300,
      version: 2,
      objectCount: 1,
    })
  })

  it('M10: addClip clamps <=1-frame float sourceOut overshoot safely while rejecting real >1-frame overshoot', () => {
    const project = makeProject()
    // 25.004s is 4ms over 25.0s (within 1/24s tolerance) -> clamped safely to 25.0s
    const clamped = applyVideoProjectCommand(project, {
      type: 'addClip',
      assetId: 'aud-1',
      trackId: 'a1',
      timelineStart: 0,
      sourceIn: 0,
      sourceOut: 25.004,
    })
    expect(clamped.project.clips[0]!.sourceOut).toBe(25.0)

    // 25.5s is 500ms over 25.0s -> still rejected
    expect(() =>
      applyVideoProjectCommand(project, {
        type: 'addClip',
        assetId: 'aud-1',
        trackId: 'a1',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 25.5,
      }),
    ).toThrow(/片段超出素材时长/)
  })

  it('M12: cutroom_project open forwards non-intrusive focus=false by default and focus=true when requested', async () => {
    const binding = {
      sessionId: 'sess-2',
      projectId: 'proj-2',
      path: '/tmp/proj-2',
      identity: 'id-2',
      name: 'Other Project',
    }
    const activateProject = vi.fn()
    const delegate = {
      listVideoToolCatalog: () => [],
      listToolSchemas: () => [],
      executeTool: vi.fn(),
      readResource: async () => '',
      getPrompt: async () => ({ messages: [] }),
      activateProject,
    }
    const projects = {
      list: async () => [{ ...binding, key: 'k-2' }],
      open: async () => binding,
      create: async () => binding,
      inspect: async () => binding,
    }
    const session = new ExternalMcpSession(
      delegate as never,
      projects as never,
      'cred-2',
      () => ({ name: 'antigravity', version: '2.0' }),
    )
    await session.call(
      'cutroom_project',
      { action: 'open', key: 'k-2' },
      new AbortController().signal,
    )
    expect(activateProject).toHaveBeenLastCalledWith(binding, { focus: false })

    await session.call(
      'cutroom_project',
      { action: 'open', key: 'k-2', focus: true },
      new AbortController().signal,
    )
    expect(activateProject).toHaveBeenLastCalledWith(binding, { focus: true })
  })

  it('Designated voice models: maps unified audio params, routes Doubao seed-icl-2.0 with additions, and enforces qwen-audio-3.1-tts-plus voice guard', async () => {
    expect(resolveSpeechRate(1.12)).toMatchObject({
      aliyunRate: 1.12,
      volcSpeechRate: 12,
      unitUsed: 'multiplier',
    })
    expect(resolveSpeechRate(25)).toMatchObject({
      aliyunRate: 1.25,
      volcSpeechRate: 25,
      unitUsed: 'percent',
    })
    expect(resolvePitch(1.0)).toMatchObject({
      aliyunPitch: 1,
      volcPitchSemitones: 0,
      unitUsed: 'multiplier',
    })
    expect(resolveLoudness(20)).toEqual({
      aliyunVolume: 60,
      volcLoudnessRate: 20,
    })

    const dir = mkdtempSync(join(tmpdir(), 'cutroom-voice-designated-'))
    try {
      const suite = new MediaSuiteConfigService(dir)
      const library = new GeneratedResourceLibrary(join(dir, 'library'))
      const seedAudio = new SeedAudioService(dir, suite)

      suite.saveConfig({
        activeProvider: 'aliyun',
        aliyun: {
          apiKey: 'sk-test-ali',
          ttsModel: 'qwen-audio-3.1-tts-plus',
          ttsVoice: 'Cherry',
        },
      })
      const aliVoice = new VoiceSuiteService(dir, suite, library, seedAudio)
      await expect(
        aliVoice.synthesize({ text: '测试 3.1 音色校验' }),
      ).rejects.toMatchObject({ code: 'tts_voice_model_mismatch' })

      suite.saveConfig({
        activeProvider: 'volcengine',
        volcengine: {
          speechAuthMode: 'api_key',
          speechApiKey: 'test-volc-key',
          ttsVoiceType: 'S_TestClone01',
        },
      })
      let capturedHeaders: Record<string, string> = {}
      let capturedBody: Record<string, any> = {}
      const fakeWav = Buffer.from('RIFF0000WAVEfmt ')
      const mockFetch = vi.fn(
        async (_url: string | URL, init?: RequestInit) => {
          capturedHeaders = (init?.headers ?? {}) as Record<string, string>
          capturedBody = JSON.parse(String(init?.body ?? '{}'))
          return new Response(
            JSON.stringify({ code: 0, data: fakeWav.toString('base64') }) +
              '\n' +
              JSON.stringify({ code: 20000000, message: 'OK' }),
            { status: 200 },
          )
        },
      ) as unknown as typeof fetch

      const volcVoice = new VoiceSuiteService(
        dir,
        suite,
        library,
        seedAudio,
        mockFetch,
      )
      const out = await volcVoice.synthesize({
        text: '测试豆包复刻全参数透传。',
        speechRate: 1.15,
        loudness: 10,
        styleHint: '自然聊天口吻，不要播音腔',
        emotion: 'happy',
        emotionScale: 4,
        silenceDurationMs: 300,
        disableMarkdownFilter: true,
        enableLatexTn: true,
      })

      expect(out.provider).toBe('volcengine_doubao_tts')
      expect(out.model).toBe('seed-icl-2.0')
      expect(out.effectiveVoice).toBe('S_TestClone01')
      expect(capturedHeaders['X-Api-Resource-Id']).toBe('seed-icl-2.0')
      expect(capturedHeaders['X-Api-Key']).toBe('test-volc-key')
      expect(capturedBody.req_params.audio_params).toMatchObject({
        speech_rate: 15,
        loudness_rate: 10,
        emotion: 'happy',
        emotion_scale: 4,
        enable_subtitle: true,
      })
      expect(capturedBody.req_params.audio_params).not.toHaveProperty(
        'enable_timestamp',
      )
      expect(out.timestampStatus).toBe('unavailable')
      expect(out.audioFormat).toMatchObject({
        requestedSampleRate: 48000,
        upstreamFormat: 'wav',
        outputFormat: 'wav',
      })
      const additions = JSON.parse(capturedBody.req_params.additions)
      expect(additions).toMatchObject({
        context_texts: ['自然聊天口吻，不要播音腔'],
        silence_duration: 300,
        disable_markdown_filter: true,
        enable_latex_tn: true,
      })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('TT-01: eliminates speechRate/pitch dual-unit jump discontinuities and supports explicit units', () => {
    // Ambiguous implicit values rejected instead of jumping (2.5 -> 2.0x vs 2.51 -> 1.03x; 2 -> +12st vs 3 -> +3st)
    expect(() => resolveSpeechRate(2.5)).toThrow(/单位不明确或超出范围/)
    expect(() => resolveSpeechRate(2.51)).toThrow(/单位不明确或超出范围/)
    expect(() => resolvePitch(3)).toThrow(/单位不明确或超出范围/)
    expect(() => resolvePitch(0.2)).toThrow(/单位不明确或超出范围/)

    // Explicit units are strictly continuous and monotonic
    expect(resolveSpeechRate(2.5, 'percent')).toEqual({
      aliyunRate: 1.03,
      volcSpeechRate: 3,
      unitUsed: 'percent',
    })
    expect(resolveSpeechRate(1.5, 'multiplier')).toEqual({
      aliyunRate: 1.5,
      volcSpeechRate: 50,
      unitUsed: 'multiplier',
    })
    expect(() => resolveSpeechRate(2.5, 'multiplier')).toThrow(/0\.5 到 2\.0/)
    expect(resolvePitch(2, 'semitones')).toEqual({
      aliyunPitch: 1.12,
      volcPitchSemitones: 2,
      unitUsed: 'semitones',
    })
    expect(resolvePitch(3, 'semitones')).toEqual({
      aliyunPitch: 1.19,
      volcPitchSemitones: 3,
      unitUsed: 'semitones',
    })
    expect(() => resolvePitch(3, 'multiplier')).toThrow(/0\.5 到 2\.0/)
    expect(() => resolveLoudness(120)).toThrow(/-50 到 100/)
  })

  it('TT-02 & TT-05 & TT-09: defaults Aliyun 3.1 to longanhuan_v3.1, validates voices, caps seed/languageHints, and passes hot_fix', async () => {
    expect(
      resolveAliyunTtsVoice('qwen-audio-3.1-tts-plus', undefined, ''),
    ).toBe(DEFAULT_QWEN_AUDIO_31_SYSTEM_VOICE)
    expect(
      resolveAliyunTtsVoice(
        'qwen-audio-3.1-tts-plus',
        'longanlingxin_v3.1',
        '',
      ),
    ).toBe('longanlingxin_v3.1')
    expect(() =>
      resolveAliyunTtsVoice('qwen-audio-3.1-tts-plus', 'Cherry', ''),
    ).toThrow(/不支持旧版预设音色/)
    expect(() =>
      resolveAliyunTtsVoice('qwen-audio-3.1-tts-plus', 'longanyang', ''),
    ).toThrow(/不支持旧版 CosyVoice/)
    expect(() =>
      resolveAliyunTtsVoice(
        'qwen-audio-3.1-tts-plus',
        'cosyvoice-v3.5-plus-abc',
        '',
      ),
    ).toThrow(/无法跨模型复用/)

    const dir = mkdtempSync(join(tmpdir(), 'cutroom-tt02-'))
    try {
      const suite = new MediaSuiteConfigService(dir)
      const library = new GeneratedResourceLibrary(join(dir, 'library'))
      const seedAudio = new SeedAudioService(dir, suite)
      suite.saveConfig({
        activeProvider: 'aliyun',
        aliyun: {
          apiKey: 'sk-test-ali',
          ttsModel: 'qwen-audio-3.1-tts-plus',
          ttsVoice: '',
        },
      })
      let capturedBody: Record<string, any> = {}
      const fakeWav = Buffer.from('RIFF0000WAVEfmt ')
      const mockFetch = vi.fn(
        async (_url: string | URL, init?: RequestInit) => {
          capturedBody = JSON.parse(String(init?.body ?? '{}'))
          return new Response(
            JSON.stringify({
              output: {
                audio: { data: fakeWav.toString('base64') },
                sentence: {
                  words: [
                    { text: '测试', begin_time: 0, end_time: 400 },
                    { text: '发音', begin_time: 400, end_time: 900 },
                  ],
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          )
        },
      ) as unknown as typeof fetch

      const voiceSuite = new VoiceSuiteService(
        dir,
        suite,
        library,
        seedAudio,
        mockFetch,
      )
      await expect(
        voiceSuite.synthesize({ text: '测试', seed: 70000 }),
      ).rejects.toMatchObject({ code: 'tts_invalid_param' })

      const res = await voiceSuite.synthesize({
        text: '测试发音',
        seed: 1024,
        languageHints: ['zh', 'en'],
        hotFix: { pronunciation: [{ 重构: 'chong2 gou4' }] },
        emotion: 'happy', // Volcengine-only -> reported in ignoredParams
      })
      expect(res.effectiveVoice).toBe('longanhuan_v3.1')
      expect(capturedBody.input.voice).toBe('longanhuan_v3.1')
      expect(capturedBody.parameters.seed).toBe(1024)
      expect(capturedBody.parameters.language_hints).toEqual(['zh'])
      expect(capturedBody.parameters.hot_fix).toEqual({
        pronunciation: [{ 重构: 'chong2 gou4' }],
      })
      expect(res.timestampStatus).toBe('word_timestamps')
      expect(res.wordTimestamps).toHaveLength(2)
      expect(res.ignoredParams?.map((i) => i.param)).toEqual(
        expect.arrayContaining(['emotion', 'languageHints[1..]']),
      )
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('TT-03 & TT-04: parses Volcengine 2.0 enable_subtitle SSE/JSONL chunks and builds timed cues with valid UTF-16 word offsets', async () => {
    const fakeWav = Buffer.from('RIFF0000WAVEfmt ').toString('base64')
    const stream = [
      `data: ${JSON.stringify({ code: 0, data: fakeWav })}`,
      `data: ${JSON.stringify({
        code: 0,
        data: null,
        sentence: {
          text: '实测响应缩短到 9.2 秒。',
          words: [
            { word: '实测', startTime: 0.05, endTime: 0.45 },
            { word: '响应', startTime: 0.45, endTime: 0.85 },
            { word: '缩短到', startTime: 0.85, endTime: 1.35 },
            { word: '9.2', startTime: 1.35, endTime: 1.85 },
            { word: '秒', startTime: 1.85, endTime: 2.15 },
          ],
        },
      })}`,
      `data: ${JSON.stringify({ code: 20000000, message: 'OK' })}`,
    ].join('\n')

    const parsed = parseVolcUnidirectionalStream(stream)
    expect(parsed.audioBuffer.length).toBeGreaterThan(0)
    expect(parsed.wordTimestamps).toHaveLength(5)
    expect(parsed.wordTimestamps[0]).toEqual({
      text: '实测',
      startSec: 0.05,
      endSec: 0.45,
    })

    const built = buildSubtitlesFromSpeechTiming({
      text: '实测响应缩短到 9.2 秒。',
      start: 2.0,
      duration: 2.4,
      wordTimestamps: parsed.wordTimestamps,
    })
    expect(built.timingSource).toBe('word_timestamps')
    expect(built.cues).toHaveLength(1)
    expect(built.cues[0]!.start).toBe(2.05)
    expect(built.cues[0]!.end).toBe(4.15)
    expect(built.cues[0]!.words?.length).toBe(5)
    // Verify built word offsets satisfy strict UTF-16 caption highlight invariant
    const cue = built.cues[0]!
    expect(
      validCaptionHighlight({
        start: cue.start,
        end: cue.end,
        text: cue.text,
        highlight: {
          color: '#FACC15',
          words: cue.words!.map(({ from, to, start, end }) => ({
            from,
            to,
            start,
            end,
          })),
        },
      }),
    ).toBe(true)

    // Fallback when timestamps are absent explicitly reports `estimated`
    const est = buildSubtitlesFromSpeechTiming({
      text: '没有时间戳时自动回退。',
      start: 0,
      duration: 3.0,
    })
    expect(est.timingSource).toBe('estimated')
    expect(est.cues.length).toBeGreaterThan(0)
  })

  it('excludes one-off TTS / voiceover narration from Global Resource Library scan while keeping reusable SFX', () => {
    const base = {
      id: 'a1',
      kind: 'audio' as const,
      path: 'assets/a1.wav',
      displayName: 'clip.wav',
      duration: 5,
      width: null,
      height: null,
    }
    expect(
      isProjectOnlyVoiceoverAsset({
        ...base,
        origin: {
          kind: 'generated',
          provider: 'volcengine_doubao_tts',
          operation: 'synthesizeSpeech',
        },
      }),
    ).toBe(true)
    expect(
      isProjectOnlyVoiceoverAsset({
        ...base,
        origin: {
          kind: 'generated',
          provider: 'aliyun-qwen-tts',
          operation: 'generateVoiceover',
        },
      }),
    ).toBe(true)
    expect(
      isProjectOnlyVoiceoverAsset({
        ...base,
        origin: {
          kind: 'generated',
          provider: 'volcengine_seed_audio',
          operation: 'seedAudio:reference_to_audio',
        },
      }),
    ).toBe(true)
    expect(
      isProjectOnlyVoiceoverAsset({
        ...base,
        origin: {
          kind: 'generated',
          provider: 'volcengine_seed_audio',
          operation: 'seedAudio:text_to_audio',
        },
      }),
    ).toBe(false)
  })
})
