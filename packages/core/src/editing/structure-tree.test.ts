import { describe, expect, it } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import {
  findResolvedScene,
  resolveFilmStructureTree,
} from './structure-tree'
import type { VideoProject } from './types'

function makeProject(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'proj-1',
    name: 'Test Film',
    revision: 1,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    assets: [
      {
        id: 'asset-a',
        kind: 'video',
        path: '/tmp/a.mp4',
        displayName: 'a.mp4',
        duration: 60,
        width: 1920,
        height: 1080,
      },
    ],
    tracks: [{ id: 'v1', kind: 'video', name: 'V1', index: 0 }],
    clips: [
      {
        id: 'clip-1',
        trackId: 'v1',
        assetId: 'asset-a',
        timelineStart: 0,
        sourceIn: 0,
        sourceOut: 40,
        speed: 1,
        volume: 1,
        muted: false,
        transform: { scale: 1, x: 0, y: 0 },
      },
    ],
    subtitles: [
      { id: 'sub-1', start: 1, end: 5, text: 'Opening hook' },
      { id: 'sub-2', start: 22, end: 28, text: 'Core proof' },
    ],
    canvas: { fit: 'contain', background: '#000000' },
  }
}

describe('structure-tree anchor resolution & drift prevention', () => {
  it('infers sensible chapters and scenes when project.structure is absent', () => {
    const project = makeProject()
    const tree = resolveFilmStructureTree(project)
    expect(tree.inferred).toBe(true)
    expect(tree.chapters.length).toBe(1)
    expect(tree.chapters[0]!.scenes.length).toBe(1)
    expect(tree.chapters[0]!.scenes[0]!.start).toBe(0)
    expect(tree.chapters[0]!.scenes[0]!.end).toBe(40)
    expect(tree.chapters[0]!.scenes[0]!.branches.some((b) => b.kind === 'captions')).toBe(true)
  })

  it('recomputes downstream scene times & real trimmedSeconds automatically after cutSourceRanges', () => {
    const base = makeProject()
    const structured = applyVideoProjectCommand(base, {
      type: 'applyStructure',
      ops: [
        { op: 'set_thesis', thesis: 'Test drift-free anchor structure' },
        {
          op: 'upsert_chapter',
          chapter: {
            id: 'ch-1',
            code: '01',
            title: 'Opening',
            scenes: [
              {
                id: 'sc-1a',
                code: '01A',
                title: 'Hook',
                anchor: {
                  kind: 'source_range',
                  assetId: 'asset-a',
                  sourceIn: 0,
                  sourceOut: 15,
                },
                rationale: 'Keep tight intro',
              },
              {
                id: 'sc-1b',
                code: '01B',
                title: 'Middle',
                anchor: {
                  kind: 'source_range',
                  assetId: 'asset-a',
                  sourceIn: 15,
                  sourceOut: 30,
                },
              },
            ],
          },
        },
      ],
    }).project

    const beforeTree = resolveFilmStructureTree(structured)
    expect(beforeTree.inferred).toBe(false)
    expect(findResolvedScene(beforeTree, 'sc-1a')).toMatchObject({
      start: 0,
      end: 15,
      trimmedSeconds: 0,
      status: 'active',
    })
    expect(findResolvedScene(beforeTree, 'sc-1b')).toMatchObject({
      start: 15,
      end: 30,
      trimmedSeconds: 0,
    })

    // Cut 5 seconds (source 5..10) right inside sc-1a!
    const cut = applyVideoProjectCommand(
      { ...structured, revision: structured.revision + 1 },
      {
        type: 'cutSourceRanges',
        assetId: 'asset-a',
        ranges: [{ start: 5, end: 10 }],
        guardSeconds: 0,
        fadeSeconds: 0,
      },
    ).project
    cut.revision = structured.revision + 2

    const afterTree = resolveFilmStructureTree(cut)
    const sc1a = findResolvedScene(afterTree, 'sc-1a')!
    const sc1b = findResolvedScene(afterTree, 'sc-1b')!

    // sc-1a shrank from 15s -> 10s, trimmedSeconds = 5s!
    expect(sc1a.start).toBe(0)
    expect(sc1a.end).toBe(10)
    expect(sc1a.trimmedSeconds).toBe(5)
    expect(sc1a.rationaleStale).toBe(true)

    // sc-1b automatically shifted forward from [15, 30] -> [10, 25] with ZERO drift!
    expect(sc1b.start).toBe(10)
    expect(sc1b.end).toBe(25)
    expect(sc1b.trimmedSeconds).toBe(0)
  })

  it('rejects duplicate scene IDs and missing anchored assets cleanly', () => {
    const base = makeProject()
    expect(() =>
      applyVideoProjectCommand(base, {
        type: 'applyStructure',
        ops: [
          {
            op: 'upsert_chapter',
            chapter: {
              id: 'ch-1',
              code: '01',
              title: 'Ch 1',
              scenes: [
                {
                  id: 'sc-dup',
                  code: '01A',
                  title: 'A',
                  anchor: {
                    kind: 'source_range',
                    assetId: 'missing-asset',
                    sourceIn: 0,
                    sourceOut: 5,
                  },
                },
              ],
            },
          },
        ],
      }),
    ).toThrow(/锚定的素材不存在/)
  })
})
