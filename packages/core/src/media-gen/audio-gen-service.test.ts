import { existsSync, mkdtempSync, rmSync } from 'node:fs'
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
})
