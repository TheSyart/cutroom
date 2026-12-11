import { describe, expect, it, vi } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import { createCoverTool } from './cover-tool'
import type { ProjectCoverService } from './cover-service'
import type { VideoProject } from './types'

function makeBaseProject(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'proj-snap-test',
    name: 'Snap Test',
    revision: 1,
    createdAt: '2026-12-11T00:00:00.000Z',
    updatedAt: '2026-12-11T00:00:00.000Z',
    canvas: {
      fit: 'contain',
      background: '#000000',
    },
    assets: [
      {
        id: 'asset-a',
        kind: 'video',
        displayName: 'A.mp4',
        path: 'assets/a.mp4',
        duration: 9676 / 30, // 322.53333333333336
        width: 1920,
        height: 1080,
      },
      {
        id: 'asset-b',
        kind: 'video',
        displayName: 'B.mp4',
        path: 'assets/b.mp4',
        duration: 10,
        width: 1920,
        height: 1080,
      },
    ],
    tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
    clips: [
      {
        id: 'clip-a',
        trackId: 'main',
        assetId: 'asset-a',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 9676 / 30,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { scale: 1, x: 0, y: 0 },
      },
    ],
    subtitles: [],
  }
}

describe('5e8f9708 MCP friction fixes', () => {
  it('snaps sub-frame 4-decimal rounding (322.5333 -> 9676/30) cleanly while rejecting real overlaps', () => {
    const project = makeBaseProject()
    const added = applyVideoProjectCommand(project, {
      type: 'addClip',
      assetId: 'asset-b',
      trackId: 'main',
      timelineStart: 322.5333, // 0.000033s earlier than clip-a exact end
    })
    const clipB = added.project.clips.find((c) => c.assetId === 'asset-b')!
    expect(clipB.timelineStart).toBeCloseTo(9676 / 30, 9)

    // Genuine 0.05s overlap must still fail
    const project2 = makeBaseProject()
    expect(() =>
      applyVideoProjectCommand(project2, {
        type: 'addClip',
        assetId: 'asset-b',
        trackId: 'main',
        timelineStart: 9676 / 30 - 0.05,
      }),
    ).toThrow('同一轨道的片段不能重叠')
  })

  it('supports video_cover background: true async expand and lightweight status with resolved filePath', async () => {
    const setId = '11111111-1111-4111-8111-111111111111'
    const variantId = '22222222-2222-4222-8222-222222222222'
    let finishExpand!: () => void
    const expandDone = new Promise<void>((resolve) => {
      finishExpand = resolve
    })
    let currentVariantStatus: 'generating' | 'ready' = 'generating'

    const covers = {
      get: vi.fn(async () => ({
        projectId: 'proj-cover-1',
        mainAssetId: undefined,
        sets: [
          {
            id: setId,
            createdAt: '2026-12-11T00:00:00.000Z',
            brief: { title: '反重力教程' },
            variants: [
              {
                id: variantId,
                ratio: '3:4',
                version: 1,
                status: currentVariantStatus,
                assetId:
                  currentVariantStatus === 'ready'
                    ? 'asset-cover-3x4'
                    : undefined,
              },
            ],
          },
        ],
      })),
      expand: vi.fn(async (_input, context) => {
        context.onReserved?.([variantId])
        await expandDone
        currentVariantStatus = 'ready'
        return {
          id: setId,
          createdAt: '2026-12-11T00:00:00.000Z',
          brief: { title: '反重力教程' },
          variants: [
            {
              id: variantId,
              ratio: '3:4',
              version: 1,
              status: 'ready',
              assetId: 'asset-cover-3x4',
            },
          ],
        }
      }),
    } as unknown as ProjectCoverService

    const tool = createCoverTool(
      {
        service: {
          inspect: vi.fn(async () => ({
            projectPath: '/tmp/proj',
            project: {
              projectId: 'proj-cover-1',
              assets: [
                {
                  id: 'asset-cover-3x4',
                  path: '/tmp/proj/assets/generated/cover-3x4.png',
                },
              ],
            },
          })),
        },
        approval: {
          request: vi.fn(async () => 'allowed-once'),
        },
      } as never,
      covers,
    )

    const ctx = {
      agent: { session: { id: 'sess-1' } },
      callId: 'call-1',
      signal: new AbortController().signal,
    } as never

    const startedRaw = await tool.execute(
      {
        action: 'expand',
        setId,
        ratios: ['3:4'],
        background: true,
      },
      ctx,
    )
    const started = JSON.parse(String(startedRaw))
    expect(started.background).toBe(true)
    expect(started.status).toBe('running')
    expect(started.reservedVariantIds).toEqual([variantId])
    expect(typeof started.jobId).toBe('string')

    // Complete background work and poll action: 'status'
    finishExpand()
    await new Promise((r) => setTimeout(r, 20))

    const statusRaw = await tool.execute(
      {
        action: 'status',
        setId,
        jobId: started.jobId,
      },
      ctx,
    )
    const status = JSON.parse(String(statusRaw))
    expect(status.job.status).toBe('succeeded')
    expect(status.sets[0].variants[0].status).toBe('ready')
    expect(status.sets[0].variants[0].filePath).toBe(
      '/tmp/proj/assets/generated/cover-3x4.png',
    )
  })
})
