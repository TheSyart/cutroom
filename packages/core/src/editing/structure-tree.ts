import { shotReviewHints } from './shot-review'
import { type ShotDirection } from './shot-direction'
import { EmperorError } from '../errors'
import { visiblePictureSpans } from './picture-spans'
import { MOTION_FPS } from './motion-constants'
import { normalizeMotionMode } from './motion-pip'
import { clipTimelineDuration, timelineLayout } from './timeline-layout'
import type {
  CameraClip,
  MotionScene,
  ProjectSceneAnchor,
  ProjectStructure,
  ProjectStructureChapter,
  ProjectStructureOp,
  ProjectStructureOutline,
  ProjectStructureScene,
  SubtitleCue,
  VideoAsset,
  VideoClip,
  VideoProject,
} from './types'

const EPSILON = 1e-6

export interface FilmStructureCoverSummary {
  setId: string
  variantId: string
  aspectRatio: string
  assetId: string
  title?: string
  primary?: boolean
}

export interface FilmStructureSceneDiff {
  sceneId: string
  kind: 'added' | 'updated'
  previousStart: number | null
  previousEnd: number | null
  previousDuration: number | null
  durationDelta: number
  trimmedDelta: number
  titleChanged: boolean
  rationaleChanged: boolean
  summary: string
}

export interface FilmStructureRemovedScene {
  id: string
  code: string
  title: string
  previousStart: number
  previousEnd: number
  previousDuration: number
}

export interface FilmStructureTreeDiff {
  previousRevision: number
  currentRevision: number
  hasChanges: boolean
  totalDurationDelta: number
  addedCount: number
  updatedCount: number
  removedCount: number
  summary: string
  scenes: Record<string, FilmStructureSceneDiff>
  removedScenes: FilmStructureRemovedScene[]
}

export interface ResolvedStructureBranchItem {
  id: string
  time: number
  end: number
  title: string
  detail?: string
}

export interface ResolvedStructureBranch {
  id: string
  kind: 'motion' | 'captions' | 'camera' | 'edit'
  label: string
  count: number
  summary: string
  items: ResolvedStructureBranchItem[]
}

export interface ResolvedStructureMotionNode {
  id: string
  name: string
  start: number
  end: number
  startFrame: number
  durationFrames: number
  scene: MotionScene
}

export interface ResolvedStructureScene {
  id: string
  chapterId: string
  code: string
  title: string
  anchor: ProjectSceneAnchor
  summary?: string
  plan?: string
  planStatus: 'thinking' | 'planned' | 'executed'
  rationale?: string
  rationaleRevision?: number
  shot?: ShotDirection
  rationaleStale: boolean
  thumbnailTime: number
  thumbnailAssetId: string | null
  start: number
  end: number
  duration: number
  trimmedSeconds: number
  status: 'active' | 'empty'
  clipIds: string[]
  motionNodes: ResolvedStructureMotionNode[]
  branches: ResolvedStructureBranch[]
}

export interface ResolvedStructureChapter {
  id: string
  code: string
  title: string
  summary?: string
  plan?: string
  start: number
  end: number
  duration: number
  thumbnailAssetId: string | null
  sourceRange: { assetId: string; sourceIn: number; sourceOut: number } | null
  scenes: ResolvedStructureScene[]
}

export interface ResolvedFilmStructureTree {
  projectId: string
  name: string
  revision: number
  inferred: boolean
  thesis: string
  outline?: ProjectStructureOutline
  totalDuration: number
  sources: Array<{
    id: string
    displayName: string
    kind: VideoAsset['kind']
    duration: number | null
  }>
  covers: FilmStructureCoverSummary[]
  chapters: ResolvedStructureChapter[]
  reviewHints?: ReturnType<typeof shotReviewHints>
}

function invalidStructure(message: string): never {
  throw new EmperorError(message, 'invalid_edit')
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000
}

function mergeIntervals(
  intervals: Array<{ start: number; end: number }>,
): Array<{ start: number; end: number }> {
  if (intervals.length <= 1) return intervals
  const sorted = [...intervals].sort((a, b) => a.start - b.start)
  const merged: Array<{ start: number; end: number }> = [sorted[0]!]
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i]!
    const prev = merged[merged.length - 1]!
    if (cur.start <= prev.end + EPSILON) {
      prev.end = Math.max(prev.end, cur.end)
    } else {
      merged.push({ ...cur })
    }
  }
  return merged
}

function validateStructureAnchors(
  project: VideoProject,
  structure: ProjectStructure,
): void {
  const assetIds = new Set(project.assets.map((asset) => asset.id))
  const chapterIds = new Set<string>()
  const sceneIds = new Set<string>()
  for (const chapter of structure.chapters) {
    if (chapterIds.has(chapter.id))
      invalidStructure(`章节 ID 重复：${chapter.id}`)
    chapterIds.add(chapter.id)
    for (const scene of chapter.scenes) {
      if (sceneIds.has(scene.id)) invalidStructure(`场景 ID 重复：${scene.id}`)
      sceneIds.add(scene.id)
      if (scene.anchor.kind === 'source_range') {
        if (!assetIds.has(scene.anchor.assetId)) {
          invalidStructure(
            `场景 ${scene.code} 锚定的素材不存在：${scene.anchor.assetId}`,
          )
        }
        if (scene.anchor.sourceOut <= scene.anchor.sourceIn) {
          invalidStructure(`场景 ${scene.code} 的源素材区间无效。`)
        }
      }
    }
  }
}

function stampRationaleRevision(
  incoming: ProjectStructureScene,
  previous: ProjectStructureScene | undefined,
  nextRevision: number,
  explicitRefresh = false,
): ProjectStructureScene {
  if (!incoming.rationale) {
    const copy = { ...incoming }
    delete copy.rationaleRevision
    return copy
  }
  if (
    !explicitRefresh &&
    previous &&
    previous.rationale === incoming.rationale &&
    previous.rationaleRevision !== undefined
  ) {
    return { ...incoming, rationaleRevision: previous.rationaleRevision }
  }
  return {
    ...incoming,
    rationaleRevision: incoming.rationaleRevision ?? nextRevision,
  }
}

/** Apply atomic structure tree ops onto a cloned VideoProject (inside applyVideoProjectCommand). */
export function applyStructureOps(
  project: VideoProject,
  ops: readonly ProjectStructureOp[],
): VideoProject {
  const nextRevision = project.revision + 1
  let structure: ProjectStructure | undefined = project.structure
    ? structuredClone(project.structure)
    : undefined

  const ensureStructure = (): ProjectStructure => {
    if (!structure) structure = { chapters: [] }
    return structure
  }

  for (const op of ops) {
    switch (op.op) {
      case 'set_thesis': {
        const s = ensureStructure()
        if (op.thesis && op.thesis.trim()) s.thesis = op.thesis.trim()
        else delete s.thesis
        break
      }
      case 'set_outline': {
        const s = ensureStructure()
        if (op.outline) s.outline = structuredClone(op.outline)
        else delete s.outline
        break
      }
      case 'set_structure': {
        if (!op.structure) {
          structure = undefined
        } else {
          const prevScenes = new Map<string, ProjectStructureScene>()
          for (const ch of structure?.chapters ?? []) {
            for (const sc of ch.scenes) prevScenes.set(sc.id, sc)
          }
          structure = {
            ...(op.structure.thesis ? { thesis: op.structure.thesis } : {}),
            ...(op.structure.outline
              ? { outline: structuredClone(op.structure.outline) }
              : {}),
            chapters: op.structure.chapters.map((ch) => ({
              ...ch,
              scenes: ch.scenes.map((sc) =>
                stampRationaleRevision(sc, prevScenes.get(sc.id), nextRevision),
              ),
            })),
          }
        }
        break
      }
      case 'upsert_chapter': {
        const s = ensureStructure()
        const existingIndex = s.chapters.findIndex(
          (ch) => ch.id === op.chapter.id,
        )
        const existing =
          existingIndex >= 0 ? s.chapters[existingIndex]! : undefined
        const prevScenes = new Map(
          (existing?.scenes ?? []).map((sc) => [sc.id, sc]),
        )
        const nextChapter: ProjectStructureChapter = {
          id: op.chapter.id,
          code: op.chapter.code,
          title: op.chapter.title,
          ...(op.chapter.summary !== undefined
            ? { summary: op.chapter.summary }
            : existing?.summary !== undefined
              ? { summary: existing.summary }
              : {}),
          ...(op.chapter.plan !== undefined
            ? { plan: op.chapter.plan }
            : existing?.plan !== undefined
              ? { plan: existing.plan }
              : {}),
          scenes: op.chapter.scenes
            ? op.chapter.scenes.map((sc) =>
                stampRationaleRevision(sc, prevScenes.get(sc.id), nextRevision),
              )
            : existing
              ? existing.scenes
              : [],
        }
        if (existingIndex >= 0) {
          s.chapters.splice(existingIndex, 1)
          const targetIndex =
            op.index !== undefined
              ? Math.min(op.index, s.chapters.length)
              : existingIndex
          s.chapters.splice(targetIndex, 0, nextChapter)
        } else {
          const targetIndex =
            op.index !== undefined
              ? Math.min(op.index, s.chapters.length)
              : s.chapters.length
          s.chapters.splice(targetIndex, 0, nextChapter)
        }
        break
      }
      case 'remove_chapter': {
        if (!structure) break
        const idx = structure.chapters.findIndex((ch) => ch.id === op.chapterId)
        if (idx >= 0) structure.chapters.splice(idx, 1)
        break
      }
      case 'upsert_scene': {
        const s = ensureStructure()
        const chapter = s.chapters.find((ch) => ch.id === op.chapterId)
        if (!chapter) invalidStructure(`找不到目标章节：${op.chapterId}`)
        let prevScene: ProjectStructureScene | undefined
        for (const ch of s.chapters) {
          const foundIdx = ch.scenes.findIndex((sc) => sc.id === op.scene.id)
          if (foundIdx >= 0) {
            prevScene = ch.scenes[foundIdx]
            ch.scenes.splice(foundIdx, 1)
          }
        }
        const stamped = stampRationaleRevision(
          op.scene,
          prevScene,
          nextRevision,
          true,
        )
        const insertAt =
          op.index !== undefined
            ? Math.min(op.index, chapter.scenes.length)
            : chapter.scenes.length
        chapter.scenes.splice(insertAt, 0, stamped)
        break
      }
      case 'remove_scene': {
        if (!structure) break
        for (const ch of structure.chapters) {
          const idx = ch.scenes.findIndex((sc) => sc.id === op.sceneId)
          if (idx >= 0) ch.scenes.splice(idx, 1)
        }
        break
      }
    }
  }

  if (structure) {
    validateStructureAnchors(project, structure)
    project.structure = structure
  } else {
    delete project.structure
  }
  return project
}

function resolveAnchorTiming(
  anchor: ProjectSceneAnchor,
  clips: readonly VideoClip[],
): {
  start: number
  end: number
  duration: number
  trimmedSeconds: number
  status: 'active' | 'empty'
  clipIds: string[]
  primaryAssetId: string | null
  fallbackThumbnailTime: number
} {
  if (anchor.kind === 'timeline_range') {
    const { start, end } = anchor
    const visible = clips.filter((clip) =>
      overlaps(
        start,
        end,
        clip.timelineStart,
        clip.timelineStart + clipTimelineDuration(clip),
      ),
    )
    const first = visible[0]
    return {
      start,
      end,
      duration: end - start,
      trimmedSeconds: 0,
      status: 'active',
      clipIds: visible.map((clip) => clip.id),
      primaryAssetId: first?.assetId ?? null,
      fallbackThumbnailTime: first
        ? round3(
            first.sourceIn +
              Math.max(0, start - first.timelineStart) * first.speed,
          )
        : start,
    }
  }
  if (anchor.kind === 'source_range') {
    const sourceDuration = Math.max(0, anchor.sourceOut - anchor.sourceIn)
    const timelineSpans: Array<{ start: number; end: number }> = []
    const keptSourceIntervals: Array<{ start: number; end: number }> = []
    const matchedClipIds: string[] = []
    let firstSourceIn: number | null = null

    for (const clip of clips) {
      if (clip.assetId !== anchor.assetId) continue
      const ovIn = Math.max(clip.sourceIn, anchor.sourceIn)
      const ovOut = Math.min(clip.sourceOut, anchor.sourceOut)
      if (ovOut - ovIn <= EPSILON) continue
      const tStart = clip.timelineStart + (ovIn - clip.sourceIn) / clip.speed
      const tEnd = clip.timelineStart + (ovOut - clip.sourceIn) / clip.speed
      timelineSpans.push({ start: tStart, end: tEnd })
      keptSourceIntervals.push({ start: ovIn, end: ovOut })
      matchedClipIds.push(clip.id)
      if (firstSourceIn === null || ovIn < firstSourceIn) firstSourceIn = ovIn
    }

    if (timelineSpans.length === 0) {
      return {
        start: 0,
        end: 0,
        duration: 0,
        trimmedSeconds: round3(sourceDuration),
        status: 'empty',
        clipIds: [],
        primaryAssetId: anchor.assetId,
        fallbackThumbnailTime: anchor.sourceIn,
      }
    }

    const start = Math.min(...timelineSpans.map((s) => s.start))
    const end = Math.max(...timelineSpans.map((s) => s.end))
    const mergedSource = mergeIntervals(keptSourceIntervals)
    const keptSource = mergedSource.reduce(
      (sum, interval) => sum + (interval.end - interval.start),
      0,
    )
    const trimmedSeconds = Math.max(0, sourceDuration - keptSource)

    return {
      start,
      end,
      duration: round3(Math.max(0, end - start)),
      trimmedSeconds: round3(trimmedSeconds),
      status: 'active',
      clipIds: matchedClipIds,
      primaryAssetId: anchor.assetId,
      fallbackThumbnailTime: round3(firstSourceIn ?? anchor.sourceIn),
    }
  }

  // anchor.kind === 'clips'
  const idSet = new Set(anchor.clipIds)
  const matched = clips.filter((clip) => idSet.has(clip.id))
  if (matched.length === 0) {
    return {
      start: 0,
      end: 0,
      duration: 0,
      trimmedSeconds: 0,
      status: 'empty',
      clipIds: [],
      primaryAssetId: null,
      fallbackThumbnailTime: 0,
    }
  }
  const start = Math.min(...matched.map((c) => c.timelineStart))
  const end = Math.max(
    ...matched.map((c) => c.timelineStart + clipTimelineDuration(c)),
  )
  const first = matched.reduce((best, cur) =>
    cur.timelineStart < best.timelineStart ? cur : best,
  )
  return {
    start,
    end,
    duration: round3(Math.max(0, end - start)),
    trimmedSeconds: 0,
    status: 'active',
    clipIds: matched.map((c) => c.id),
    primaryAssetId: first.assetId,
    fallbackThumbnailTime: round3(first.sourceIn),
  }
}

function overlaps(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return Math.min(aEnd, bEnd) - Math.max(aStart, bStart) > EPSILON
}

function buildSceneBranches(
  sceneId: string,
  start: number,
  end: number,
  trimmedSeconds: number,
  project: VideoProject,
  assetsById: ReadonlyMap<string, VideoAsset>,
): ResolvedStructureBranch[] {
  const branches: ResolvedStructureBranch[] = []
  const hasRange = end - start > EPSILON
  const interval = (itemStart: number, itemEnd: number) => ({
    time: round3(Math.max(itemStart, start)),
    end: round3(Math.min(itemEnd, end)),
  })

  const motions: MotionScene[] = hasRange
    ? (project.motionScenes ?? []).filter((ms) => {
        const msStart = ms.startFrame / MOTION_FPS
        const msEnd = (ms.startFrame + ms.durationFrames) / MOTION_FPS
        return (
          ms.anchor?.status !== 'lost' && overlaps(start, end, msStart, msEnd)
        )
      })
    : []
  if (motions.length > 0) {
    branches.push({
      id: `${sceneId}:motion`,
      kind: 'motion',
      label: '动效',
      count: motions.length,
      summary: motions
        .map((m) => m.name || m.id)
        .slice(0, 2)
        .join(' · '),
      items: motions.map((m) => ({
        id: m.id,
        ...interval(
          m.startFrame / MOTION_FPS,
          (m.startFrame + m.durationFrames) / MOTION_FPS,
        ),
        title: m.name || '动效场景',
        detail: `${m.objects.length} 个图形元素`,
      })),
    })
  }

  const subtitles: SubtitleCue[] = hasRange
    ? project.subtitles.filter((sub) =>
        overlaps(start, end, sub.start, sub.end),
      )
    : []
  if (subtitles.length > 0) {
    branches.push({
      id: `${sceneId}:captions`,
      kind: 'captions',
      label: '字幕',
      count: subtitles.length,
      summary: subtitles[0]!.text.slice(0, 32),
      items: subtitles.map((sub) => ({
        id: sub.id,
        ...interval(sub.start, sub.end),
        title: sub.text,
      })),
    })
  }

  const cameras: CameraClip[] = hasRange
    ? (project.cameraClips ?? []).filter((cam) =>
        overlaps(start, end, cam.start, cam.end),
      )
    : []
  if (cameras.length > 0) {
    branches.push({
      id: `${sceneId}:camera`,
      kind: 'camera',
      label: '镜头',
      count: cameras.length,
      summary: `${cameras.length} 段景别与运镜`,
      items: cameras.map((cam) => ({
        id: cam.id,
        ...interval(cam.start, cam.end),
        title: `镜头运动（${round3(cam.end - cam.start)}s）`,
      })),
    })
  }

  const sceneClips = hasRange
    ? project.clips
        .filter((clip) =>
          overlaps(
            start,
            end,
            clip.timelineStart,
            clip.timelineStart + clipTimelineDuration(clip),
          ),
        )
        .sort((a, b) => a.timelineStart - b.timelineStart)
    : []
  if (sceneClips.length > 0 || trimmedSeconds > 0.05) {
    const trimLabel =
      trimmedSeconds > 0.05
        ? `已精剪 -${round3(trimmedSeconds)}s`
        : `${sceneClips.length} 段原声与画面`
    branches.push({
      id: `${sceneId}:edit`,
      kind: 'edit',
      label: '剪辑与原声',
      count: sceneClips.length,
      summary: trimLabel,
      items: sceneClips.map((clip) => {
        const asset = assetsById.get(clip.assetId)
        const dur = clipTimelineDuration(clip)
        return {
          id: clip.id,
          ...interval(clip.timelineStart, clip.timelineStart + dur),
          title: asset?.displayName ?? clip.assetId,
          detail: `原片 ${round3(clip.sourceIn)}s → ${round3(clip.sourceOut)}s${clip.speed !== 1 ? ` · ${clip.speed}×` : ''}`,
        }
      }),
    })
  }

  return branches
}

function inferFootageGroups(project: VideoProject): VideoClip[][] {
  const mainTrack =
    project.tracks.find((t) => t.index === 0) ?? project.tracks[0]
  if (!mainTrack) return []

  const mainClips = project.clips
    .filter((c) => c.trackId === mainTrack.id)
    .sort((a, b) => a.timelineStart - b.timelineStart)
  const targetClips =
    mainClips.length > 0
      ? mainClips
      : [...project.clips].sort((a, b) => a.timelineStart - b.timelineStart)

  const groups: VideoClip[][] = []
  let currentGroup: VideoClip[] = []
  let groupDuration = 0

  for (const clip of targetClips) {
    const dur = clipTimelineDuration(clip)
    const prev = currentGroup[currentGroup.length - 1]
    const prevEnd = prev ? prev.timelineStart + clipTimelineDuration(prev) : 0
    const gap = prev ? clip.timelineStart - prevEnd : 0
    const shouldSplit =
      currentGroup.length > 0 &&
      (gap > 0.6 ||
        (prev && prev.assetId !== clip.assetId) ||
        groupDuration >= 24)
    if (shouldSplit) {
      groups.push(currentGroup)
      currentGroup = [clip]
      groupDuration = dur
    } else {
      currentGroup.push(clip)
      groupDuration += dur
    }
  }
  if (currentGroup.length > 0) groups.push(currentGroup)

  return groups
}

interface PictureSpan {
  id: string
  title: string
  start: number
  end: number
}

/** A stage replaces the picture over its native frames. An overlay never starts a new shot.
 * The last stage in paint order wins, just as it does in the compositor.
 */
function inferCompositionScenes(
  layers: PictureSpan[],
): ProjectStructureScene[] {
  const spans = visiblePictureSpans(layers)
  const seen = new Set<string>()
  const ids = new Set(layers.map((layer) => layer.id))
  return spans.map(({ id, title, start, end }) => {
    let segmentId = id
    if (seen.has(id)) {
      let index = 2
      while (ids.has(`${id}:part-${index}`)) index++
      segmentId = `${id}:part-${index}`
      ids.add(segmentId)
    }
    seen.add(id)
    return {
      id: segmentId,
      title,
      code: '',
      anchor: { kind: 'timeline_range', start, end },
    }
  })
}

function inferDefaultStructure(project: VideoProject): ProjectStructure {
  const motion = (project.motionScenes ?? []).filter(
    (scene) => scene.anchor?.status !== 'lost',
  )
  const assetsById = new Map(project.assets.map((asset) => [asset.id, asset]))
  const groups = inferFootageGroups(
    motion.length
      ? {
          ...project,
          clips: project.clips.filter(
            (clip) => assetsById.get(clip.assetId)?.kind !== 'audio',
          ),
        }
      : project,
  )
  const scenes: ProjectStructureScene[] = groups.map((group, idx) => {
    const first = group[0]!
    const sourceIn = Math.min(...group.map((c) => c.sourceIn))
    const sourceOut = Math.max(...group.map((c) => c.sourceOut))
    const groupIds = new Set(group.map((c) => c.id))
    // A repeated take can map the same source range to several timeline occurrences.
    const uniqueSource = !project.clips.some(
      (c) =>
        !groupIds.has(c.id) &&
        c.assetId === first.assetId &&
        overlaps(sourceIn, sourceOut, c.sourceIn, c.sourceOut),
    )
    const anchor: ProjectSceneAnchor = uniqueSource
      ? {
          kind: 'source_range',
          assetId: first.assetId,
          sourceIn,
          sourceOut,
        }
      : {
          kind: 'clips',
          clipIds: group.map((c) => c.id),
        }
    const assetName = assetsById.get(first.assetId)?.displayName ?? '片段'
    const letter = String.fromCharCode(65 + (idx % 26))
    return {
      id: `footage:${first.id}`,
      code: `01${letter}`,
      title: groups.length === 1 ? assetName : `${assetName} · 片段 ${idx + 1}`,
      anchor,
    }
  })

  const stages: PictureSpan[] = []
  const overlays: PictureSpan[] = []
  for (const scene of motion) {
    const layer =
      normalizeMotionMode(scene.mode) === 'overlay' ? overlays : stages
    layer.push({
      id: scene.id,
      title: scene.name,
      start: scene.startFrame / MOTION_FPS,
      end: (scene.startFrame + scene.durationFrames) / MOTION_FPS,
    })
  }
  // Without underlying footage, contiguous overlays form one picture. They are
  // always below footage/stages for inference, regardless of their paint order.
  const overlayGroups: PictureSpan[] = []
  for (const overlay of overlays.sort((a, b) => a.start - b.start)) {
    const previous = overlayGroups.at(-1)
    if (previous && overlay.start <= previous.end + EPSILON)
      previous.end = Math.max(previous.end, overlay.end)
    else overlayGroups.push({ ...overlay })
  }
  const footage = groups.map((group, index) => ({
    id: `footage:${group[0]!.id}`,
    title: scenes[index]!.title,
    start: group[0]!.timelineStart,
    end: Math.max(
      ...group.map((clip) => clip.timelineStart + clipTimelineDuration(clip)),
    ),
  }))
  const footprint = mergeIntervals(
    footage.map(({ start, end }) => ({ start, end })),
  )
  const onlyFootage =
    !stages.length &&
    overlayGroups.every((overlay) =>
      footprint.some(
        (shot) =>
          shot.start <= overlay.start + EPSILON &&
          shot.end >= overlay.end - EPSILON,
      ),
    )
  if (!onlyFootage) {
    const pictureScenes = inferCompositionScenes([
      ...overlayGroups,
      ...footage,
      ...stages,
    ])
    return {
      chapters: [
        {
          id: 'inferred-picture-chapter',
          code: '01',
          title: '画面场景',
          scenes: pictureScenes.map((scene, i) => ({
            ...scene,
            code: String(i + 1).padStart(2, '0'),
          })),
        },
      ],
    }
  }

  // Group into chapters of at most 3 scenes for clean 4-column readability
  const chapters: ProjectStructureChapter[] = []
  for (let i = 0; i < scenes.length; i += 3) {
    const chIdx = chapters.length + 1
    const chCode = String(chIdx).padStart(2, '0')
    const chunk = scenes.slice(i, i + 3).map((sc, localIdx) => ({
      ...sc,
      code: `${chCode}${String.fromCharCode(65 + localIdx)}`,
    }))
    chapters.push({
      id: `inferred-chapter:${chunk[0]!.id}`,
      code: chCode,
      title:
        chapters.length === 0 && scenes.length <= 3
          ? '自动识别段落'
          : `段落 ${chCode}`,
      scenes: chunk,
    })
  }

  return { chapters }
}

export interface StructureTiming {
  scenes: Array<{ id: string; chapterId: string; start: number; end: number }>
  duration: number
}

/** Resolve the complete live Film Structure Tree from the current VideoProject & optional cover summaries. */
export function resolveFilmStructureTree(
  project: VideoProject,
  covers: readonly FilmStructureCoverSummary[] = [],
  timing?: StructureTiming,
): ResolvedFilmStructureTree {
  const layout = timelineLayout(project)
  const assetsById = new Map(project.assets.map((a) => [a.id, a]))
  const inferred = !project.structure?.chapters.length
  const rawStructure = inferred
    ? { ...project.structure, ...inferDefaultStructure(project) }
    : project.structure!

  if (timing) timing.duration = layout.totalDuration
  const factScenes = timing?.scenes
  const chapters: ResolvedStructureChapter[] = rawStructure.chapters.map(
    (chapter) => {
      const scenes: ResolvedStructureScene[] = chapter.scenes.map((scene) => {
        const timing = resolveAnchorTiming(scene.anchor, project.clips)
        factScenes?.push({
          id: scene.id,
          chapterId: chapter.id,
          start: timing.start,
          end: timing.end,
        })
        const branches = buildSceneBranches(
          scene.id,
          timing.start,
          timing.end,
          timing.trimmedSeconds,
          project,
          assetsById,
        )
        const rationaleStale = Boolean(
          scene.rationale &&
          scene.rationaleRevision !== undefined &&
          project.revision > scene.rationaleRevision,
        )
        const motionNodes: ResolvedStructureMotionNode[] = (
          project.motionScenes ?? []
        )
          .filter((ms) => {
            const mStart = ms.startFrame / MOTION_FPS
            const mEnd = mStart + ms.durationFrames / MOTION_FPS
            return (
              ms.anchor?.status !== 'lost' &&
              overlaps(timing.start, timing.end, mStart, mEnd)
            )
          })
          .sort((a, b) => a.startFrame - b.startFrame)
          .map((ms) => ({
            id: ms.id,
            name: ms.name || '动效画面',
            start: round3(ms.startFrame / MOTION_FPS),
            end: round3((ms.startFrame + ms.durationFrames) / MOTION_FPS),
            startFrame: ms.startFrame,
            durationFrames: ms.durationFrames,
            scene: ms,
          }))
        const planStatus: 'thinking' | 'planned' | 'executed' =
          scene.planStatus ??
          (timing.status === 'active' ? 'executed' : 'planned')
        return {
          id: scene.id,
          chapterId: chapter.id,
          code: scene.code,
          title: scene.title,
          anchor: scene.anchor,
          ...(scene.summary ? { summary: scene.summary } : {}),
          ...(scene.plan ? { plan: scene.plan } : {}),
          planStatus,
          ...(scene.rationale ? { rationale: scene.rationale } : {}),
          ...(scene.shot ? { shot: scene.shot } : {}),
          ...(scene.rationaleRevision !== undefined
            ? { rationaleRevision: scene.rationaleRevision }
            : {}),
          rationaleStale,
          thumbnailTime: scene.thumbnailTime ?? timing.fallbackThumbnailTime,
          thumbnailAssetId: timing.primaryAssetId,
          start: round3(timing.start),
          end: round3(timing.end),
          duration: round3(timing.duration),
          trimmedSeconds: timing.trimmedSeconds,
          status: timing.status,
          clipIds: timing.clipIds,
          motionNodes,
          branches,
        }
      })

      const activeScenes = scenes.filter((s) => s.status === 'active')
      const chStart =
        activeScenes.length > 0
          ? Math.min(...activeScenes.map((s) => s.start))
          : 0
      const chEnd =
        activeScenes.length > 0
          ? Math.max(...activeScenes.map((s) => s.end))
          : 0
      const firstSceneWithAnchor = activeScenes[0] ?? scenes[0]
      const chThumbnailAssetId = firstSceneWithAnchor?.thumbnailAssetId ?? null
      let chSourceRange: {
        assetId: string
        sourceIn: number
        sourceOut: number
      } | null = null
      const firstAnchor = firstSceneWithAnchor?.anchor
      if (firstAnchor?.kind === 'source_range') {
        const sameAssetScenes = activeScenes.filter(
          (s) =>
            s.anchor.kind === 'source_range' &&
            s.anchor.assetId === firstAnchor.assetId,
        )
        const sourceIns = sameAssetScenes
          .filter((s) => s.anchor.kind === 'source_range')
          .map((s) => (s.anchor as { sourceIn: number }).sourceIn)
        const sourceOuts = sameAssetScenes
          .filter((s) => s.anchor.kind === 'source_range')
          .map((s) => (s.anchor as { sourceOut: number }).sourceOut)
        if (sourceIns.length > 0 && sourceOuts.length > 0) {
          chSourceRange = {
            assetId: firstAnchor.assetId,
            sourceIn: Math.min(...sourceIns),
            sourceOut: Math.max(...sourceOuts),
          }
        }
      } else if (
        firstAnchor?.kind === 'clips' &&
        firstSceneWithAnchor?.clipIds.length
      ) {
        const clip = project.clips.find((c) =>
          firstSceneWithAnchor.clipIds.includes(c.id),
        )
        if (clip) {
          chSourceRange = {
            assetId: clip.assetId,
            sourceIn: clip.sourceIn,
            sourceOut: clip.sourceOut,
          }
        }
      }

      return {
        id: chapter.id,
        code: chapter.code,
        title: chapter.title,
        ...(chapter.summary ? { summary: chapter.summary } : {}),
        ...(chapter.plan ? { plan: chapter.plan } : {}),
        start: round3(chStart),
        end: round3(chEnd),
        duration: round3(Math.max(0, chEnd - chStart)),
        thumbnailAssetId: chThumbnailAssetId,
        sourceRange: chSourceRange,
        scenes,
      }
    },
  )

  const reviewHints = shotReviewHints(
    chapters.flatMap((ch) => ch.scenes),
    project.cameraClips ?? [],
  )
  // Extract inline covers from project generated cover assets if caller did not pass cover summaries
  const resolvedCovers: FilmStructureCoverSummary[] =
    covers.length > 0
      ? [...covers]
      : project.assets
          .filter((a) => a.generation?.cover)
          .map((a, idx) => ({
            setId: a.generation!.cover!.setId,
            variantId: a.generation!.cover!.variantId,
            aspectRatio: a.generation!.aspectRatio,
            assetId: a.id,
            title: a.displayName,
            primary: idx === 0,
          }))

  return {
    projectId: project.projectId,
    name: project.name,
    revision: project.revision,
    inferred,
    thesis:
      rawStructure.thesis ??
      (chapters.length > 0
        ? '已按时间线自动生成初始结构树，可随时让 Cutroom Agent 整理章节与精剪。'
        : '告诉 Cutroom Agent 你想做什么视频，可从第一幕开始创作，也可以导入已有素材。'),
    ...(rawStructure.outline ? { outline: rawStructure.outline } : {}),
    totalDuration: round3(layout.totalDuration),
    sources: project.assets
      .filter((a) => !a.generation?.cover)
      .map((a) => ({
        id: a.id,
        displayName: a.displayName,
        kind: a.kind,
        duration: a.duration,
      })),
    covers: resolvedCovers,
    ...(reviewHints.length ? { reviewHints } : {}),
    chapters,
  }
}

export function findResolvedScene(
  tree: ResolvedFilmStructureTree,
  sceneId: string,
): ResolvedStructureScene | null {
  for (const ch of tree.chapters) {
    const found = ch.scenes.find((sc) => sc.id === sceneId)
    if (found) return found
  }
  // Old chats and timeline references can still carry the previous ordinal ID.
  if (tree.inferred && tree.chapters[0]?.id.startsWith('inferred-chapter:')) {
    const ordinal = /^inferred-scene-([1-9]\d*)$/.exec(sceneId)?.[1]
    if (ordinal)
      return (
        tree.chapters.flatMap((ch) => ch.scenes)[Number(ordinal) - 1] ?? null
      )
  }
  return null
}

export function findResolvedChapter(
  tree: ResolvedFilmStructureTree,
  chapterId: string,
): ResolvedStructureChapter | null {
  const found = tree.chapters.find((ch) => ch.id === chapterId)
  if (found) return found
  if (tree.inferred && tree.chapters[0]?.id.startsWith('inferred-chapter:')) {
    const ordinal = /^inferred-chapter-([1-9]\d*)$/.exec(chapterId)?.[1]
    if (ordinal) return tree.chapters[Number(ordinal) - 1] ?? null
  }
  return null
}

/**
 * Compute an authentic before/after diff between two resolved Film Structure Trees
 * (typically `history.undo.at(-1)` vs the current live project).
 */
export function diffFilmStructureTrees(
  previous: ResolvedFilmStructureTree,
  current: ResolvedFilmStructureTree,
): FilmStructureTreeDiff {
  const prevScenes = new Map<string, ResolvedStructureScene>()
  for (const ch of previous.chapters) {
    for (const sc of ch.scenes) prevScenes.set(sc.id, sc)
  }
  const curScenes = new Map<string, ResolvedStructureScene>()
  for (const ch of current.chapters) {
    for (const sc of ch.scenes) curScenes.set(sc.id, sc)
  }

  const scenes: Record<string, FilmStructureSceneDiff> = {}
  let addedCount = 0
  let updatedCount = 0

  for (const [id, cur] of curScenes) {
    const prev = prevScenes.get(id)
    if (!prev) {
      addedCount++
      scenes[id] = {
        sceneId: id,
        kind: 'added',
        previousStart: null,
        previousEnd: null,
        previousDuration: null,
        durationDelta: round3(cur.duration),
        trimmedDelta: round3(cur.trimmedSeconds),
        titleChanged: false,
        rationaleChanged: Boolean(cur.rationale),
        summary: `本轮新增 · ${cur.duration.toFixed(1)}s`,
      }
      continue
    }

    const durationDelta = round3(cur.duration - prev.duration)
    const trimmedDelta = round3(cur.trimmedSeconds - prev.trimmedSeconds)
    const startChanged = Math.abs(cur.start - prev.start) > 0.05
    const durChanged = Math.abs(durationDelta) > 0.05
    const trimChanged = Math.abs(trimmedDelta) > 0.05
    const titleChanged = cur.title !== prev.title
    const rationaleChanged = (cur.rationale ?? '') !== (prev.rationale ?? '')
    const prevBranchTotal = prev.branches.reduce((n, b) => n + b.count, 0)
    const curBranchTotal = cur.branches.reduce((n, b) => n + b.count, 0)
    const branchesChanged = prevBranchTotal !== curBranchTotal

    if (
      durChanged ||
      trimChanged ||
      titleChanged ||
      rationaleChanged ||
      branchesChanged ||
      startChanged
    ) {
      updatedCount++
      const parts: string[] = []
      if (durChanged) {
        parts.push(
          `时长 ${prev.duration.toFixed(1)}s → ${cur.duration.toFixed(1)}s`,
        )
      }
      if (trimChanged && trimmedDelta > 0) {
        parts.push(`精剪 -${trimmedDelta.toFixed(1)}s`)
      } else if (trimChanged && trimmedDelta < 0) {
        parts.push(`恢复 +${Math.abs(trimmedDelta).toFixed(1)}s`)
      }
      if (titleChanged) parts.push('标题已更新')
      if (rationaleChanged) parts.push('理由已刷新')
      if (branchesChanged) parts.push('内容元素已调整')
      if (parts.length === 0 && startChanged) {
        parts.push(`位置前移至 ${cur.start.toFixed(1)}s`)
      }
      scenes[id] = {
        sceneId: id,
        kind: 'updated',
        previousStart: prev.start,
        previousEnd: prev.end,
        previousDuration: prev.duration,
        durationDelta,
        trimmedDelta,
        titleChanged,
        rationaleChanged,
        summary: parts.join(' · '),
      }
    }
  }

  const removedScenes: FilmStructureRemovedScene[] = []
  for (const [id, prev] of prevScenes) {
    if (!curScenes.has(id)) {
      removedScenes.push({
        id: prev.id,
        code: prev.code,
        title: prev.title,
        previousStart: prev.start,
        previousEnd: prev.end,
        previousDuration: prev.duration,
      })
    }
  }

  const totalDurationDelta = round3(
    current.totalDuration - previous.totalDuration,
  )
  const hasChanges =
    addedCount > 0 ||
    updatedCount > 0 ||
    removedScenes.length > 0 ||
    Math.abs(totalDurationDelta) > 0.05 ||
    previous.thesis !== current.thesis

  const summaryParts: string[] = []
  if (addedCount > 0) summaryParts.push(`+${addedCount} 场景`)
  if (updatedCount > 0) summaryParts.push(`${updatedCount} 场景已调整`)
  if (removedScenes.length > 0)
    summaryParts.push(`移除 ${removedScenes.length} 场景`)
  if (Math.abs(totalDurationDelta) > 0.05) {
    summaryParts.push(
      `总时长 ${totalDurationDelta > 0 ? '+' : ''}${totalDurationDelta.toFixed(1)}s`,
    )
  }

  return {
    previousRevision: previous.revision,
    currentRevision: current.revision,
    hasChanges,
    totalDurationDelta,
    addedCount,
    updatedCount,
    removedCount: removedScenes.length,
    summary:
      summaryParts.length > 0
        ? `对比 r${previous.revision} → r${current.revision}：${summaryParts.join(' · ')}`
        : `对比 r${previous.revision} → r${current.revision}：结构无变化`,
    scenes,
    removedScenes,
  }
}
