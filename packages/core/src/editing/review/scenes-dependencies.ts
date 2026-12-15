import { missingModels } from './runtime-models'
import { MOTION_FPS } from '../motion-constants'
import {
  resolveFilmStructureTree,
  type StructureTiming,
} from '../structure-tree'
import { visitAssetUses } from '../structure-facts'
import { clipTimelineDuration } from '../timeline-layout'
import type { ProjectBaseSettings } from '../project-manifest'
import {
  digest,
  fail,
  type Context,
  type Edition,
  type Task,
} from './task-schema'
import type { SceneSnapshot } from './scenes-schema'

type Span = { start: number; end: number }
const overlaps = (a: Span, b: Span) =>
  a.start < b.end - 1e-7 && a.end > b.start + 1e-7

// Use unrounded structure-tree times. A manually anchored structure may omit
// some footage; do not silently exempt that footage from combination review.
function windows({ project }: Context, duration: number) {
  const timing: StructureTiming = { duration: 0, scenes: [] }
  const tree = resolveFilmStructureTree(project, [], timing)
  const labels = new Map(
    tree.chapters.flatMap((c) => c.scenes.map((s) => [s.id, s.title] as const)),
  )
  const list = timing.scenes
    .filter((s) => s.end > s.start && s.start < duration)
    .map((s) => ({
      sceneId: s.id,
      name: labels.get(s.id) || s.id,
      start: s.start,
      end: Math.min(s.end, duration),
    }))
    .sort((a, b) => a.start - b.start)
  const result: typeof list = []
  let cursor = 0
  function gap(end: number, right: string) {
    if (end <= cursor) return
    if (result.length && end - cursor < 1 / MOTION_FPS) {
      result[result.length - 1]!.end = end
      return
    }
    const sceneId = 'gap:' + digest([result.at(-1)?.sceneId, right])
    result.push({ sceneId, name: '未分幕片段', start: cursor, end })
  }
  for (const s of list) {
    gap(s.start, s.sceneId)
    result.push(s)
    cursor = Math.max(cursor, s.end)
  }
  gap(duration, 'end')
  if (new Set(result.map((s) => s.sceneId)).size !== result.length)
    fail('幕标识重复，请重新核对结构树。')
  return result
}

export function registrations(
  task: Task,
  scene: Pick<SceneSnapshot, 'clipIds' | 'motionIds'>,
) {
  return (
    task.objects?.filter(
      (o) =>
        scene.motionIds.includes(o.sceneId) ||
        scene.clipIds.includes(o.sceneId),
    ) ?? []
  )
}

export function dependencies(
  ctx: Context,
  task: Task,
  v: Edition,
  files: ReadonlyMap<string, string>,
  settings?: ProjectBaseSettings,
): SceneSnapshot[] {
  const p = ctx.project
  const prior =
    task.versions
      .slice()
      .reverse()
      .find((e) => e.scenes?.length)?.scenes ?? []
  const spans = windows(ctx, v.duration)
  const current = new Map(spans.map((s) => [s.sceneId, s]))
  const uses: { assetId: string; start: number; end: number }[] = []
  const unresolved = visitAssetUses(p, (u) => uses.push(u))
  const motion = (p.motionScenes ?? [])
    .filter((m) => m.anchor?.status !== 'lost')
    .map(({ version: _version, posterFrame: _poster, name: _name, ...m }) => ({
      start: m.startFrame / MOTION_FPS,
      end: (m.startFrame + m.durationFrames) / MOTION_FPS,
      id: m.id,
      hash: digest(m),
    }))
  const clips = p.clips.map((c) => ({
    start: c.timelineStart,
    end: c.timelineStart + clipTimelineDuration(c),
    clip: c,
  }))
  const global = digest([
    p.canvas,
    p.masterLoudness,
    settings?.resolution,
    settings?.motionEnabled,
    settings?.audioSampleRate,
  ])
  return spans.map((span) => {
    const transitions = (p.pictureTransitions ?? []).filter((t) =>
      overlaps(span, {
        start: t.startFrame / MOTION_FPS,
        end: t.endFrame / MOTION_FPS,
      }),
    )
    const scope = {
      start: Math.min(
        span.start,
        ...transitions.map((t) => t.startFrame / MOTION_FPS),
      ),
      end: Math.max(
        span.end,
        ...transitions.map((t) => t.endFrame / MOTION_FPS),
      ),
    }
    const inScope = (s: Span) => overlaps(scope, s)
    const visual = motion.filter(inScope)
    const motionIds = visual.map((m) => m.id)
    const layers = clips.filter(inScope).map((c) => c.clip)
    const clipIds = layers.map((c) => c.id)
    const assetIds = [
      ...new Set(
        uses
          .filter(inScope)
          .map((u) => u.assetId)
          .concat(layers.map((c) => c.assetId)),
      ),
    ].sort()
    const sources = assetIds.map((id): [string, string] => {
      const hash = files.get(id)
      if (!hash) fail('无法核对幕素材：' + id, 'review_unavailable')
      return [id, hash]
    })
    const subtitles = p.subtitles.filter(inScope)
    const narration = p.narrationBindings?.filter(
      (b) =>
        clipIds.includes(b.clipId) ||
        b.motionSceneIds?.some((id) => motionIds.includes(id)) ||
        b.pictureClipIds?.some((id) => clipIds.includes(id)) ||
        subtitles.some(
          (s) => s.id === b.subtitleId || b.subtitleIds?.includes(s.id),
        ),
    )
    const content = digest([
      span.start,
      span.end,
      global,
      sources,
      visual,
      layers,
      p.tracks
        .filter((t) => layers.some((c) => c.trackId === t.id))
        .map((t) => [t.id, t.index, t.kind]),
      subtitles,
      subtitles.length ? p.captionStyle : null,
      narration,
      p.cameraClips?.filter(inScope),
      transitions,
    ])
    const reviewStart = Math.max(0, scope.start),
      reviewEnd = Math.min(v.duration, scope.end)
    const registrationHash = digest(registrations(task, { clipIds, motionIds }))
    const modelGaps = missingModels(
      p.motionScenes ?? [],
      motionIds,
      task.objects ?? [],
      v.runtimeModels,
    )
    const fingerprint = digest([
      ...(modelGaps.length ? [modelGaps] : []),
      'scene-v1',
      content,
      task.directionVersion,
      task.creative?.standardId,
      registrationHash,
      unresolved.filter((u) => motionIds.includes(u.motionSceneId)),
      v.hasAudio,
    ])
    // A split or merge inherits history; two live neighbours sharing background
    // audio are not ancestors of one another.
    const parents = new Set<string>()
    for (const old of prior) {
      const retained = current.get(old.sceneId)
      const divided =
        retained &&
        overlaps(old, retained) &&
        !overlaps(retained, span) &&
        (retained.start > old.start || retained.end < old.end)
      if (
        old.sceneId === span.sceneId ||
        ((!retained || divided) && overlaps(old, span))
      ) {
        parents.add(old.sceneId)
        for (const id of old.parents) parents.add(id)
      }
    }
    parents.delete(span.sceneId)
    return {
      ...span,
      ...(modelGaps.length ? { modelGaps } : {}),
      reviewStart,
      reviewEnd,
      registrationHash,
      content,
      fingerprint,
      clipIds,
      motionIds,
      assetIds,
      sources,
      parents: [...parents],
    }
  })
}
