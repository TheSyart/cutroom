import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MediaSuiteConfigService } from './media-suite-config'
import { VideoGenService } from './video-gen-service'

describe('VideoGenService (dual-cloud Wan 3.0 + Seedance 2.5)', () => {
  const dirs: string[] = []
  const makeRoot = () => {
    const dir = mkdtempSync(join(tmpdir(), 'cutroom-videogen-test-'))
    dirs.push(dir)
    return dir
  }

  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
  })

  it('saves and masks API keys without returning plaintext', () => {
    const svc = new VideoGenService(makeRoot())
    const saved = svc.saveConfig({
      seedance: {
        apiKey: 'ark-secret-abcdefgh1234',
        model: 'doubao-seedance-2-5',
        ratio: '16:9',
      },
    })

    expect(saved.seedance.hasApiKey).toBe(true)
    expect(saved.seedance.apiKeyMask).not.toContain('abcdefgh')
    expect(saved.seedance.model).toBe('doubao-seedance-2-5')
  })

  it('invokes Aliyun Wan 3.0 submit + status check cleanly', async () => {
    const mockFetch = vi.fn(async (url: string | URL) => {
      const s = String(url)
      if (s.includes('/video-generation/video-synthesis')) {
        return new Response(
          JSON.stringify({
            output: { task_id: 'wan-task-001', task_status: 'PENDING' },
          }),
          { status: 200 },
        )
      }
      if (s.includes('/api/v1/tasks/wan-task-001')) {
        return new Response(
          JSON.stringify({
            output: { task_id: 'wan-task-001', task_status: 'RUNNING' },
          }),
          { status: 200 },
        )
      }
      return new Response('unexpected', { status: 500 })
    })

    const root = makeRoot()
    const suite = new MediaSuiteConfigService(root)
    suite.saveConfig({
      aliyun: {
        apiKey: 'sk-ali-test-123456',
        workspaceId: 'llm-ws01',
        videoModel: 'wan3.0-video',
      },
      routing: { videoProvider: 'aliyun' },
    })
    const svc = new VideoGenService(
      root,
      null,
      mockFetch as unknown as typeof fetch,
      suite,
    )

    const outcome = await svc.testInvoke({
      provider: 'aliyun_wan',
      prompt: 'golden sunset over ocean',
      pollOnce: true,
    })

    expect(outcome.ok).toBe(true)
    expect(outcome.taskId).toBe('wan-task-001')
    expect(outcome.status).toBe('RUNNING')
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })

  it('resumes a submitted Seedance job and records the original without another submission', async () => {
    const bytes = Uint8Array.from([
      0, 0, 0, 20, 102, 116, 121, 112, 105, 115, 111, 109,
    ])
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({
          status: 'succeeded',
          content: { video_url: 'https://cdn.example/video.mp4' },
        }),
      )
      .mockResolvedValueOnce(new Response(bytes))
    const svc = new VideoGenService(makeRoot(), null, request)
    svc.saveConfig({ seedance: { apiKey: 'test-ark-key' } })
    const result = await svc.awaitResult({
      provider: 'volcengine_seedance',
      taskId: 'cgt-ready',
      prompt: '静止星野',
    })
    expect(result.receiptId).toBeTruthy()
    expect(readFileSync(result.savedPath!)).toEqual(Buffer.from(bytes))
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks/cgt-ready',
      'https://cdn.example/video.mp4',
    ])
  })

  it('invokes VolcEngine Ark Seedance submit + status check cleanly', async () => {
    const mockFetch = vi.fn(async (url: string | URL) => {
      const s = String(url)
      if (s.endsWith('/contents/generations/tasks')) {
        return new Response(JSON.stringify({ id: 'cgt-seedance-99' }), {
          status: 200,
        })
      }
      if (s.includes('/contents/generations/tasks/cgt-seedance-99')) {
        return new Response(
          JSON.stringify({ id: 'cgt-seedance-99', status: 'queued' }),
          { status: 200 },
        )
      }
      return new Response('unexpected', { status: 500 })
    })

    const svc = new VideoGenService(
      makeRoot(),
      null,
      mockFetch as unknown as typeof fetch,
    )
    svc.saveConfig({ seedance: { apiKey: 'ark-key-test-123456' } })

    const outcome = await svc.testInvoke({
      provider: 'volcengine_seedance',
      prompt: 'cinematic film studio',
      pollOnce: true,
    })

    expect(outcome.ok).toBe(true)
    expect(outcome.taskId).toBe('cgt-seedance-99')
    expect(outcome.status).toBe('queued')
  })
})
