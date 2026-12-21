import { resolvePictureBoundaries } from './picture-boundaries'
import {
  narrativeAnswerer,
  narrativePageSchema,
  narrativePreviewFields,
  narrativeWriteFields,
  requireReviewedSplices,
  type NarrativeReview,
} from './narrative-review'
import { masterAudioReceipt } from './master-audio-receipt'
import { z } from 'zod'
import { imageDimensions } from '../attachments/image-dimensions'
import type { AttachmentStore } from '../attachments/store'
import type { SessionHandle as Agent } from '../harness/session-handle'
import {
  defineTool,
  ToolError,
  type ToolDefinition,
  type ToolRunContext,
} from '../harness/tools/definition'
import type { ContentBlock } from '../types/messages'
import { messageText } from '../types/messages'

export type PlanReviewOutcome =
  | { kind: 'approved' }
  | { kind: 'keep-planning'; feedback?: string }
  | { kind: 'cancelled' }
  | { kind: 'unavailable' }
import type { FrameResult, VideoAnalysisService } from './analysis/service'
import {
  buildEvidenceSheets,
  framesPerEvidenceSheet,
  maxEvidenceFrames,
} from './analysis/evidence-sheets'
import { buildSubtitleCues, type TranscriptSegment } from './analysis/captions'
import {
  readVideoSequence,
  skimFps,
  videoPageSeconds,
} from './analysis/video-sequence'
import { readDraftFrames } from './draft-review'
import {
  draftDeliverySchema,
  editTreatmentSchema,
  type EditRecipient,
  type EditRunService,
} from './edit-run'
import type { SavedEditingBrief } from './editing-brief'
import { sourceNoteInputSchema, sourceNoteQuerySchema } from './source-notes'
import { agentEditCommandSchema } from './agent-edit-commands'
import { detectSpeechIssues } from './speech-cleanup'
import { clipTimelineDuration, resolveCaptionStyle } from './timeline'
import { queryTimeline, timelineQueryFields } from './timeline-query'

export interface PrecisionToolOptions {
  onMediaStage?: import('./project-tool-types').VideoProjectToolDeps['onMediaStage']
  narrativeQuestions?: Pick<
    import('../harness/questions/service').UserQuestionService,
    'ask'
  >
  runs: EditRunService
  analysis: VideoAnalysisService
  start(
    sessionId: string,
    brief: string,
    mode: 'new' | 'revise_treatment',
  ): ReturnType<EditRunService['create']>
  reviewPlan(
    agent: Agent,
    context: ToolRunContext,
    plan: string,
    narrativeReview?: NarrativeReview,
  ): Promise<PlanReviewOutcome>
  attachments: AttachmentStore
  recipient(agent: Agent): EditRecipient | null
}

const second = z.number().finite().nonnegative().max(86400)
const id = z.string().trim().min(1).max(128)
const previewTimes = z.array(second).min(1).max(maxEvidenceFrames)
const generation = z.number().int().nonnegative()
const videoPage = {
  mode: z.enum(['skim', 'detail']).default('detail'),
  start: second.optional(),
  end: second.optional(),
  fps: z.union([z.literal(2), z.literal(4), z.literal(8)]).default(2),
  speech: z.boolean().default(true),
}
const unit = z.number().finite().min(0).max(1)
const region = z
  .object({ x: unit, y: unit, width: unit, height: unit })
  .strict()
  .refine(
    (r) =>
      r.width > 0 && r.height > 0 && r.x + r.width <= 1 && r.y + r.height <= 1,
  )

function coerceNumericValue(value: unknown): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.length > 0) {
      const parsed = Number(trimmed)
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return value
}

function withNumericCoercion<A>(
  tool: ToolDefinition<A>,
  scalarFields: readonly string[],
  arrayFields: readonly string[] = [],
): ToolDefinition<A> {
  return {
    ...tool,
    parse(raw: unknown): A {
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        const record = { ...(raw as Record<string, unknown>) }
        for (const key of scalarFields) {
          if (key in record) record[key] = coerceNumericValue(record[key])
        }
        for (const key of arrayFields) {
          if (Array.isArray(record[key]))
            record[key] = record[key].map(coerceNumericValue)
        }
        return tool.parse(record)
      }
      return tool.parse(raw)
    },
  }
}

function setup(deps: PrecisionToolOptions, context: ToolRunContext) {
  const agent = context.agent
  if (!agent)
    throw new ToolError('缺少工作区会话。', 'workspace_session_required')
  const recipient = deps.recipient(agent)
  if (!recipient)
    throw new ToolError(
      '当前模型无法查看视觉证据。',
      'edit_run_vision_required',
    )
  return {
    agent,
    sessionId: agent.id,
    recipient,
    scope: recipient.scope,
    signal: context.signal,
  }
}

function imageResult(
  attachments: AttachmentStore,
  scope: string,
  label: string,
  frames: readonly { time: number; bytes: Buffer }[],
  comment: Record<string, unknown>,
): { content: ContentBlock[] } {
  if (!frames.length)
    throw new ToolError('指定时间没有可读取的画面。', 'frames_unavailable')
  const content: ContentBlock[] = [
    {
      type: 'text',
      text: JSON.stringify({
        framesInOrder: frames.map((frame) => frame.time),
        ...comment,
      }),
    },
  ]
  for (const frame of frames) {
    const stored = attachments.save({
      raw: frame.bytes,
      name: `${label}-${frame.time.toFixed(3)}.jpg`,
      mime: 'image/jpeg',
    })
    const size = imageDimensions(frame.bytes)
    content.push({
      type: 'image',
      recipientScope: scope,
      attachment: {
        attachmentId: stored.id,
        mediaType: stored.mime,
        bytes: stored.size,
        ...(size ?? {}),
      },
    })
  }
  return { content }
}

function approvalReason(
  treatment: z.infer<typeof editTreatmentSchema>,
  scopeLabel: string,
  projectBrief?: SavedEditingBrief,
): string {
  const labels = {
    camera: '运镜',
    captions: '字幕',
    pacing: '节奏',
    motion: '动效',
    palette: '色板',
    audio: '声音',
  } as const
  return [
    '执行这次自主精剪。精剪稿经本机试渲染与回看后，一次性交付到编辑器。',
    `思路：${treatment.summary}`,
    ...(treatment.sections?.length
      ? [`段落安排：${treatment.sections.join(' → ')}`]
      : []),
    ...(treatment.mustKeep.length
      ? [`必须保留：${treatment.mustKeep.join('、')}`]
      : []),
    `节奏：${treatment.pacing}`,
    `画面：${treatment.picture}`,
    ...(treatment.referencePlan
      ? [
          `参考片 ${treatment.referencePlan.referencePath}，${treatment.referencePlan.timeRange.start}–${treatment.referencePlan.timeRange.end} 秒。`,
          `借鉴 ${treatment.referencePlan.dimensions.map((key) => labels[key]).join('、')}；目标 ${treatment.referencePlan.targetScope.start}–${treatment.referencePlan.targetScope.end} 秒；保持 ${treatment.referencePlan.preservedElements.map((key) => labels[key]).join('、') || '其余内容'}。`,
        ]
      : []),
    treatment.captionPolicy === 'locked'
      ? '字幕：保持现有样式，复检字号、对比度、安全区和遮挡。'
      : '字幕：自动选择和复检字号、文字颜色、位置、背景和描边，遵守指定的样式要求。',
    ...(treatment.speechAnchors?.length
      ? [
          `保留原声复检点：${treatment.speechAnchors.map(({ text }) => text).join(' / ')}`,
        ]
      : []),
    ...(treatment.excludedAssetIds?.length
      ? [`本轮排除素材：${treatment.excludedAssetIds.length} 项`]
      : []),
    ...(treatment.motionCoverage
      ? [
          '覆盖范围：' +
            (treatment.motionCoverage === 'full' ? '全片' : '指定重点段'),
        ]
      : []),
    ...(treatment.motionPlan?.length
      ? [
          `动效编排：\n${treatment.motionPlan.map((item, i) => `  ${i + 1}. ${item}`).join('\n')}`,
        ]
      : []),
    ...(projectBrief
      ? [
          `这次确认会写入 editing-brief.md 第 ${projectBrief.revision} 版。\n\n${projectBrief.markdown}`,
        ]
      : []),
    `模型：${scopeLabel}`,
  ].join('\n')
}

export function createPrecisionTools(deps: PrecisionToolOptions) {
  async function evidenceResult(
    scope: string,
    label: string,
    frames: FrameResult[],
    metadata: Record<string, unknown>,
    signal: AbortSignal,
    ffmpegPath?: string,
  ) {
    if (frames.length <= framesPerEvidenceSheet)
      return imageResult(deps.attachments, scope, label, frames, metadata)
    const executable = ffmpegPath ?? (await deps.analysis.status()).ffmpegPath
    if (!executable) throw new ToolError('没有找到 ffmpeg。', 'ffmpeg_missing')
    const sheets = await buildEvidenceSheets(frames, executable, signal)
    return imageResult(deps.attachments, scope, `${label}-sheet`, sheets, {
      ...metadata,
      framesInOrder: frames.map((frame) => frame.time),
      sheets: sheets.map(({ rows, columns, times }) => ({
        rows,
        columns,
        times,
      })),
    })
  }

  const start = defineTool({
    name: 'video_start_precision_edit',
    category: 'editing',
    description:
      'Hand the current user request to the full editing workflow in this same conversation. Choose this for whole-film editorial judgment, continuous source review, a treatment and a reviewed draft. For a local cut, caption or motion edit use direct tools. Call alone. Use revise_treatment for user feedback on a declined treatment.',
    input: z
      .object({ mode: z.enum(['new', 'revise_treatment']).default('new') })
      .strict(),
    execute: async ({ mode }, context) => {
      const { agent, sessionId, signal } = setup(deps, context)
      let messageId: string | undefined
      let brief = ''
      for (let index = agent.session.events.length - 1; index >= 0; index--) {
        const event = agent.session.events[index]!
        if (
          !messageId &&
          event.type === 'user/message' &&
          event.data.source.kind === 'user'
        ) {
          messageId = event.data.id
          brief = messageText(event.data)
        } else if (
          event.type === 'host/user-meta' &&
          event.data.messageId === messageId
        ) {
          brief = event.data.displayContent || brief
          break
        }
      }
      if (!messageId)
        throw new ToolError(
          '没有可交接的用户消息。',
          'edit_run_message_missing',
        )
      // The same session keeps the original image blocks, attachment text, skills and reference snapshots.
      signal.throwIfAborted()
      const status = await deps.start(sessionId, brief, mode)
      context.concludeTurn()
      return JSON.stringify({ runId: status.runId, state: status.state })
    },
  })
  const analyze = defineTool({
    name: 'video_analyze_workspace',
    description:
      'Inspect a precision edit. Set measureMasterAudio=true for whole-draft LUFS, true peak, range, gain and encoded readback. Call with {} first for source, output and unresolved file inventory, notesSummary, referenceFiles, the saved editingBrief, and draft version. Only pass referencePath using an exact path from the returned referenceFiles list. Filter draft timeline with timelineStart/End, trackIds, sourceAssetIds, clipIds or cameraIds. cameraClips includes each target, interval and framing. Each clip has separate sourceRange and timelineRange. Select assetId and source start/end for measured audio, transcript evidence IDs and screen changes. Use includeTokens for precise cut boundaries.',
    category: 'editing',
    input: z
      .object({
        assetId: id.optional(),
        start: second.optional(),
        end: second.optional(),
        assetOffset: z.number().int().min(0).max(2000).default(0),
        ...timelineQueryFields,
        measureMasterAudio: z.boolean().optional(),
        includeTokens: z.boolean().default(false),
        narrativePage: narrativePageSchema.optional(),
        referencePath: z.string().min(1).max(1024).optional(),
        compareReference: z
          .boolean()
          .optional()
          .describe(
            'Return three source/draft frame pairs from the active referencePlan after rendering this generation.',
          ),
      })
      .strict(),
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const { sessionId, scope, signal } = setup(deps, context)
      if (args.narrativePage)
        return JSON.stringify(
          await deps.runs.narrativePage(sessionId, scope, args.narrativePage),
        )
      const snapshot = await deps.runs.source(sessionId, scope)
      if (args.compareReference) {
        const plan = snapshot.project.referencePlan
        const asset =
          plan &&
          snapshot.project.assets.find(
            (a) => a.kind === 'video' && a.path === plan.referencePath,
          )
        if (!plan || !asset)
          throw new ToolError(
            '当前草稿没有可读取的参考片计划。',
            'edit_reference_missing',
          )
        const reviewed = await deps.runs.reviewedPath(sessionId, scope)
        if (
          reviewed.generation !== snapshot.generation ||
          reviewed.runId !== snapshot.runId
        )
          throw new ToolError(
            '草稿已变化，请重新读取参考计划。',
            'draft_generation_changed',
          )
        if (plan.targetScope.end > reviewed.duration + 0.001)
          throw new ToolError(
            '目标时段超出本版审片时长。',
            'evidence_range_invalid',
          )
        const sample = ({ start, end }: { start: number; end: number }) =>
          [0, 0.5, 0.9].map((f) => start + (end - start) * f)
        const [source, target] = await Promise.all([
          deps.analysis.frames(
            snapshot.projectPath,
            asset,
            sample(plan.timeRange),
            signal,
          ),
          readDraftFrames(
            reviewed.path,
            reviewed.ffmpegPath,
            sample(plan.targetScope),
            signal,
          ),
        ])
        if (source.length !== 3 || target.length !== 3)
          throw new ToolError(
            '无法取得完整的参考片与目标画面对照。',
            'frames_unavailable',
          )
        const latest = await deps.runs.reviewedPath(sessionId, scope)
        if (
          latest.runId !== reviewed.runId ||
          latest.generation !== reviewed.generation ||
          latest.fingerprint !== reviewed.fingerprint
        )
          throw new ToolError(
            '草稿已变化，请重新读取参考计划。',
            'draft_generation_changed',
          )
        return imageResult(
          deps.attachments,
          scope,
          '参考对照',
          source.flatMap((frame, i) => [frame, target[i]!]),
          {
            runId: reviewed.runId,
            generation: reviewed.generation,
            referencePlan: plan,
            pairs: source.map((frame, i) => ({
              reference: frame.time,
              target: target[i]!.time,
            })),
            imageOrder: '每组先参考片、后当前审片。',
          },
        )
      }
      if (args.referencePath) {
        return JSON.stringify(
          await deps.runs.reference(sessionId, scope, args.referencePath),
        )
      }
      if (!args.assetId) {
        const { project, missingAssetIds } = snapshot
        return JSON.stringify({
          name: project.name,
          revision: project.revision,
          runId: snapshot.runId,
          generation: snapshot.generation,
          coverage: snapshot.coverage,
          notesSummary: snapshot.notesSummary,
          editingBrief: snapshot.editingBrief,
          proposedReferencePlan: snapshot.proposedReferencePlan,
          inventory: snapshot.inventory && {
            sourceAssetIds:
              snapshot.sourceAssetIds ??
              project.assets.map((asset) => asset.id),
            ...snapshot.inventory,
          },
          transcriptionProvider: snapshot.transcriptionProvider,
          ...queryTimeline(project, args),
          assets: project.assets
            .slice(args.assetOffset, args.assetOffset + 80)
            .map(({ linkedSource, ...asset }) => ({
              ...asset,
              ...(linkedSource ? { storage: 'linked' } : {}),
            })),
          ...(args.measureMasterAudio &&
            (await masterAudioReceipt(
              snapshot,
              signal,
              (await deps.analysis.status()).ffmpegPath,
            ))),
          masterLoudness: project.masterLoudness ?? null,
          canvas: project.canvas,
          captionStyle: resolveCaptionStyle(project.captionStyle),
          totalAssets: project.assets.length,
          missingAssetIds,
          referenceFiles: await deps.runs.references(sessionId, scope),
          productionArtifacts: await deps.runs.productionArtifacts(
            sessionId,
            scope,
          ),
        })
      }
      const asset = snapshot.project.assets.find(
        (item) => item.id === args.assetId,
      )
      if (!asset)
        throw new ToolError(
          `找不到工作区素材「${args.assetId}」。请先调用 video_analyze_workspace({}) 获取完整 UUID，切勿截断或拼接素材 ID。`,
          'asset_not_found',
        )
      if (snapshot.missingAssetIds?.includes(asset.id))
        throw new ToolError('素材已离线。', 'asset_missing')
      const evidence = await deps.analysis
        .inspectEvidence(snapshot, asset, {
          signal,
          start: args.start,
          end: args.end,
          expectedProvider: snapshot.transcriptionProvider,
        })
        .catch(async (cause: unknown) => {
          if (
            cause instanceof Error &&
            (cause as { code?: string }).code === 'fun_asr_account_unavailable'
          )
            await deps.runs.pauseForTranscription(sessionId, cause.message)
          throw cause
        })
      const hasTranscript = evidence.events.some(
        (event) => event.kind === 'transcript',
      )
      if (hasTranscript) await deps.runs.noteSourceSpeech(sessionId, scope)
      const sourceEvidence = await deps.runs.recordSourceEvidence(
        sessionId,
        scope,
        snapshot.runId,
        asset.id,
        [
          { kind: 'audio', start: evidence.start, end: evidence.end },
          ...(hasTranscript
            ? [
                {
                  kind: 'transcript' as const,
                  start: evidence.start,
                  end: evidence.end,
                },
              ]
            : []),
        ],
        signal,
      )
      const speechSegments = evidence.events
        .filter(
          (event) =>
            event.kind === 'transcript' && typeof event.text === 'string',
        )
        .map((event) => ({
          start: event.start,
          end: event.end,
          text: event.text!,
        }))
      const speechTokens = evidence.events
        .filter(
          (event) => event.kind === 'token' && typeof event.text === 'string',
        )
        .map((event) => ({
          start: event.start,
          end: event.end,
          text: event.text!,
          ...(event.confidence !== undefined
            ? { confidence: event.confidence }
            : {}),
        }))
      const audioPauses = evidence.events
        .filter((event) => event.kind === 'pause')
        .map((event) => ({ start: event.start, end: event.end }))
      const speechIssues = hasTranscript
        ? detectSpeechIssues(
            { segments: speechSegments, tokens: speechTokens },
            evidence.duration,
            {
              assetId: asset.id,
              windowStart: evidence.start,
              windowEnd: evidence.end,
              audioPauses,
            },
          )
        : []
      return JSON.stringify({
        ...evidence,
        sourceEvidence,
        events: evidence.events.filter((event) =>
          args.includeTokens
            ? event.kind !== 'energy'
            : event.kind !== 'token' && event.kind !== 'energy',
        ),
        speechSummary: {
          total: speechIssues.length,
          high: speechIssues.filter((i) => i.confidence === 'high').length,
          medium: speechIssues.filter((i) => i.confidence === 'medium').length,
        },
        speechIssues: speechIssues.slice(0, 150),
        // Keep signal context alongside measured speech and scene boundaries.
        energySample: evidence.events
          .filter((event) => event.kind === 'energy')
          .filter((_, index) => index % 10 === 0)
          .slice(0, 30),
      })
    },
  })

  const video = defineTool({
    name: 'video_read_video',
    description:
      'Watch ordered, timestamped video from a source or the latest rendered draft. Use skim for a 32s overview in one contact sheet (one sample per 4s plus scene changes). With no start, skim resumes at the first unread interval. Use detail (default 2 fps, optionally 4 or 8) for candidate cuts, short actions, and final review. Explicit start allows reinspection. Follow nextStart until null; use video_read_evidence for native detail.',
    category: 'editing',
    input: z
      .object({
        from: z.enum(['source', 'draft']),
        assetId: id.optional(),
        ...videoPage,
      })
      .strict()
      .refine((args) => (args.from === 'source') === Boolean(args.assetId), {
        message: '只有查看源片时需要填写素材 ID。',
      }),
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const { sessionId, scope, signal } = setup(deps, context)
      const target = await deps.runs.visualTarget(
        sessionId,
        scope,
        args.from === 'source'
          ? { from: 'source', assetId: args.assetId! }
          : { from: 'draft' },
      )
      const requestedEnd = args.end ?? target.duration
      const rangeEnd =
        requestedEnd >= target.duration - 0.001 ? target.duration : requestedEnd
      const skim = args.mode === 'skim'
      const fps = skim ? skimFps : args.fps
      const requestedStart = args.start ?? 0
      if (rangeEnd <= requestedStart)
        throw new ToolError(
          '查看范围须位于视频时长内。',
          'evidence_range_invalid',
        )
      const unread = target.unread.find(
        (range) => range.end > requestedStart && range.start < rangeEnd,
      )
      if (skim && args.start === undefined && !unread)
        return JSON.stringify({
          mode: args.mode,
          runId: target.runId,
          generation: target.generation,
          assetId: target.assetId,
          alreadyRead: true,
          rangeEnd,
          nextStart: null,
        })
      const start = args.start ?? (skim ? unread!.start : 0)
      const gapEnd =
        skim && unread && start >= unread.start ? unread.end : rangeEnd
      const end = Math.min(rangeEnd, gapEnd, start + videoPageSeconds(fps))
      const page = await readVideoSequence({
        ffmpegPath: target.ffmpegPath,
        path: target.mediaPath,
        start,
        end,
        fps,
        signal,
      })
      const noFrames = page.sheets.length === 0
      const timedSpeech = args.speech
        ? await deps.analysis
            .transcribe(
              target.projectPath,
              target.sourceAsset ?? {
                id:
                  target.assetId ??
                  `draft-${target.runId}-${target.generation}`,
                path: target.relativePath,
                kind: 'video',
                displayName: '连续画面',
                duration: target.duration,
                width: null,
                height: null,
              },
              {
                signal,
                preferTokens: true,
                expectedProvider: target.transcriptionProvider,
              },
            )
            .then((result) => ({
              segments: result.segments.filter(
                (item) => item.end > page.start && item.start < page.end,
              ),
            }))
            .catch((cause: unknown) => {
              signal?.throwIfAborted()
              return {
                unavailable:
                  cause instanceof Error ? cause.message : String(cause),
              }
            })
        : undefined
      signal?.throwIfAborted()
      const nextUnread =
        skim &&
        target.unread.find(
          (range) => range.end > page.end && range.start < rangeEnd,
        )
      const nextStart = skim
        ? nextUnread
          ? Math.max(page.end, nextUnread.start)
          : null
        : page.end < rangeEnd
          ? page.end
          : null
      const info = {
        timebase:
          args.from === 'source' ? 'source_seconds' : 'timeline_seconds',
        assetId: target.assetId,
        generation: target.generation,
        mode: args.mode,
        fps,
        page: { start: page.start, end: page.end },
        nextStart,
        rangeEnd,
        noFrames,
        sheets: page.sheets.map(({ columns, rows, times }) => ({
          columns,
          rows,
          times,
        })),
        timedSpeech,
      }
      const result = noFrames
        ? { content: [{ type: 'text', text: '' } as ContentBlock] }
        : imageResult(
            deps.attachments,
            scope,
            target.assetId ?? 'draft-sequence',
            page.sheets,
            info,
          )
      const coverage = await deps.runs.recordVisualCoverage(
        sessionId,
        scope,
        target,
        page.start,
        page.end,
        start,
        rangeEnd,
        {
          signal,
          noFrames,
          heardSpeech: Boolean(
            timedSpeech &&
            'segments' in timedSpeech &&
            timedSpeech.segments.length,
          ),
        },
      )
      const sourceEvidence =
        target.assetId &&
        (await deps.runs.recordSourceEvidence(
          sessionId,
          scope,
          target.runId,
          target.assetId,
          [
            ...(!noFrames
              ? [{ kind: 'frame' as const, start: page.start, end: page.end }]
              : []),
            ...(timedSpeech &&
            'segments' in timedSpeech &&
            timedSpeech.segments.length
              ? [
                  {
                    kind: 'transcript' as const,
                    start: page.start,
                    end: page.end,
                  },
                ]
              : []),
          ],
          signal,
        ))
      const metadata = result.content[0]
      if (metadata?.type === 'text')
        metadata.text = JSON.stringify({ ...info, coverage, sourceEvidence })
      return result
    },
  })

  const evidence = defineTool({
    name: 'video_read_evidence',
    description:
      'Read up to 12 ordered checkpoints from source or latest rendered draft. More than 6 decoded frames are grouped into 2-column, 3-row contact sheets with timecodes in reading order. For native pixels request fullResolution with up to 6 times. Optional source region selects a detail. Read draft review targets before finishing.',
    category: 'editing',
    input: z
      .object({
        from: z.enum(['source', 'draft']),
        assetId: id.optional(),
        times: previewTimes,
        region: region.optional(),
        speech: z.boolean().default(false),
        fullResolution: z.boolean().default(false),
      })
      .strict()
      .refine(
        (args) =>
          args.from === 'source'
            ? Boolean(args.assetId) && !args.speech
            : !args.assetId && !args.region,
        {
          message: '源片支持素材和裁剪区，草稿支持成片转写。',
        },
      ),
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const { sessionId, scope, signal } = setup(deps, context)
      if (args.from === 'source') {
        const snapshot = await deps.runs.source(sessionId, scope)
        const asset = snapshot.project.assets.find(
          (item) => item.id === args.assetId,
        )
        if (!asset)
          throw new ToolError(
            `找不到素材「${args.assetId}」。请先调用 video_analyze_workspace({}) 获取完整 UUID，切勿截断或拼接素材 ID。`,
            'asset_missing',
          )
        if (snapshot.missingAssetIds?.includes(asset.id))
          throw new ToolError('素材已离线或不可用。', 'asset_missing')
        const frames = await deps.analysis.frames(
          snapshot.projectPath,
          asset,
          args.times,
          signal,
          args.region,
          args.fullResolution,
        )
        const result = await evidenceResult(
          scope,
          asset.id,
          frames,
          {
            timebase: 'source_seconds',
            assetId: asset.id,
            assetName: asset.displayName,
            region: args.region,
          },
          signal,
        )
        const sourceEvidence = await deps.runs.recordSourceEvidence(
          sessionId,
          scope,
          snapshot.runId,
          asset.id,
          frames.map(({ time }) => ({ kind: 'frame', start: time, end: time })),
          signal,
        )
        const metadata = result.content[0]
        if (metadata?.type === 'text')
          metadata.text = JSON.stringify({
            ...JSON.parse(metadata.text),
            sourceEvidence,
          })
        return result
      }
      const {
        path,
        ffmpegPath,
        generation,
        duration,
        projectPath,
        relativePath,
        runId,
        transcriptionProvider,
      } = await deps.runs.reviewedPath(sessionId, scope)
      if (args.times.some((time) => time >= duration))
        throw new ToolError('取证时间超出草稿范围。', 'evidence_range_invalid')
      const frames = await readDraftFrames(
        path,
        ffmpegPath,
        args.times,
        signal,
        args.fullResolution,
      )
      const renderedSpeech = args.speech
        ? await deps.analysis
            .transcribe(
              projectPath,
              {
                id: `draft-${runId}-${generation}`,
                kind: 'video',
                path: relativePath,
                displayName: '精剪预览',
                duration,
                width: null,
                height: null,
              },
              { signal, expectedProvider: transcriptionProvider },
            )
            .then((transcript) => ({
              segments: transcript.segments.filter((segment) =>
                args.times.some(
                  (time) => segment.start < time + 3 && segment.end > time - 3,
                ),
              ),
            }))
            .catch((cause: unknown) => {
              signal?.throwIfAborted()
              return {
                unavailable:
                  cause instanceof Error ? cause.message : String(cause),
              }
            })
        : undefined
      const result = await evidenceResult(
        scope,
        'draft',
        frames,
        {
          timebase: 'timeline_seconds',
          generation,
          renderedSpeech,
        },
        signal,
        ffmpegPath,
      )
      signal?.throwIfAborted()
      await deps.runs.recordReviewFrames(
        sessionId,
        scope,
        frames.map((frame) => frame.time),
        generation,
      )
      return result
    },
  })

  const propose = defineTool({
    name: 'video_propose_treatment',
    description:
      'After examining source evidence, present one editorial treatment for the user to approve. For large multi-asset projects, you may pass excludedAssetIds for unused/rejected takes and propose after sampling representative assets with saved notes (any footage staged later still requires video_read_video coverage first). captionPolicy defaults to auto. Use locked when asked to keep the existing caption style. Record any specific new style requirements in mustKeep. Supply projectBrief for initial reusable project guidance or if the user asks to change long-term guidance. Omit projectBrief for temporary changes to an already documented project. Approval covers the proposed Markdown and all compatible draft work.' +
      ' Use captionPolicy=auto for requested global or individual cue style changes. locked preserves the existing effective style on every cue. fixedCaptionStyle applies to every cue; keep properties that vary between cues out of it.',
    category: 'editing',
    input: editTreatmentSchema.extend({
      generation: generation.optional(),
      narrativeReviewId: narrativeWriteFields.narrativeReviewId,
    }),
    isConcurrencySafe: () => false,
    execute: async (
      { narrativeReviewId, generation, ...treatment },
      context,
    ) => {
      const { agent, sessionId, scope, recipient, signal } = setup(
        deps,
        context,
      )
      const narrativeReview = treatment.beats?.length
        ? await deps.runs.treatmentNarrative(sessionId, scope, treatment)
        : undefined
      if (
        (narrativeReview || narrativeReviewId) &&
        narrativeReview?.proposalId !== narrativeReviewId
      )
        return JSON.stringify({
          approved: false,
          narrativeReview,
          instruction:
            '请通读源稿和候选稿，修复叙事后重新预演。确认无误时携带本次 narrativeReviewId 和同一版方案提交，宿主将统一询问一次。',
        })
      if (narrativeReview) requireReviewedSplices(narrativeReview)
      const proposal = await deps.runs.propose(
        sessionId,
        scope,
        {
          ...treatment,
          captionPolicy: treatment.captionPolicy ?? 'auto',
        },
        generation,
      )
      const reason = approvalReason(
        proposal.treatment ?? treatment,
        recipient.label,
        proposal.editingBriefChange,
      )
      signal.throwIfAborted()
      const result = await deps.reviewPlan(
        agent,
        context,
        `# 精剪方案

${reason}`,
        narrativeReview,
      )
      if (result.kind === 'keep-planning') {
        await deps.runs.reviseProposal(
          sessionId,
          proposal.runId,
          result.feedback ?? '',
        )
        return JSON.stringify({
          approved: false,
          feedback: result.feedback,
          instruction: '根据反馈调整剪辑思路，再提交审阅。',
        })
      }
      const approved = result.kind === 'approved'
      if (result.kind === 'cancelled' && !signal.aborted)
        context.concludeTurn('plan-dismissed')
      const status = await deps.runs.decide(
        sessionId,
        proposal.runId,
        approved ? 'allowed-once' : 'rejected',
        narrativeReview?.proposalId,
      )
      return JSON.stringify({
        approved: status.state === 'rough_cut',
        status,
      })
    },
  })

  const adjustAnchor = defineTool({
    name: 'video_adjust_speech_anchor',
    description:
      'Tighten the start of an approved protected source quote to its clean retake. Use the exact source anchor interval, current runId/generation and clean first word time. Host verifies source word-level ASR, keeps the end fixed and records both versions. Rerun draft review after success.',
    category: 'editing',
    input: z
      .object({
        runId: id,
        generation,
        assetId: id,
        start: second,
        end: second,
        cleanStart: second,
      })
      .strict()
      .refine((p) => p.start < p.cleanStart && p.cleanStart < p.end, {
        message: '干净起点须在原锚点内部。',
      }),
    isConcurrencySafe: () => false,
    execute: async (input, context) => {
      const { sessionId, scope, signal } = setup(deps, context)
      const source = await deps.runs.source(sessionId, scope)
      const asset = source.project.assets.find(
        (item) => item.id === input.assetId,
      )
      if (!asset || asset.kind === 'image')
        throw new ToolError('没有此原声素材。', 'asset_missing')
      const status = await deps.analysis.status()
      if (status.transcriptionProvider !== source.transcriptionProvider)
        throw new ToolError(
          '转写引擎已变化，请使用本次精剪的原始词级转写。',
          'transcription_provider_changed',
        )
      const transcript = await deps.analysis.readTranscript(
        source.projectPath,
        asset,
        status,
      )
      return JSON.stringify(
        await deps.runs.adjustSpeechAnchor(
          sessionId,
          scope,
          input,
          transcript?.tokens ?? [],
          signal,
        ),
      )
    },
  })

  const stage = defineTool({
    name: 'video_stage_edit',
    description:
      'Apply a validated batch to the approved draft generation from video_analyze_workspace, video_preview_edit or the preceding stage. Prefer cutSourceRanges (immutable source seconds + automatic breath guard & anti-pop fades) to remove stutters, misspoken retakes, repeated sentences, fillers, and dead-air silences in one clean step without shifting-coordinate arithmetic. For exact-time overlays use addClip with placement=available, timelineStart and optional trackId; an occupied lane resolves to a compatible upper track. Use addCameraClip, updateCameraClip and deleteCameraClip for timed reframing of the main picture, a clip instance (including screen recordings or imported presenter videos) or a stage_pip presenter. Set from.window and to.window in normalized canvas coordinates to move a clip or presenter independently of source framing. Read sampled frame state and windowPixels with video_analyze_workspace cameraIds and cameraTime. Animated scene contents use video_motion tools. Use {type:"updateClip", clipId, audioUsage:{role:"narration",speaker:"Alex"}}; role can be narration, dialogue, music, soundEffect, ambience. Null clears a field. Use this for the draft, and video_tree_read(includeBranchItems:true) to verify the current draft. Use setPictureTransition with boundaryId and cutFrame from video_tree_read(includeBranchItems:true), kind=dissolve and durationFrames on the reported transition timebase, or kind=cut. Also supports real clip IDs, source in/out, split, move, transforms, fades and rippleDeleteRange for linked timeline cuts. Rebuild affected captions where retimeSubtitles reports ranges. In a separate call with commands:[] and captionAssetIds, generate editable captions from retained speech. updateSubtitle with style merges partial per-cue overrides; style:null restores inheritance. Read effectiveStyle using video_analyze_workspace. setCaptionStyle controls fontFamily, bold, align, fontSize (1080p pixels), color, position, backgroundColor, backgroundOpacity (0–1), outlineColor, and outlineWidth (1080p pixels). Read the current style before changing only selected fields. updateSubtitle.highlight uses color and words [{from,to,start,end}] (UTF-16 offsets into final text, measured seconds relative to cue start). updateClip.gainKeyframes use sourceTime and gain. ducking accepts roles (narration or dialogue), gain (0–1), attack and release seconds. Bind synthesized narration with setNarrationBinding and move its explicit linked captions, silent picture and motion using retimeNarrationSegment. Read current values in video_analyze_workspace.',
    category: 'editing',
    input: z
      .object({
        ...narrativeWriteFields,
        phase: z.enum(['rough_cut', 'fine_cut', 'repairing']),
        generation,
        commands: z.array(agentEditCommandSchema).max(200),
        captionAssetIds: z.array(id).min(1).max(40).optional(),
      })
      .strict()
      .refine((input) =>
        input.captionAssetIds
          ? !input.commands.length
          : input.commands.length > 0,
      ),
    isConcurrencySafe: () => false,
    execute: async (
      {
        phase,
        generation,
        commands,
        captionAssetIds,
        protectedSections,
        narrativeReviewId,
      },
      context,
    ) => {
      const { sessionId, scope, signal } = setup(deps, context)
      if (captionAssetIds) {
        const snapshot = await deps.runs.source(sessionId, scope)
        const ids = new Set(captionAssetIds)
        const clips = snapshot.project.clips.filter(
          (clip) => ids.has(clip.assetId) && !clip.muted && clip.volume > 0,
        )
        if (!clips.length)
          throw new ToolError(
            '找不到这些素材的有效讲解片段。',
            'caption_source_missing',
          )
        const transcripts = new Map<string, TranscriptSegment[]>()
        for (const asset of snapshot.project.assets) {
          if (!ids.has(asset.id) || asset.kind === 'image') continue
          const transcript = await deps.analysis.transcribe(
            snapshot.projectPath,
            asset,
            {
              signal,
              preferTokens: true,
              expectedProvider: snapshot.transcriptionProvider,
            },
          )
          transcripts.set(
            asset.id,
            transcript.segments.filter((segment) =>
              clips.some(
                (clip) =>
                  clip.assetId === asset.id &&
                  clip.sourceIn <= segment.start + 0.06 &&
                  clip.sourceOut >= segment.end - 0.06,
              ),
            ),
          )
        }
        const cues = buildSubtitleCues({ clips }, transcripts)
        if (!cues.length)
          throw new ToolError(
            '保留范围内没有完整的转写句子。可根据实际词级证据补写字幕。',
            'caption_evidence_missing',
          )
        const replaceIds = snapshot.project.subtitles
          .filter((cue) =>
            clips.some(
              (clip) =>
                cue.start < clip.timelineStart + clipTimelineDuration(clip) &&
                cue.end > clip.timelineStart,
            ),
          )
          .map((cue) => cue.id)
        const glossary = await deps.runs.captionTerms(
          sessionId,
          scope,
          ids,
          cues,
        )
        return JSON.stringify({
          ...(await deps.runs.stage(
            sessionId,
            scope,
            phase,
            [{ type: 'replaceSubtitles', cues, replaceIds }],
            signal,
            generation,
          )),
          captionTermChecks: glossary,
        })
      }
      if (commands.some((c) => c.type === 'addClip'))
        deps.onMediaStage?.(context, 'placing')
      const staged = await deps.runs.stage(
        sessionId,
        scope,
        phase,
        commands,
        signal,
        generation,
        {
          id: narrativeReviewId,
          protectedSections,
          confirm: narrativeAnswerer(deps.narrativeQuestions, context),
        },
      )
      const transitionEdited = commands.some(
        (c) => c.type === 'setPictureTransition',
      )
      const loudnessEdited = commands.some(
        (c) => c.type === 'setMasterLoudness',
      )
      if (!transitionEdited && !loudnessEdited) return JSON.stringify(staged)
      const saved = await deps.runs.source(sessionId, scope)
      return JSON.stringify({
        ...staged,
        ...(transitionEdited && {
          pictureBoundaries: resolvePictureBoundaries(saved.project),
        }),
        ...(loudnessEdited &&
          (await masterAudioReceipt(
            saved,
            signal,
            (await deps.analysis.status()).ffmpegPath,
          ))),
      })
    },
  })

  const preview = defineTool({
    name: 'video_preview_edit',
    description:
      'Try a batch on the approved draft without writing. Returns affected tracks, clips, subtitles, and before/after duration. Created IDs are provisional. Use the returned generation to apply your preferred option with video_stage_edit.',
    category: 'editing',
    input: z
      .object({
        generation,
        ...narrativePreviewFields,
        commands: z.array(agentEditCommandSchema).min(1).max(200),
      })
      .strict(),
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const { sessionId, scope } = setup(deps, context)
      return JSON.stringify(
        await deps.runs.preview(
          sessionId,
          scope,
          args.commands,
          args.generation,
          args.protectedSections,
        ),
      )
    },
  })

  const review = defineTool({
    name: 'video_review_draft',
    description:
      'Render the whole current draft and transcribe the rendered audio through the selected provider. Reports sound issues in TIMELINE seconds and audits a rendered frame for each caption cue. A speech_repeat/speech_false_start issue includes a suggested remove interval; confirm raw source timing and fix audio/video, then sync captions and rerender. For speech_missing restore the protected SOURCE quote, or use video_adjust_speech_anchor for a word-verified false start followed by its complete clean retake. Fix errors before delivery. Read targets and captions.targets using video_read_evidence (up to 12 per call). At caption targets check whether captions cover faces, gestures, or important screen detail. Fix by changing permitted style or line wrapping and rerender. Report exact unresolved times if constrained by approved style.',
    category: 'editing',
    input: z.object({}).strict(),
    isConcurrencySafe: () => false,
    execute: async (_, context) => {
      const { sessionId, scope, signal } = setup(deps, context)
      return JSON.stringify(await deps.runs.review(sessionId, scope, signal))
    },
  })

  const finish = defineTool({
    name: 'video_finish_draft',
    description:
      'Deliver the editable draft after complete render, maker self-check and fresh host subagent review of this exact version. Both must listen when audio exists. Provide a factual summary, timeline bookmarks, and checkedTimes for render review targets. For every captions.targets time provide captionChecks with the exact time and result clear or blocked after visually reading that rendered frame. Include the affected subject in note for blocked checks; the tool will keep the task in repair. The independent draft stays available to adopt if the live project changed mid-run.',
    category: 'editing',
    input: draftDeliverySchema,
    isConcurrencySafe: () => false,
    execute: async (delivery, context) => {
      const { sessionId, scope, signal } = setup(deps, context)
      return JSON.stringify(
        await deps.runs.finish(sessionId, scope, delivery, signal),
      )
    },
  })

  const readNotes = defineTool({
    name: 'video_read_source_notes',
    description:
      'Read source-notes.json in source seconds by asset or range. Current notes include evidence locations; pendingReview means the source or related take changed.',
    category: 'editing',
    input: sourceNoteQuerySchema,
    isConcurrencySafe: () => true,
    execute: async (query, context) => {
      const { sessionId, scope } = setup(deps, context)
      return JSON.stringify(
        await deps.runs.readSourceNotes(sessionId, scope, query),
      )
    },
  })

  const recordNotes = defineTool({
    name: 'video_record_source_notes',
    description:
      'Save timed observations before proposing an edit. Use original asset IDs and SOURCE seconds (0–0 for still images). Use sourceEvidence IDs from the video/analyze/evidence tools for each observed action, speech, inference, or compared take. Store verified proper names and exact product/model spellings in properNames for caption checks. Use user-provided and an exact userQuote for a fact the user supplied.',
    category: 'editing',
    input: z
      .object({
        notes: z
          .array(sourceNoteInputSchema, {
            error:
              '请用 notes 数组提交 1–24 条素材笔记，每条填写 assetId、start、end、provenance、observation。',
          })
          .min(1)
          .max(24),
      })
      .strict(),
    isConcurrencySafe: () => false,
    execute: async ({ notes }, context) => {
      const { sessionId, scope, signal } = setup(deps, context)
      const saved = await deps.runs.saveSourceNotes(
        sessionId,
        scope,
        notes,
        signal,
      )
      return JSON.stringify({
        file: 'source-notes.json',
        noteIds: saved.map(({ id }) => id),
      })
    },
  })

  return [
    start,
    withNumericCoercion(analyze, [
      'start',
      'end',
      'assetOffset',
      'timelineStart',
      'timelineEnd',
    ]),
    withNumericCoercion(video, ['start', 'end', 'fps']),
    withNumericCoercion(evidence, [], ['times']),
    withNumericCoercion(readNotes, ['start', 'end', 'limit', 'offset']),
    recordNotes,
    adjustAnchor,
    propose,
    preview,
    stage,
    review,
    finish,
  ]
}
