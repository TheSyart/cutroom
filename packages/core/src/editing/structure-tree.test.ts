import { describe, expect, it } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import { findResolvedScene, resolveFilmStructureTree } from './structure-tree'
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
    expect(
      tree.chapters[0]!.scenes[0]!.branches.some((b) => b.kind === 'captions'),
    ).toBe(true)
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

describe('picture-led scene inference', () => {
  function motion(
    id: string,
    startFrame: number,
    durationFrames: number,
    mode: 'stage' | 'fullscreen' | 'overlay' = 'stage',
  ): NonNullable<VideoProject['motionScenes']>[number] {
    return {
      id,
      name: id,
      mode,
      startFrame,
      durationFrames,
      sourceInFrame: 0,
      version: 1,
      story: '',
      objects: [
        {
          id: 'label',
          name: 'Title',
          html: '<b>Title</b>',
          draw: '',
          markers: [],
          bounds: { x: 0, y: 0, width: 100, height: 80 },
        },
      ],
    }
  }
  const scenes = (project: VideoProject) =>
    resolveFilmStructureTree(project).chapters.flatMap(
      (chapter) => chapter.scenes,
    )

  it('resolves adjacent native frames exactly, with cross-scene clip, caption and overlay references limited to each scene', () => {
    const project = makeProject()
    project.clips[0]!.sourceOut = 4
    project.motionScenes = [
      motion('opening', 0, 31),
      motion('second', 31, 89, 'fullscreen'),
      motion('label', 24, 18, 'overlay'),
    ]
    project.subtitles = [
      { id: 'bridge', text: 'Across', start: 0.8, end: 1.4 },
      { id: 'next', text: 'Next', start: 31 / 30, end: 2 },
    ]
    const [first, second] = scenes(project)
    expect(scenes(project).map((s) => [s.id, s.start, s.end])).toEqual([
      ['opening', 0, 1.033],
      ['second', 1.033, 4],
    ])
    expect(first!.motionNodes.map((n) => n.id)).toEqual(['opening', 'label'])
    expect(second!.motionNodes.map((n) => n.id)).toEqual(['label', 'second'])
    expect(first!.branches.find((b) => b.kind === 'captions')!.items).toEqual([
      expect.objectContaining({ id: 'bridge', time: 0.8, end: 1.033 }),
    ])
    for (const kind of ['edit', 'captions', 'motion']) {
      expect(
        second!.branches.find((b) => b.kind === kind)!.items[0]!.time,
      ).toBe(1.033)
    }
    expect(second!.clipIds).toEqual(['clip-1'])
    project.clips = []
    project.assets = []
    expect(
      scenes(project).map((s) => [s.id, s.start, s.end, s.status]),
    ).toEqual([
      ['opening', 0, 1.033, 'active'],
      ['second', 1.033, 4, 'active'],
    ])
    project.motionScenes[0]!.name = 'Renamed'
    expect(scenes(project)[0]!.id).toBe('opening')
  })

  it('keeps visible footage either side of a stage insert and does not split on overlays or lost motion', () => {
    const project = makeProject()
    const lost = {
      ...motion('lost', 60, 30),
      anchor: { clipId: 'gone', sourceTime: 0, status: 'lost' as const },
    }
    project.motionScenes = [
      motion('insert', 150, 90),
      motion('overlay', 90, 210, 'overlay'),
      lost,
    ]
    const mixed = scenes(project)
    expect(mixed.map((s) => [s.start, s.end])).toEqual([
      [0, 5],
      [5, 8],
      [8, 40],
    ])
    expect(mixed.map((s) => s.motionNodes.map((n) => n.id))).toEqual([
      ['overlay'],
      ['overlay', 'insert'],
      ['overlay'],
    ])
    expect(new Set(mixed.map((s) => s.id)).size).toBe(3)
    project.motionScenes = [project.motionScenes[1]!, lost]
    expect(scenes(project)).toHaveLength(1)
    expect(scenes(project)[0]!.end).toBe(40)
  })

  it('keeps ordinary scene identities when a label spans several shots, and ignores audio-only tails when a picture exists', () => {
    const project = makeProject()
    project.clips[0]!.sourceOut = 25
    project.clips.push({
      ...project.clips[0]!,
      id: 'next-take',
      timelineStart: 25,
      sourceIn: 25,
      sourceOut: 35,
    })
    const footageIds = scenes(project).map((s) => s.id)
    project.motionScenes = [motion('label', 720, 60, 'overlay')]
    expect(scenes(project).map((s) => s.id)).toEqual(footageIds)
    project.assets[0]!.kind = 'audio'
    project.tracks[0]!.kind = 'audio'
    project.motionScenes = [motion('actual-picture', 0, 60)]
    expect(scenes(project).map((s) => [s.id, s.start, s.end])).toEqual([
      ['actual-picture', 0, 2],
    ])
  })

  it('groups overlapping native overlays into one visible interval when no footage or stage supplies its picture', () => {
    const project = makeProject()
    project.assets = []
    project.clips = []
    project.subtitles = []
    project.motionScenes = [
      motion('diagram', 0, 60, 'overlay'),
      motion('pointer', 30, 60, 'overlay'),
    ]
    const list = scenes(project)
    expect(list.map((s) => [s.start, s.end])).toEqual([[0, 3]])
    expect(list[0]!.motionNodes.map((n) => n.id)).toEqual([
      'diagram',
      'pointer',
    ])
  })

  it('keeps an authored series of stages together without fabricating a new chapter every three scenes', () => {
    const project = makeProject()
    project.clips = []
    project.motionScenes = Array.from({ length: 6 }, (_, i) =>
      motion('act-' + (i + 1), i * 30, 30),
    )
    expect(
      resolveFilmStructureTree(project).chapters.map((ch) => ch.scenes.length),
    ).toEqual([6])
  })

  it('separates two occurrences of identical source footage on the timeline', () => {
    const project = makeProject()
    project.clips[0]!.sourceOut = 3
    project.clips.push({ ...project.clips[0]!, id: 'repeat', timelineStart: 8 })
    const list = scenes(project)
    expect(list.map((s) => [s.start, s.end, s.clipIds])).toEqual([
      [0, 3, ['clip-1']],
      [8, 11, ['repeat']],
    ])
  })

  it('shows a scene created from an empty timeline, including when a director has only provided an outline', () => {
    const project = makeProject()
    project.assets = []
    project.clips = []
    project.subtitles = []
    project.structure = { thesis: 'From scratch', chapters: [] }
    expect(scenes(project)).toEqual([])
    project.motionScenes = [motion('origin', 0, 120)]
    const tree = resolveFilmStructureTree(project)
    expect(tree.thesis).toBe('From scratch')
    expect(scenes(project)).toHaveLength(1)
    expect(scenes(project)[0]).toMatchObject({
      id: 'origin',
      start: 0,
      end: 4,
      clipIds: [],
    })
    project.structure.chapters = [
      { id: 'mine', code: '1', title: 'My section', scenes: [] },
    ]
    expect(resolveFilmStructureTree(project).chapters).toMatchObject([
      { id: 'mine', scenes: [] },
    ])
  })
})
