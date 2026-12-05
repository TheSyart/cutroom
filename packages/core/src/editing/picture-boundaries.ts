import { MOTION_FPS } from './motion-constants'
import { normalizeMotionMode } from './motion-pip'
import { visiblePictureSpans } from './picture-spans'
import { clipTimelineDuration } from './timeline-layout'
import type { VideoProject, VideoProjectCommand } from './types'

const EPS = 1e-7
type Interval = { start: number; end: number }
type Picture = {
  kind: 'clip' | 'motionScene'
  id: string
  startFrame: number
  endFrame: number
}

export function resolvePictureShots(project: VideoProject): Picture[] {
  const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
  const main = project.tracks.find(
    (track) => track.index === 0 && track.kind === 'video',
  )
  const layers: (Interval & Pick<Picture, 'kind' | 'id'>)[] = []
  for (const clip of project.clips) {
    const kind = assets.get(clip.assetId)?.kind
    if (clip.trackId !== main?.id || (kind !== 'video' && kind !== 'image'))
      continue
    // The first displayed frame is the first sample at or after the cut.
    const frame = (t: number) => Math.ceil(t * MOTION_FPS - EPS)
    const start = frame(clip.timelineStart)
    const end = frame(clip.timelineStart + clipTimelineDuration(clip))
    if (end > start) layers.push({ kind: 'clip', id: clip.id, start, end })
  }
  for (const scene of project.motionScenes ?? []) {
    if (
      scene.anchor?.status === 'lost' ||
      normalizeMotionMode(scene.mode) === 'overlay'
    )
      continue
    layers.push({
      kind: 'motionScene',
      id: scene.id,
      start: scene.startFrame,
      end: scene.startFrame + scene.durationFrames,
    })
  }
  return visiblePictureSpans(layers).map(({ kind, id, start, end }) => ({
    kind,
    id,
    startFrame: start,
    endFrame: end,
  }))
}

function rawPictureBoundaries(shots: Picture[]) {
  const boundaries = []
  for (let i = 1; i < shots.length; i++) {
    const before = shots[i - 1]!
    const after = shots[i]!
    if (before.endFrame !== after.startFrame) continue
    boundaries.push({
      id: ['cut', before.kind, before.id, after.kind, after.id]
        .map(encodeURIComponent)
        .join('/'),
      frame: after.startFrame,
      time: after.startFrame / MOTION_FPS,
      before,
      after,
    })
  }
  return boundaries
}

type Cut = ReturnType<typeof rawPictureBoundaries>[number]
export type PictureBoundary = Cut & {
  transition: {
    kind: 'cut' | 'dissolve'
    startFrame: number
    endFrame: number
    durationFrames: number
  }
}
function fits(cut: Cut, start: number, end: number) {
  return (
    start >= cut.before.startFrame &&
    start < cut.frame &&
    end > cut.frame &&
    end <= cut.after.endFrame
  )
}
export function resolvePictureBoundaries(
  project: VideoProject,
  shots = resolvePictureShots(project),
): PictureBoundary[] {
  const cuts = rawPictureBoundaries(shots)
  const records = new Map(
    (project.pictureTransitions ?? []).map((t) => [t.id, t]),
  )
  return cuts.map((cut) => {
    const t = records.get(cut.id)
    const active =
      t &&
      t.cutFrame === cut.frame &&
      t.before.id === cut.before.id &&
      t.before.kind === cut.before.kind &&
      t.after.id === cut.after.id &&
      t.after.kind === cut.after.kind &&
      fits(cut, t.startFrame, t.endFrame)
    const startFrame = active ? t.startFrame : cut.frame
    const endFrame = active ? t.endFrame : cut.frame
    return {
      ...cut,
      transition: {
        kind: active ? 'dissolve' : 'cut',
        startFrame,
        endFrame,
        durationFrames: endFrame - startFrame,
      },
    }
  })
}

export function setPictureTransition(
  project: VideoProject,
  command: Extract<VideoProjectCommand, { type: 'setPictureTransition' }>,
) {
  const boundaries = resolvePictureBoundaries(project)
  const cut = boundaries.find(
    (item) => item.id === command.boundaryId && item.frame === command.cutFrame,
  )
  if (!cut) throw new Error('画面交界已移动或失去镜头，请重新读取结构树。')
  const records = (project.pictureTransitions ?? []).filter(
    (t) => t.id !== cut.id,
  )
  if (command.kind === 'dissolve') {
    const duration = command.durationFrames
    if (!duration || duration < 2) throw new Error('叠化至少需要两帧。')
    const startFrame = cut.frame - Math.floor(duration / 2)
    const endFrame = startFrame + duration
    if (!fits(cut, startFrame, endFrame))
      throw new Error('叠化超出了相邻画面的范围。')
    if (
      boundaries.some(
        (b) =>
          b.id !== cut.id &&
          b.transition.kind === 'dissolve' &&
          b.transition.startFrame < endFrame &&
          startFrame < b.transition.endFrame,
      )
    )
      throw new Error('叠化与另一个镜头转场重叠。')
    records.push({
      id: cut.id,
      kind: 'dissolve',
      before: { kind: cut.before.kind, id: cut.before.id },
      after: { kind: cut.after.kind, id: cut.after.id },
      cutFrame: cut.frame,
      startFrame,
      endFrame,
    })
  } else if (command.durationFrames) throw new Error('硬切的时长必须为零。')
  if (records.length || project.pictureTransitions)
    project.pictureTransitions = records
  return project
}

export function picturePreviewRange(boundary: PictureBoundary) {
  return {
    startFrame: Math.max(
      boundary.before.startFrame,
      boundary.transition.startFrame - 12,
    ),
    endFrame: Math.min(
      boundary.after.endFrame,
      boundary.transition.endFrame + 12,
    ),
  }
}
