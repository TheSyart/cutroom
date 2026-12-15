import {
  resolveFilmStructureTree,
  type FilmStructureCoverSummary,
  type StructureTiming,
} from './structure-tree'
import { motionAssetKeys } from './motion-asset-uses'
import { resolveActionSounds } from './audio-action'
import { MOTION_FPS } from './motion-constants'
import { motionObjectTimelineRange } from './motion-time'
import { resolvePictureBoundaries } from './picture-boundaries'
import { clipTimelineDuration } from './timeline-layout'
import type {
  MotionAssetRef,
  VideoAsset,
  VideoClip,
  VideoProject,
} from './types'

const EPS = 1e-7
const factId = (...parts: string[]) => parts.map(encodeURIComponent).join('/')

interface Interval {
  start: number
  end: number
}
type FactScene = StructureTiming['scenes'][number]
interface Parent {
  kind: 'project' | 'chapter' | 'scene'
  id: string
}
interface AudioUse extends Omit<NonNullable<VideoClip['audioUsage']>, 'role'> {
  role: NonNullable<NonNullable<VideoClip['audioUsage']>['role']> | 'unmarked'
  stream: 'present' | 'unknown'
  volume: number
  muted: boolean
  fadeIn: number
  fadeOut: number
}
interface UseBase extends Interval {
  id: string
  assetId: string
}
interface ClipUse extends UseBase {
  kind: 'clip'
  clipId: string
  trackId: string
  sourceIn: number
  sourceOut: number
  speed: number
  audio?: AudioUse
}
interface MotionUse extends UseBase {
  kind: 'motionObject'
  scene3dPart?: true
  motionSceneId: string
  objectId: string
  bindings: Omit<MotionAssetRef, 'assetId'>[]
}
interface SceneEntry extends Interval {
  id: string
  useId: string
  sceneId: string
  sourceIn?: number
  sourceOut?: number
}
function fileOrigin(asset: VideoAsset) {
  const origin = asset.origin
  if (
    origin &&
    (origin.kind === 'imported' ||
      asset.kind !== 'video' ||
      (origin.receiptId &&
        origin.sha256 &&
        origin.sha256 === asset.linkedSource?.sha256))
  )
    return { ...origin, evidence: 'origin' as const }
  if (asset.kind === 'image' && asset.generation) {
    const { provider, source, createdAt, chatCall } = asset.generation
    return {
      kind: 'generated' as const,
      evidence: 'generation' as const,
      provider,
      source,
      createdAt,
      ...(chatCall && { chatCall }),
    }
  }
  if (asset.linkedSource)
    return {
      kind: 'imported' as const,
      evidence: 'linkedSource' as const,
      sha256: asset.linkedSource.sha256,
    }
  return { kind: 'unknown' as const, evidence: 'none' as const }
}

function clipUse(clip: VideoClip, asset: VideoAsset): ClipUse {
  const audio =
    asset.kind === 'audio' ||
    (asset.kind === 'video' && asset.hasAudio !== false)
  return {
    id: factId('clip', clip.id),
    kind: 'clip',
    clipId: clip.id,
    trackId: clip.trackId,
    assetId: clip.assetId,
    start: clip.timelineStart,
    end: clip.timelineStart + clipTimelineDuration(clip),
    sourceIn: clip.sourceIn,
    sourceOut: clip.sourceOut,
    speed: clip.speed,
    ...(audio && {
      audio: {
        ...clip.audioUsage,
        role: clip.audioUsage?.role ?? 'unmarked',
        stream:
          asset.kind === 'audio' || asset.hasAudio ? 'present' : 'unknown',
        volume: clip.volume,
        muted: clip.muted,
        fadeIn: clip.fadeIn ?? 0,
        fadeOut: clip.fadeOut ?? 0,
      },
    }),
  }
}

/** One use has one owner. Its intersections are navigation/preview entries, never new uses. */
function useParent(
  use: UseBase,
  scenes: FactScene[],
  project: VideoProject,
  duration: number,
): Parent {
  const projectRoot = { kind: 'project' as const, id: project.projectId }
  if (!scenes.length) return projectRoot
  if (
    scenes.length === 1 &&
    use.start >= scenes[0]!.start - EPS &&
    use.end <= scenes[0]!.end + EPS
  )
    return { kind: 'scene', id: scenes[0]!.id }
  if (use.start <= EPS && use.end >= duration - EPS) return projectRoot
  const chapterId = scenes[0]!.chapterId
  if (
    scenes.every((s) => s.chapterId === chapterId) &&
    use.start >= Math.min(...scenes.map((s) => s.start)) - EPS &&
    use.end <= Math.max(...scenes.map((s) => s.end)) + EPS
  )
    return { kind: 'chapter', id: chapterId }
  return projectRoot
}

export function visitAssetUses(
  project: VideoProject,
  addUse: (use: ClipUse | MotionUse) => void,
) {
  const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
  const unresolvedMotionBindings: {
    motionSceneId: string
    objectId: string
    reason: string
  }[] = []
  for (const clip of project.clips) {
    const asset = assets.get(clip.assetId)
    if (asset) addUse(clipUse(clip, asset))
  }
  for (const motion of project.motionScenes ?? []) {
    if (!motion.assets?.length || motion.anchor?.status === 'lost') continue
    for (const object of motion.objects) {
      const { start, end } = motionObjectTimelineRange(motion, object)
      if (end <= start) continue
      const { keys, unresolved } = motionAssetKeys(object)
      if (unresolved)
        unresolvedMotionBindings.push({
          motionSceneId: motion.id,
          objectId: object.id,
          reason: unresolved,
        })
      const byAsset = new Map<string, MotionUse['bindings']>()
      for (const { key, assetId, sourceTime } of motion.assets) {
        if (!keys.has(key) || !assets.has(assetId)) continue
        const bindings = byAsset.get(assetId) ?? []
        bindings.push({ key, ...(sourceTime !== undefined && { sourceTime }) })
        byAsset.set(assetId, bindings)
      }
      for (const [assetId, bindings] of byAsset) {
        addUse({
          id: factId('motion', motion.id, object.id, assetId),
          kind: 'motionObject',
          motionSceneId: motion.id,
          objectId: object.id,
          assetId,
          bindings,
          start: start / MOTION_FPS,
          end: end / MOTION_FPS,
        })
      }
    }
    for (const part of motion.scene3d?.parts ?? []) {
      const ref = motion.assets.find(
        (asset) => asset.key === part.material?.textureAssetKey,
      )
      if (
        !part.geometry ||
        part.geometry.kind === 'arrow2d' ||
        !ref ||
        !assets.has(ref.assetId)
      )
        continue
      addUse({
        id: factId('scene3d', motion.id, part.id, ref.assetId),
        kind: 'motionObject',
        scene3dPart: true,
        motionSceneId: motion.id,
        objectId: part.id,
        assetId: ref.assetId,
        bindings: [
          {
            key: ref.key,
            ...(ref.sourceTime !== undefined
              ? { sourceTime: ref.sourceTime }
              : {}),
          },
        ],
        start: motion.startFrame / MOTION_FPS,
        end: (motion.startFrame + motion.durationFrames) / MOTION_FPS,
      })
    }
  }
  return unresolvedMotionBindings
}

export function resolveStructureFacts(
  project: VideoProject,
  scenes: FactScene[],
  duration: number,
) {
  const uses: ((ClipUse | MotionUse) & { parent: Parent })[] = []
  const sceneEntries: SceneEntry[] = []
  const useCounts = new Map<string, number>()
  function addUse(use: ClipUse | MotionUse) {
    const owners: FactScene[] = []
    for (const scene of scenes) {
      const start = Math.max(use.start, scene.start)
      const end = Math.min(use.end, scene.end)
      if (end - start <= EPS) continue
      owners.push(scene)
      sceneEntries.push({
        id: factId('entry', scene.id, use.id),
        sceneId: scene.id,
        useId: use.id,
        start,
        end,
        ...(use.kind === 'clip' && {
          sourceIn: Math.max(
            use.sourceIn,
            use.sourceIn + (start - use.start) * use.speed,
          ),
          sourceOut: Math.min(
            use.sourceOut,
            use.sourceIn + (end - use.start) * use.speed,
          ),
        }),
      })
    }
    uses.push({ ...use, parent: useParent(use, owners, project, duration) })
    useCounts.set(use.assetId, (useCounts.get(use.assetId) ?? 0) + 1)
  }
  const unresolvedMotionBindings = visitAssetUses(project, addUse)
  const files = project.assets.map((asset) => ({
    assetId: asset.id,
    kind: asset.kind,
    displayName: asset.displayName,
    duration: asset.duration,
    width: asset.width,
    height: asset.height,
    origin: fileOrigin(asset),
    useCount: useCounts.get(asset.id) ?? 0,
    ...(asset.hasAudio !== undefined && { hasAudio: asset.hasAudio }),
  }))
  const boundaries = resolvePictureBoundaries(project)
  return {
    actionSounds: resolveActionSounds(project, scenes),
    fps: MOTION_FPS,
    tracks: project.tracks,
    files,
    uses,
    sceneEntries,
    pictureBoundaries: boundaries,
    unresolvedPictureTransitions: (project.pictureTransitions ?? []).filter(
      (t) =>
        !boundaries.some(
          (b) => b.id === t.id && b.transition.kind === 'dissolve',
        ),
    ),
    unresolvedMotionBindings,
    counts: {
      files: files.length,
      uses: uses.length,
      sceneEntries: sceneEntries.length,
      pictureBoundaries: boundaries.length,
    },
  }
}

/** Detailed saved/draft read. Keeping the JS parser behind this entry point lets
 * consumers of the existing presentation tree keep their lightweight bundle. */
export function resolveFilmStructureTreeWithFacts(
  project: VideoProject,
  covers: readonly FilmStructureCoverSummary[] = [],
) {
  const timing: StructureTiming = { scenes: [], duration: 0 }
  const tree = resolveFilmStructureTree(project, covers, timing)
  return {
    ...tree,
    facts: resolveStructureFacts(project, timing.scenes, timing.duration),
  }
}

export type FilmStructureFacts = ReturnType<typeof resolveStructureFacts>
export type FilmAssetUse = FilmStructureFacts['uses'][number]
