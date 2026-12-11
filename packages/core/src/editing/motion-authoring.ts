import { scene3dSchema } from './motion-3d-schema'
import { inspectMotionContinuity } from './motion-continuity'
import {
  motionIntensitySchema,
  motionIntensityLabels,
  type MotionIntensity,
} from './motion-intensity'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { EmperorError } from '../errors'
import { applyVideoProjectCommand } from './commands'
import {
  CANVAS_ASPECT_RATIOS,
  resolveCanvasSize,
  type CanvasAspectRatio,
  type CanvasBackdrop,
} from './canvas-size'
import {
  MAX_MOTION_FRAME,
  MOTION_FPS,
  defaultMotionPip,
  motionAssetRefSchema,
  motionCueSchema,
  motionDesignBriefSchema,
  motionFrameAt,
  motionFrameSchema,
  motionModeSchema,
  motionObjectSchema,
  motionPipPresetSchema,
  motionPipSchema,
  motionSceneSchema,
  motionTimelineFrame,
  normalizeMotionMode,
  type MotionCanvasSize,
  type MotionScene,
} from './motion'
import { motionDurationToProjectEnd, subtitleCueAt } from './timeline'
import { captionLayout, resolveCaptionStyle } from './caption-layout'
import {
  findMotionTimelineGaps,
  planMotionInspection,
  type MotionBeatProbe,
  type MotionSubjectCheck,
} from './motion-inspection'
import type { VideoProject } from './types'

const id = z.string().trim().min(1).max(128)
const version = z.number().int().nonnegative()

export const motionProposeSchema = z
  .object({
    summary: z.string().trim().min(1).max(1000),
    motionIntensity: motionIntensitySchema.exclude(['none']).optional(),
    motionCoverage: z.enum(['highlights', 'full']).optional(),
    canvasChange: z
      .object({
        aspectRatio: z.enum(CANVAS_ASPECT_RATIOS),
        backdrop: z.enum(['solid', 'blur']).optional(),
        reason: z.string().trim().min(1).max(400).optional(),
      })
      .strict()
      .optional(),
    scenes: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(200),
            mode: motionModeSchema,
            startSeconds: z.number().finite().min(0).max(86_400),
            durationSeconds: z.number().finite().positive().max(3600),
            pipPreset: motionPipPresetSchema.optional(),
            look: z.string().trim().min(1).max(128).optional(),
            intent: z.string().trim().min(1).max(600),
            assetPlan: z
              .array(
                z.discriminatedUnion('source', [
                  z
                    .object({
                      source: z.literal('reuse'),
                      purpose: z.string().trim().min(1).max(300),
                      ...motionAssetRefSchema.shape,
                    })
                    .strict(),
                  z
                    .object({
                      source: z.literal('generate'),
                      key: motionAssetRefSchema.shape.key,
                      purpose: z.string().trim().min(1).max(300),
                      fallback: z.string().trim().min(1).max(300),
                      transparentBackground: z.boolean().optional(),
                    })
                    .strict(),
                ]),
              )
              .max(32)
              .optional()
              .describe(
                'Reusable project images or source video frames with real IDs, and missing visual assets to generate after approval. For each missing prop, illustration, or texture explain the need and the local fallback. Keep exact UI text and data editable.',
              ),
          })
          .strict(),
      )
      .min(1)
      .max(24),
  })
  .strict()
export type MotionProposalInput = z.infer<typeof motionProposeSchema>

export const motionBeginSchema = z
  .object({
    sceneId: id,
    name: z.string().trim().min(1).max(256),
    story: z.string().trim().min(1).max(32_768),
    startFrame: motionFrameSchema,
    durationFrames: motionFrameSchema.min(1),
    extendToProjectEnd: z.boolean().optional(),
    replaceActiveDraft: z
      .boolean()
      .optional()
      .describe(
        'When true, cancels any stale active motion draft in this session before starting the new scene.',
      ),
    scene3d: scene3dSchema.optional(),
    sourceInFrame: motionFrameSchema.optional(),
    mode: motionModeSchema,
    pip: motionPipSchema.optional(),
    style: z.string().max(64_000).optional(),
    defs: z.string().max(64_000).optional(),
    background: z.string().trim().min(1).max(512).optional(),
    hideProjectCaptions: z
      .boolean()
      .optional()
      .describe(
        'Change project caption visibility only if the user separately requests it. Omit to retain the existing visibility. Motion intensity and composition do not authorize a change.',
      ),
    assets: z.array(motionAssetRefSchema).max(32).optional(),
    cues: z.array(motionCueSchema).max(128).optional(),
    designBrief: motionDesignBriefSchema.optional(),
    anchor: z
      .object({
        clipId: id,
        sourceTime: z.number().finite().min(0).max(86_400),
      })
      .strict()
      .nullable()
      .optional(),
    expectedVersion: version,
    expectedRevision: version.optional(),
    expectedGeneration: version.optional(),
    runId: z.string().uuid().optional(),
  })
  .strict()
  .refine(
    (a) => a.startFrame + a.durationFrames <= MAX_MOTION_FRAME,
    '动效超出时间线范围。',
  )
  .refine(
    (a) =>
      a.runId
        ? a.expectedGeneration !== undefined && a.expectedRevision === undefined
        : a.expectedRevision !== undefined &&
          a.expectedGeneration === undefined,
    '请指定时间线 revision，或精剪 runId 与 generation。',
  )

export const motionPartTargetSchema = z
  .object({
    expectedRevision: version.optional(),
    expectedGeneration: version.optional(),
    runId: z.string().uuid().optional(),
  })
  .strict()

export const motionStepSchema = z
  .object({ workId: z.string().uuid(), expectedSeq: version })
  .strict()

export const motionObjectStepSchema = motionStepSchema
  .extend({
    object: motionObjectSchema.optional(),
    objects: z.array(motionObjectSchema).min(1).max(24).optional(),
    frame: motionFrameSchema.optional(),
    endFrame: motionFrameSchema.optional(),
  })
  .refine((step) => Boolean(step.object) !== Boolean(step.objects), {
    message: '请提供 object 或 objects 数组（不能同时为空或同时指定）。',
  })

export const motionInspectStepSchema = motionStepSchema.extend({
  frames: z.array(motionFrameSchema).min(1).max(6).optional(),
  includeMobileCheck: z.boolean().optional(),
})

type Begin = z.infer<typeof motionBeginSchema>
type Step = z.infer<typeof motionStepSchema>

export type MotionContext = {
  sessionId: string
  scope: string
  turn: number
  precisionTurn?: boolean
  /** A local external MCP client: its 0600 credential already authorizes work. */
  external?: boolean
  signal: AbortSignal
}

export type MotionWorkStatus =
  'preparing' | 'drawing' | 'committed' | 'cancelled' | 'failed'

export interface MotionAuditIssue {
  code:
    | 'text_below_floor'
    | 'pip_intrusion'
    | 'subtitle_collision'
    | 'subtitle_safe_zone'
    | 'bounds_overflow'
    | 'text_overlap'
    | 'mirror_guard'
    | 'static_scene'
    | 'empty_frame'
    | 'monolithic_ppt_slab'
    | 'missing_design_brief'
    | 'subject_motion_missing'
    | 'hold_subject_missing'
    | 'hold_subject_changed'
    | 'overlay_backdrop_occludes_video'
  severity: 'error' | 'warning'
  frame: number
  projectFrame?: number
  message: string
  objectId?: string
}

function checkSceneCraft(
  scene: MotionScene,
  canvas: MotionCanvasSize,
): MotionAuditIssue[] {
  const mode = normalizeMotionMode(scene.mode)
  if (mode === 'overlay') return []
  const issues: MotionAuditIssue[] = []
  if (!scene.designBrief) {
    issues.push({
      code: 'missing_design_brief',
      severity: 'warning',
      frame: scene.startFrame,
      message:
        '建议在 video_motion_begin 填写 designBrief（look、palette、beats）与不透明 background，避免视觉漂移和切幕闪烁。',
    })
  }
  const nonBackdrop = scene.objects.filter(
    (o) => (o.layer ?? 'stage') !== 'backdrop',
  )
  const canvasArea = Math.max(1, canvas.width * canvas.height)
  if (scene.durationFrames >= 150 && nonBackdrop.length === 1) {
    const sole = nonBackdrop[0]!
    const coverage = (sole.bounds.width * sole.bounds.height) / canvasArea
    const hasVisualMedia = /<(?:svg|canvas|img)\b/i.test(sole.html)
    if (coverage >= 0.85 && !hasVisualMedia) {
      issues.push({
        code: 'monolithic_ppt_slab',
        severity: 'error',
        frame: scene.startFrame,
        objectId: sole.id,
        message:
          '超过 5 秒的主动画场景退化为单一整屏纯文字块（PPT 卡片）。请按三面纵深拆分为 2–5 个分层语义对象，并加入 SVG 矢量图解、数据图表或真实素材截图。',
      })
    }
  }
  return issues
}

export interface MotionFrameValidationResult {
  pixelHash?: string
  nonEmptyPixels?: number
  issues?: MotionAuditIssue[]
}

export interface MotionInspectionCaption {
  cueId: string
  layout: ReturnType<typeof captionLayout>
  style: ReturnType<typeof resolveCaptionStyle>
}

export function motionInspectionCaptions(
  project: VideoProject,
  scene: MotionScene,
  probes: MotionBeatProbe[],
) {
  const canvas = resolveCanvasSize(project.canvas)
  const captionAt = (frame: number): MotionInspectionCaption | null => {
    const time = frame / MOTION_FPS
    const hidden =
      scene.hideProjectCaptions ||
      project.motionScenes?.some(
        (other) =>
          other.id !== scene.id &&
          other.hideProjectCaptions &&
          motionFrameAt(other, time) !== null,
      )
    const cue = !hidden && subtitleCueAt(project, time)
    if (!cue) return null
    const style = resolveCaptionStyle(project.captionStyle, cue.style)
    return {
      cueId: cue.id,
      layout: captionLayout(cue.text, style, canvas),
      style,
    }
  }
  const readingCaptions: Record<number, MotionInspectionCaption> = {}
  for (const probe of probes.filter((p) => p.hold)) {
    for (const localFrame of probe.frames) {
      const projectFrame = motionTimelineFrame(scene, localFrame)
      const cue = projectFrame === null ? null : captionAt(projectFrame)
      if (cue) readingCaptions[localFrame] = cue
    }
  }
  return { captionAt, readingCaptions }
}

export interface MotionInspectionResult {
  highIntensitySamples?: {
    scope: 'scene'
    sampleIntervalSeconds: 1
    samples: import('./motion-continuity').MotionContinuitySample[]
    passed: boolean
  }
  frames: number[]
  issues: MotionAuditIssue[]
  staticDetected?: boolean
  motionChanged?: boolean
  emptyDetected?: boolean
  minRenderedFontPx?: number | null
  subjectChecks?: MotionSubjectCheck[]
  contactSheetJpeg?: Uint8Array
  mobilePreviewJpeg?: Uint8Array
}

export interface MotionWork {
  id: string
  seq: number
  status: MotionWorkStatus
  /** Identifies the candidate even before its first validated frame. */
  sceneId?: string
  motionIntensity?: MotionIntensity
  scene: MotionScene | null
  objectId?: string
  frame?: number
  /** Wall-clock receipt of this object step, before queuing and rendering. */
  stepReceivedAt?: number
  /** Exclusive project frame. */
  endFrame?: number
  message: string
  target: 'draft' | 'live'
  runId?: string
  generation?: number
}

export interface MotionTarget {
  motionAuthorized?: boolean
  motionIntensity?: MotionIntensity
  liveRevision?: number
  lastMutation?: VideoProject['lastMutation']
  project: VideoProject
  runId?: string
  generation?: number
}

export interface GradedTextAuditInput {
  canvasWidth: number
  canvasHeight: number
  layer: 'backdrop' | 'stage' | 'overlay'
  fontSizePx?: number
  rect?: { left: number; top: number; right: number; bottom: number }
  frame: number
  objectId: string
}

/**
 * Graded multi-aspect (16:9 / 9:16 / 4:3) motion text audit thresholds shared
 * with desktop Chromium DOM audit (Batch 3C):
 * - Mild edge graze (4px < overflow <= 16px scaled) or slightly small caption
 *   (0.75 * floor <= fs < floor) stays `warning`.
 * - Severe clipping (> 16px scaled or >= 15% clipped area) or unreadable text
 *   (< 0.75 * floor) on non-backdrop layers escalates to blocking `error`.
 */
export function evaluateGradedTextAudit(
  input: GradedTextAuditInput,
): MotionAuditIssue[] {
  const issues: MotionAuditIssue[] = []
  const shortSide = Math.min(input.canvasWidth, input.canvasHeight)
  const minFontFloor = Math.max(12, Math.round(28 * (shortSide / 1080)))
  const minFontErrorFloor = Math.max(10, Math.round(minFontFloor * 0.75))
  const severeOverflowPx = Math.max(8, 16 * (shortSide / 1080))

  if (
    input.fontSizePx !== undefined &&
    Number.isFinite(input.fontSizePx) &&
    input.fontSizePx > 0 &&
    input.fontSizePx < minFontFloor
  ) {
    const severeFont =
      input.layer !== 'backdrop' && input.fontSizePx < minFontErrorFloor
    issues.push({
      code: 'text_below_floor',
      severity: severeFont ? 'error' : 'warning',
      frame: input.frame,
      objectId: input.objectId,
      message: severeFont
        ? `对象「${input.objectId}」文字实际字号 ${Math.round(input.fontSizePx)}px 低于可读阻断底线 ${minFontErrorFloor}px，请放大字号。`
        : `对象「${input.objectId}」文字实际字号 ${Math.round(input.fontSizePx)}px 低于手机端清晰建议线 ${minFontFloor}px。`,
    })
  }

  if (input.rect) {
    const { left, top, right, bottom } = input.rect
    const w = Math.max(0, right - left)
    const h = Math.max(0, bottom - top)
    const maxOver = Math.max(
      0,
      -left,
      -top,
      right - input.canvasWidth,
      bottom - input.canvasHeight,
    )
    if (maxOver > 4 && w > 0 && h > 0) {
      const visibleW = Math.max(
        0,
        Math.min(right, input.canvasWidth) - Math.max(left, 0),
      )
      const visibleH = Math.max(
        0,
        Math.min(bottom, input.canvasHeight) - Math.max(top, 0),
      )
      if (visibleW > 0 && visibleH > 0) {
        const clippedRatio = 1 - (visibleW * visibleH) / (w * h)
        const severeOverflow =
          input.layer !== 'backdrop' &&
          (maxOver > severeOverflowPx || clippedRatio >= 0.15)
        issues.push({
          code: 'bounds_overflow',
          severity: severeOverflow ? 'error' : 'warning',
          frame: input.frame,
          objectId: input.objectId,
          message: severeOverflow
            ? `对象「${input.objectId}」文字严重超出画布边界 ${Math.round(maxOver)}px（裁切 ${Math.round(clippedRatio * 100)}%），请收进画幅安全区。`
            : `对象「${input.objectId}」文字轻微超出画布边界 ${Math.round(maxOver)}px（可能被裁切）。`,
        })
      }
    }
  }
  return issues
}

interface WorkSession {
  work: MotionWork
  candidate: MotionScene
  target: MotionTarget
  scope: string
  turn: number
  controller: AbortController
  saving?: boolean
  inspectedSeq?: number
  inspectedMotion?: Pick<
    MotionInspectionResult,
    'staticDetected' | 'emptyDetected' | 'motionChanged'
  >
  blockingInspectIssues?: MotionAuditIssue[]
  pendingEnd?: { status: 'cancelled' | 'failed'; message: string }
}

interface MotionAuthoringOptions {
  inspect(ctx: MotionContext): Promise<MotionTarget>
  commit(
    ctx: MotionContext,
    target: MotionTarget,
    scene: MotionScene,
  ): Promise<{ revision?: number; generation?: number }>
  validate?(
    scene: MotionScene,
    frame: number,
    signal?: AbortSignal,
    options?: {
      validatedWorkId?: string
      canvas?: MotionCanvasSize
      assets?: Record<string, string>
    },
  ): Promise<MotionFrameValidationResult | void>
  inspectScene?(
    scene: MotionScene,
    options: {
      canvas: MotionCanvasSize
      frames: number[]
      probes?: MotionBeatProbe[]
      captions?: (MotionInspectionCaption | null)[]
      readingCaptions?: Record<number, MotionInspectionCaption>
      assets?: Record<string, string>
      includeMobileCheck?: boolean
      signal?: AbortSignal
    },
  ): Promise<MotionInspectionResult>
  resolveAssets?(
    ctx: MotionContext,
    target: MotionTarget,
    scene: MotionScene,
    signal?: AbortSignal,
  ): Promise<Record<string, string>>
  emit(sessionId: string, work: MotionWork): void
}

function fail(message: string, code: string): never {
  throw new EmperorError(message, code)
}
function ongoing(work?: MotionWork | null) {
  return work?.status === 'preparing' || work?.status === 'drawing'
}
function sameTarget(a: MotionTarget, b: MotionTarget) {
  return (
    a.liveRevision === b.liveRevision &&
    a.runId === b.runId &&
    a.project.projectId === b.project.projectId &&
    (a.runId
      ? a.generation === b.generation
      : a.project.revision === b.project.revision)
  )
}
export function motionTargetChanged(
  target: MotionTarget,
  message: string,
): never {
  const last = target.lastMutation ?? target.project.lastMutation
  fail(
    message +
      (last
        ? ` 最近一次修订 rev ${last.revision}，lastMutation.source=${last.source}（${last.summary}）。`
        : ' 旧版工程未记录最近修订来源。'),
    'motion_target_changed',
  )
}

function receipt(work: MotionWork) {
  return {
    workId: work.id,
    seq: work.seq,
    status: work.status,
    motionIntensity: work.motionIntensity,
    target: work.target,
    runId: work.runId,
    generation: work.generation,
    frame: work.frame,
    objectId: work.objectId,
  }
}

export function formatMotionProposalMarkdown(
  proposal: MotionProposalInput,
  currentCanvas?: {
    aspectRatio?: CanvasAspectRatio
    backdrop?: CanvasBackdrop
  },
): string {
  const modeLabels: Record<string, string> = {
    overlay: '浮层叠加（不动原画面）',
    stage: '全屏主动画',
    fullscreen: '全屏主动画',
    stage_pip: '主动画 + 口播人像小窗',
  }
  const pipLabels: Record<string, string> = {
    'right-portrait': '右侧人像卡',
    'corner-card': '角落竖卡',
    circle: '圆形头像窗',
    custom: '自定义人像窗',
  }
  const lines = [`动效建议：${proposal.summary}`]
  if (proposal.motionIntensity)
    lines.push('动效强度：' + motionIntensityLabels[proposal.motionIntensity])
  if (proposal.motionCoverage)
    lines.push(
      '覆盖范围：' +
        (proposal.motionCoverage === 'full' ? '全片' : '指定重点段'),
    )
  if (proposal.canvasChange) {
    const fromRatio = currentCanvas?.aspectRatio ?? '16:9'
    const backdropText =
      proposal.canvasChange.backdrop === 'blur'
        ? '（非动效口播段配柔和虚化底衬，无黑边）'
        : ''
    lines.push(
      `画幅调整：${fromRatio} → ${proposal.canvasChange.aspectRatio}${backdropText}${proposal.canvasChange.reason ? ` — ${proposal.canvasChange.reason}` : ''}`,
    )
  }
  for (const [index, scene] of proposal.scenes.entries()) {
    const end = scene.startSeconds + scene.durationSeconds
    const pipNote =
      normalizeMotionMode(scene.mode) === 'stage_pip'
        ? ` · ${pipLabels[scene.pipPreset ?? 'right-portrait'] ?? '右侧人像卡'}`
        : ''
    const lookNote = scene.look ? ` · ${scene.look}` : ''
    lines.push(
      `${index + 1}. ${scene.name}（${scene.startSeconds.toFixed(1)}s–${end.toFixed(1)}s · ${modeLabels[scene.mode] ?? scene.mode}${pipNote}${lookNote}）：${scene.intent}`,
    )
    for (const asset of scene.assetPlan ?? []) {
      if (asset.source === 'reuse') {
        lines.push(
          `复用素材 ${asset.key}（${asset.assetId}${asset.sourceTime !== undefined ? ' · 源 ' + asset.sourceTime + 's' : ''}）｜${asset.purpose}`,
        )
      } else {
        lines.push(
          `拟生成 ${asset.key}${asset.transparentBackground ? '（透明底）' : ''}｜${asset.purpose}。未生成时：${asset.fallback}`,
        )
      }
    }
  }
  return lines.join('\n')
}

/** Unfinished code lives in process memory. Only the final CAS crosses a persistence boundary. */
export class MotionAuthoring {
  private readonly sessions = new Map<string, WorkSession>()
  private readonly snapshots = new Map<string, MotionWork>()
  private readonly terminalReceipts = new Map<
    string,
    Map<string, ReturnType<typeof receipt>>
  >()
  private readonly left = new Set<string>()
  private readonly abandonedThroughTurn = new Map<string, number>()
  private readonly lastAttemptTurn = new Map<string, number>()
  private readonly locks = new Map<string, Promise<unknown>>()
  constructor(private readonly options: MotionAuthoringOptions) {}

  latest(sessionId: string) {
    return this.snapshots.get(sessionId) ?? null
  }
  isEditingLiveScene(sessionId: string, sceneId: string): boolean {
    const work = this.latest(sessionId)
    return work?.target === 'live' && ongoing(work) && work.sceneId === sceneId
  }
  private async serial<T>(id: string, action: () => Promise<T>) {
    const run = Promise.resolve(this.locks.get(id))
      .catch(() => undefined)
      .then(action)
    this.locks.set(id, run)
    try {
      return await run
    } finally {
      if (this.locks.get(id) === run) this.locks.delete(id)
    }
  }
  private publish(
    sessionId: string,
    entry: WorkSession,
    changes: Partial<MotionWork>,
  ) {
    entry.work = { ...entry.work, ...changes, seq: entry.work.seq + 1 }
    if (this.sessions.get(sessionId) !== entry) return receipt(entry.work)
    this.snapshots.set(sessionId, entry.work)
    if (!ongoing(entry.work)) {
      this.sessions.delete(sessionId)
      // A delayed cancel can arrive after another scene has already started.
      const finished =
        this.terminalReceipts.get(sessionId) ??
        new Map<string, ReturnType<typeof receipt>>()
      finished.set(entry.work.id, receipt(entry.work))
      this.terminalReceipts.set(sessionId, finished)
    }
    this.options.emit(sessionId, entry.work)
    return receipt(entry.work)
  }
  end(
    sessionId: string,
    message: string,
    status: 'cancelled' | 'failed' = 'cancelled',
  ) {
    const entry = this.sessions.get(sessionId)
    if (!entry || !ongoing(entry.work)) return
    entry.controller.abort()
    // The atomic rename can already be in flight. Its result determines which
    // terminal event agrees with the persisted project or draft.
    if (entry.saving) {
      entry.pendingEnd ??= { status, message }
      return
    }
    this.publish(sessionId, entry, entry.pendingEnd ?? { status, message })
  }
  checkRoute(sessionId: string, scope?: string) {
    const entry = this.sessions.get(sessionId)
    if (entry && entry.scope !== scope)
      this.end(sessionId, '模型已切换，动效制作已停止。')
  }
  forget(sessionId: string) {
    this.end(sessionId, '剪辑会话已关闭。')
    this.sessions.delete(sessionId)
    this.snapshots.delete(sessionId)
    this.terminalReceipts.delete(sessionId)
    this.left.delete(sessionId)
    this.lastAttemptTurn.delete(sessionId)
    this.abandonedThroughTurn.delete(sessionId)
  }
  async leave(sessionId: string, turn?: number) {
    // Fence synchronous callers before waiting for a pending validation or atomic write.
    this.left.add(sessionId)
    this.abandonedThroughTurn.set(
      sessionId,
      Math.max(
        this.abandonedThroughTurn.get(sessionId) ?? -1,
        this.lastAttemptTurn.get(sessionId) ?? -1,
        turn ?? -1,
      ),
    )
    this.end(sessionId, '已离开该工程，未完成的动效已取消。')
    await this.locks.get(sessionId)?.catch(() => undefined)
  }
  reopen(sessionId: string) {
    this.left.delete(sessionId)
  }
  private assertCurrentTurn(ctx: MotionContext) {
    if (
      this.left.has(ctx.sessionId) ||
      ctx.turn <= (this.abandonedThroughTurn.get(ctx.sessionId) ?? -1)
    )
      fail(
        '已离开原工程，请在当前工程发起新一轮动效制作。',
        'motion_workspace_left',
      )
  }
  private async sample(
    ctx: MotionContext,
    target: MotionTarget,
    scene: MotionScene,
    projectFrame: number,
    signal: AbortSignal,
    options?: { assets?: Record<string, string>; validatedWorkId?: string },
  ): Promise<MotionFrameValidationResult | void> {
    const local = motionFrameAt(scene, projectFrame / MOTION_FPS)
    if (local === null)
      fail('预览帧超出场景范围或原声锚点已丢失。', 'motion_frame_invalid')
    if (!this.options.validate)
      fail('当前环境未连接动效预览渲染器。', 'motion_renderer_unavailable')
    signal.throwIfAborted()
    const canvas = resolveCanvasSize(target.project.canvas)
    const resolvedAssets =
      options?.assets ??
      (scene.assets?.length
        ? await this.options.resolveAssets?.(ctx, target, scene, signal)
        : undefined)
    const result = await this.options.validate(scene, local, signal, {
      canvas: { width: canvas.width, height: canvas.height },
      ...(resolvedAssets ? { assets: resolvedAssets } : {}),
      ...(options?.validatedWorkId
        ? { validatedWorkId: options.validatedWorkId }
        : {}),
    })
    signal.throwIfAborted()
    return result
  }
  async begin(ctx: MotionContext, args: Begin) {
    this.assertCurrentTurn(ctx)
    this.lastAttemptTurn.set(ctx.sessionId, ctx.turn)
    return this.serial(ctx.sessionId, async () => {
      ctx.signal.throwIfAborted()
      const target = await this.options.inspect(ctx)
      ctx.signal.throwIfAborted()
      this.assertCurrentTurn(ctx)
      if (
        args.runId !== target.runId ||
        (target.runId
          ? args.expectedGeneration !== target.generation
          : args.expectedRevision !== target.project.revision)
      )
        motionTargetChanged(target, '时间线或精剪版本已变化，请重新读取工程。')
      const prior = target.project.motionScenes?.find(
        (s) => s.id === args.sceneId,
      )
      if ((prior?.version ?? 0) !== args.expectedVersion)
        fail('动效版本已变化，请重新读取场景。', 'motion_version_conflict')
      const existingWork = this.latest(ctx.sessionId)
      if (existingWork && ongoing(existingWork)) {
        if (args.replaceActiveDraft) {
          this.end(ctx.sessionId, '已按新请求替换前序未完成的动效草稿。')
        } else {
          fail(
            `请先完成或取消当前动效制作（activeWorkId=${existingWork.id}, sceneId=${existingWork.scene?.id ?? 'unknown'}, currentSeq=${existingWork.seq}；可调用 video_motion_cancel 取消或传 replaceActiveDraft:true 显式替换）。`,
            'motion_work_active',
          )
        }
      }
      const resolvedPip =
        args.mode === 'stage_pip'
          ? (args.pip ?? prior?.pip ?? defaultMotionPip('right-portrait'))
          : args.pip
      const candidate: MotionScene = {
        id: args.sceneId,
        motionIntensity: target.motionIntensity ?? 'medium',
        name: args.name,
        story: args.story,
        mode: args.mode,
        version: args.expectedVersion + 1,
        startFrame: args.startFrame,
        durationFrames: args.extendToProjectEnd
          ? motionDurationToProjectEnd(
              target.project,
              args.startFrame,
              args.durationFrames,
            )
          : args.durationFrames,
        sourceInFrame: args.sourceInFrame ?? prior?.sourceInFrame ?? 0,
        ...(prior?.posterFrame === undefined
          ? {}
          : { posterFrame: prior.posterFrame }),
        objects: prior?.objects ?? [],
        ...((args.scene3d ?? prior?.scene3d)
          ? { scene3d: args.scene3d ?? prior?.scene3d }
          : {}),
        ...(prior?.playback ? { playback: prior.playback } : {}),
        ...(args.anchor === null
          ? {}
          : { anchor: args.anchor ?? prior?.anchor }),
        ...(resolvedPip ? { pip: resolvedPip } : {}),
        ...(args.style !== undefined
          ? { style: args.style }
          : prior?.style !== undefined
            ? { style: prior.style }
            : {}),
        ...(args.defs !== undefined
          ? { defs: args.defs }
          : prior?.defs !== undefined
            ? { defs: prior.defs }
            : {}),
        ...(args.background !== undefined
          ? { background: args.background }
          : prior?.background !== undefined
            ? { background: prior.background }
            : {}),
        ...(args.hideProjectCaptions !== undefined
          ? { hideProjectCaptions: args.hideProjectCaptions }
          : prior?.hideProjectCaptions !== undefined
            ? { hideProjectCaptions: prior.hideProjectCaptions }
            : {}),
        ...(args.assets !== undefined
          ? { assets: args.assets }
          : prior?.assets !== undefined
            ? { assets: prior.assets }
            : {}),
        ...(args.cues !== undefined
          ? { cues: args.cues }
          : prior?.cues !== undefined
            ? { cues: prior.cues }
            : {}),
        ...(args.designBrief !== undefined
          ? { designBrief: args.designBrief }
          : prior?.designBrief !== undefined
            ? { designBrief: prior.designBrief }
            : {}),
      }
      const work: MotionWork = {
        id: randomUUID(),
        seq: this.latest(ctx.sessionId)?.seq ?? 0,
        sceneId: candidate.id,
        motionIntensity: candidate.motionIntensity,
        scene: null,
        status: 'preparing',
        target: target.runId ? 'draft' : 'live',
        ...(target.runId
          ? { runId: target.runId, generation: target.generation }
          : {}),
        frame: candidate.startFrame,
        endFrame: candidate.startFrame + candidate.durationFrames,
        message: '正在准备动效「' + candidate.name + '」。',
      }
      const entry: WorkSession = {
        work,
        candidate,
        target,
        scope: ctx.scope,
        turn: ctx.turn,
        controller: new AbortController(),
      }
      this.sessions.set(ctx.sessionId, entry)
      return this.publish(ctx.sessionId, entry, {})
    })
  }
  private entry(ctx: MotionContext, args: Step) {
    this.checkRoute(ctx.sessionId, ctx.scope)
    const item = this.sessions.get(ctx.sessionId)
    if (
      !item ||
      !ongoing(item.work) ||
      item.work.id !== args.workId ||
      item.turn !== ctx.turn ||
      item.work.seq !== args.expectedSeq
    )
      fail('制作步骤已过期，请读取当前动效进度。', 'motion_work_stale')
    return item
  }
  private async change<T>(
    ctx: MotionContext,
    step: Step,
    operation: 'object' | 'inspect' | 'finish',
    action: (entry: WorkSession, signal: AbortSignal) => Promise<T>,
  ) {
    return this.serial(ctx.sessionId, async () => {
      const entry = this.entry(ctx, step)
      const signal = AbortSignal.any([ctx.signal, entry.controller.signal])
      try {
        signal.throwIfAborted()
        const latest = await this.options.inspect(ctx)
        if (!sameTarget(entry.target, latest))
          motionTargetChanged(latest, '时间线或精剪草稿已更新。')
        signal.throwIfAborted()
        return await action(entry, signal)
      } catch (cause) {
        entry.saving = false
        const message = cause instanceof Error ? cause.message : String(cause)
        if (
          operation !== 'finish' &&
          !signal.aborted &&
          !(
            cause instanceof EmperorError &&
            cause.code === 'motion_target_changed'
          )
        ) {
          if (operation === 'inspect') throw cause
          throw new EmperorError(
            `${message}\n请修正本步对象或预览帧，再用原 workId=${step.workId}、expectedSeq=${step.expectedSeq} 重试 video_motion_object。`,
            cause instanceof EmperorError
              ? cause.code
              : 'motion_object_invalid',
            { cause },
          )
        }
        this.end(
          ctx.sessionId,
          signal.aborted ? '动效制作已中断。' : message,
          signal.aborted ? 'cancelled' : 'failed',
        )
        throw cause
      }
    })
  }
  object(ctx: MotionContext, args: z.infer<typeof motionObjectStepSchema>) {
    const stepReceivedAt = Date.now()
    return this.change(ctx, args, 'object', async (entry, signal) => {
      const incoming = args.objects ?? (args.object ? [args.object] : [])
      const objects = [...entry.candidate.objects]
      for (const item of incoming) {
        const index = objects.findIndex((o) => o.id === item.id)
        if (index < 0) objects.push(item)
        else objects[index] = item
      }
      const scene = this.checkedScene(entry.target.project, {
        ...entry.candidate,
        objects,
      })
      const markerFrame = incoming
        .flatMap((item) => item.markers)
        .map((m) => motionTimelineFrame(scene, m.frame))
        .find((f) => f !== null)
      const frame = args.frame ?? markerFrame ?? scene.startFrame
      const endFrame = args.endFrame ?? scene.startFrame + scene.durationFrames
      if (
        endFrame <= frame ||
        endFrame > scene.startFrame + scene.durationFrames
      )
        fail('试播结束帧必须在本幕内并晚于起点。', 'motion_frame_invalid')
      scene.posterFrame ??=
        motionFrameAt(scene, frame / MOTION_FPS) ?? undefined
      await this.sample(ctx, entry.target, scene, frame, signal, {
        validatedWorkId: entry.work.id,
      })
      const latest = await this.options.inspect({ ...ctx, signal })
      if (!sameTarget(entry.target, latest))
        motionTargetChanged(latest, '预览期间时间线已更新。')
      signal.throwIfAborted()
      entry.candidate = scene
      entry.inspectedSeq = undefined
      entry.inspectedMotion = undefined
      entry.blockingInspectIssues = undefined
      const lastObj = incoming[incoming.length - 1]!
      return this.publish(ctx.sessionId, entry, {
        scene,
        status: 'drawing',
        stepReceivedAt,
        objectId: lastObj.id,
        frame,
        endFrame,
        message:
          incoming.length > 1
            ? `正在批量绘制 ${incoming.length} 个对象（${incoming
                .map((o) => o.name)
                .join('、')
                .slice(0, 60)}）。`
            : '正在绘制「' + lastObj.name + '」。',
      })
    })
  }

  /**
   * Inspect the open candidate scene at key beats: runs automated DOM/legibility/collision
   * audit and returns a 2x2 contact sheet + 390px mobile preview when painter supports it.
   * Non-destructive: does NOT cancel the work session on warnings.
   */
  inspectWork(
    ctx: MotionContext,
    args: z.infer<typeof motionInspectStepSchema>,
  ) {
    return this.change(ctx, args, 'inspect', async (entry, signal) => {
      if (!entry.candidate.objects.length && !entry.candidate.scene3d)
        fail('请先绘制至少一个动效对象再审片。', 'motion_scene_empty')
      const scene = this.checkedScene(entry.target.project, entry.candidate)
      const plan = planMotionInspection(scene)
      const rawFrames = args.frames?.length ? args.frames : plan.displayFrames
      // Accept scene-local frame offsets (0 .. durationFrames - 1) seamlessly
      // when all supplied frames fall inside the scene's local duration.
      const looksLocal =
        Boolean(args.frames?.length) &&
        scene.startFrame > 0 &&
        rawFrames.every((f) => f >= 0 && f < scene.durationFrames) &&
        rawFrames.some((f) => f < scene.startFrame)
      const projectFrames = looksLocal
        ? rawFrames.map((f) => scene.startFrame + f)
        : rawFrames
      const localFrames: number[] = []
      for (const projectFrame of projectFrames) {
        const local = motionFrameAt(scene, projectFrame / MOTION_FPS)
        if (local === null)
          fail('审片帧超出动效场景范围。', 'motion_frame_invalid')
        localFrames.push(local)
      }
      const canvas = resolveCanvasSize(entry.target.project.canvas)
      const assets = scene.assets?.length
        ? await this.options.resolveAssets?.(ctx, entry.target, scene, signal)
        : undefined
      let result: MotionInspectionResult
      if (this.options.inspectScene) {
        const { captionAt, readingCaptions } = motionInspectionCaptions(
          entry.target.project,
          scene,
          plan.probes,
        )
        result = await this.options.inspectScene(scene, {
          captions: projectFrames.map(captionAt),
          readingCaptions,
          canvas: { width: canvas.width, height: canvas.height },
          frames: localFrames,
          probes: plan.probes,
          ...(assets ? { assets } : {}),
          includeMobileCheck: args.includeMobileCheck ?? true,
          signal,
        })
      } else {
        const hashes = new Set<string>()
        const issues: MotionAuditIssue[] = []
        let measuredPixels = 0
        let measuredHashes = 0
        let nonEmpty = 0
        const framesToCheck = new Set([
          ...projectFrames,
          ...plan.verificationFrames,
        ])
        for (const projectFrame of framesToCheck) {
          const check = await this.sample(
            ctx,
            entry.target,
            scene,
            projectFrame,
            signal,
            { assets },
          )
          if (check?.pixelHash) {
            hashes.add(check.pixelHash)
            measuredHashes++
          }
          if (check?.nonEmptyPixels !== undefined) {
            measuredPixels++
            if (check.nonEmptyPixels > 0) nonEmpty++
          }
          if (check?.issues?.length) issues.push(...check.issues)
        }
        result = {
          frames: localFrames,
          issues,
          motionChanged:
            hashes.size > 1 ? true : measuredHashes >= 2 ? false : undefined,
          staticDetected:
            measuredHashes === framesToCheck.size && measuredHashes >= 2
              ? scene.durationFrames >= 15 && hashes.size === 1
              : undefined,
          emptyDetected:
            nonEmpty > 0
              ? false
              : measuredPixels === framesToCheck.size
                ? true
                : undefined,
        }
      }
      if (scene.motionIntensity === 'high') {
        const painter = this.options.inspectScene
        const continuity = await inspectMotionContinuity(
          [scene],
          (scene.startFrame + scene.durationFrames) / MOTION_FPS,
          painter
            ? async (candidate, probes) => {
                const { readingCaptions } = motionInspectionCaptions(
                  entry.target.project,
                  candidate,
                  probes,
                )
                const audit = await painter(candidate, {
                  readingCaptions,
                  canvas,
                  frames: [probes[0]!.frame],
                  probes,
                  assets,
                  signal,
                  includeMobileCheck: false,
                })
                return audit.subjectChecks
              }
            : undefined,
          { startFrame: scene.startFrame, signal },
        )
        result.highIntensitySamples = {
          scope: 'scene',
          sampleIntervalSeconds: 1,
          samples: continuity.samples,
          passed: continuity.passed,
        }
      }
      const craftIssues = checkSceneCraft(scene, {
        width: canvas.width,
        height: canvas.height,
      })
      const mergedScenes = [
        ...(entry.target.project.motionScenes ?? []).filter(
          (other) => other.id !== scene.id,
        ),
        scene,
      ]
      for (const gap of findMotionTimelineGaps(mergedScenes)) {
        if (gap.beforeSceneId === scene.id || gap.afterSceneId === scene.id) {
          craftIssues.push({
            code: 'bounds_overflow',
            severity: 'warning',
            frame: gap.startFrame,
            message: gap.message,
          })
        }
      }
      if (craftIssues.length) {
        result = { ...result, issues: [...result.issues, ...craftIssues] }
      }
      const latest = await this.options.inspect({ ...ctx, signal })
      if (!sameTarget(entry.target, latest))
        motionTargetChanged(latest, '审片期间时间线已更新。')
      signal.throwIfAborted()
      const blocking = result.issues.filter(
        (issue) => issue.severity === 'error',
      )
      entry.blockingInspectIssues = blocking.length ? blocking : undefined
      entry.inspectedMotion = {
        staticDetected: result.staticDetected,
        motionChanged: result.motionChanged,
        emptyDetected: result.emptyDetected,
      }
      entry.inspectedSeq = entry.work.seq
      return {
        ...receipt(entry.work),
        canvas: { width: canvas.width, height: canvas.height },
        inspection: result,
      }
    })
  }

  private checkedScene(project: VideoProject, scene: MotionScene) {
    const checked = applyVideoProjectCommand(project, {
      type: 'upsertMotionScene',
      scene: motionSceneSchema.parse(scene),
    })
    return checked.project.motionScenes!.find((s) => s.id === scene.id)!
  }
  finish(ctx: MotionContext, args: Step) {
    return this.change(ctx, args, 'finish', async (entry, signal) => {
      if (entry.blockingInspectIssues?.length) {
        const detail = entry.blockingInspectIssues
          .slice(0, 3)
          .map(
            (i) =>
              `[${i.code}${i.objectId ? `:${i.objectId}` : ''}@f${i.frame}] ${i.message}`,
          )
          .join('；')
        fail(
          `动效审片存在 ${entry.blockingInspectIssues.length} 处阻断级缺陷，请修复并重新 video_motion_inspect 后再提交：${detail}`,
          'motion_craft_violation',
        )
      }
      if (this.options.inspectScene && entry.inspectedSeq !== entry.work.seq) {
        fail(
          '提交前必须先对最新绘制结果调用 video_motion_inspect 完成双审片并修复缺陷。',
          'motion_inspect_required',
        )
      }
      const scene = this.checkedScene(entry.target.project, entry.candidate)
      const canvas = resolveCanvasSize(entry.target.project.canvas)
      const last = scene.startFrame + scene.durationFrames - 1
      const sampleFrames = [
        ...new Set([
          scene.startFrame,
          Math.floor((scene.startFrame + last) / 2),
          last,
        ]),
      ]
      const assets = scene.assets?.length
        ? await this.options.resolveAssets?.(ctx, entry.target, scene, signal)
        : undefined
      const hashes = new Set<string>()
      let hashedFrames = 0
      let emptyCount = 0
      let sawContent = false
      const blockingIssues: MotionAuditIssue[] = checkSceneCraft(scene, {
        width: canvas.width,
        height: canvas.height,
      }).filter((issue) => issue.severity === 'error')
      const checkFrame = async (frame: number) => {
        const check = await this.sample(
          ctx,
          entry.target,
          scene,
          frame,
          signal,
          { assets },
        )
        if (check?.pixelHash) {
          hashes.add(check.pixelHash)
          hashedFrames++
        }
        if (check?.nonEmptyPixels === 0) emptyCount++
        if ((check?.nonEmptyPixels ?? 0) > 0) sawContent = true
        if (check?.issues?.length) {
          for (const issue of check.issues) {
            if (issue.severity === 'error') blockingIssues.push(issue)
          }
        }
      }
      for (const frame of sampleFrames) await checkFrame(frame)
      let checkedFrames = sampleFrames.length
      // A stroke can disappear before both the middle and last checkpoints.
      // Do the additional renders only when the current evidence is inconclusive.
      if (
        !entry.inspectedMotion?.motionChanged &&
        (hashes.size === 1 || emptyCount === checkedFrames)
      ) {
        for (const frame of planMotionInspection(scene).verificationFrames) {
          if (sampleFrames.includes(frame)) continue
          await checkFrame(frame)
          checkedFrames++
          if (hashes.size > 1) break
        }
      }
      const inspected = entry.inspectedMotion
      if (
        !sawContent &&
        inspected?.emptyDetected !== false &&
        (emptyCount === checkedFrames || inspected?.emptyDetected)
      ) {
        fail(
          '动效渲染结果为空白画面，请检查元素尺寸、定位、透明度与绘制逻辑后再提交。',
          'motion_empty_scene',
        )
      }
      const observedStatic =
        (hashedFrames >= 3 && hashes.size === 1) || inspected?.staticDetected
      if (
        scene.durationFrames >= 15 &&
        observedStatic &&
        hashes.size < 2 &&
        !inspected?.motionChanged
      ) {
        fail(
          '动效起幅、中幅、尾幅及关键节拍取样完全静止，请补充真实因果动态变化（拒绝静态贴图）后再提交。',
          'motion_static_scene',
        )
      }
      if (blockingIssues.length) {
        fail(
          `动效画面自检未通过：${blockingIssues.map((i) => i.message).join('；')}`,
          'motion_craft_violation',
        )
      }
      entry.saving = true
      const result = await this.options.commit(
        { ...ctx, signal },
        entry.target,
        scene,
      )
      return {
        ...this.publish(ctx.sessionId, entry, {
          scene,
          status: 'committed',
          ...(result.generation !== undefined
            ? { generation: result.generation }
            : {}),
          message: entry.target.runId
            ? '动效已加入精剪草稿。'
            : '动效已加入时间线。',
        }),
        ...result,
      }
    })
  }
  async cancel(ctx: MotionContext, args: Step) {
    const terminal = this.terminalReceipts.get(ctx.sessionId)?.get(args.workId)
    if (terminal) return { ...terminal }
    const entry = this.entry(ctx, args)
    this.end(ctx.sessionId, '动效制作已取消。')
    if (entry.saving)
      await this.locks.get(ctx.sessionId)?.catch(() => undefined)
    return receipt(entry.work)
  }
}
