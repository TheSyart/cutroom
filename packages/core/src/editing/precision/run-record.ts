import { shotDirectionSchema } from '../shot-direction'
import { referencePlanSchema } from '../reference-plan'
import type { inspectMotionContinuity } from '../motion-continuity'
import { masterLoudnessSchema } from '../types'

const legacyMotionIntensitySchema = z.enum(['none', 'low', 'medium', 'high'])
import { z } from 'zod'
import type { TurnResult } from '../../harness/host/scope'
import {
  draftChangeSchema,
  visualCoverage,
  visualLedgerSchema,
} from '../draft-observation'
import type { reviewEditDraft } from '../draft-review'
import {
  projectBriefSchema,
  savedEditingBriefSchema,
  type SavedEditingBrief,
} from '../editing-brief'
import {
  captionStyleSchema,
  videoProjectSchema,
  type VideoAsset,
  type VideoProject,
  type VideoProjectCommitDraftInput,
  type VideoProjectResult,
} from '../types'

const recipientSchema = z
  .object({ scope: z.string().min(1), label: z.string().min(1) })
  .strict()
const timeSchema = z.number().finite().nonnegative().max(86400)
const line = z.string().trim().min(1).max(500)
const providerSchema = z.enum(['whisper', 'fun-asr', 'qwen-local'])
const sourceEvidenceSchema = z.object({
  id: z.string(),
  assetId: z.string(),
  kind: z.enum(['frame', 'transcript', 'audio']),
  start: timeSchema,
  end: timeSchema,
})
export type SourceEvidence = z.infer<typeof sourceEvidenceSchema>
const inventoryCandidateSchema = z.object({
  path: z.string(),
  kind: z.enum(['video', 'image', 'audio']),
  displayName: z.string(),
})
const inventorySchema = z.object({
  outputs: z.array(inventoryCandidateSchema),
  unresolved: z.array(inventoryCandidateSchema),
})
const speechAnchorSchema = z
  .object({
    assetId: z.string().min(1).max(128),
    start: timeSchema,
    end: timeSchema,
    text: line,
  })
  .strict()
  .refine(
    (anchor) => anchor.end > anchor.start && anchor.end - anchor.start <= 20,
  )
export const issueSchema = z.object({
  code: z.string(),
  start: timeSchema,
  end: timeSchema,
  severity: z.enum(['warning', 'error']),
  message: z.string(),
  remove: z.object({ start: timeSchema, end: timeSchema }).optional(),
  source: speechAnchorSchema.optional(),
})
export const editTreatmentSchema = z
  .object({
    summary: line,
    sections: z.array(line).max(30).optional(),
    mustKeep: z.array(line).max(30),
    pacing: line,
    picture: line,
    captionPolicy: z.enum(['auto', 'locked']).optional(),
    fixedCaptionStyle: captionStyleSchema.partial().optional(),
    speechAnchors: z.array(speechAnchorSchema).min(1).max(24).optional(),
    allowNonLinear: z.boolean().optional(),
    coldOpenHook: z.boolean().optional(),
    beats: z
      .array(
        z
          .object({
            assetId: z.string().min(1).max(128),
            sourceIn: timeSchema,
            sourceOut: timeSchema,
            summary: line,
            shot: shotDirectionSchema.optional(),
          })
          .strict(),
      )
      .max(200)
      .optional(),
    excludedAssetIds: z.array(z.string().min(1).max(128)).max(200).optional(),
    motionPlan: z.array(line).max(20).optional(),
    motionIntensity: legacyMotionIntensitySchema.optional(),
    motionCoverage: z.enum(['highlights', 'full']).optional(),
    projectBrief: projectBriefSchema.optional(),
    referencePlan: referencePlanSchema.optional(),
  })
  .strict()
export const draftDeliverySchema = z
  .object({
    summary: z.string().trim().min(1).max(2000),
    bookmarks: z
      .array(z.object({ label: line, time: timeSchema }).strict())
      .max(12),
    checkedTimes: z.array(timeSchema).min(1).max(80),
    captionChecks: z
      .array(
        z
          .object({
            time: timeSchema,
            result: z.enum(['clear', 'blocked']),
            note: line.optional(),
          })
          .strict(),
      )
      .max(6)
      .optional(),
  })
  .strict()
export type EditTreatment = z.infer<typeof editTreatmentSchema>
export type EditRecipient = z.infer<typeof recipientSchema>
export type DraftDelivery = z.infer<typeof draftDeliverySchema>
export type EditRunAction = 'cancel' | 'resume' | 'restore' | 'adopt'
export const managedEditingInstructions = [
  '托管无需再次询问。video_review_draft 后按要求读取剪口与证据，立即用 video_handoff_note 的 requestAssessment:{autoDirector:true,versionId,sha256} 一次委派完整制作端自检和独立子会话音画审片，含每幕。running 时以完全相同参数轮询直到双审实际返回，再 video_finish_draft，禁止另起工程。',
  '完全托管。用户将当前任务内的创作选择交给你。自行决定风格、节奏、分镜和修复方式，不向用户提问。',
  '本轮已有独立精剪草稿。首先用 video_analyze_workspace 读取当前 generation 和素材。对已有素材按任务范围保留素材证据。',
  '通过 video_propose_treatment 提交你的导演大纲；原生动画可直接用 video_motion_* 创建。零素材工程用原生绘图、字幕等制作，不需要导入文件。',
  '用 video_preview_edit/video_stage_edit 或 video_motion_* 修改草稿。按工具回执修复，执行 video_review_draft 渲染整片；video_read_evidence 读回所有目标帧，video_read_video(detail) 从头看到尾，提交制作自检并由宿主另开全新上下文子 Agent 复审，有音轨时双方须实际听音。通过后再调用 video_finish_draft。必须收到 delivered 和 exportPath 才能报告交付，宿主将自动采用已审片的同一 MP4。',
].join('\n')

export type EditRunMode = 'new' | 'revision' | 'revise_treatment'
export type EditDraftStage = 'rough_cut' | 'fine_cut' | 'repairing'
export type TranscriptionProvider = z.infer<typeof providerSchema>
const audioReviewSchema = z.object({
  status: z.enum(['checked', 'no_speech', 'unavailable']),
  provider: providerSchema,
  sentenceCount: z.number().int().nonnegative(),
  wordCount: z.number().int().nonnegative(),
})
export type AudioReview = z.infer<typeof audioReviewSchema>

const stateSchema = z.enum([
  'analyzing',
  'awaiting_approval',
  'rough_cut',
  'fine_cut',
  'reviewing',
  'repairing',
  'paused',
  'blocked',
  'delivered',
  'conflict',
  'cancelled',
])
const loudnessMeasurement = z.object({
  integratedLufs: z.number().finite().nullable(),
  truePeakDbtp: z.number().finite().nullable(),
  lraLu: z.number().finite().nullable(),
})
import { runtimeModelSchema } from '../review/runtime-models'
const reviewSchema = z.object({
  runtimeModels: runtimeModelSchema.optional(),
  generation: z.number().int().positive(),
  fingerprint: z.string().optional(),
  duration: z.number().finite().nonnegative(),
  issues: z.array(issueSchema),
  checkedFrames: z.array(timeSchema),
  targets: z.array(timeSchema),
  audio: audioReviewSchema.optional(),
  motionContinuity: z
    .object({
      sampleIntervalSeconds: z.literal(1),
      totalFrames: z.number(),
      checkedSeconds: z.number(),
      passed: z.boolean(),
      failedSeconds: z.array(z.number()),
      exemptSeconds: z.array(z.number()),
      frameCounts: z.record(z.string(), z.number()),
    })
    .optional(),
  masterAudio: z
    .object({
      settings: masterLoudnessSchema.nullable(),
      gainDb: z.number().finite(),
      gainLinear: z.number().finite(),
      limiterCeilingDbtp: z.number().finite().nullable(),
      targetStatus: z.enum([
        'original',
        'matched',
        'peak-limited',
        'unmeasurable',
      ]),
      input: loudnessMeasurement,
      encoded: loudnessMeasurement.nullable(),
    })
    .optional(),
  captions: z
    .object({
      total: z.number().int().nonnegative(),
      checked: z.number().int().nonnegative(),
      targets: z.array(timeSchema).max(6),
      issues: z.array(issueSchema),
    })
    .optional(),
})
export const filmPointerSchema = z
  .object({
    runId: z.string().uuid(),
    revision: z.number().int().nonnegative(),
  })
  .strict()
export type FilmPointer = z.infer<typeof filmPointerSchema>
export interface AdoptedFilm extends FilmPointer {
  path: string
}

export const runSchema = z.object({
  runId: z.string().uuid(),
  deliveredAt: z.number().nonnegative().optional(),
  permission: z.literal('managed').optional(),
  exportPath: z.string().optional(),
  previousFilm: filmPointerSchema.optional(),
  sessionId: z.string(),
  state: stateSchema,
  message: z.string(),
  approved: z.boolean(),
  sourceSpeechSeen: z.boolean().optional(),
  anchorAdjustments: z
    .array(
      z.object({
        before: speechAnchorSchema,
        after: speechAnchorSchema,
        removedText: z.string(),
        at: z.string().datetime(),
        generation: z.number().int().nonnegative(),
      }),
    )
    .optional(),
  recipient: recipientSchema,
  brief: z.string(),
  treatment: editTreatmentSchema.optional(),
  motionEnabledAtProposal: z.boolean().optional(),
  motionSettingAtProposal: legacyMotionIntensitySchema.optional(),
  lastProposedTreatment: editTreatmentSchema.optional(),
  editingBrief: savedEditingBriefSchema.optional(),
  pendingEditingBrief: savedEditingBriefSchema.optional(),
  editingBriefApproved: z.boolean().optional(),
  inventory: inventorySchema.optional(),
  requiredSourceIds: z.array(z.string()).optional(),
  sourceEvidence: z.array(sourceEvidenceSchema).max(12_000).optional(),
  sourceNoteCount: z.number().int().nonnegative().optional(),
  transcriptionProvider: providerSchema.optional(),
  base: videoProjectSchema,
  draft: videoProjectSchema,
  generation: z.number().int().nonnegative(),
  reviewCount: z.number().int().nonnegative(),
  fingerprint: z.record(z.string(), z.string()),
  review: reviewSchema.optional(),
  delivery: draftDeliverySchema.optional(),
  // Original timeline to restore (the reviewed user version after adopting a conflict).
  pendingCommit: videoProjectSchema.optional(),
  approvedSeams: z.array(z.string()).optional(),
  waivedAnchors: z.array(z.string()).optional(),
  signedStructure: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  writeIntent: z
    .object({
      id: z.string().uuid(),
      expectedRevision: z.number().int().nonnegative(),
      purpose: z.enum(['stage', 'deliver', 'adopt', 'restore']),
      motionSceneId: z.string().optional(),
    })
    .optional(),
  commitRevision: z.number().int().optional(),
  restored: z.boolean().optional(),
  visual: visualLedgerSchema.optional(),
  change: draftChangeSchema.optional(),
})
export type Run = z.infer<typeof runSchema>
export type Saved = { run: Run; root: string; current: VideoProjectResult }

export interface EditRunStatus {
  permission?: 'managed'
  exportPath?: string
  adoptedFilm?: AdoptedFilm
  deliveredAt?: number
  runId: string
  state: z.infer<typeof stateSchema>
  furthestStage?: 1 | 2 | 3 | 4
  message: string
  treatment?: EditTreatment
  editingBriefRevision?: number
  editingBriefChange?: SavedEditingBrief
  issues?: z.infer<typeof issueSchema>[]
  bookmarks?: DraftDelivery['bookmarks']
  previewPath?: string
  duration?: number
  revision?: number
  transcriptionProvider?: TranscriptionProvider
  audioReview?: AudioReview
  captionReview?: { total: number; checked: number }
  coverage?: ReturnType<typeof visualCoverage>
  canRestore: boolean
  canAdopt: boolean
  canResume: boolean
  canRevise: boolean
}

export interface EditRunOptions {
  recordReviewedExport?(
    snapshot: VideoProjectResult,
    runId: string,
    file: string,
    sha256: string,
    deliveredAt?: number,
    historical?: boolean,
  ): Promise<void>
  projects: {
    inspectMotionFilm?(
      sessionId: string,
      project: VideoProject,
      options: { signal?: AbortSignal },
    ): ReturnType<typeof inspectMotionContinuity>
    motionSettings?(input: { sessionId: string }): Promise<{ enabled: boolean }>
    transcripts?(
      snapshot: VideoProjectResult,
      assetIds: readonly string[],
    ): ReturnType<import('../narrative-review').NarrativeContext['transcripts']>
    inspect(sessionId: string): Promise<VideoProjectResult>
    commitEditDraft(
      input: VideoProjectCommitDraftInput,
    ): Promise<VideoProjectResult>
  }
  stateRoot: string
  recipient(sessionId: string): EditRecipient | null
  ready(
    snapshot: VideoProjectResult,
    brief?: string,
  ): Promise<{
    ffmpegPath: string
    transcriptionProvider?: TranscriptionProvider
  }>
  inventory?(
    snapshot: VideoProjectResult,
    ffmpegPath: string,
    selectedPaths?: readonly string[],
  ): Promise<VideoAsset[]>
  attachReview?: (
    snapshot: VideoProjectResult,
    path: string,
    duration: number,
    errors: string[],
    scope: string,
    began?: import('../review/tasks').Task,
    holds?: import('../review/tasks').Edition['holds'],
    runtimeModels?: import('../review/runtime-models').RuntimeModels,
  ) => Promise<string | undefined>
  guardDelivery?: (
    snapshot: VideoProjectResult,
    publish: () => Promise<string>,
    sha256?: string,
    scope?: string,
  ) => Promise<string>
  review: typeof reviewEditDraft
  reviewSpeech?(input: {
    snapshot: VideoProjectResult
    relativePath: string
    runId: string
    generation: number
    provider: TranscriptionProvider
    duration: number
    anchors: NonNullable<EditTreatment['speechAnchors']>
    signal?: AbortSignal
  }): Promise<AudioReview & { issues: z.infer<typeof issueSchema>[] }>
  turn(
    sessionId: string,
    prompt: string,
    signal: AbortSignal,
    displayContent?: string,
  ): Promise<TurnResult>
  emit(snapshot: VideoProjectResult): void
  emitDraft?(sessionId: string, runId: string, generation: number): void
  requireVisualCoverage?: boolean
}
