import { describe, expect, it } from 'vitest'
import { CAMERA_IDENTITY } from './camera'
import {
  resolveEditorialTree,
  type EditorialTree,
  type EditorialTreeNode,
} from './editorial-tree'
import type { VideoAsset, VideoClip, VideoProject } from './types'

function asset(id: string, kind: VideoAsset['kind']): VideoAsset {
  return {
    id,
    kind,
    duration: 20,
    displayName: id,
    path: 'assets/' + id,
    width: null,
    height: null,
  }
}
function clip(
  id: string,
  assetId: string,
  start: number,
  duration: number,
  trackId = 'audio',
  role?: NonNullable<VideoClip['audioUsage']>['role'],
): VideoClip {
  return {
    id,
    assetId,
    trackId,
    timelineStart: start,
    sourceIn: 1,
    sourceOut: 1 + duration,
    speed: 1,
    volume: 1,
    muted: false,
    transform: { scale: 1, x: 0, y: 0 },
    ...(role && { audioUsage: { role } }),
  }
}
function project(): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'p',
    revision: 1,
    createdAt: '2026-12-04T00:00:00Z',
    updatedAt: '2026-12-04T00:00:00Z',
    name: 'A film',
    tracks: [
      { id: 'main', index: 0, name: '主画面', kind: 'video' },
      { id: 'audio', index: 1, name: '音频', kind: 'audio' },
    ],
    assets: [
      {
        ...asset('film', 'video'),
        hasAudio: true,
        origin: { kind: 'imported' },
      },
      asset('sound', 'audio'),
      asset('unknown-video', 'video'),
    ],
    clips: [
      clip('picture', 'film', 0, 4, 'main'),
      clip('take2', 'unknown-video', 4, 4, 'main'),
      clip('voice', 'sound', 0, 8, 'audio', 'narration'),
    ],
    subtitles: [{ id: 'q/1', start: 2, end: 6, text: '跨场字幕。' }],
    structure: {
      thesis: '看见变化。',
      outline: {
        contentSummary: '前后对照',
        direction: '从远景到特写',
        notes: ['实拍'],
      },
      chapters: [
        {
          id: 'act/1',
          code: '1',
          title: '第一章',
          plan: '幕的剪辑思路',
          scenes: [
            {
              id: 'a/b',
              code: 'A',
              title: '开场',
              rationale: '第一场思路',
              anchor: { kind: 'timeline_range', start: 0, end: 5 },
            },
            {
              id: 'c',
              code: 'B',
              title: '结尾',
              plan: '第二场思路',
              anchor: { kind: 'timeline_range', start: 5, end: 8 },
            },
          ],
        },
      ],
    },
    canvas: { fit: 'contain', background: '#000000' },
  }
}
const all = (t: EditorialTree) => Object.values(t.nodes)
const children = (t: EditorialTree, n: EditorialTreeNode) =>
  n.children.map((id) => t.nodes[id]!)
const parent = (t: EditorialTree, n: EditorialTreeNode) => t.nodes[n.parent!]!

describe('editorial tree projection', () => {
  it('keeps provenance, one material-use record, chapter hierarchy, and separate global and local direction', () => {
    const p = project()
    const before = structuredClone(p)
    const t = resolveEditorialTree(p)
    expect(p).toEqual(before)
    expect(t.inputs.map((id) => t.nodes[id]!.title)).toEqual([
      '素材',
      '全局思路与剪辑大纲',
    ])
    expect(children(t, t.nodes.sources!).map((n) => n.title)).toEqual([
      '本地导入',
      '来源未记录',
    ])
    expect(
      all(t).filter(
        (n) => n.kind === '使用位置' && n.target?.clipId === 'voice',
      ),
    ).toHaveLength(1)
    expect(t.nodes.outline?.sections?.map((s) => s.title)).toEqual([
      '剪辑思路',
      '剪辑大纲',
      '分镜',
    ])
    const acts = children(t, t.nodes[t.root]!)
    expect(acts.map((n) => n.title)).toEqual(['第一章'])
    expect(children(t, acts[0]!).map((n) => n.title)).toEqual([
      '本幕剪辑思路',
      '开场',
      '结尾',
    ])
    const scene = all(t).find((n) => n.type === 'scene')!
    expect(children(t, scene)[0]).toMatchObject({
      title: '本场剪辑思路',
      meta: '第一场思路',
    })
    const reached = [...t.inputs, t.root]
    for (const id of reached) {
      const node = t.nodes[id]!
      for (const child of children(t, node)) expect(child.parent).toBe(id)
      reached.push(...node.children)
    }
    expect(reached.length).toBe(new Set(reached).size)
    expect(reached.length).toBe(all(t).length)
  })

  it('keeps one full subtitle target across boundaries, actual shots, cuts and motion plus uncaptioned footage', () => {
    const p = project()
    p.cameraClips = [
      {
        id: 'push',
        target: { kind: 'main' },
        start: 3,
        end: 7,
        from: CAMERA_IDENTITY,
        to: { ...CAMERA_IDENTITY, zoom: 2 },
        enter: 1,
        exit: 0,
        easing: 'linear',
      },
    ]
    const t = resolveEditorialTree(p)
    const groups = all(t).filter((n) => n.type === 'cue')
    expect(groups.map((g) => g.range)).toEqual([
      { start: 2, end: 5 },
      { start: 5, end: 6 },
    ])
    expect(groups.every((g) => g.target?.subtitleId === 'q/1')).toBe(true)
    expect(new Set(groups.map((g) => g.id)).size).toBe(2)
    expect(
      all(t)
        .filter((n) => n.type === 'caption')
        .map((n) => n.range),
    ).toEqual([
      { start: 2, end: 6 },
      { start: 2, end: 6 },
    ])
    const shotGroup = children(t, groups[0]!).find(
      (n) => n.kind === '镜头分组',
    )!
    expect(
      children(t, shotGroup)
        .filter((n) => n.shotNumber)
        .map((n) => n.target?.clipId),
    ).toEqual(['picture', 'take2'])
    expect(
      children(t, shotGroup).find((n) => n.target?.cameraId === 'push'),
    ).toMatchObject({ range: { start: 3, end: 5 } })
    expect(
      children(t, shotGroup).find((n) => n.title === '硬切')?.target
        ?.boundaryId,
    ).toBeTruthy()
    const atoms = all(t).filter((n) => n.kind.startsWith('原子'))
    expect(
      atoms
        .filter((n) => parent(t, n).kind === '无字幕区间')
        .map((n) => n.range),
    ).toEqual([
      { start: 0, end: 2 },
      { start: 6, end: 8 },
    ])
    const knownAudio = atoms.filter((n) => n.target?.clipId === 'picture')
    expect(
      knownAudio.every((n) =>
        children(t, n).some((n) => n.title === '片段原声'),
      ),
    ).toBe(true)
    expect(
      atoms
        .filter((n) => n.target?.clipId === 'take2')
        .every((n) => !n.children.length),
    ).toBe(true)
    expect(all(t).some((n) => n.title === '本场旁白')).toBe(false)
    expect(
      all(t)
        .filter((n) => n.title === '本句旁白')
        .map((n) => n.sourceRange),
    ).toEqual([
      { start: 3, end: 6 },
      { start: 6, end: 7 },
    ])
  })

  it('nests only an actual action in its sentence, shortens its preview, and exposes editable motion parts', () => {
    const p = project()
    p.motionScenes = [
      {
        id: 'diagram',
        name: 'Figure',
        mode: 'stage',
        version: 1,
        startFrame: 60,
        durationFrames: 60,
        sourceInFrame: 0,
        story: '',
        designBrief: {
          look: 'plain',
          palette: ['#ffffff'],
          beats: [{ frame: 30, cue: '出现', action: '圆点出现' }],
        },
        objects: [
          {
            id: 'needle',
            name: '指针',
            bounds: { x: 0, y: 0, width: 40, height: 40 },
            draw: '',
            html: '<svg><g id="tip" aria-label="指针尖端"><path d="M0 0"/></g></svg>',
            markers: [{ frame: 30, label: '触碰' }],
          },
        ],
      },
    ]
    const impact = clip('hit', 'sound', 1.8, 5, 'audio', 'soundEffect')
    impact.audioUsage!.action = {
      motionSceneId: 'diagram',
      objectId: 'needle',
      markerFrame: 30,
    }
    p.clips.push(impact, clip('bgm', 'sound', 0, 8, 'audio', 'music'), {
      ...clip('silent', 'sound', 0, 8, 'audio', 'narration'),
      muted: true,
    })
    const t = resolveEditorialTree(p)
    const effect = all(t).filter(
      (n) => n.type === 'audio' && n.target?.clipId === 'hit',
    )
    expect(effect).toHaveLength(1)
    expect(parent(t, effect[0]!).type).toBe('cue')
    expect(effect[0]).toMatchObject({
      range: { start: 2, end: 5 },
      actionSound: { status: 'bound', marker: { time: 3 } },
      target: {
        motionId: 'diagram',
        objectId: 'needle',
        assetId: 'sound',
        clipId: 'hit',
      },
    })
    expect(
      all(t).filter((n) => n.type === 'audio' && n.target?.clipId === 'silent'),
    ).toHaveLength(0)
    expect(
      all(t)
        .filter((n) => n.target?.clipId === 'bgm' && n.type === 'audio')
        .map((n) => parent(t, n).type),
    ).toEqual(['scene', 'scene'])
    const part = all(t).find((n) => n.target?.partId === 'tip')!
    expect(part.title).toBe('指针尖端')
    expect(parent(t, part).target).toMatchObject({
      motionId: 'diagram',
      objectId: 'needle',
    })
    expect(parent(t, parent(t, part)).kind).toBe('场景合成')
    expect(
      all(t).some(
        (n) => n.kind === '原子视频片段' && n.target?.motionId === 'diagram',
      ),
    ).toBe(true)
    expect(
      all(t).find((n) => n.title === '本场剪辑思路')?.sections?.[0]?.items,
    ).toContainEqual({ title: '出现', body: '圆点出现', start: 3 })
  })

  it('handles empty inputs and retains footage outside an authored plan', () => {
    const p = project()
    p.structure!.chapters[0]!.scenes.splice(1)
    const t = resolveEditorialTree(p)
    const supplemental = children(t, t.nodes[t.root]!).find(
      (n) => n.title === '未归入场景的内容',
    )!
    expect(supplemental.range).toEqual({ start: 5, end: 8 })
    const residualScene = children(t, supplemental)[0]!
    expect(
      children(t, residualScene).find((n) => n.type === 'cue')?.range,
    ).toEqual({ start: 5, end: 6 })
    const empty = resolveEditorialTree({
      ...p,
      clips: [],
      assets: [],
      subtitles: [],
      structure: undefined,
    })
    expect(Object.keys(empty.nodes)).toEqual(['root'])
    expect(empty.inputs).toEqual([])
  })
})

it('projects mixed 2D objects, hierarchical 3D parts and the scene camera under the same motion composition', () => {
  const p = project()
  p.motionScenes = [
    {
      id: 'pump',
      name: '打气筒',
      mode: 'stage',
      story: '',
      version: 1,
      sourceInFrame: 0,
      startFrame: 0,
      durationFrames: 90,
      objects: [
        {
          id: 'valve',
          name: '2D 阀片标注',
          html: '<b>阀片</b>',
          draw: '',
          bounds: { x: 0, y: 0, width: 100, height: 100 },
          markers: [],
        },
      ],
      assets: [{ key: 't', assetId: 'film' }],
      scene3d: {
        parts: [
          {
            id: 'leaf',
            parentId: 'valve',
            name: '阀瓣',
            geometry: { kind: 'box', size: [1, 1, 1] },
            material: { color: '#ffffff', textureAssetKey: 't' },
          },
          { id: 'valve', name: '阀片总成' },
        ],
        camera: {
          kind: 'perspective',
          keyframes: [
            { frame: 0, position: [0, 0, 5], lookAt: [0, 0, 0], fov: 30 },
          ],
        },
        lights: [{ kind: 'ambient', color: '#ffffff', intensity: 1 }],
      },
    },
  ]
  const tree = resolveEditorialTree(p)
  const comp = all(tree).find(
    (n) => n.kind === '场景合成' && n.target?.motionId === 'pump',
  )!
  const children = comp.children.map((id) => tree.nodes[id]!)
  expect(children.map((n) => n.title)).toEqual([
    '2D 阀片标注',
    '阀片总成',
    '场景相机',
  ])
  expect(children[0]?.target?.objectId).toBe('valve')
  expect(children[1]?.target?.scene3dElement).toEqual({
    kind: 'part',
    id: 'valve',
  })
  const leaf = tree.nodes[children[1]!.children[0]!]!
  expect(leaf.title).toBe('阀瓣')
  expect(children[2]?.target?.scene3dElement).toEqual({ kind: 'camera' })
  expect(
    all(tree).some(
      (n) =>
        n.kind === '使用位置' &&
        n.target?.scene3dElement?.kind === 'part' &&
        n.target.scene3dElement.id === 'leaf',
    ),
  ).toBe(true)
})
