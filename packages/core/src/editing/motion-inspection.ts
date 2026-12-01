import { MOTION_FPS } from './motion-constants'
import { normalizeMotionMode } from './motion-pip'
import type { MotionScene } from './motion-schema'
import { motionFrameAt, motionTimelineFrame } from './motion-time'

export interface MotionTimelineGap {
  startFrame: number
  endFrame: number
  durationFrames: number
  beforeSceneId: string
  afterSceneId: string
  message: string
}

export interface MotionPaletteJump {
  beforeSceneId: string
  afterSceneId: string
  beforeBackground: string
  afterBackground: string
  luminanceDelta: number
  message: string
}

export interface MotionSparseSceneIssue {
  sceneId: string
  sceneName: string
  durationSeconds: number
  maxSilentGapSeconds: number
  message: string
}

function hexLuminance(hex?: string): number | null {
  if (!hex) return null
  const m = /^#([0-9a-fA-F]{6})(?:[0-9a-fA-F]{2})?$/.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1]!, 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Detect jarring dark <-> light background jumps between consecutive stage/stage_pip scenes. */
export function findMotionPaletteJumps(
  scenes: readonly MotionScene[],
  threshold = 0.45,
): MotionPaletteJump[] {
  const stageScenes = scenes
    .filter((scene) => normalizeMotionMode(scene.mode) !== 'overlay')
    .slice()
    .sort((a, b) => a.startFrame - b.startFrame)
  const jumps: MotionPaletteJump[] = []
  for (let i = 1; i < stageScenes.length; i++) {
    const prev = stageScenes[i - 1]!
    const curr = stageScenes[i]!
    const prevBg = prev.background ?? prev.designBrief?.palette?.[0]
    const currBg = curr.background ?? curr.designBrief?.palette?.[0]
    const lumA = hexLuminance(prevBg)
    const lumB = hexLuminance(currBg)
    if (lumA === null || lumB === null) continue
    const delta = Math.abs(lumA - lumB)
    if (delta >= threshold) {
      jumps.push({
        beforeSceneId: prev.id,
        afterSceneId: curr.id,
        beforeBackground: prevBg!,
        afterBackground: currBg!,
        luminanceDelta: Number(delta.toFixed(3)),
        message: `动效场景「${prev.name}」（${prevBg}）与「${curr.name}」（${currBg}）之间出现剧烈明暗背景跳变（亮度差 ${delta.toFixed(2)}），请统一全片视觉体系避免黑白闪烁。`,
      })
    }
  }
  return jumps
}

/** Detect long scenes (>= 25s) with overly sparse beats (> maxGapSeconds without any beat or reading hold). */
export function findSparseMotionScenes(
  scenes: readonly MotionScene[],
  minDurationSeconds = 25,
  maxGapSeconds = 15,
): MotionSparseSceneIssue[] {
  const issues: MotionSparseSceneIssue[] = []
  for (const scene of scenes) {
    const durSec = scene.durationFrames / MOTION_FPS
    if (durSec < minDurationSeconds) continue
    const holds = scene.designBrief?.holds ?? []
    const beatFrames = [
      ...(scene.designBrief?.beats?.map((b) => b.frame) ?? []),
      ...scene.objects
        .filter((o) => o.layer !== 'backdrop')
        .flatMap((o) => o.markers.map((m) => m.frame)),
    ]
      .filter((f) => f >= 0 && f <= scene.durationFrames)
      .sort((a, b) => a - b)
    const points = [0, ...new Set(beatFrames), scene.durationFrames]
    let maxGap = 0
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!
      const b = points[i]!
      const coveredByHold = holds.some(
        (h) => h.startFrame <= a + 15 && h.endFrame >= b - 15,
      )
      if (coveredByHold) continue
      maxGap = Math.max(maxGap, (b - a) / MOTION_FPS)
    }
    if (maxGap > maxGapSeconds) {
      issues.push({
        sceneId: scene.id,
        sceneName: scene.name,
        durationSeconds: Number(durSec.toFixed(2)),
        maxSilentGapSeconds: Number(maxGap.toFixed(2)),
        message: `长幕「${scene.name}」（${durSec.toFixed(1)}s）存在长达 ${maxGap.toFixed(1)}s 无主动作节拍推进的空白期，容易显得死板静态；请补充阶段切换、推镜或局部状态演进。`,
      })
    }
  }
  return issues
}

/** Detect small accidental gaps (1–15 frames) between consecutive stage/stage_pip scenes where raw video flashes through. */
export function findMotionTimelineGaps(
  scenes: readonly MotionScene[],
): MotionTimelineGap[] {
  const stageScenes = scenes
    .filter((scene) => normalizeMotionMode(scene.mode) !== 'overlay')
    .slice()
    .sort((a, b) => a.startFrame - b.startFrame)
  const gaps: MotionTimelineGap[] = []
  for (let i = 1; i < stageScenes.length; i++) {
    const prev = stageScenes[i - 1]!
    const curr = stageScenes[i]!
    const prevEnd = prev.startFrame + prev.durationFrames
    const gapFrames = curr.startFrame - prevEnd
    if (gapFrames >= 1 && gapFrames <= 15) {
      gaps.push({
        startFrame: prevEnd,
        endFrame: curr.startFrame,
        durationFrames: gapFrames,
        beforeSceneId: prev.id,
        afterSceneId: curr.id,
        message: `动效场景「${prev.name}」与「${curr.name}」之间存在 ${gapFrames} 帧（${(gapFrames / MOTION_FPS).toFixed(2)}s）空隙，可能闪出底层原视频人物。`,
      })
    }
  }
  return gaps
}

export interface MotionBeatProbe {
  /** Frame and sample frames use the authored clock. The project frame locates the cue on the timeline. */
  projectFrame: number
  frame: number
  frames: number[]
  subject?: string
  cue: string
  action?: string
  hold?: boolean
}

export interface MotionHoldSample {
  frame: number
  projectFrame: number
  visible: boolean
  changed: boolean
}

export interface MotionSubjectCheck extends MotionBeatProbe {
  status: 'changed' | 'review' | 'hold' | 'insufficient'
  holdSamples?: MotionHoldSample[]
}

function distributed<T>(items: T[], limit: number): T[] {
  if (items.length <= limit) return items
  return Array.from(
    { length: limit },
    (_, i) => items[Math.round((i * (items.length - 1)) / (limit - 1))]!,
  )
}

export function planMotionInspection(scene: MotionScene) {
  const start = scene.startFrame
  const last = start + scene.durationFrames - 1
  const local = (projectFrame: number) =>
    motionFrameAt(scene, projectFrame / MOTION_FPS)!
  const brief = scene.designBrief
  const holds = brief?.holds ?? []
  const held = (f: number) =>
    holds.some((h) => h.startFrame <= f && f < h.endFrame)
  const sorted = (set: Iterable<number>) =>
    [...new Set(set)].sort((a, b) => a - b)
  const visual = sorted(
    [0.1, 0.35, 0.65, 0.9].map(
      (f) => start + Math.floor(f * scene.durationFrames),
    ),
  )
  const probes: MotionBeatProbe[] = []
  const projectSamples: number[] = []
  const sheet: number[] = []
  const anchors = (
    brief?.beats?.length
      ? brief.beats
      : scene.objects
          .filter((o) => o.layer !== 'backdrop')
          .flatMap((o) =>
            o.markers.map((m) => ({
              frame: m.frame,
              cue: m.label,
              subject: o.id,
              action: undefined,
            })),
          )
  )
    .flatMap((beat) => {
      const project = motionTimelineFrame(scene, beat.frame)
      return project === null || held(beat.frame) ? [] : [{ ...beat, project }]
    })
    .sort((a, b) => a.project - b.project)
  for (const beat of distributed(anchors, 6)) {
    const previous = anchors.filter((a) => a.project < beat.project).at(-1)
    const next = anchors.find((a) => a.project > beat.project)
    // Look just before the cue and on its ensuing stroke. Do not borrow movement
    // from the next cue or from either side of a declared reading hold.
    const low = Math.max(
      start,
      previous ? previous.project + 1 : start,
      beat.project - 3,
    )
    const high = Math.min(
      last,
      next ? next.project - 1 : last,
      beat.project + 10,
    )
    const frames = sorted([
      low,
      beat.project,
      Math.min(high, beat.project + 3),
      high,
    ]).filter((p) => {
      const a = Math.min(beat.frame, local(p)),
        b = Math.max(beat.frame, local(p))
      return !holds.some((h) => h.startFrame <= b && a < h.endFrame)
    })
    if (frames.length === 0) continue
    projectSamples.push(...frames)
    sheet.push(frames[frames.length - 1]!)
    probes.push({
      projectFrame: beat.project,
      frame: beat.frame,
      frames: sorted(frames.map(local)),
      cue: beat.cue,
      action: beat.action,
      subject: beat.subject ?? brief?.subject,
    })
  }
  for (const hold of distributed(
    holds
      .filter((h) => h.startFrame <= local(last) && h.endFrame > local(start))
      .sort((a, b) => a.startFrame - b.startFrame),
    3,
  )) {
    const a = motionTimelineFrame(
      scene,
      Math.max(local(start), hold.startFrame),
    )
    // The first project frame reaching the exclusive end may skip a local
    // frame at high playback rates. Its predecessor is still inside the hold.
    const end = motionTimelineFrame(scene, hold.endFrame) ?? last + 1
    if (a === null || a >= end || local(a) >= hold.endFrame) continue
    const b = end - 1
    const p = Math.floor((a + b) / 2)
    const sampleFrames = sorted([a, p, b])
    sheet.push(p)
    projectSamples.push(...sampleFrames)
    probes.push({
      projectFrame: p,
      frame: local(p),
      frames: sorted(sampleFrames.map(local)),
      cue: hold.reason,
      subject: brief?.subject,
      hold: true,
    })
  }
  if (!anchors.length) {
    const active = sorted([start, ...visual, last]).filter(
      (f) => !held(local(f)),
    )
    if (active.length > 1) {
      projectSamples.push(...active)
      probes.push({
        projectFrame: active[0]!,
        frame: local(active[0]!),
        frames: sorted(active.map(local)),
        cue: '主体动作',
        subject: brief?.subject,
      })
    }
  }
  const displayFrames = sheet.length
    ? distributed(sorted([start, ...sheet, last]), 6)
    : visual
  return {
    probes,
    displayFrames,
    verificationFrames: sorted([
      start,
      Math.floor((start + last) / 2),
      last,
      ...projectSamples,
    ]),
  }
}
