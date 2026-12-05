import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AudioGenService } from './audio-gen-service'

describe('AudioGenService (standalone audio/TTS plumbing)', () => {
  const dirs: string[] = []
  const makeRoot = () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-audiogen-test-'))
    dirs.push(dir)
    return dir
  }

  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
  })

  it('saves and masks Aliyun & VolcEngine credentials', () => {
    const svc = new AudioGenService(makeRoot())
    const cfg = svc.saveConfig({
      aliyun: { apiKey: 'sk-dashscope-secret-9999', model: 'qwen3-tts-flash' },
      volcengine: {
        mode: 'doubao_tts_v3',
        appId: 'app-123',
        accessToken: 'tok-volc-secret-8888',
      },
    })

    expect(cfg.aliyun.hasApiKey).toBe(true)
    expect(cfg.aliyun.apiKeyMask).not.toContain('secret')
    expect(cfg.aliyun.model).toBe('qwen3-tts-flash')
    expect(cfg.volcengine.hasAccessToken).toBe(true)
    expect(cfg.volcengine.accessTokenMask).not.toContain('secret')
  })

  it('synthesizes audio via Alibaba DashScope Qwen-TTS and saves local file', async () => {
    const fakeWav = Buffer.from('RIFF....WAVEfmt test-audio-bytes')
    const mockFetch = vi.fn(async (url: string | URL) => {
      const s = String(url)
      if (s.includes('dashscope.aliyuncs.com')) {
        return new Response(
          JSON.stringify({
            output: { audio: { url: 'https://cdn.example.test/sample.wav' } },
          }),
          { status: 200 },
        )
      }
      if (s.includes('cdn.example.test/sample.wav')) {
        return new Response(fakeWav, { status: 200 })
      }
      return new Response('not found', { status: 404 })
    })

    const svc = new AudioGenService(
      makeRoot(),
      null,
      mockFetch as unknown as typeof fetch,
    )
    svc.saveConfig({ aliyun: { apiKey: 'sk-dashscope-valid' } })

    const outcome = await svc.testSynthesize({
      provider: 'aliyun_dashscope_tts',
      text: '试听测试',
    })

    expect(outcome.ok).toBe(true)
    expect(outcome.bytes).toBe(fakeWav.length)
    expect(outcome.savedPath).toBeTruthy()
    expect(existsSync(outcome.savedPath!)).toBe(true)
  })

  it('synthesizes audio via VolcEngine Doubao TTS v3 NDJSON stream', async () => {
    const chunk = Buffer.from('ID3-fake-mp3-data').toString('base64')
    const ndjson = `${JSON.stringify({ code: 0, data: chunk })}\n${JSON.stringify({ code: 20000000 })}\n`
    const mockFetch = vi.fn(async () => new Response(ndjson, { status: 200 }))

    const svc = new AudioGenService(
      makeRoot(),
      null,
      mockFetch as unknown as typeof fetch,
    )
    svc.saveConfig({
      volcengine: {
        mode: 'doubao_tts_v3',
        appId: 'app-id-1',
        accessToken: 'token-1',
      },
    })

    const outcome = await svc.testSynthesize({
      provider: 'volcengine_doubao_tts',
      text: '火山试听',
    })

    expect(outcome.ok).toBe(true)
    expect(outcome.bytes).toBeGreaterThan(0)
    expect(outcome.savedPath && existsSync(outcome.savedPath)).toBe(true)
  })

  const arkAudioUrl =
    'https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/Audio/result.wav?signature=private'
  const seedModel = 'doubao-seed-audio-1-5-261128'
  const samplePrompt = '一声轻盈的界面确认音，无人声无音乐。'

  function makeSeedService(send: typeof fetch) {
    const root = makeRoot()
    const svc = new AudioGenService(root, null, send)
    svc.saveConfig({ volcengine: { arkApiKey: 'unit-test-only' } })
    return { root, svc }
  }

  it('uses the versioned model for legacy settings and retains custom endpoint IDs', () => {
    const { root, svc } = makeSeedService(vi.fn())
    writeFileSync(
      join(root, 'audio_gen_config.json'),
      JSON.stringify({
        volcengine: { seedAudioModel: 'doubao-seed-audio-1-5' },
      }),
    )
    expect(svc.getPublicConfig().volcengine.seedAudioModel).toBe(seedModel)
    expect(
      svc.saveConfig({ volcengine: { seedAudioModel: 'ep-custom' } }).volcengine
        .seedAudioModel,
    ).toBe('ep-custom')
  })

  it('sends text to Ark and saves the WAV downloaded separately without credentials', async () => {
    // A 16-bit mono PCM WAV with two samples at 8000 Hz.
    const wav = Buffer.from(
      '524946462800000057415645666d74201000000001000100401f0000803e000002001000646174610400000001000200',
      'hex',
    )
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json(
          {
            id: 'cg-test',
            model: seedModel,
            content: { audios: [{ url: arkAudioUrl }] },
          },
          { headers: { 'x-request-id': 'trace-success' } },
        ),
      )
      .mockResolvedValueOnce(new Response(wav))
    const { svc } = makeSeedService(send)
    const result = await svc.testSynthesize({
      provider: 'volcengine_seed_audio',
      text: samplePrompt,
    })
    expect(send.mock.calls[0]?.[0]).toBe(
      'https://ark.cn-beijing.volces.com/api/v3/contents/generations',
    )
    const generation = send.mock.calls[0]?.[1]
    expect(generation?.redirect).toBe('error')
    expect(new Headers(generation?.headers).get('authorization')).toBe(
      'Bearer unit-test-only',
    )
    expect(JSON.parse(String(generation?.body))).toMatchObject({
      model: seedModel,
      content: [{ type: 'text', text: samplePrompt }],
      output_format: 'wav',
    })
    const download = send.mock.calls[1]
    expect(String(download?.[0])).toBe(arkAudioUrl)
    expect(download?.[1]?.redirect).toBe('error')
    expect(new Headers(download?.[1]?.headers).has('authorization')).toBe(false)
    expect(result).toMatchObject({
      ok: true,
      bytes: wav.length,
      audioUrl: null,
      requestId: 'trace-success',
      generationId: 'cg-test',
      model: seedModel,
    })
    expect(result.savedPath).toMatch(/\.wav$/)
    expect(readFileSync(result.savedPath!)).toEqual(wav)
  })

  it('reports HTTP status, activation error and provider trace without an artifact', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValueOnce(
      Response.json(
        {
          error: {
            code: 'ModelNotOpen',
            message: 'Your account has not activated the model.',
          },
        },
        { status: 404, headers: { 'x-request-id': 'trace-42' } },
      ),
    )
    const { svc } = makeSeedService(send)
    const result = await svc.testSynthesize({
      provider: 'volcengine_seed_audio',
    })
    expect(result).toMatchObject({ ok: false, bytes: 0, savedPath: null })
    expect(result.message).toContain('404')
    expect(result.message).toContain('ModelNotOpen')
    expect(result.message).toContain('开通')
    expect(result.message).toContain('trace-42')
    expect(send).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['empty audio list', [], null],
    ['unexpected host', [{ url: 'https://example.org/a.wav' }], null],
    [
      'HTTP instead of HTTPS',
      [{ url: arkAudioUrl.replace('https:', 'http:') }],
      null,
    ],
    ['invalid WAV', [{ url: arkAudioUrl }], new Response('RIFF....WAVE<html>')],
    [
      'failed download',
      [{ url: arkAudioUrl }],
      new Response(null, { status: 403 }),
    ],
  ] as const)(
    'rejects %s without publishing a local file',
    async (_reason, audios, download) => {
      const send = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json({ content: { audios } }))
      if (download) send.mockResolvedValueOnce(download)
      const { root, svc } = makeSeedService(send)
      const result = await svc.testSynthesize({
        provider: 'volcengine_seed_audio',
        text: samplePrompt,
      })
      expect(result).toMatchObject({
        ok: false,
        bytes: 0,
        savedPath: null,
        audioUrl: null,
      })
      expect(send).toHaveBeenCalledTimes(download ? 2 : 1)
      expect(existsSync(join(root, 'media-gen', 'audio'))).toBe(false)
    },
  )
})
