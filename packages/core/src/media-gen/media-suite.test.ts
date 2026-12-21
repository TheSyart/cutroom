import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { transcribeVolcengineAsr } from '../editing/analysis/volcengine-asr'
import { MediaSuiteConfigService } from './media-suite-config'
import {
  SeedAudioService,
  estimateSeedAudioCost,
  validateSeedAudioRequest,
} from './seed-audio-service'
import { VideoGenService } from './video-gen-service'
import { VoiceSuiteService } from './voice-suite-service'

function makeSilentWav(seconds = 1, sampleRate = 24000): Buffer {
  const numSamples = Math.floor(seconds * sampleRate)
  const dataSize = numSamples * 2
  const buf = Buffer.alloc(44 + dataSize)
  buf.write('RIFF', 0, 'ascii')
  buf.writeUInt32LE(36 + dataSize, 4)
  buf.write('WAVE', 8, 'ascii')
  buf.write('fmt ', 12, 'ascii')
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(sampleRate, 24)
  buf.writeUInt32LE(sampleRate * 2, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36, 'ascii')
  buf.writeUInt32LE(dataSize, 40)
  return buf
}

const dirs: string[] = []
function tempDir() {
  const d = mkdtempSync(join(tmpdir(), 'cutroom-suite-'))
  dirs.push(d)
  return d
}

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

describe('Unified 3-provider media suite & Seed Audio 1.5', () => {
  it('migrates legacy audio/video keys and inherits volcengine Ark key for Seed Audio 1.5', () => {
    const root = tempDir()
    writeFileSync(
      join(root, 'audio_gen_config.json'),
      JSON.stringify({
        schemaVersion: 1,
        aliyun: {
          apiKey: 'sk-ali-legacy',
          model: 'qwen3-tts-flash',
          voice: 'Cherry',
        },
        volcengine: {
          mode: 'seed_audio_1_5',
          appId: '7236',
          accessToken: 'tok-volc',
          voiceType: 'zh_female',
          arkApiKey: 'ark-volc-shared',
          seedAudioModel: 'doubao-seed-audio-1-5-261128',
        },
      }),
    )
    writeFileSync(
      join(root, 'video_gen_config.json'),
      JSON.stringify({
        schemaVersion: 1,
        minimax: {
          apiKey: 'mm-legacy-key',
          model: 'MiniMax-H3',
          resolution: '768P',
          duration: 6,
          generateAudio: true,
        },
        seedance: {
          apiKey: '',
          model: 'doubao-seedance-2-5-260628',
          ratio: '16:9',
          duration: 5,
        },
      }),
    )

    const suite = new MediaSuiteConfigService(root)
    const pub = suite.getPublicConfig()
    expect(pub.aliyun.hasApiKey).toBe(true)
    expect(pub.volcengine.hasArkApiKey).toBe(true)
    expect(pub.seedAudio15.enabled).toBe(true)
    expect(pub.seedAudio15.hasEffectiveKey).toBe(true)
    expect(suite.resolveSeedAudioArkKey()).toBe('ark-volc-shared')
  })

  it('routes video generation independently per capability without MiniMax', () => {
    const root = tempDir()
    const suite = new MediaSuiteConfigService(root)
    suite.saveConfig({
      activeProvider: 'aliyun',
      aliyun: { apiKey: 'sk-ali-1234', videoModel: 'wan3.0-video' },
      volcengine: {
        arkApiKey: 'ark-volc-1234',
        videoModel: 'doubao-seedance-2-5',
      },
    })
    const video = new VideoGenService(root, null, fetch, suite)
    expect(video.resolveActiveProvider()).toEqual({
      provider: 'aliyun_wan',
      model: 'wan3.0-video',
      hasApiKey: true,
    })

    suite.saveConfig({
      routing: { videoProvider: 'volcengine', asrProvider: 'aliyun' },
    })
    expect(video.resolveActiveProvider().provider).toBe('volcengine_seedance')
    expect(suite.getPublicConfig().routing.asrProvider).toBe('aliyun')
  })

  it('validates Seed Audio 1.5 mutual exclusions, estimates CNY cost, and handles multi-stem + subtitles', async () => {
    expect(() =>
      validateSeedAudioRequest({
        mode: 'dubbing_video',
        dubbingVideoPath: '/tmp/a.mp4',
        targetLanguage: 'en',
        prompt: 'forbidden text',
      }),
    ).toThrow(/禁止同时传入/)

    expect(() =>
      validateSeedAudioRequest({
        mode: 'reference_to_audio',
        prompt: 'test',
        referenceAudios: [{ pathOrUri: 'speaker://1' }],
        referenceImagePath: '/tmp/a.png',
      }),
    ).toThrow(/参考图片不可与/)

    const lowCost = estimateSeedAudioCost({
      mode: 'text_to_audio',
      durationSeconds: 2,
    })
    expect(lowCost.highCost).toBe(false)
    expect(lowCost.estimatedCny).toBeLessThan(0.1)

    const refVidCost = estimateSeedAudioCost({
      mode: 'reference_to_audio',
      hasReferenceVideo: true,
      durationSeconds: 15,
    })
    expect(refVidCost.highCost).toBe(true)
    expect(refVidCost.estimatedCny).toBe(1.5)

    const stemCost = estimateSeedAudioCost({
      mode: 'separate_audio',
      durationSeconds: 60,
      stemCount: 3,
    })
    expect(stemCost.highCost).toBe(true)
    expect(stemCost.estimatedCny).toBe(1.05)

    const root = tempDir()
    const suite = new MediaSuiteConfigService(root)
    suite.saveConfig({
      volcengine: { arkApiKey: 'ark-test-key' },
      seedAudio15: { enabled: true, useVolcArkKey: true },
    })
    const sampleWav = join(root, 'mix.wav')
    const wavBuf = makeSilentWav(1.5)
    writeFileSync(sampleWav, wavBuf)

    const mockFetch = vi.fn(async (input: string | URL) => {
      const url = String(input)
      if (url.includes('/contents/generations')) {
        return new Response(
          JSON.stringify({
            id: 'gen-1',
            model: 'doubao-seed-audio-1-5-261128',
            content: {
              audios: [
                {
                  label: 'vocals',
                  url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/stem1.wav',
                },
                {
                  label: 'bgm',
                  url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/stem2.wav',
                },
              ],
              subtitles: {
                srt: '1\n00:00:00,000 --> 00:00:01,500\n你好世界\n',
              },
            },
          }),
          { status: 200, headers: { 'x-request-id': 'req-seed-1' } },
        )
      }
      return new Response(new Uint8Array(wavBuf), { status: 200 })
    }) as unknown as typeof fetch

    const seed = new SeedAudioService(root, suite, mockFetch)
    const outcome = await seed.generate({
      mode: 'separate_audio',
      separateAudioPath: sampleWav,
      prompt: '分离人声与背景音乐',
      estimatedDurationSec: 1.5,
      estimatedStemCount: 2,
    })
    expect(outcome.ok).toBe(true)
    expect(outcome.tracks).toHaveLength(2)
    expect(outcome.tracks[0]?.label).toBe('vocals')
    expect(outcome.subtitlesSrt).toContain('你好世界')
  })

  async function characterVoice(root: string) {
    const library = new GeneratedResourceLibrary(join(root, 'library'))
    const refPath = join(root, 'hero-voice.wav')
    const wavBuf = makeSilentWav(2)
    writeFileSync(refPath, wavBuf)
    const sha = createHash('sha256').update(wavBuf).digest('hex')

    const voice = await library.importOriginal({
      kind: 'voice',
      name: '女主旁白 · 晚晴',
      purpose: '固定旁白角色音色',
      originalPath: refPath,
      expectedSha256: sha,
      source: {
        projectId: 'proj-1',
        assetId: 'asset-1',
        projectName: '演示项目',
        provider: 'project_extract',
        model: '24kHz WAV',
      },
      voiceProfile: {
        originType: 'project_extract',
        language: 'zh',
        styleTags: ['清亮', '旁白'],
        bindings: [],
      },
    })
    return { library, voice, wavBuf }
  }

  it.each(['  先迟疑，问到最后带一点笑  ', undefined])(
    'keeps the delivery direction outside spoken text on Seed Audio reference fallback (%s)',
    async (styleHint) => {
      const root = tempDir()
      const suite = new MediaSuiteConfigService(root)
      suite.saveConfig({
        activeProvider: 'volcengine',
        volcengine: { arkApiKey: 'ark-test-key' },
        seedAudio15: { enabled: true, useVolcArkKey: true },
      })
      const { library, voice, wavBuf } = await characterVoice(root)
      let content: { type: string; text?: string; role?: string }[] = []
      const mockFetch: typeof fetch = async (url, init) => {
        if (!String(url).includes('/contents/generations'))
          return new Response(new Uint8Array(wavBuf))
        content = JSON.parse(String(init?.body)).content
        return Response.json({
          id: 'gen-voice',
          model: 'doubao-seed-audio-1-5-261128',
          content: {
            audios: [
              {
                url: 'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/voice.wav',
                label: 'voice',
              },
            ],
          },
        })
      }
      const seed = new SeedAudioService(root, suite, mockFetch)
      const tts = new VoiceSuiteService(root, suite, library, seed, mockFetch)
      const text = '等一下，你也听见了？'
      const out = await tts.synthesize({
        text,
        voiceResourceId: voice.id,
        styleHint,
      })
      expect(out.effectiveVoice).toBe(voice.name)
      expect(out.effectiveParams.instruct).toBe(styleHint?.trim())
      expect(out.ignoredParams?.some((p) => p.param === 'instruct')).not.toBe(
        true,
      )
      const direction = styleHint ? `（风格要求：${styleHint.trim()}）` : ''
      expect(content).toMatchObject([
        {
          type: 'text',
          text: `请参考 @音频1 的音色清晰自然地朗读${direction}：“${text}”`,
        },
        { type: 'audio_url', role: 'reference_audio' },
      ])
    },
  )

  it('reports unsupported delivery directions on legacy Doubao without reading them aloud', async () => {
    const root = tempDir()
    const suite = new MediaSuiteConfigService(root)
    suite.saveConfig({
      activeProvider: 'volcengine',
      volcengine: {
        speechAuthMode: 'app_token',
        appId: 'test',
        accessToken: 'test',
      },
    })
    const library = new GeneratedResourceLibrary(join(root, 'library'))
    const text = '你也听见了？'
    let params: { text?: string; additions: string } = { additions: '{}' }
    const mockFetch: typeof fetch = async (_, init) => {
      params = JSON.parse(String(init?.body)).req_params
      return Response.json({
        code: 0,
        data: makeSilentWav().toString('base64'),
      })
    }
    const seed = new SeedAudioService(root, suite, mockFetch)
    const tts = new VoiceSuiteService(root, suite, library, seed, mockFetch)
    const out = await tts.synthesize({
      text,
      voice: 'zh_female',
      styleHint: '带笑轻问',
    })
    expect(params.text).toBe(text)
    expect(JSON.parse(params.additions)).not.toHaveProperty('context_texts')
    expect(out.ignoredParams).toContainEqual(
      expect.objectContaining({ param: 'instruct' }),
    )
    expect(out.warnings?.join(' ')).toContain('context_texts')
    expect(out.effectiveParams).not.toHaveProperty('instruct')
  })

  it('stores character voices in Global Resource Library v3 and lazily binds only the active vendor', async () => {
    const root = tempDir()
    const suite = new MediaSuiteConfigService(root)
    suite.saveConfig({
      activeProvider: 'aliyun',
      aliyun: { apiKey: 'sk-ali-key', ttsModel: 'cosyvoice-v3.5-plus' },
      volcengine: { speechApiKey: 'volc-key' },
    })
    const { library, voice, wavBuf } = await characterVoice(root)
    expect(voice.kind).toBe('voice')
    expect(library.listVoices()).toHaveLength(1)

    const calledUrls: string[] = []
    const mockFetch = vi.fn(async (input: string | URL) => {
      const url = String(input)
      calledUrls.push(url)
      if (url.includes('/tts/customization')) {
        return new Response(
          JSON.stringify({ output: { voice_id: 'cosy_hero_001' } }),
          { status: 200 },
        )
      }
      if (url.includes('/tts/SpeechSynthesizer')) {
        return new Response(new Uint8Array(wavBuf), {
          status: 200,
          headers: { 'content-type': 'audio/wav' },
        })
      }
      throw new Error('Unexpected cross-vendor call: ' + url)
    }) as unknown as typeof fetch

    const seed = new SeedAudioService(root, suite, mockFetch)
    const tts = new VoiceSuiteService(root, suite, library, seed, mockFetch)
    const out = await tts.synthesize({
      text: '欢迎来到 Cutroom。',
      voiceResourceId: voice.id,
    })

    expect(out.provider).toBe('aliyun_dashscope_tts')
    expect(out.model).toBe('cosyvoice-v3.5-plus')
    expect(calledUrls.every((u) => u.includes('dashscope.aliyuncs.com'))).toBe(
      true,
    )
    const updated = library.get(voice.id)
    expect(updated.voiceProfile?.bindings).toHaveLength(1)
    expect(updated.voiceProfile?.bindings[0]?.externalVoiceId).toBe(
      'cosy_hero_001',
    )
  })

  it('transcribes audio cleanly via Volcengine Doubao ASR 2.0 with hotword corpus', async () => {
    const root = tempDir()
    const wavPath = join(root, 'speech.wav')
    writeFileSync(wavPath, makeSilentWav(1))

    let submitBody: Record<string, any> = {}
    const volcFetch = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('/submit')) {
        submitBody = JSON.parse(String(init?.body ?? '{}'))
        return new Response('{}', {
          status: 200,
          headers: { 'x-api-status-code': '20000000' },
        })
      }
      return new Response(
        JSON.stringify({
          result: {
            utterances: [
              {
                start_time: 100,
                end_time: 1200,
                text: '火山识别正常',
                words: [{ start_time: 100, end_time: 600, text: '火山' }],
              },
            ],
          },
        }),
        { status: 200, headers: { 'x-api-status-code': '20000000' } },
      )
    }) as unknown as typeof fetch

    const volcOut = await transcribeVolcengineAsr({
      wav: wavPath,
      authMode: 'api_key',
      speechApiKey: 'volc-asr-key',
      hotwords: ['Cutroom', 'Seedance'],
      language: 'zh',
      fetchImpl: volcFetch,
    })
    expect(volcOut.segments[0]?.text).toBe('火山识别正常')
    expect(volcOut.tokens[0]?.text).toBe('火山')
    expect(submitBody.request?.corpus?.context).toBe('Cutroom Seedance')
  })
})
