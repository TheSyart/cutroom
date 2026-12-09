import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { synthesizeAliyunTts } from './aliyun-tts'

describe('synthesizeAliyunTts', () => {
  let root = ''

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'cutroom-aliyun-tts-'))
  })

  afterEach(async () => {
    if (root) await rm(root, { recursive: true, force: true })
  })

  it('downloads synthesized audio from a verified Alibaba Cloud OSS URL', async () => {
    const audioBytes = Buffer.from('RIFFfake-wav-bytes')
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            output: {
              audio: {
                url: 'https://dashscope-result-bj.oss-cn-beijing.aliyuncs.com/demo/sample.wav',
                data: '',
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(new Response(audioBytes, { status: 200 }))

    const outputPath = join(root, 'voiceover.wav')
    const result = await synthesizeAliyunTts({
      text: '欢迎来到 Cutroom 剪辑工作台。',
      apiKey: 'sk-test-key',
      voice: 'Cherry',
      language: 'zh',
      outputPath,
      fetch: mockFetch,
    })

    expect(result).toEqual({
      path: outputPath,
      bytes: audioBytes.length,
      model: 'qwen3-tts-flash',
      voice: 'Cherry',
    })
    expect(await readFile(outputPath)).toEqual(audioBytes)
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })

  it('upgrades DashScope http:// OSS audio URLs to https:// on allowlisted hosts', async () => {
    const audioBytes = Buffer.from('RIFFhttp-upgraded-wav')
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            output: {
              audio: {
                url: 'http://dashscope-result-bj.oss-cn-beijing.aliyuncs.com/demo/sample.wav?Expires=1',
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(new Response(audioBytes, { status: 200 }))

    const outputPath = join(root, 'upgraded.wav')
    await synthesizeAliyunTts({
      text: '测试 HTTP 升级 HTTPS',
      apiKey: 'sk-test-key',
      outputPath,
      fetch: mockFetch,
    })

    expect(String(mockFetch.mock.calls[1]?.[0])).toBe(
      'https://dashscope-result-bj.oss-cn-beijing.aliyuncs.com/demo/sample.wav?Expires=1',
    )
    expect(await readFile(outputPath)).toEqual(audioBytes)
  })

  it('rejects untrusted non-Alibaba audio redirect URLs', async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          output: {
            audio: {
              url: 'https://evil.example.com/steal.wav',
            },
          },
        }),
        { status: 200 },
      ),
    )

    await expect(
      synthesizeAliyunTts({
        text: '测试安全校验',
        apiKey: 'sk-test-key',
        outputPath: join(root, 'bad.wav'),
        fetch: mockFetch,
      }),
    ).rejects.toMatchObject({ code: 'tts_failed' })
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('maps Arrearage and auth errors cleanly', async () => {
    const arrearageFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'Arrearage' }), { status: 400 }),
      )
    await expect(
      synthesizeAliyunTts({
        text: '测试欠费',
        apiKey: 'sk-test-key',
        outputPath: join(root, 'a.wav'),
        fetch: arrearageFetch,
      }),
    ).rejects.toMatchObject({ code: 'fun_asr_account_unavailable' })

    const authFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('unauthorized', { status: 401 }))
    await expect(
      synthesizeAliyunTts({
        text: '测试鉴权',
        apiKey: 'sk-bad',
        outputPath: join(root, 'b.wav'),
        fetch: authFetch,
      }),
    ).rejects.toMatchObject({ code: 'fun_asr_key_missing' })
  })
})
