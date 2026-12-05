import { describe, expect, it, vi } from 'vitest'
import { describeVideoToolActivity } from './agent-activity'
import { createStructureTools } from './structure-tools'
import { applyVideoProjectCommand } from './commands'
import type { VideoProject, VideoProjectCommand } from './types'

function makeProject(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'proj-tools',
    name: 'Demo Cut',
    revision: 2,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    assets: [
      {
        id: 'a1',
        kind: 'video',
        path: '/tmp/talk.mp4',
        displayName: 'talk.mp4',
        duration: 45,
        width: 1920,
        height: 1080,
      },
    ],
    tracks: [{ id: 'v1', kind: 'video', name: 'V1', index: 0 }],
    clips: [
      {
        id: 'c1',
        trackId: 'v1',
        assetId: 'a1',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 30,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { scale: 1, x: 0, y: 0 },
      },
    ],
    subtitles: [{ id: 's1', start: 1, end: 6, text: 'Hello world' }],
    canvas: { fit: 'contain', background: '#000000' },
  }
}

describe('structure-tools & unified agent activity mapper', () => {
  it('reads and applies Film Structure Tree atomically via video_tree_read & video_structure_apply', async () => {
    let project = makeProject()
    const emit = vi.fn()
    const tools = createStructureTools({
      service: {
        inspect: async () => ({
          project,
          canUndo: false,
          canRedo: false,
          missingAssetIds: [],
        }),
        mutate: async ({ command }: { command: VideoProjectCommand }) => {
          const res = applyVideoProjectCommand(project, command)
          project = { ...res.project, revision: project.revision + 1 }
          return { project, canUndo: true, canRedo: false, missingAssetIds: [] }
        },
      } as never,
      approval: { request: vi.fn() },
      attachments: {} as never,
      visionRecipient: () => null,
      emit,
    })

    const [readTool, applyTool] = tools as [
      (typeof tools)[0] & {
        execute: (
          args: {
            includeBranchItems?: boolean
            includeEditorialTree?: boolean
          },
          ctx: never,
        ) => Promise<unknown>
      },
      (typeof tools)[1] & {
        execute: (args: unknown, ctx: never) => Promise<unknown>
      },
    ]
    const ctx = {
      agent: { session: { id: 'sess-1' } },
      signal: new AbortController().signal,
      callId: 'call-1',
    } as never

    const initial = JSON.parse(String(await readTool.execute({}, ctx)))
    expect(initial.inferred).toBe(true)
    expect(initial.chapters).toHaveLength(1)
    expect(initial.sceneCount).toBe(1)
    expect(initial.facts.counts).toMatchObject({
      files: 1,
      uses: 1,
      sceneEntries: 1,
    })
    expect(initial.facts.uses).toBeUndefined()
    expect(initial.editorialTree).toBeUndefined()
    expect(initial.chapters[0].scenes[0].sceneNumber).toBe(1)

    const applied = JSON.parse(
      String(
        await applyTool.execute(
          {
            ops: [
              { op: 'set_thesis', thesis: 'Clear two-act story' },
              {
                op: 'upsert_chapter',
                chapter: {
                  id: 'ch-01',
                  code: '01',
                  title: 'Opening',
                  scenes: [
                    {
                      id: 'sc-01a',
                      code: '01A',
                      title: 'Hook',
                      anchor: {
                        kind: 'source_range',
                        assetId: 'a1',
                        sourceIn: 0,
                        sourceOut: 12,
                      },
                      rationale: 'Direct intro',
                    },
                  ],
                },
              },
            ],
          },
          ctx,
        ),
      ),
    )
    expect(applied.applied).toBe(true)
    expect(applied.inferred).toBe(false)
    expect(applied.chapters[0].scenes[0]).toMatchObject({
      id: 'sc-01a',
      start: 0,
      end: 12,
    })
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'video_project_changed',
        session_id: 'sess-1',
        revision: 3,
      }),
    )

    const afterRead = JSON.parse(
      String(
        await readTool.execute(
          { includeBranchItems: true, includeEditorialTree: true },
          ctx,
        ),
      ),
    )
    expect(afterRead.editorialTree.nodes.root).toMatchObject({
      type: 'film',
      title: project.name,
    })
    expect(afterRead.thesis).toBe('Clear two-act story')
    expect(afterRead.facts.uses[0]).toMatchObject({
      clipId: 'c1',
      start: 0,
      end: 30,
    })
    expect(afterRead.facts.sceneEntries[0]).toMatchObject({
      sceneId: 'sc-01a',
      start: 0,
      end: 12,
    })
    expect(afterRead.chapters[0].scenes[0].rationale).toBe('Direct intro')
    expect(
      afterRead.chapters[0].scenes[0].branches[0].items.length,
    ).toBeGreaterThan(0)
  })

  it('maps editing tools to spatial activity descriptors and ignores non-editing tools', () => {
    expect(describeVideoToolActivity('bash', { command: 'ls' })).toBeNull()
    expect(
      describeVideoToolActivity('video_structure_apply', {
        ops: [
          {
            op: 'upsert_scene',
            chapterId: 'ch-01',
            scene: { id: 'sc-01a', code: '01A', title: 'Hook' },
          },
        ],
      }),
    ).toMatchObject({
      targetKind: 'scene',
      targetId: 'sc-01a',
      actionLabel: '更新场景 01A',
    })
    expect(
      describeVideoToolActivity('video_cover', { action: 'generate' }),
    ).toMatchObject({ targetKind: 'cover', diffKind: 'updated' })
    expect(
      describeVideoToolActivity('video_motion_object', { sceneId: 'ms-1' }),
    ).toMatchObject({ targetKind: 'motion', targetId: 'ms-1' })
  })
})

it('reads the current precision draft and its generation without comparing it to live history', async () => {
  const saved = makeProject()
  const draft = {
    ...saved,
    name: 'Draft after trimming',
    clips: [{ ...saved.clips[0]!, sourceOut: 12 }],
  }
  const [tool] = createStructureTools({
    service: {
      inspect: async () => ({ project: saved }),
      treeDiff: async () => ({ previousRevision: 99 }),
    } as never,
    focusDraft: async () => ({ project: draft, runId: 'run', generation: 4 }),
    attachments: {} as never,
    approval: { request: vi.fn() },
    emit: vi.fn(),
    visionRecipient: () => null,
  })
  const result = JSON.parse(
    String(
      await tool!.execute(
        { includeDiff: true, includeEditorialTree: true } as never,
        { agent: { session: { id: 'session' } } } as never,
      ),
    ),
  )
  expect(result).toMatchObject({
    runId: 'run',
    generation: 4,
    name: 'Draft after trimming',
    totalDuration: 12,
  })
  expect(result.editorialTree.nodes.root).toMatchObject({
    title: draft.name,
    range: { start: 0, end: 12 },
  })
  expect(result.diff).toBeUndefined()
})
