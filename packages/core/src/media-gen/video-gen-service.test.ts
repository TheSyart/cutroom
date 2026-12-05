import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VideoGenService } from './video-gen-service'

describe('VideoGenService (standalone video capability plumbing)', () => {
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
      minimax: {
        apiKey: 'mm-secret-1234567890abcd',
        model: 'MiniMax-H3',
        resolution: '2K',
      },
      seedance: {
        apiKey: 'ark-secret-abcdefgh1234',
        model: 'doubao-seedance-2-5-260628',
        ratio: '16:9',
      },
    })

    expect(saved.minimax.hasApiKey).toBe(true)
    expect(saved.minimax.apiKeyMask).not.toContain('1234567890')
    expect(saved.minimax.resolution).toBe('2K')
    expect(saved.seedance.hasApiKey).toBe(true)
    expect(saved.seedance.apiKeyMask).not.toContain('abcdefgh')
  })

  it('invokes MiniMax H3 submit + status check cleanly', async () => {
    const mockFetch = vi.fn(async (url: string | URL) => {
      const s = String(url)
      if (s.includes('/v2/video_generation')) {
        return new Response(
          JSON.stringify({
            task_id: 'mm-task-001',
            base_resp: { status_code: 0 },
          }),
          { status: 200 },
        )
      }
      if (s.includes('/v2/query/video_generation')) {
        return new Response(
          JSON.stringify({ task_id: 'mm-task-001', status: 'Processing' }),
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
    svc.saveConfig({ minimax: { apiKey: 'mm-key-test-123456' } })

    const outcome = await svc.testInvoke({
      provider: 'minimax_h3',
      prompt: 'golden sunset over ocean',
      pollOnce: true,
    })

    expect(outcome.ok).toBe(true)
    expect(outcome.taskId).toBe('mm-task-001')
    expect(outcome.status).toBe('Processing')
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })

  it('resumes a submitted H3 job and records the original without another submission', async () => {
    const bytes = Uint8Array.from([
      0, 0, 0, 20, 102, 116, 121, 112, 105, 115, 111, 109,
    ])
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        Response.json({
          task: {
            status: 'succeeded',
            content: { url: 'https://cdn.example/video' },
          },
        }),
      )
      .mockResolvedValueOnce(new Response(bytes))
    const svc = new VideoGenService(makeRoot(), null, request)
    svc.saveConfig({ minimax: { apiKey: 'test' } })
    const result = await svc.awaitResult({
      provider: 'minimax_h3',
      taskId: 'ready',
      prompt: '静止星野',
    })
    expect(result.receiptId).toBeTruthy()
    expect(readFileSync(result.savedPath!)).toEqual(Buffer.from(bytes))
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      'https://api.minimaxi.com/v2/query/video_generation/ready',
      'https://cdn.example/video',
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
