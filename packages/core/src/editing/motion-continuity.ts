import { MOTION_FPS } from './motion-constants'
import type { MotionBeatProbe, MotionSubjectCheck } from './motion-inspection'
import type { MotionScene } from './motion-schema'
import {
  motionObjectTimelineRange,
  motionTimelineFrame,
  sampledMotionFrame,
} from './motion-time'

type Status =
  | 'subject_changed'
  | 'no_subject_change'
  | 'reading_hold'
  | 'uncovered'
  | 'unverified'
export interface MotionContinuitySample {
  startFrame: number
  endFrame: number
  sceneId?: string
  subject?: string
  frames?: number[]
  plannedFrames?: number[]
  cue?: string
  action?: string
  detail?: string
  status: Status
  reason?: string
}

type Inspect = (
  scene: MotionScene,
  probes: MotionBeatProbe[],
) => Promise<MotionSubjectCheck[] | undefined>

function reachableFrames(scene: MotionScene, start: number, end: number) {
  const frames = new Set<number>()
  for (let frame = start; frame < end; frame++)
    frames.add(sampledMotionFrame(scene, frame))
  return [...frames]
}

export function filmProbes(scene: MotionScene, from: number, to: number) {
  const boundaries = new Set([from, to])
  for (
    let sec = Math.floor(from / MOTION_FPS) + 1;
    sec * MOTION_FPS < to;
    sec++
  )
    boundaries.add(sec * MOTION_FPS)
  const holds = scene.designBrief?.holds ?? []
  for (const hold of holds)
    for (const frame of [hold.startFrame, hold.endFrame]) {
      const project = motionTimelineFrame(scene, frame)
      if (project !== null && project > from && project < to)
        boundaries.add(project)
    }
  const beats = [...(scene.designBrief?.beats ?? [])].sort(
    (a, b) => a.frame - b.frame,
  )
  // A second action can convey a new idea without changing subject.
  for (const beat of beats) {
    const project = motionTimelineFrame(scene, beat.frame)
    if (project !== null && project > from && project < to)
      boundaries.add(project)
  }
  const foreground = scene.objects
    .filter((object) => object.layer !== 'backdrop')
    .map((object) => ({
      id: object.id,
      ...motionObjectTimelineRange(scene, object),
    }))
  const targetAt = (projectFrame: number) => {
    const local = sampledMotionFrame(scene, projectFrame)
    const hold = holds.find((h) => h.startFrame <= local && local < h.endFrame)
    const beat = beats.filter((b) => b.frame <= local).at(-1)
    const subject =
      beat?.subject ??
      scene.designBrief?.subject ??
      (foreground.length === 1 ? foreground[0]!.id : undefined)
    const target = foreground.find((o) => o.id === subject)
    if (
      !hold &&
      target &&
      (projectFrame < target.start || projectFrame >= target.end)
    ) {
      // A primary subject with a scheduled entrance/exit cannot carry the shot outside its range.
      // Only substitute a uniquely attributable on-stage foreground, never a backdrop or a hidden reading target.
      const onStage = foreground.filter(
        (o) => o.start <= projectFrame && projectFrame < o.end,
      )
      return {
        subject: onStage.length === 1 ? onStage[0]!.id : undefined,
        beat: undefined,
        hold,
      }
    }
    return { subject, beat, hold }
  }
  for (const object of foreground) {
    for (const frame of [object.start, object.end]) {
      if (
        frame > from &&
        frame < to &&
        targetAt(frame - 1).subject !== targetAt(frame).subject
      )
        boundaries.add(frame)
    }
  }
  const sorted = [...boundaries].sort((a, b) => a - b)
  return sorted.slice(1).map((endFrame, i) => {
    const startFrame = sorted[i]!
    const last = endFrame - 1
    const { subject, beat, hold } = targetAt(startFrame)
    const frames = hold
      ? reachableFrames(scene, startFrame, endFrame)
      : [
          ...new Set(
            [startFrame, Math.floor((startFrame + last) / 2), last].map(
              (frame) => sampledMotionFrame(scene, frame),
            ),
          ),
        ]
    const probe: MotionBeatProbe = {
      projectFrame: startFrame,
      frame: frames[0]!,
      frames,
      subject,
      cue: hold?.reason ?? beat?.cue ?? '逐秒主体变化',
      ...(hold ? { hold: true } : { action: beat?.action }),
    }
    return {
      startFrame,
      endFrame,
      probe,
      subjectKnown: foreground.some((o) => o.id === subject),
    }
  })
}

/** All ranges are half-open output frames. A timeline/beat declaration alone supplies no pixel evidence. */
export async function inspectMotionContinuity(
  scenes: readonly MotionScene[],
  duration: number,
  inspect?: Inspect,
  options: {
    startSecond?: number
    startFrame?: number
    maxSeconds?: number
    signal?: AbortSignal
  } = {},
) {
  const totalFrames = Math.max(0, Math.ceil(duration * MOTION_FPS - 1e-8))
  const from = Math.min(
    totalFrames,
    options.startFrame ?? (options.startSecond ?? 0) * MOTION_FPS,
  )
  const to = Math.min(
    totalFrames,
    from + (options.maxSeconds ?? Infinity) * MOTION_FPS,
  )
  const changes = new Map<
    number,
    { start: MotionScene[]; end: MotionScene[] }
  >()
  const point = (frame: number) => {
    if (!changes.has(frame)) changes.set(frame, { start: [], end: [] })
    return changes.get(frame)!
  }
  point(from)
  point(to)
  for (const scene of scenes) {
    if (scene.anchor?.status === 'lost') continue
    const start = Math.max(from, scene.startFrame)
    const end = Math.min(to, scene.startFrame + scene.durationFrames)
    if (end <= start) continue
    point(start).start.push(scene)
    point(end).end.push(scene)
  }
  const boundaries = [...changes.keys()].sort((a, b) => a - b)
  const active = new Set<MotionScene>()
  const samples: MotionContinuitySample[] = []
  for (let i = 0; i < boundaries.length - 1; i++) {
    options.signal?.throwIfAborted()
    const start = boundaries[i]!,
      end = boundaries[i + 1]!
    const change = changes.get(start)!
    for (const scene of change.end) active.delete(scene)
    for (const scene of change.start) active.add(scene)
    if (active.size !== 1) {
      // Isolated scene renders cannot prove visibility of an object beneath a second scene.
      for (let frame = start; frame < end;) {
        const stop = Math.min(
          end,
          (Math.floor(frame / MOTION_FPS) + 1) * MOTION_FPS,
        )
        samples.push(
          active.size
            ? {
                startFrame: frame,
                endFrame: stop,
                status: 'unverified',
                reason: '多个动效幕叠放，需回看最终合成。',
              }
            : {
                startFrame: frame,
                endFrame: stop,
                status: 'uncovered',
                reason:
                  '本段没有可检查的动效幕；请回看原片或录屏中的有效动作。',
              },
        )
        frame = stop
      }
      continue
    }
    const scene = [...active][0]!
    const ranges = filmProbes(scene, start, end)
    // Bound the desktop painter's bitmap baselines and keep abort responsive on long films.
    for (let j = 0; j < ranges.length; j += 16) {
      options.signal?.throwIfAborted()
      const group = ranges.slice(j, j + 16)
      const probes = group
        .filter((r) => r.subjectKnown && r.probe.frames.length > 1)
        .map((r) => r.probe)
      const checks =
        inspect && probes.length ? await inspect(scene, probes) : undefined
      const byFrame = new Map(
        checks?.map((check) => [check.projectFrame, check]),
      )
      // A short gesture or a periodic stroke can return to its starting pose on all three probes.
      // Recheck only apparent freezes, at every local frame actually displayed in the interval.
      const unresolved = group.flatMap(({ startFrame, endFrame, probe }) => {
        if (probe.hold || byFrame.get(startFrame)?.status !== 'review')
          return []
        const frames = reachableFrames(scene, startFrame, endFrame)
        return frames.length > probe.frames.length ? [{ ...probe, frames }] : []
      })
      if (inspect && unresolved.length) {
        options.signal?.throwIfAborted()
        const refined = await inspect(scene, unresolved)
        for (const probe of unresolved) {
          const coarse = byFrame.get(probe.projectFrame)!
          byFrame.set(probe.projectFrame, { ...coarse, status: 'insufficient' })
        }
        for (const check of refined ?? [])
          byFrame.set(check.projectFrame, check)
      }
      for (const { startFrame, endFrame, probe, subjectKnown } of group) {
        const check = byFrame.get(startFrame)
        let status: Status = 'unverified'
        if (check?.status === 'changed' && !probe.hold)
          status = 'subject_changed'
        else if (check?.status === 'review' && !probe.hold)
          status = 'no_subject_change'
        else if (probe.hold && check?.status === 'hold') status = 'reading_hold'
        samples.push({
          startFrame,
          endFrame,
          sceneId: scene.id,
          subject: probe.subject,
          cue: probe.cue,
          action: probe.action,
          ...(check
            ? { frames: check.frames }
            : { plannedFrames: probe.frames }),
          status,
          ...(status === 'unverified'
            ? {
                detail: !subjectKnown
                  ? '未识别可隔离主体。'
                  : probe.frames.length < 2
                    ? '此段不足两个可比较的局部帧。'
                    : !check
                      ? '未取得主体渲染回执。'
                      : probe.hold
                        ? '阅读主体的可见性或稳定性尚未证实。'
                        : '主体像素取样不足。',
              }
            : {}),
          ...(probe.hold
            ? { reason: probe.cue }
            : !subjectKnown
              ? { reason: '缺少可识别的前景主体 ID。' }
              : {}),
        })
      }
    }
  }
  const counts: Record<Status, number> = {
    subject_changed: 0,
    no_subject_change: 0,
    reading_hold: 0,
    uncovered: 0,
    unverified: 0,
  }
  for (const sample of samples)
    counts[sample.status] += sample.endFrame - sample.startFrame
  // A verified reading stop can occupy any number of seconds. Keep its reason and
  // frames visible; do not demand decorative movement on a label the audience is reading.
  const perSecond = new Map<
    number,
    { changed: boolean; allHeld: boolean; missing: boolean }
  >()
  for (const sample of samples) {
    const sec = Math.floor(sample.startFrame / MOTION_FPS)
    const result = perSecond.get(sec) ?? {
      changed: false,
      allHeld: true,
      missing: false,
    }
    result.changed ||= sample.status === 'subject_changed'
    result.allHeld &&= sample.status === 'reading_hold'
    result.missing ||=
      sample.status === 'uncovered' ||
      sample.status === 'unverified' ||
      (sample.status === 'no_subject_change' && !!sample.action)
    perSecond.set(sec, result)
  }
  const exemptSeconds = [...perSecond]
    .filter(([, result]) => result.allHeld)
    .map(([second]) => second)
  const failedSeconds = [...perSecond]
    .filter(
      ([, result]) => result.missing || (!result.changed && !result.allHeld),
    )
    .map(([second]) => second)
  return {
    method:
      '每秒先检查起、中、末帧的指定前景，疑似静止和已声明的阅读停留逐个检查可达帧。frameCounts 统计各类区间时长（帧），动作含义与实拍、录屏变化需回看成片。',
    fps: MOTION_FPS,
    sampleIntervalSeconds: 1,
    totalFrames,
    startFrame: from,
    endFrame: to,
    nextSecond: to < totalFrames ? to / MOTION_FPS : null,
    wholeFilm: from === 0 && to === totalFrames,
    checkedSeconds: perSecond.size,
    passed: perSecond.size > 0 && !failedSeconds.length,
    failedSeconds,
    exemptSeconds,
    frameCounts: counts,
    samples,
  }
}
