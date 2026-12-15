import { MOTION_FPS } from '../motion-constants'
import { motionEventStarts } from '../motion-event-clock'
import {
  localMotionPosition,
  motionObjectTimelineRange,
  motionTimelineFrame,
} from '../motion-time'
import type { Pilot } from '../production/schema'
import { pictureKey } from '../production/service'
import type { VideoProject } from '../types'
import {
  digest,
  type Edition,
  type ReviewLocator,
  type ReviewSubject,
} from './task-schema'

// A sibling pilot can replace the selected take in place. Use its immutable
// origin, never the "current" switchBase which changes on each adoption.
function shotKey(pilot: Pilot) {
  return digest([pilot.base, pilot.sourceId, pilot.start, pilot.end])
}

// Coordinates in the index are seconds in the MP4, including any review handles.
// The origin converts a pin back to project time without consulting the current edit.
export function positions(
  project: VideoProject,
  duration: number,
  fingerprints: Map<string, string>,
  range?: Edition['reviewRange'],
  pilot?: Pilot,
  speech: readonly import('../analysis/captions').TranscriptSegment[] = [],
) {
  const start = pilot?.start ?? (range ? range.startFrame / range.fps : 0)
  const end = Math.min(
    start + duration,
    pilot?.end ?? (range ? range.endFrame / range.fps : Infinity),
  )
  const locator: ReviewLocator = {
    base: pilot?.base ?? pictureKey(project),
    start,
    length: end - start,
    motion: [],
    events: [],
    subjects: [],
  }
  const anchors: Edition['anchors'] = []
  const chapters: Edition['chapters'] = []
  const motionReview: NonNullable<Edition['motionReview']> = []
  const production = project.production
  function subject(
    input: Omit<ReviewSubject, 'key'>,
    from: number,
    to: number,
  ) {
    if (to <= from || to <= start || from >= end) return
    const { label, ...identity } = input
    locator.subjects.push({
      key: digest(identity),
      ...identity,
      label: label.slice(0, 1600),
      start: Math.max(from - start, 0),
      end: Math.min(to, end) - start,
    })
  }
  function bindings(take: Pilot, from: number, to: number, clipId?: string) {
    const source = production?.sources.find((s) => s.id === take.sourceId)
    const version = source?.versions.find((v) => v.id === take.version)
    for (const binding of version?.bindings ?? [])
      subject(
        {
          kind: 'binding',
          id: binding.id,
          label: binding.id,
          sourceId: take.sourceId,
          version: take.version,
          clipId,
        },
        from,
        to,
      )
  }
  function event(key: string, label: string, at: number) {
    if (at < start || at >= end) return
    locator.events.push({ key, label, at: at - start })
  }
  // Stale pilots keep their own base clock. Newer events cannot be projected
  // onto their rendered bytes. Bindings always refer to the recorded source version.
  if (
    production?.events.length &&
    (!pilot || [pilot.base, pilot.switchBase].includes(pictureKey(project)))
  ) {
    const events = production.events.map((e) => ({
      ...e,
      at: e.subtitleId
        ? project.subtitles.find((s) => s.id === e.subtitleId)?.start
        : e.at,
    }))
    if (events.every((e) => e.at !== undefined || e.after)) {
      const times = motionEventStarts(
        events.map((e) => ({
          id: e.id,
          startFrame: (e.at ?? 0) + (e.offset ?? 0),
          dependsOn: e.after
            ? { partId: e.after, offsetFrames: e.offset ?? 0 }
            : undefined,
        })),
      )
      for (const [id, at] of times) event('event:' + id, id, at)
    }
  }
  if (pilot) {
    chapters.push({ title: pilot.concept, at: 0 })
    bindings(pilot, start, end)
    subject(
      {
        kind: 'pilot',
        id: pilot.id,
        label: pilot.concept,
        sourceId: pilot.sourceId,
        version: pilot.version,
      },
      start,
      end,
    )
    // Allows a pilot to align with its adopted clip even though adoption changes the base.
    anchors.push({
      clipId: pilot.clipId ?? pilot.id,
      assetId: 'take-' + pilot.sha256,
      fingerprint: pilot.sha256,
      shot: shotKey(pilot),
      sourceIn: 0,
      sourceOut: end - start,
      timelineStart: 0,
      speed: 1,
      trackId: 'pilot',
    })
  } else {
    const tracks = new Map(project.tracks.map((track) => [track.id, track]))
    const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
    // Freeze asset annotations against the bytes available for this edition,
    // including isolated model views which never appear on a timeline.
    if (!range)
      for (const asset of project.assets) {
        const version = fingerprints.get(asset.id)
        if (version)
          subject(
            {
              kind: 'asset',
              id: asset.id,
              version,
              label: '素材 · ' + asset.displayName,
            },
            start,
            end,
          )
      }
    const instances = new Map<string, number>()
    for (const c of project.clips) {
      const hash = fingerprints.get(c.assetId)
      if (hash && tracks.get(c.trackId)?.kind === 'video')
        instances.set(hash, (instances.get(hash) ?? 0) + 1)
    }
    for (const [i, c] of project.clips.entries()) {
      const fingerprint = fingerprints.get(c.assetId)
      const from = Math.max(start, c.timelineStart)
      const to = Math.min(
        end,
        c.timelineStart + (c.sourceOut - c.sourceIn) / c.speed,
      )
      if (to <= from || !fingerprint) continue
      const name =
        assets.get(c.assetId)?.displayName.trim() || '片段 ' + (i + 1)
      if (tracks.get(c.trackId)?.kind === 'audio') {
        if (!c.muted)
          subject(
            { kind: 'audio', id: c.id, label: '声音 · ' + name },
            from,
            to,
          )
        continue
      }
      const repeated = (instances.get(fingerprint) ?? 0) > 1
      const take = production?.pilots.find(
        (p) => p.clipId === c.id && p.sha256 === fingerprint,
      )
      anchors.push({
        clipId: c.id,
        assetId: c.assetId,
        fingerprint,
        repeated,
        shot: take && shotKey(take),
        sourceIn: c.sourceIn + (from - c.timelineStart) * c.speed,
        sourceOut: Math.min(
          c.sourceOut,
          c.sourceIn + (to - c.timelineStart) * c.speed,
        ),
        timelineStart: from - start,
        trackId: c.trackId,
        speed: c.speed,
      })
      if (take) bindings(take, from, to, c.id)
      const label = repeated ? '片段 ' + (i + 1) + ' · ' + name : name
      subject({ kind: 'clip', id: c.id, label }, from, to)
      const cue = project.subtitles.find((s) => s.end > from && s.start < to)
      chapters.push({
        title: (cue?.text?.trim() || label).slice(0, 56),
        at: from - start,
      })
    }
    for (const scene of project.motionScenes ?? []) {
      const from = Math.max(start, scene.startFrame / MOTION_FPS)
      const to = Math.min(
        end,
        (scene.startFrame + scene.durationFrames) / MOTION_FPS,
      )
      if (to <= from || scene.anchor?.status === 'lost') continue
      // Freeze the cue intervals on the actual edition clock. A later timeline
      // revision must not shift what a child was asked to review.
      const beforeCues = motionReview.length
      const points = new Map<number, string>()
      for (const beat of scene.designBrief?.beats ?? []) {
        const frame = motionTimelineFrame(scene, beat.frame)
        if (frame === null) continue
        const at = frame / MOTION_FPS
        if (at >= from && at < to) points.set(at, beat.cue)
      }
      // Clip every beat at the next spoken boundary, including cues with no subtitles.
      const ends = new Map<number, number>()
      for (const sub of [...(project.subtitles ?? []), ...speech]) {
        const a = Math.max(from, sub.start),
          b = Math.min(to, sub.end)
        if (b <= a) continue
        const cue = sub.text.trim().slice(0, 200) || scene.name
        if (!points.has(a)) {
          points.set(a, cue)
          ends.set(a, b)
        } else if (points.get(a) !== cue) {
          points.set(a, [points.get(a), cue].join(' / ').slice(0, 1600))
        }
      }
      const ordered = [...points.keys()].sort((a, b) => a - b)
      for (const [i, at] of ordered.entries()) {
        motionReview.push({
          start: at - start,
          end: Math.min(ordered[i + 1] ?? to, ends.get(at) ?? to) - start,
          cue: points.get(at)!,
        })
      }
      if (motionReview.length === beforeCues)
        motionReview.push({
          start: from - start,
          end: to - start,
          cue: scene.name || scene.id,
        })
      const sceneId = scene.id
      const rate = scene.playback?.rate ?? 1
      const offset = localMotionPosition(scene, from * MOTION_FPS) / MOTION_FPS
      locator.motion.push({
        id: sceneId,
        start: from - start,
        end: to - start,
        offset,
        rate,
      })
      chapters.push({ title: scene.name, at: from - start })
      const cueTime = (seconds: number) => from + (seconds - offset) / rate
      for (const cue of scene.cues ?? [])
        event(
          digest([sceneId, cue.key]),
          cue.label || cue.key,
          cueTime(cue.localTime),
        )
      for (const object of scene.objects) {
        const objectId = object.id
        const visible = motionObjectTimelineRange(scene, object)
        const a = visible.start / MOTION_FPS,
          b = visible.end / MOTION_FPS
        subject(
          { kind: 'object', id: objectId, sceneId, label: object.name },
          a,
          b,
        )
        for (const part of object.parts ?? [])
          subject(
            {
              kind: 'part',
              id: part.id,
              sceneId,
              objectId,
              label: object.name + ' · ' + part.name,
            },
            a,
            b,
          )
        for (const cue of object.cues ?? [])
          event(
            digest([sceneId, objectId, cue.key]),
            cue.label || cue.key,
            cueTime(cue.localTime),
          )
      }
      for (const part of scene.scene3d?.parts ?? [])
        subject(
          { kind: 'part', id: part.id, sceneId, label: part.name },
          from,
          to,
        )
      subject({ kind: 'scene', id: sceneId, label: scene.name }, from, to)
    }
    for (const s of project.subtitles)
      subject(
        { kind: 'subtitle', id: s.id, label: '字幕 · ' + s.text.slice(0, 36) },
        s.start,
        s.end,
      )
  }
  locator.events.sort((a, b) => a.at - b.at)
  chapters.push(...locator.events.map((e) => ({ title: e.label, at: e.at })))
  chapters.sort((a, b) => a.at - b.at)
  return {
    anchors,
    chapters,
    locator,
    ...(motionReview.length
      ? {
          motionReview: [
            ...new Map(
              motionReview.map((c) => [JSON.stringify(c), c]),
            ).values(),
          ].sort((a, b) => a.start - b.start || a.end - b.end),
        }
      : {}),
  }
}
