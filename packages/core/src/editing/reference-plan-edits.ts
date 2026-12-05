import { EmperorError } from '../errors'
import { MOTION_FPS } from './motion-constants'
import type { ReferencePlan } from './reference-plan'
import type { VideoProject, VideoProjectCommand } from './types'

function outside(detail: string): never {
  throw new EmperorError('编辑超出参考计划：' + detail, 'edit_reference_scope')
}
function equal(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b)
}
function changed<T extends { id: string }>(
  left: readonly T[],
  right: readonly T[],
) {
  const before = new Map(left.map((x) => [x.id, x]))
  const after = new Map(right.map((x) => [x.id, x]))
  const rows: T[] = []
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(id)
    const b = after.get(id)
    if (!equal(a, b)) {
      if (a) rows.push(a)
      if (b) rows.push(b)
    }
  }
  return rows
}
function palette(project: VideoProject) {
  const swatch = (
    s:
      | typeof project.captionStyle
      | NonNullable<VideoProject['subtitles'][number]['style']>
      | undefined,
  ) => [s?.color, s?.backgroundColor, s?.outlineColor]
  return [
    project.motionScenes
      ?.filter((scene) => scene.designBrief?.palette)
      .map((scene) => [scene.id, scene.designBrief!.palette]),
    swatch(project.captionStyle),
    project.subtitles
      .filter(
        (c) =>
          c.style?.color ||
          c.style?.backgroundColor ||
          c.style?.outlineColor ||
          c.highlight,
      )
      .map((c) => [c.id, swatch(c.style), c.highlight?.color]),
  ]
}

/** Check effective changes after simulation, including command side effects. */
export function assertReferenceEdit(
  plan: ReferencePlan,
  before: VideoProject,
  after: VideoProject,
) {
  const allowed = new Set(plan.dimensions)
  const scope = plan.targetScope
  function range(start: number, end: number) {
    if (start < scope.start - 1e-6 || end > scope.end + 1e-6)
      outside('改动超出了目标时段。')
  }
  function target(clipId: string | undefined) {
    if (scope.clipIds && (!clipId || !scope.clipIds.includes(clipId)))
      outside('改动超出了目标片段。')
  }
  for (const cam of changed(
    before.cameraClips ?? [],
    after.cameraClips ?? [],
  )) {
    if (!allowed.has('camera')) outside('此计划没有借鉴运镜。')
    range(cam.start, cam.end)
    target(cam.target.kind === 'clip' ? cam.target.clipId : undefined)
  }
  const subtitleChanges = changed(before.subtitles, after.subtitles)
  if (
    !allowed.has('captions') &&
    (subtitleChanges.length || !equal(before.captionStyle, after.captionStyle))
  )
    outside('请保持字幕和字幕样式。')
  if (!equal(before.captionStyle, after.captionStyle)) {
    for (const cue of after.subtitles) range(cue.start, cue.end)
    target(undefined)
  }
  for (const cue of subtitleChanges) {
    range(cue.start, cue.end)
    target(undefined)
  }
  if (
    plan.preservedElements.includes('palette') &&
    !equal(palette(before), palette(after))
  )
    outside('请保持字幕配色。')
  for (const scene of changed(
    before.motionScenes ?? [],
    after.motionScenes ?? [],
  )) {
    // Camera-only changes to a 3D scene may advance its version and invalidate
    // its generated poster. Other scene content still belongs to motion.
    const stripCamera = (s: typeof scene) => {
      const { version: _version, posterFrame: _poster, scene3d, ...other } = s
      if (!scene3d) return other
      const { camera: _camera, ...model } = scene3d
      return { ...other, model }
    }
    const a = before.motionScenes?.find((s) => s.id === scene.id),
      b = after.motionScenes?.find((s) => s.id === scene.id)
    const cameraChange =
      a &&
      b &&
      a.scene3d &&
      b.scene3d &&
      !equal(a.scene3d.camera, b.scene3d.camera)
    if (cameraChange && !allowed.has('camera')) outside('请保持三维相机。')
    if (
      !allowed.has('motion') &&
      !(cameraChange && a && b && equal(stripCamera(a), stripCamera(b)))
    )
      outside('请保持动效内容。')
    range(
      scene.startFrame / MOTION_FPS,
      (scene.startFrame + scene.durationFrames) / MOTION_FPS,
    )
    target(undefined)
  }
  if (
    !allowed.has('pacing') &&
    (!equal(before.clips, after.clips) ||
      !equal(before.tracks, after.tracks) ||
      !equal(before.pictureTransitions, after.pictureTransitions))
  )
    outside('请保持剪口和节奏。')
  for (const clip of changed(before.clips, after.clips)) {
    range(
      clip.timelineStart,
      clip.timelineStart + (clip.sourceOut - clip.sourceIn) / clip.speed,
    )
    target(clip.id)
  }
  if (plan.preservedElements.includes('audio')) {
    const audioFields = (p: VideoProject) =>
      p.clips.map((c) => ({
        id: c.id,
        assetId: c.assetId,
        volume: c.volume,
        muted: c.muted,
        fadeIn: c.fadeIn,
        fadeOut: c.fadeOut,
        audioUsage: c.audioUsage,
        gainKeyframes: c.gainKeyframes,
        ducking: c.ducking,
      }))
    if (!equal(audioFields(before), audioFields(after)))
      outside('请保持原音和混音参数。')
  }
  // Canvas and master audio settings have no corresponding borrow dimension.
  if (
    !equal(before.canvas, after.canvas) ||
    !equal(before.masterLoudness, after.masterLoudness)
  )
    outside('请保持画布和母带设置。')
  if (
    !equal(before.annotations, after.annotations) ||
    !equal(before.structure, after.structure) ||
    !equal(before.narrationBindings, after.narrationBindings)
  )
    outside('此次参考没有授权修改标注、结构或旁白绑定。')
}

export function referenceForBatch(
  before: VideoProject,
  commands: readonly VideoProjectCommand[],
) {
  const assignments = commands.filter((c) => c.type === 'setReferencePlan')
  if (
    assignments.length > 1 ||
    (assignments.length && !assignments[0]!.plan && commands.length > 1)
  )
    outside('一批只能记录一个参考计划。结束借鉴请单独提交。')
  return assignments.length ? assignments[0]!.plan : before.referencePlan
}
