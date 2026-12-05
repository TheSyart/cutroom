import type { Scene3dElement } from './timeline-reference'
import { listCameraClips } from './camera'
import { MOTION_FPS } from './motion-constants'
import { motionVisualParts } from './motion-parts'
import { motionObjectTimelineRange, motionTimelineFrame } from './motion-time'
import { resolvePictureShots } from './picture-boundaries'
import { visiblePictureSpans } from './picture-spans'
import { normalizeMotionMode } from './motion-pip'
import {
  resolveFilmStructureTreeWithFacts,
  type FilmAssetUse,
} from './structure-facts'
import type { ResolvedStructureScene } from './structure-tree'
import type { ActionSound } from './audio-action'
import type { VideoProject } from './types'

type Range = { start: number; end: number }
export interface EditorialTreeTarget {
  chapterId?: string
  sceneId?: string
  clipId?: string
  assetId?: string
  scene3dElement?: Scene3dElement
  motionId?: string
  objectId?: string
  partId?: string
  subtitleId?: string
  boundaryId?: string
  cameraId?: string
  annotationId?: string
}
export interface EditorialTreeSection {
  title: string
  summary: string
  items: {
    title: string
    body: string
    start?: number
    end?: number
    cues?: ({
      subtitleId: string
      number: number
      text: string
      fullRange: Range
    } & Range)[]
  }[]
}
export interface EditorialTreeNode {
  id: string
  parent?: string
  type:
    | 'asset'
    | 'direction'
    | 'film'
    | 'act'
    | 'scene'
    | 'cue'
    | 'caption'
    | 'camera'
    | 'picture'
    | 'audio'
    | 'motion'
  kind: string
  title: string
  meta?: string
  children: string[]
  /** Timeline seconds, end exclusive. Library files have no timeline position. */
  range?: Range
  /** Entire uninterrupted shot or composition on the timeline. */
  fullRange?: Range
  /** Seconds in the original media file, accounting for the clip's trim and speed. */
  sourceRange?: Range
  /** A scene-level sound can also audition its surrounding mix. */
  allowMixPreview?: true
  target?: EditorialTreeTarget
  sections?: EditorialTreeSection[]
  shotId?: string
  shotNumber?: number
  cueNumber?: number
  actionSound?: ActionSound
}
export interface EditorialTree {
  nodes: Record<string, EditorialTreeNode>
  inputs: string[]
  shots: Record<
    string,
    {
      id: string
      number: number
      title: string
      range: Range
      uses: ({
        nodeId: string
        cueNodeId: string
        subtitleId: string
        number: number
        title: string
      } & Range)[]
    }
  >
  root: string
}
type ClipUse = Extract<FilmAssetUse, { kind: 'clip' }>
type Scene = Pick<
  ResolvedStructureScene,
  | 'id'
  | 'chapterId'
  | 'title'
  | 'start'
  | 'end'
  | 'summary'
  | 'plan'
  | 'rationale'
  | 'motionNodes'
>
type StructureWithFacts = ReturnType<typeof resolveFilmStructureTreeWithFacts>
type NodeData = Omit<EditorialTreeNode, 'id' | 'parent' | 'children'>
const EPS = 1e-7
const two = (n: number) => String(n).padStart(2, '0')
const actNumber = new Intl.NumberFormat('zh-CN-u-nu-hanidec', {
  useGrouping: false,
})
function actLabel(n: number) {
  const tens = Math.floor(n / 10)
  if (n >= 100) return '第' + n + '幕'
  return (
    '第' +
    (tens > 1 ? actNumber.format(tens) : '') +
    (tens ? '十' : '') +
    (n % 10 ? actNumber.format(n % 10) : '') +
    '幕'
  )
}
function rangeOf({ start, end }: Range): Range {
  return { start, end }
}
function intersect(a: Range, b: Range): Range | undefined {
  const start = Math.max(a.start, b.start)
  const end = Math.min(a.end, b.end)
  return end - start > EPS ? { start, end } : undefined
}
function sourceRange(use: ClipUse, r: Range): Range {
  return {
    start: Math.max(
      use.sourceIn,
      use.sourceIn + (r.start - use.start) * use.speed,
    ),
    end: Math.min(
      use.sourceOut,
      use.sourceIn + (r.end - use.start) * use.speed,
    ),
  }
}
function key(parent: string, ...parts: string[]) {
  return [parent, ...parts.map(encodeURIComponent)].join('/')
}

function groupBy<T, K>(items: readonly T[], getKey: (item: T) => K) {
  const groups = new Map<K, T[]>()
  for (const item of items) {
    const k = getKey(item)
    const group = groups.get(k)
    if (group) group.push(item)
    else groups.set(k, [item])
  }
  return groups
}

// Overlay-only footage still makes a picture where there is no primary shot. Keep
// independent overlays out of the evidence used to infer main-picture hard cuts.
function editorialShots(project: VideoProject, visualClips: ClipUse[]) {
  const primary = resolvePictureShots(project)
  const upperTracks = project.tracks
    .filter((t) => t.kind === 'video' && t.index > 0)
    .sort((a, b) => a.index - b.index)
  const extra = upperTracks.flatMap((track) =>
    visualClips
      .filter((u) => u.trackId === track.id)
      .map((u) => ({
        kind: 'clip' as const,
        id: u.clipId,
        start: Math.ceil(u.start * MOTION_FPS - EPS),
        end: Math.ceil(u.end * MOTION_FPS - EPS),
      })),
  )
  const overlays = (project.motionScenes ?? [])
    .filter(
      (m) =>
        m.anchor?.status !== 'lost' &&
        normalizeMotionMode(m.mode) === 'overlay',
    )
    .map((m) => ({
      kind: 'motionScene' as const,
      id: m.id,
      start: m.startFrame,
      end: m.startFrame + m.durationFrames,
    }))
  const pictures = visiblePictureSpans([
    ...extra,
    ...overlays,
    ...primary.map((s) => ({
      kind: s.kind,
      id: s.id,
      start: s.startFrame,
      end: s.endFrame,
    })),
  ])
  const nextSegment = new Map<string, number>()
  return pictures.map(({ kind, id, start, end }, index) => {
    const reference = key(kind, id)
    const segment = nextSegment.get(reference) ?? 0
    nextSegment.set(reference, segment + 1)
    return {
      kind,
      id,
      segment,
      number: index + 1,
      shotId: key('shot', kind, id, String(segment)),
      start: start / MOTION_FPS,
      end: end / MOTION_FPS,
    }
  })
}

/** Locations in different scopes carry the same target identity and their own playback interval. */
export function resolveEditorialTree(
  project: VideoProject,
  structure: StructureWithFacts = resolveFilmStructureTreeWithFacts(project),
): EditorialTree {
  const { chapters, facts } = structure
  const result: EditorialTree = {
    nodes: {},
    inputs: [],
    shots: {},
    root: 'root',
  }
  function add(id: string, parent: string | undefined, data: NodeData) {
    const node: EditorialTreeNode = {
      ...data,
      id,
      ...(parent && { parent }),
      children: [],
    }
    result.nodes[id] = node
    if (parent) result.nodes[parent]!.children.push(id)
    return node
  }

  const files = new Map(facts.files.map((file) => [file.assetId, file]))
  const tracks = new Map(project.tracks.map((t) => [t.id, t]))
  const motions = new Map((project.motionScenes ?? []).map((m) => [m.id, m]))
  const clips = facts.uses.filter((use): use is ClipUse => use.kind === 'clip')
  const clipById = new Map(clips.map((use) => [use.clipId, use]))
  const allScenes = chapters.flatMap((chapter) => chapter.scenes)
  const actionByClip = new Map(
    facts.actionSounds.map((sound) => [sound.clipId, sound]),
  )
  const cues = [...project.subtitles].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
  )
  const cueNumbers = new Map(cues.map((c, i) => [c.id, i + 1]))
  const cameras = listCameraClips(project)
  const visualClips = clips.filter(
    (use) => files.get(use.assetId)?.kind !== 'audio',
  )
  const shots = editorialShots(project, visualClips)
  for (const shot of shots) {
    const clip = clipById.get(shot.id)
    const name =
      shot.kind === 'clip'
        ? clip && files.get(clip.assetId)?.displayName
        : motions.get(shot.id)?.name
    result.shots[shot.shotId] = {
      id: shot.shotId,
      number: shot.number,
      title: name ?? shot.id,
      range: rangeOf(shot),
      uses: [],
    }
  }
  const chapterForScene = new Map(
    allScenes.map((scene) => [scene.id, scene.chapterId]),
  )
  const entriesByUse = groupBy(facts.sceneEntries, (entry) => entry.useId)
  const usesByAsset = groupBy(facts.uses, (use) => use.assetId)
  const fileGroups = groupBy(facts.files, (file) => file.origin.kind)
  if (files.size) {
    const source = add('sources', undefined, {
      type: 'asset',
      kind: '素材',
      title: '素材',
      meta: files.size + ' 项素材',
    })
    result.inputs.push(source.id)
    const labels = {
      generated: 'AI 生成',
      imported: '本地导入',
      unknown: '来源未记录',
    }
    for (const origin of ['generated', 'imported', 'unknown'] as const) {
      const group = fileGroups.get(origin)
      if (!group?.length) continue
      const parent = add(key(source.id, origin), source.id, {
        type: 'asset',
        kind: '素材来源',
        title: labels[origin],
        meta: group.length + ' 项素材',
      })
      for (const file of group) {
        const media = add(key(parent.id, file.assetId), parent.id, {
          type: file.kind === 'audio' ? 'audio' : 'asset',
          kind: { audio: '音频素材', image: '图片素材', video: '视频素材' }[
            file.kind
          ],
          title: file.displayName,
          meta: file.useCount ? '使用 ' + file.useCount + ' 次' : '尚未使用',
          target: { assetId: file.assetId },
          ...(file.duration && {
            sourceRange: { start: 0, end: file.duration },
          }),
        })
        for (const use of usesByAsset.get(file.assetId) ?? []) {
          const entries = entriesByUse.get(use.id)
          const sceneId = entries?.find(
            (entry) => entry.start <= use.start + EPS,
          )?.sceneId
          const location = sceneId
            ? { sceneId, chapterId: chapterForScene.get(sceneId) }
            : {}
          const onTrack = use.kind === 'clip'
          add(key(media.id, 'use', use.id), media.id, {
            type: 'asset',
            kind: '使用位置',
            title: onTrack
              ? (tracks.get(use.trackId)?.name ?? '时间线片段')
              : (motions.get(use.motionSceneId)?.name ?? '动效素材'),
            range: rangeOf(use),
            ...(onTrack && { sourceRange: sourceRange(use, use) }),
            target: {
              ...location,
              assetId: file.assetId,
              ...(onTrack
                ? { clipId: use.clipId }
                : use.scene3dPart
                  ? {
                      motionId: use.motionSceneId,
                      scene3dElement: { kind: 'part', id: use.objectId },
                    }
                  : { motionId: use.motionSceneId, objectId: use.objectId }),
            },
          })
        }
      }
    }
  }

  const outline = project.structure?.outline
  const sections: EditorialTreeSection[] = []
  const thesis = project.structure?.thesis
  if (thesis || outline?.direction || outline?.notes?.length)
    sections.push({
      title: '剪辑思路',
      summary: thesis ?? '',
      items: [
        ...(outline?.direction
          ? [{ title: '剪辑方向', body: outline.direction }]
          : []),
        ...(outline?.notes ?? []).map((body, i) => ({
          title: '备注 ' + (i + 1),
          body,
        })),
      ],
    })
  if (outline?.contentSummary || chapters.length)
    sections.push({
      title: '剪辑大纲',
      summary: outline?.contentSummary ?? '',
      items: chapters.map((ch) => ({
        title: ch.title,
        body: [ch.summary, ch.plan].filter(Boolean).join('\n'),
        ...rangeOf(ch),
      })),
    })
  if (allScenes.length)
    sections.push({
      title: '分镜',
      summary: allScenes.length + ' 个场景',
      items: allScenes.map((scene) => ({
        title: scene.title,
        body: [scene.summary, scene.plan, scene.rationale]
          .filter(Boolean)
          .join('\n'),
        ...rangeOf(scene),
        cues: cues.flatMap((cue) => {
          const r = intersect(scene, cue)
          return r
            ? [
                {
                  subtitleId: cue.id,
                  number: cueNumbers.get(cue.id)!,
                  text: cue.text,
                  fullRange: rangeOf(cue),
                  ...r,
                },
              ]
            : []
        }),
      })),
    })
  if (sections.length) {
    add('outline', undefined, {
      type: 'direction',
      kind: '剪辑思路',
      title: '全局思路与剪辑大纲',
      sections,
    })
    result.inputs.push('outline')
  }

  const root = add(result.root, undefined, {
    type: 'film',
    kind: '成片总览',
    title: project.name,
    meta:
      chapters.length +
      ' 幕 · ' +
      allScenes.length +
      ' 场景 · ' +
      cues.length +
      ' 句字幕',
    range: { start: 0, end: structure.totalDuration },
  })
  const visibleSounds = clips.filter(
    (use) =>
      use.audio?.stream === 'present' &&
      !use.audio.muted &&
      use.audio.volume > 0,
  )
  const soundRoles = {
    narration: '旁白',
    dialogue: '对白',
    music: '配乐',
    soundEffect: '音效',
    ambience: '环境声',
    unmarked: '声音',
  }
  function addSound(
    parent: EditorialTreeNode,
    use: ClipUse,
    r: Range,
    title: string,
    kind: string,
  ) {
    const action = actionByClip.get(use.clipId)
    const binding = action?.reference
    return add(key(parent.id, 'sound', use.clipId), parent.id, {
      type: 'audio',
      kind,
      title,
      meta: files.get(use.assetId)?.displayName,
      target: {
        ...parent.target,
        assetId: use.assetId,
        clipId: use.clipId,
        ...(binding && {
          motionId: binding.motionSceneId,
          objectId: binding.objectId,
        }),
      },
      range: r,
      sourceRange: sourceRange(use, r),
      ...(parent.type === 'scene' &&
        use.audio?.role !== 'soundEffect' && {
          allowMixPreview: true as const,
        }),
      ...(action && { actionSound: action }),
    })
  }

  function addAtom(
    parent: EditorialTreeNode,
    id: string,
    target: EditorialTreeTarget,
    r: Range,
    full: Range,
  ) {
    const use = target.clipId ? clipById.get(target.clipId) : undefined
    const asset = use && files.get(use.assetId)
    const name =
      asset?.displayName ??
      motions.get(target.motionId ?? '')?.name ??
      '动效画面'
    const atom = add(id, parent.id, {
      type: 'picture',
      kind: asset?.kind === 'image' ? '原子图片片段' : '原子视频片段',
      title: use ? name : '代码画面 · ' + name,
      target: { ...parent.target, ...target },
      range: r,
      fullRange: rangeOf(full),
      ...(use && { sourceRange: sourceRange(use, r) }),
    })
    if (
      use?.audio?.stream === 'present' &&
      !use.audio.muted &&
      use.audio.volume > 0
    ) {
      addSound(atom, use, r, '片段原声', '素材自带声音')
    }
    return atom
  }

  function addScene(
    scene: Scene,
    act: EditorialTreeNode,
    ordinal: number,
    synthetic = false,
  ) {
    const target = synthetic
      ? {}
      : { chapterId: scene.chapterId, sceneId: scene.id }
    const sceneNode = add(key(act.id, 'scene', scene.id), act.id, {
      type: 'scene',
      kind: '场景 ' + two(ordinal),
      title: scene.title,
      target,
      range: rangeOf(scene),
    })
    const localCues = cues.filter((cue) => intersect(cue, scene))
    const localShots = shots.filter((shot) => intersect(shot, scene))
    const localSounds = visibleSounds.filter(
      (use) =>
        files.get(use.assetId)?.kind === 'audio' && intersect(use, scene),
    )
    const localClips = visualClips.filter((use) => intersect(use, scene))
    const localCameras = cameras.filter((camera) => intersect(camera, scene))
    const localCuts = facts.pictureBoundaries.filter(
      (cut) => cut.time >= scene.start && cut.time < scene.end,
    )
    sceneNode.meta = localCues.length
      ? localCues.length + ' 个字幕聚合片段'
      : undefined
    const notes = [scene.summary, scene.plan, scene.rationale].filter(Boolean)
    const beats = scene.motionNodes.flatMap(({ scene: motion }) =>
      (motion.designBrief?.beats ?? []).flatMap((beat) => {
        const frame = motionTimelineFrame(motion, beat.frame)
        if (
          frame === null ||
          frame / MOTION_FPS < scene.start ||
          frame / MOTION_FPS >= scene.end
        )
          return []
        return [
          { title: beat.cue, body: beat.action, start: frame / MOTION_FPS },
        ]
      }),
    )
    if (notes.length || beats.length)
      add(key(sceneNode.id, 'direction'), sceneNode.id, {
        type: 'direction',
        kind: '剪辑思路',
        title: '本场剪辑思路',
        meta: notes.join('\n') || undefined,
        target,
        sections: [
          { title: '本场剪辑思路', summary: notes.join('\n'), items: beats },
        ],
      })

    function shotsIn(parent: EditorialTreeNode, scope: Range) {
      const used = localShots.filter((shot) => intersect(shot, scope))
      const cameraUses = localCameras.filter((camera) =>
        intersect(camera, scope),
      )
      const cuts = localCuts.filter(
        (cut) => cut.time >= scope.start && cut.time < scope.end,
      )
      if (!used.length && !cameraUses.length && !cuts.length) return 0
      const group = add(key(parent.id, 'shots'), parent.id, {
        type: 'camera',
        kind: '镜头分组',
        title: '镜头',
        meta: used.length ? used.length + ' 个镜头' : undefined,
        target,
        range: scope,
      })
      for (const shot of used) {
        const use = shot.kind === 'clip' ? clipById.get(shot.id) : undefined
        const shotTarget = use
          ? { clipId: use.clipId, assetId: use.assetId }
          : { motionId: shot.id }
        const shotNode = add(
          key(group.id, shot.kind, shot.id, String(shot.segment)),
          group.id,
          {
            type: 'camera',
            kind: '镜头 ' + two(shot.number),
            title: result.shots[shot.shotId]!.title,
            shotId: shot.shotId,
            shotNumber: shot.number,
            target: { ...target, ...shotTarget },
            range: intersect(shot, scope),
            fullRange: rangeOf(shot),
          },
        )
        if (parent.type === 'cue' && parent.target?.subtitleId) {
          result.shots[shot.shotId]!.uses.push({
            nodeId: shotNode.id,
            cueNodeId: parent.id,
            subtitleId: parent.target.subtitleId,
            number: cueNumbers.get(parent.target.subtitleId)!,
            title: parent.title,
            ...shotNode.range!,
          })
        }
      }
      for (const camera of cameraUses) {
        const cameraTarget =
          camera.target.kind === 'clip'
            ? { clipId: camera.target.clipId }
            : camera.target.kind === 'presenter'
              ? { motionId: camera.target.sceneId }
              : {}
        add(
          key(group.id, camera.legacy ? 'zoom' : 'camera', camera.id),
          group.id,
          {
            type: 'camera',
            kind: '镜头运动',
            title: camera.legacy ? '局部放大' : '运镜',
            target: {
              ...target,
              ...cameraTarget,
              ...(camera.legacy
                ? { annotationId: camera.id }
                : { cameraId: camera.id }),
            },
            meta: camera.targetMissing
              ? '目标已丢失'
              : camera.from.zoom + '× → ' + camera.to.zoom + '×',
            range: intersect(camera, scope),
            fullRange: rangeOf(camera),
          },
        )
      }
      for (const cut of cuts) {
        const transition = cut.transition
        add(key(group.id, 'cut', cut.id, String(cut.frame)), group.id, {
          type: 'camera',
          kind: '画面交界',
          title: transition.kind === 'cut' ? '硬切' : '叠化',
          target: { ...target, boundaryId: cut.id },
          range: { start: cut.time, end: cut.time },
          fullRange: {
            start: transition.startFrame / MOTION_FPS,
            end: transition.endFrame / MOTION_FPS,
          },
        })
      }
      return used.length
    }

    const sceneSound = Symbol()
    const soundOwners = new Map<string, string | typeof sceneSound>()
    for (const use of localSounds) {
      if (use.audio?.role !== 'soundEffect') continue
      const action = actionByClip.get(use.clipId)
      const eventTime = action?.marker?.time ?? use.start
      if (
        (action?.sceneId && action.sceneId !== scene.id) ||
        eventTime < scene.start ||
        eventTime >= scene.end
      )
        continue
      const cue = localCues.find(
        (c) => c.start <= eventTime && c.end > eventTime && intersect(use, c),
      )
      soundOwners.set(use.clipId, cue?.id ?? sceneSound)
    }

    for (const cue of localCues) {
      const r = intersect(cue, scene)!
      const n = two(cueNumbers.get(cue.id)!)
      const cueTarget = { ...target, subtitleId: cue.id }
      const group = add(key(sceneNode.id, 'cue', cue.id), sceneNode.id, {
        type: 'cue',
        cueNumber: cueNumbers.get(cue.id),
        kind: '字幕聚合片段 ' + n,
        title: cue.text,
        target: cueTarget,
        range: r,
      })
      add(key(group.id, 'caption'), group.id, {
        type: 'caption',
        kind: '字幕卡 ' + n,
        title: cue.text,
        target: cueTarget,
        range: rangeOf(cue),
        meta: '工程字幕 · 完整单句',
      })
      const shotCount = shotsIn(group, r)
      let atomCount = 0
      for (const use of localClips) {
        const intersection = intersect(use, r)
        if (!intersection) continue
        addAtom(
          group,
          key(group.id, 'atom', 'clip', use.clipId),
          { clipId: use.clipId, assetId: use.assetId },
          intersection,
          use,
        )
        atomCount++
      }
      for (const shot of localShots) {
        const intersection = intersect(shot, r)
        if (shot.kind !== 'motionScene' || !intersection) continue
        addAtom(
          group,
          key(group.id, 'atom', 'motion', shot.id, String(shot.segment)),
          { motionId: shot.id },
          intersection,
          shot,
        )
        atomCount++
      }
      group.meta =
        [
          atomCount && atomCount + ' 个原子片段',
          shotCount && shotCount + ' 个镜头',
        ]
          .filter(Boolean)
          .join(' · ') || undefined
      for (const use of localSounds) {
        const intersection = intersect(use, r)
        if (!intersection) continue
        const role = use.audio!.role
        if (role === 'narration' || role === 'dialogue')
          addSound(group, use, intersection, '本句' + soundRoles[role], '声音')
        else if (
          role === 'soundEffect' &&
          soundOwners.get(use.clipId) === cue.id
        )
          addSound(
            group,
            use,
            intersection,
            actionByClip.get(use.clipId)?.marker?.name ??
              files.get(use.assetId)!.displayName,
            '局部音效',
          )
      }
    }

    // Gaps are real picture intervals; do not count them as sentences.
    let uncaptioned: EditorialTreeNode | undefined
    for (const gap of uncovered(scene, localCues)) {
      const extras = localClips.filter((use) => intersect(use, gap))
      const motionShots = localShots.filter(
        (shot) => shot.kind === 'motionScene' && intersect(shot, gap),
      )
      const hasCamera = localCameras.some((camera) => intersect(camera, gap))
      const hasCut = localCuts.some(
        (cut) => cut.time >= gap.start && cut.time < gap.end,
      )
      if (!extras.length && !motionShots.length && !hasCamera && !hasCut)
        continue
      uncaptioned ??= add(key(sceneNode.id, 'uncaptioned'), sceneNode.id, {
        type: 'picture',
        kind: '画面分组',
        title: '无字幕画面',
        target,
      })
      const gapId = key(uncaptioned.id, String(uncaptioned.children.length + 1))
      const interval = add(gapId, uncaptioned.id, {
        type: 'picture',
        kind: '无字幕区间',
        title: '区间 ' + two(uncaptioned.children.length + 1),
        target,
        range: gap,
      })
      shotsIn(interval, gap)
      for (const use of extras) {
        addAtom(
          interval,
          key(gapId, 'clip', use.clipId),
          { clipId: use.clipId, assetId: use.assetId },
          intersect(use, gap)!,
          use,
        )
      }
      for (const shot of motionShots) {
        addAtom(
          interval,
          key(gapId, 'motion', shot.id, String(shot.segment)),
          { motionId: shot.id },
          intersect(shot, gap)!,
          shot,
        )
      }
    }

    if (scene.motionNodes.length) {
      const layer = add(key(sceneNode.id, 'motions'), sceneNode.id, {
        type: 'motion',
        kind: '动效嵌套层',
        title: '动效嵌套层',
        meta: scene.motionNodes.length + ' 个完整合成',
        target,
        range: rangeOf(scene),
      })
      for (const { scene: motion } of scene.motionNodes) {
        const full = {
          start: motion.startFrame / MOTION_FPS,
          end: (motion.startFrame + motion.durationFrames) / MOTION_FPS,
        }
        const compTarget = { ...target, motionId: motion.id }
        const comp = add(key(layer.id, motion.id), layer.id, {
          type: 'motion',
          kind: '场景合成',
          title: motion.name,
          meta:
            motion.objects.length +
            (motion.scene3d ? motion.scene3d.parts.length + 1 : 0) +
            ' 个可编辑对象',
          target: compTarget,
          range: intersect(full, scene),
          fullRange: full,
        })
        for (const object of motion.objects) {
          const life = motionObjectTimelineRange(motion, object)
          const fullRange = {
            start: life.start / MOTION_FPS,
            end: life.end / MOTION_FPS,
          }
          const objectTarget = { ...compTarget, objectId: object.id }
          const objectNode = add(key(comp.id, object.id), comp.id, {
            type: 'motion',
            kind: '动效部件',
            title: object.name,
            meta: '独立可编辑对象',
            target: objectTarget,
            range: intersect(fullRange, scene),
            fullRange,
          })
          for (const part of motionVisualParts(object, motion)) {
            add(key(objectNode.id, part.id), objectNode.id, {
              type: 'motion',
              kind: '可编辑部件',
              title: part.name,
              target: { ...objectTarget, partId: part.id },
              range: objectNode.range,
              fullRange,
            })
          }
        }
        if (motion.scene3d) {
          const children = groupBy(motion.scene3d.parts, (p) => p.parentId)
          const addr = (id: string) => key(comp.id, 'scene3d', 'parts', id)
          function addParts(parentId: string, parentPart?: string) {
            for (const part of children.get(parentPart) ?? []) {
              const node = add(addr(part.id), parentId, {
                type: 'motion',
                kind: part.parentId ? '可编辑部件' : '动效部件',
                title: part.name,
                meta: part.geometry ? '独立可编辑对象' : undefined,
                target: {
                  ...compTarget,
                  scene3dElement: { kind: 'part', id: part.id },
                },
                range: comp.range,
                fullRange: full,
              })
              addParts(node.id, part.id)
            }
          }
          addParts(comp.id)
          add(key(comp.id, 'scene3d', 'camera', 'track'), comp.id, {
            type: 'motion',
            kind: '动效部件',
            title: '场景相机',
            meta:
              motion.scene3d.camera.kind === 'perspective'
                ? '透视相机'
                : '正交相机',
            target: { ...compTarget, scene3dElement: { kind: 'camera' } },
            range: comp.range,
            fullRange: full,
          })
        }
      }
    }
    for (const use of localSounds) {
      const role = use.audio!.role
      if (role === 'narration') continue
      if (role === 'soundEffect' && soundOwners.get(use.clipId) !== sceneSound)
        continue
      const label =
        role === 'unmarked' ? '用途未标记的声音' : '本场' + soundRoles[role]
      addSound(sceneNode, use, intersect(use, scene)!, label, '声音')
    }
  }

  let ordinal = 0
  for (const [index, chapter] of chapters.entries()) {
    const target = { chapterId: chapter.id }
    const act = add(key(root.id, 'act', chapter.id), root.id, {
      type: 'act',
      kind: actLabel(index + 1),
      title: chapter.title,
      meta: chapter.scenes.length + ' 个场景',
      target,
      range: rangeOf(chapter),
    })
    const notes = [chapter.summary, chapter.plan].filter(Boolean).join('\n')
    if (notes)
      add(key(act.id, 'direction'), act.id, {
        type: 'direction',
        kind: '剪辑思路',
        title: '本幕剪辑思路',
        meta: notes,
        sections: [{ title: '本幕剪辑思路', summary: notes, items: [] }],
        target,
      })
    for (const scene of chapter.scenes) addScene(scene, act, ++ordinal)
  }

  // Explicit storyboards may cover only part of the edit. Keep actual orphan content reachable.
  const remainder = uncovered(
    { start: 0, end: structure.totalDuration },
    allScenes,
  )
  const mediaRanges = [
    ...clips,
    ...cues,
    ...shots,
    ...(project.motionScenes ?? [])
      .filter((m) => m.anchor?.status !== 'lost')
      .map((m) => ({
        start: m.startFrame / MOTION_FPS,
        end: (m.startFrame + m.durationFrames) / MOTION_FPS,
      })),
  ]
  const extra = remainder.flatMap((gap) =>
    mergeRanges(mediaRanges.map((r) => intersect(r, gap)).filter((r) => !!r)),
  )
  if (extra.length) {
    const act = add(key(root.id, 'unassigned'), root.id, {
      type: 'act',
      kind: '时间线',
      title: '未归入场景的内容',
      meta: extra.length + ' 个区间',
      range: { start: extra[0]!.start, end: extra.at(-1)!.end },
    })
    for (const r of extra) {
      const scene: Scene = {
        ...r,
        id: 'interval-' + r.start,
        chapterId: '',
        title: '时间线片段',
        motionNodes: [...motions.values()]
          .filter((m) => m.anchor?.status !== 'lost')
          .flatMap((m) => {
            const full = {
              start: m.startFrame / MOTION_FPS,
              end: (m.startFrame + m.durationFrames) / MOTION_FPS,
            }
            return intersect(full, r)
              ? [
                  {
                    ...full,
                    id: m.id,
                    name: m.name,
                    startFrame: m.startFrame,
                    durationFrames: m.durationFrames,
                    scene: m,
                  },
                ]
              : []
          }),
      }
      addScene(scene, act, ++ordinal, true)
    }
  }
  return result
}

function mergeRanges(ranges: readonly Range[]): Range[] {
  const merged: Range[] = []
  for (const r of [...ranges].sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1)
    if (last && r.start <= last.end + EPS) last.end = Math.max(last.end, r.end)
    else if (r.end > r.start) merged.push(rangeOf(r))
  }
  return merged
}
function uncovered(r: Range, taken: readonly Range[]) {
  const gaps: Range[] = []
  let t = r.start
  for (const occupied of mergeRanges(taken)) {
    if (occupied.end <= t || occupied.start >= r.end) continue
    if (occupied.start > t + EPS) gaps.push({ start: t, end: occupied.start })
    t = Math.max(t, occupied.end)
  }
  if (t < r.end - EPS) gaps.push({ start: t, end: r.end })
  return gaps
}
