import {
  decisionSchema,
  decide,
  checkDirection,
  active,
  loadTasks,
  pending,
  covered,
  currentDirection,
  own,
  update,
} from './review/tasks'
import { approvedSpeech, spoken } from './review/screenplay'
import { mergeDirectionReview } from './review/direction'
import { requireReviewedSplices } from './narrative-review'
import { assertReferenceEdit, referenceForBatch } from './reference-plan-edits'
import { requireReferenceVideo } from './reference-plan-files'
import { mediaPlacements } from './media-placements'
import {
  generationLocationSchema,
  generationScopeFields,
  requestedGenerationScope,
  validateGenerationLocation,
} from './generation-location'
import { resolvePictureBoundaries } from './picture-boundaries'
import { listCameraClips } from './camera'
import { masterAudioReceipt } from './master-audio-receipt'
import { createCoverTool } from './cover-tool'
/** Agent tools over the bound video project: read, preview, edit, history, focus. */
import { randomUUID } from 'node:crypto'
import { rm } from 'node:fs/promises'
import { z } from 'zod'
import { SUPPORTED_EXPORT_FPS } from './timebase'
import { createResourceTools } from './resource-tools'
import { createGenerateSoundTool } from './sound-generation-tool'
import { createGenerateImageTool } from './image-generation-tool'
import { createVideoImportTool } from './agent-import-tool'
import { createVideoReconnectTool } from './agent-reconnect-tool'
import { createDirectorNoteTool, createHandoffTool } from './handoff-tool'
import {
  getCaptionStylePreset,
  matchCaptionPresetId,
  type CaptionPresetId,
} from './caption-presets'
import { createStructureTools } from './structure-tools'
import { findResolvedScene, resolveFilmStructureTree } from './structure-tree'
import { resolveFilmStructureTreeWithFacts } from './structure-facts'
import type { SessionHandle as Agent } from '../harness/session-handle'
import {
  ToolError,
  defineTool,
  type ToolDefinition,
  type ToolRunContext,
} from '../harness/tools/definition'
import { imageDimensions } from '../attachments/image-dimensions'
import type { ContentBlock } from '../types/messages'
import {
  applyVideoProjectCommand,
  type VideoProjectCommandResult,
} from './commands'
import {
  clipTimelineDuration,
  resolveCaptionStyle,
  timelineClipAt,
  timelineLayout,
} from './timeline'
import { agentEditCommandSchema } from './agent-edit-commands'
import {
  compareNarrative,
  narrativeAnswerer,
  NarrativeReviewGate,
  narrativePageSchema,
  narrativePreviewFields,
  narrativeWriteFields,
  type ProtectedSection,
} from './narrative-review'
import { readEditingBrief } from './editing-brief'
import { auditTimelineNarrative, backwardSeams } from './narrative-audit'
import { readNarrationTake, recordNarrationTake } from './narration-record'
import { shortenPausesSchema } from './narration-take'
import { auditTimelineSpeech, detectSpeechIssues } from './speech-cleanup'
import { queryTimeline, timelineQueryFields } from './timeline-query'
import { previewQualitySchema } from './preview-quality'
import {
  type VideoAsset,
  type VideoClip,
  type VideoProject,
  type VideoProjectCommand,
  type VideoProjectResult,
} from './types'

export type {
  VideoProjectToolDeps,
  VideoProjectToolEvent,
} from './project-tool-types'
import {
  buildSubtitlesFromSpeechTiming,
  type SpeechTimingSource,
  type TimedSpeechCue,
} from './analysis/captions'
import { projectOperation } from './mcp-operation'
import type { VideoProjectToolDeps } from './project-tool-types'

const id = z.string().trim().min(1).max(128)
const finite = z.number().finite()
const DEFAULT_ASSET_LIMIT = 200
const DEFAULT_TRANSCRIPT_LIMIT = 200
const MAX_TRANSCRIPT_LIMIT = 500
const MAX_FRAMES = 6

const transcribeInput = z
  .object({
    assetId: id.optional(),
    clipId: id.optional(),
    language: z.enum(['auto', 'zh', 'en']).optional(),
    start: finite.nonnegative().max(86_400).optional(),
    end: finite.positive().max(86_400).optional(),
    includeTokens: z.boolean().optional(),
    detectIssues: z.boolean().optional(),
    minPauseSeconds: finite.min(0.25).max(5).optional(),
    offset: z.number().int().min(0).max(4999).optional(),
    limit: z.number().int().min(1).max(MAX_TRANSCRIPT_LIMIT).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.assetId || value.clipId), {
    message: 'assetId or clipId is required',
  })
const speechAuditInput = z
  .object({
    timelineStart: finite.nonnegative().max(86_400).optional(),
    timelineEnd: finite.positive().max(86_400).optional(),
    minPauseSeconds: finite.min(0.25).max(5).optional(),
    includeMedium: z.boolean().optional(),
  })
  .strict()
const framesInput = z
  .object({
    target: z.enum(['asset', 'timeline']).optional(),
    assetId: id.optional(),
    clipId: id.optional(),
    times: z
      .array(finite.nonnegative().max(86_400))
      .min(1)
      .max(MAX_FRAMES)
      .optional(),
    count: z.number().int().min(1).max(MAX_FRAMES).optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.target === 'timeline' || Boolean(value.assetId || value.clipId),
    {
      message: 'assetId or clipId is required unless target is "timeline"',
    },
  )
const readInput = z
  .object({
    narrativePage: narrativePageSchema.optional(),
    narrationAssetId: z.string().trim().min(1).max(128).optional(),
    wordOffset: z.number().int().min(0).max(3999).optional(),
    ...timelineQueryFields,
    measureMasterAudio: z.boolean().optional(),
    assetOffset: z.number().int().min(0).max(1999).optional(),
  })
  .strict()
  .refine(
    (input) =>
      input.narrationAssetId
        ? Object.keys(input).every(
            (key) => key === 'narrationAssetId' || key === 'wordOffset',
          )
        : input.wordOffset === undefined,
    '配音回读请单独传 narrationAssetId，可选 wordOffset。',
  )

const previewInput = z
  .object({
    ...narrativePreviewFields,
    questionId: z.uuid().optional(),
    pendingNarrativeAction: z.enum(['status', 'cancel']).optional(),
    command: agentEditCommandSchema.optional(),
    commands: z.array(agentEditCommandSchema).min(1).max(100).optional(),
  })
  .strict()
  .refine(
    (v) =>
      [v.pendingNarrativeAction, v.command, v.commands].filter(Boolean)
        .length === 1,
    {
      message:
        '请传入 command / commands 数组，或使用 pendingNarrativeAction 查询/取消待确认状态。',
    },
  )

const applyInput = z
  .object({
    expectedRevision: z.number().int().nonnegative().optional(),
    decision: decisionSchema.optional(),
    approvalTimeoutMs: z.number().int().min(1000).max(300_000).optional(),
    ...narrativeWriteFields,
    command: agentEditCommandSchema.optional(),
    commands: z.array(agentEditCommandSchema).min(1).max(100).optional(),
  })
  .strict()
  .refine(
    (v) =>
      v.decision
        ? Object.keys(v).length === 1
        : Boolean(v.command) !== Boolean(v.commands),
    {
      message: '请传入 command 或 commands 数组。',
    },
  )

const exportSettingsInput = z
  .object({
    action: z.enum(['get', 'update']).optional(),
    fps: z.literal(SUPPORTED_EXPORT_FPS).optional(),
    format: z.enum(['mp4', 'mov']).optional(),
    codec: z.enum(['h264', 'hevc']).optional(),
    quality: z.enum(['standard', 'recommended', 'high']).optional(),
    resolutionPreset: z
      .enum(['canvas', '720p', '1080p', '2k', '4k'])
      .optional(),
    brandOutro: z.boolean().optional(),
    exportSrt: z.boolean().optional(),
    exportVideo: z.boolean().optional(),
    exportAudio: z.boolean().optional(),
    audioFormat: z.enum(['mp3', 'wav', 'm4a']).optional(),
  })
  .strict()

const historyInput = z.object({ action: z.enum(['undo', 'redo']) }).strict()

const focusInput = z
  .object({
    useId: z
      .string()
      .min(1)
      .max(4096)
      .describe('Exact ID from video_tree_read facts.uses')
      .optional(),
    previewQuality: z
      .union([previewQualitySchema, z.literal('read')])
      .optional(),
    subtitleId: id.optional(),
    // Inferred shots include their original clip ID and a possible segment suffix.
    sceneId: z.string().trim().min(1).max(256).optional(),
    panel: z.enum(['params', 'subtitles']).optional(),
    audition: z.literal(true).optional(),
    cameraId: id.optional(),
    clipId: id.optional(),
    time: finite.nonnegative().max(86_400).optional(),
  })
  .strict()
  .refine(
    (value) =>
      Boolean(
        value.useId ||
        value.clipId ||
        value.cameraId ||
        value.subtitleId ||
        value.sceneId ||
        value.panel ||
        value.time !== undefined ||
        value.previewQuality !== undefined,
      ),
    'a navigation target is required',
  )
  .refine(
    (value) => !value.useId || Object.keys(value).length === 1,
    'useId selects the exact location of one asset use',
  )
  .refine(
    (value) =>
      [value.clipId, value.cameraId, value.subtitleId, value.sceneId].filter(
        Boolean,
      ).length <= 1 &&
      (!value.audition || Boolean(value.subtitleId || value.sceneId)),
    'audition requires a subtitle or scene and a single target',
  )

const synthesizeSpeechInput = z
  .object({
    ...generationScopeFields,
    shortenPauses: shortenPausesSchema.optional(),
    engine: z.literal('macos-say').optional(),
    location: generationLocationSchema.optional(),
    text: z.string().trim().min(1).max(2000),
    voice: z.string().trim().min(1).max(128).optional(),
    voiceResourceId: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    performance: z.enum(['standard', 'expressive']).optional(),
    language: z.enum(['auto', 'zh', 'en']).optional(),
    languageHints: z.array(z.string().trim().min(1).max(16)).max(4).optional(),
    instruct: z.string().trim().min(1).max(1000).optional(),
    speechRate: finite.min(-50).max(100).optional(),
    speechRateUnit: z.enum(['multiplier', 'percent']).optional(),
    pitch: finite.min(-12).max(12).optional(),
    pitchUnit: z.enum(['multiplier', 'semitones']).optional(),
    loudness: finite.min(-50).max(100).optional(),
    sampleRate: z.union([z.literal(24000), z.literal(48000)]).optional(),
    enableTimestamps: z.boolean().optional(),
    seed: z.number().int().min(0).max(65_535).optional(),
    enableSsml: z.boolean().optional(),
    hotFix: z
      .object({
        pronunciation: z
          .array(
            z.record(z.string().min(1).max(64), z.string().min(1).max(128)),
          )
          .max(50)
          .optional(),
        replace: z
          .array(
            z.record(z.string().min(1).max(64), z.string().min(1).max(128)),
          )
          .max(50)
          .optional(),
      })
      .strict()
      .optional(),
    emotion: z.string().trim().min(1).max(40).optional(),
    emotionScale: finite.min(1).max(5).optional(),
    silenceDurationMs: finite.min(0).max(30_000).optional(),
    disableMarkdownFilter: z.boolean().optional(),
    enableLatexTn: z.boolean().optional(),
    cloneOptions: z
      .object({
        voicePrefix: z.string().trim().min(1).max(10).optional(),
        customSpeakerId: z.string().trim().min(8).max(256).optional(),
        demoText: z.string().trim().min(4).max(300).optional(),
        referenceText: z.string().trim().min(1).max(1000).optional(),
        enableAudioDenoise: z.boolean().optional(),
        disableVolumeNormalization: z.boolean().optional(),
      })
      .strict()
      .optional(),
    insertAtTime: finite.nonnegative().max(86_400).optional(),
    addSubtitle: z.boolean().optional(),
    displayName: z.string().trim().min(1).max(160).optional(),
  })
  .strict()

interface ProjectTranscriptView {
  available: boolean
  language: string | null
  segmentCount: number
  preview: string
}

interface ProjectAssetView {
  id: string
  displayName: string
  kind: VideoAsset['kind']
  duration: number | null
  width: number | null
  height: number | null
  usedByClips: number
  libraryResourceId?: string
  storage?: 'linked'
  missing?: boolean
  transcript?: ProjectTranscriptView
}

interface ProjectCapabilities {
  motionEnabled: boolean
  vision: boolean
  transcription: {
    available: boolean
    engine: string | null
    model: string | null
    reason: string | null
  }
}

type TimelineView = ReturnType<typeof queryTimeline>

type ProjectView = Omit<TimelineView, 'tracks' | 'totalDuration'> & {
  project: {
    id: string
    name: string
    revision: number
    lastMutation?: VideoProject['lastMutation']
    masterLoudness: VideoProject['masterLoudness'] | null
    canvas: VideoProject['canvas']
    captionStyle: ReturnType<typeof resolveCaptionStyle>
    captionPresetId: CaptionPresetId | null
    totalDuration: number
    tracks: TimelineView['tracks']
    canUndo: boolean
    canRedo: boolean
  }
  assets: ProjectAssetView[]
  assetOffset: number
  assetsTruncated: boolean
  totalAssets: number
  nextAssetOffset: number | null
  capabilities: ProjectCapabilities
}

function agentOf(context: ToolRunContext): Agent {
  if (!context.agent)
    throw new ToolError('剪辑工具只能在 Agent 回合内使用。', 'agent_required')
  return context.agent
}

function sessionOf(context: ToolRunContext): string {
  return agentOf(context).session.id
}

function assetName(project: VideoProject, assetId: string): string {
  return (
    project.assets.find((asset) => asset.id === assetId)?.displayName ?? '素材'
  )
}

function assetOf(
  project: VideoProject,
  input: { assetId?: string; clipId?: string },
): VideoAsset {
  const assetId =
    input.assetId ??
    (input.clipId
      ? project.clips.find((clip) => clip.id === input.clipId)?.assetId
      : undefined)
  if (!assetId) throw new ToolError('请指定素材或片段。', 'asset_required')
  const asset = project.assets.find((item) => item.id === assetId)
  if (!asset) throw new ToolError('找不到这个素材。', 'asset_not_found')
  return asset
}

function clipOf(project: VideoProject, clipId: string): VideoClip {
  const clip = project.clips.find((item) => item.id === clipId)
  if (!clip) throw new ToolError('找不到这个时间线片段。', 'invalid_edit')
  return clip
}

function clipIndex(project: VideoProject, clipId: string): number {
  return timelineLayout(project).clips.findIndex(
    (clip) => clip.clipId === clipId,
  )
}

function timelineRange(
  project: VideoProject,
  clipId: string,
): { start: number; end: number; duration: number } | null {
  return (
    timelineLayout(project).clips.find((item) => item.clipId === clipId) ?? null
  )
}

function timeText(seconds: number): string {
  const safe = Math.max(0, seconds)
  const minutes = Math.floor(safe / 60)
  const rest = safe - minutes * 60
  return `${String(minutes).padStart(2, '0')}:${rest.toFixed(2).padStart(5, '0')}`
}

function durationText(seconds: number): string {
  return `${seconds.toFixed(2)} 秒`
}

function commandSummary(
  current: VideoProject,
  command: VideoProjectCommand,
  result: VideoProjectCommandResult,
): string {
  const next = result.project
  switch (command.type) {
    case 'setReferencePlan':
      return command.plan ? '记录参考片借鉴范围' : '结束参考片借鉴'
    case 'setNarrationBinding':
      return '绑定合成旁白分句'
    case 'removeNarrationBinding':
      return '解除旁白分句绑定'
    case 'replaceNarrationTake':
      return '替换目标分句配音并校准关联字幕'
    case 'retimeNarrationSegment':
      return `调整合成旁白和关联内容 ${command.offset} 秒`
    case 'setPictureTransition':
      return command.kind === 'cut'
        ? '恢复硬切'
        : `设置 ${command.durationFrames} 帧叠化`
    case 'applyStructure':
      return `更新成片结构树（${command.ops.length} 项变更）`
    case 'addCameraClip':
      return (
        '添加镜头 · ' +
        timeText(command.clip.start) +
        '–' +
        timeText(command.clip.end)
      )
    case 'updateCameraClip':
      return '修改镜头 ' + command.cameraId
    case 'deleteCameraClip':
      return '删除镜头 ' + command.cameraId
    case 'convertLegacyZoom':
      return '将局部放大转为镜头'
    case 'upsertMotionScene':
      return '编写动效场景'
    case 'setMotionAnchor':
      return '调整动效的原声锚点'
    case 'setMotionPart':
      return '调整动效部件 ' + command.partId
    case 'deleteMotionObject':
      return '删除动效对象'
    case 'deleteMotionScene':
      return '删除动效场景'
    case 'moveMotionScene':
      return '移动动效场景'
    case 'trimMotionScene':
      return '修剪动效场景'
    case 'splitMotionScene':
      return '拆分动效场景'
    case 'updateMotionPip':
      return '调整人像小窗配置'
    case 'addClip': {
      const added = next.clips[next.clips.length - 1]
      const duration = added ? clipTimelineDuration(added) : 0
      const track = added
        ? next.tracks.find((item) => item.id === added.trackId)?.name
        : undefined
      return `添加「${assetName(current, command.assetId)}」${track ? `到${track}` : '到时间线'}${added ? ' ' + timeText(added.timelineStart) : ''}，时长 ${durationText(duration)}`
    }
    case 'trimClip': {
      const before = clipOf(current, command.clipId)
      const after = clipOf(next, command.clipId)
      return `修剪「${assetName(current, before.assetId)}」第 ${clipIndex(current, command.clipId) + 1} 段：${timeText(before.sourceIn)}–${timeText(before.sourceOut)} → ${timeText(after.sourceIn)}–${timeText(after.sourceOut)}，${durationText(clipTimelineDuration(after))}`
    }
    case 'splitClip': {
      const clip = clipOf(current, command.clipId)
      return `在「${assetName(current, clip.assetId)}」第 ${clipIndex(current, command.clipId) + 1} 段的 ${durationText(command.timelineOffset)}处拆分`
    }
    case 'deleteClip': {
      const clip = clipOf(current, command.clipId)
      const range = timelineRange(current, command.clipId)
      return `删除「${assetName(current, clip.assetId)}」第 ${clipIndex(current, command.clipId) + 1} 段（时间线 ${range ? `${timeText(range.start)}–${timeText(range.end)}，` : ''}共 ${durationText(range?.duration ?? clipTimelineDuration(clip))}），原位置留空，后续片段保持原位`
    }
    case 'rippleDeleteRange': {
      const removed = current.subtitles.length - next.subtitles.length
      return `全轨删除时间线 ${timeText(command.start)}–${timeText(command.end)} 并前移后续片段${removed ? `，移除与区间相交的 ${removed} 条字幕` : ''}`
    }
    case 'cutSourceRanges': {
      const ranges = result.removedTimelineRanges ?? []
      const removedDur = ranges.reduce(
        (total, range) => total + range.end - range.start,
        0,
      )
      return `按源时间批量裁剪「${assetName(current, command.assetId)}」${command.ranges.length} 处源区间，映射为 ${ranges.length} 处全轨波纹删除，共剪去 ${durationText(removedDur)}`
    }
    case 'moveClip': {
      const clip = clipOf(current, command.clipId)
      const track = next.tracks.find((item) => item.id === command.trackId)
      return `将「${assetName(current, clip.assetId)}」移动到${track?.name ?? '轨道'} ${timeText(command.timelineStart)}`
    }
    case 'assembleRoughCut': {
      const total = timelineLayout(next).totalDuration
      return `按叙事节拍表一次组装 ${command.beats.length} 个片段，总时长 ${durationText(total)}`
    }
    case 'addTrack':
      return `新增${command.kind === 'audio' ? '音频' : '视频'}轨道「${command.name ?? '叠加'}」`
    case 'removeTrack':
      return '删除空轨道'
    case 'replaceClipRanges':
      return `精剪「${assetName(current, clipOf(current, command.clipId).assetId)}」，保留 ${command.ranges.length} 段`
    case 'setMasterLoudness':
      return command.settings
        ? `设置主输出响度为 ${command.settings.targetLufs} LUFS`
        : '恢复原始混音响度'
    case 'setCaptionStyle':
      return command.preset
        ? `切换字幕预设「${getCaptionStylePreset(command.preset).name}」`
        : '修改字幕样式'
    case 'addAnnotation':
      return '添加画面强调'
    case 'updateAnnotation':
      return '调整画面强调'
    case 'deleteAnnotation':
      return '删除画面强调'
    case 'addSubtitle':
      return `添加字幕「${command.text.slice(0, 30)}」${timeText(command.start)}–${timeText(command.end)}`
    case 'updateSubtitle':
      if (command.highlight !== undefined)
        return command.highlight ? '设置字幕词级高亮' : '清除字幕词级高亮'
      return command.style === null
        ? '恢复本句使用全片字幕样式'
        : command.style
          ? '调整本句字幕样式'
          : '修改字幕文本或时间'
    case 'deleteSubtitle':
      return '删除字幕'
    case 'replaceSubtitles':
      return `替换字幕轨，共 ${command.cues.length} 条`
    case 'updateClip': {
      const clip = clipOf(current, command.clipId)
      const changes: string[] = []
      if (command.speed !== undefined)
        changes.push(`速度 ${clip.speed}× → ${command.speed}×`)
      if (command.volume !== undefined)
        changes.push(
          `音量 ${Math.round(clip.volume * 100)}% → ${Math.round(command.volume * 100)}%`,
        )
      if (command.muted !== undefined)
        changes.push(command.muted ? '静音' : '取消静音')
      if (command.fadeIn !== undefined)
        changes.push(`淡入 ${command.fadeIn} 秒`)
      if (command.fadeOut !== undefined)
        changes.push(`淡出 ${command.fadeOut} 秒`)
      if (command.gainKeyframes !== undefined) changes.push('调整音量关键帧')
      if (command.ducking !== undefined) changes.push('调整人声闪避')
      if (command.audioUsage !== undefined)
        changes.push('更新声音用途、人物或动作关联')
      if (command.transform !== undefined) changes.push('画面缩放/位移')
      return `调整「${assetName(current, clip.assetId)}」第 ${clipIndex(current, command.clipId) + 1} 段：${changes.join('，')}`
    }
    case 'updateCanvas': {
      const changes: string[] = []
      if (command.aspectRatio !== undefined)
        changes.push(
          `比例 ${current.canvas.aspectRatio ?? '16:9'} → ${command.aspectRatio}`,
        )
      if (command.backdrop !== undefined)
        changes.push(
          `留白底衬 ${current.canvas.backdrop ?? 'solid'} → ${command.backdrop}`,
        )
      if (command.fit !== undefined)
        changes.push(`适配 ${current.canvas.fit} → ${command.fit}`)
      if (command.background !== undefined)
        changes.push(
          `背景 ${current.canvas.background} → ${command.background}`,
        )
      return `调整全片画面：${changes.join('，')}`
    }
  }
}

function projectView(
  result: VideoProjectResult,
  timeline: TimelineView,
  extras: {
    capabilities: ProjectCapabilities
    transcripts: Map<string, ProjectTranscriptView>
    assetOffset: number
  },
): ProjectView {
  const { tracks, totalDuration, ...pages } = timeline
  const usage = new Map<string, number>()
  for (const clip of result.project.clips)
    usage.set(clip.assetId, (usage.get(clip.assetId) ?? 0) + 1)
  const assets = result.project.assets
    .slice(extras.assetOffset, extras.assetOffset + DEFAULT_ASSET_LIMIT)
    .map((asset) => ({
      id: asset.id,
      displayName: asset.displayName,
      kind: asset.kind,
      duration: asset.duration,
      width: asset.width,
      height: asset.height,
      usedByClips: usage.get(asset.id) ?? 0,
      ...(asset.libraryResourceId && {
        libraryResourceId: asset.libraryResourceId,
      }),
      ...(asset.linkedSource ? { storage: 'linked' as const } : {}),
      ...(result.missingAssetIds?.includes(asset.id) ? { missing: true } : {}),
      ...(extras.transcripts.has(asset.id)
        ? { transcript: extras.transcripts.get(asset.id) }
        : {}),
    }))
  const nextAssetOffset = extras.assetOffset + assets.length
  const assetsTruncated = nextAssetOffset < result.project.assets.length
  return {
    project: {
      id: result.project.projectId,
      name: result.project.name,
      revision: result.project.revision,
      lastMutation: result.project.lastMutation,
      masterLoudness: result.project.masterLoudness ?? null,
      canvas: result.project.canvas,
      captionStyle: resolveCaptionStyle(result.project.captionStyle),
      captionPresetId: matchCaptionPresetId(result.project.captionStyle),
      totalDuration,
      tracks,
      canUndo: result.canUndo,
      canRedo: result.canRedo,
    },
    assets,
    assetOffset: extras.assetOffset,
    assetsTruncated,
    totalAssets: result.project.assets.length,
    nextAssetOffset: assetsTruncated ? nextAssetOffset : null,
    ...pages,
    capabilities: extras.capabilities,
  }
}

function placementReceipt(
  result: { project: VideoProject; selectedClipId?: string | null },
  command: VideoProjectCommand,
) {
  if (command.type !== 'addClip' || command.placement !== 'available') return
  const clip = result.project.clips.find(
    (item) => item.id === result.selectedClipId,
  )
  if (!clip) return
  return {
    clipId: clip.id,
    assetId: clip.assetId,
    trackId: clip.trackId,
    trackName: result.project.tracks.find((track) => track.id === clip.trackId)
      ?.name,
    timelineStart: clip.timelineStart,
    timelineEnd: clip.timelineStart + clipTimelineDuration(clip),
  }
}

function previewCommand(
  current: VideoProjectResult,
  command: VideoProjectCommand,
  fps?: number,
): VideoProjectCommandResult {
  try {
    if (
      command.type === 'addClip' &&
      command.placement &&
      current.missingAssetIds?.includes(command.assetId)
    )
      throw new Error('素材文件缺失，请先重新链接。')
    return applyVideoProjectCommand(current.project, command, undefined, fps)
  } catch (error) {
    throw new ToolError(
      error instanceof Error ? error.message : String(error),
      'invalid_edit',
    )
  }
}

function isSameProject(left: VideoProject, right: VideoProject): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function createVideoProjectTools(
  deps: VideoProjectToolDeps,
): ToolDefinition[] {
  const narrative = new NarrativeReviewGate()
  const approvedSeams = new Map<string, string[]>()
  async function narrativeFor(...args: Parameters<typeof compareCandidate>) {
    const review = await compareCandidate(...args)
    const [, ctx, after, commands] = args
    const task = await currentDirection(ctx)
    return task
      ? mergeDirectionReview(review, task.policy, ctx.project, after, [
          ctx.project.projectId,
          ctx.project.revision,
          commands,
        ])
      : review
  }
  async function compareCandidate(
    sessionId: string,
    current: VideoProjectResult,
    after: VideoProject,
    commands: readonly VideoProjectCommand[],
    protectedSections?: ProtectedSection[],
  ) {
    const isAssemble = commands.some(
      (command) => command.type === 'assembleRoughCut',
    )
    // Layered narrative gate (M5):
    // 1. Bootstrapping an empty timeline (e.g. adding initial voiceover / clips) without assembleRoughCut needs no narrative card.
    if (!isAssemble && current.project.clips.length === 0) return undefined
    // 2. Pure audio-track / generated voiceover assembly or replacement that leaves all video clips intact needs no narrative card.
    const videoClipsOf = (project: VideoProject) =>
      project.clips.filter((clip) => {
        const asset = project.assets.find((a) => a.id === clip.assetId)
        return asset?.kind === 'video'
      })
    const beforeVideoClips = videoClipsOf(current.project)
    const afterVideoClips = videoClipsOf(after)
    const videoClipsUnchanged =
      JSON.stringify(beforeVideoClips) === JSON.stringify(afterVideoClips)
    if (!isAssemble && videoClipsUnchanged) {
      // Only audio/image clips changed — verify we are not deleting a transcribed spoken original clip
      const beforeClipIds = new Set(after.clips.map((c) => c.id))
      const removedClips = current.project.clips.filter(
        (c) => !beforeClipIds.has(c.id),
      )
      if (!removedClips.length) return undefined
      const allGeneratedOrUntranscribed = await (async () => {
        const assetIds = [...new Set(removedClips.map((c) => c.assetId))]
        const cachedTranscripts = await deps.service.transcripts(
          current,
          assetIds,
        )
        return removedClips.every((clip) => {
          const asset = current.project.assets.find(
            (a) => a.id === clip.assetId,
          )
          if (!asset) return true
          if (asset.origin?.kind === 'generated') return true
          const tr = cachedTranscripts.get(asset.id)
          return !tr || tr.segments.length === 0
        })
      })()
      if (allGeneratedOrUntranscribed) return undefined
    }
    return compareNarrative({
      scope: [
        sessionId,
        current.projectPath,
        current.project.projectId,
        current.project.revision,
      ],
      before: current.project,
      after,
      protectedSections: narrative.sections(
        sessionId,
        JSON.stringify([current.project.projectId, current.project.revision]),
        protectedSections,
      ),
      assemble: isAssemble,
      transcripts: (ids) => deps.service.transcripts(current, ids),
      brief: async () =>
        (await readEditingBrief(current.projectPath))?.markdown,
    })
  }
  const read = defineTool({
    name: 'video_project_read',
    description:
      'Pass narrationAssetId alone (optional wordOffset) to recover a generated take’s original words, effective voice, timing, and local edit evidence. For whole-project loudness use setMasterLoudness with settings {targetLufs,truePeakDbtp}, or null for original mix. Set measureMasterAudio=true for measured integrated LUFS, true peak, range, master gain and encoded readback. Read the current project canvas, tracks, assets, clips, subtitles, annotations, motionScenes, cameraClips, capabilities and revision before editing. Read a camera by cameraIds, including legacy zooms and missing targets. Specify cameraTime in seconds for its sampled frame state and resolved windowPixels; cameraIds alone samples the first frame. Filter clips by trackIds, sourceAssetIds, clipIds, or overlapping timelineStart/timelineEnd in seconds. The timeline time filter also applies to subtitles and annotations. Clips report both timelineRange and sourceRange. Follow the returned next offsets to read more of each collection.',
    category: 'editing',
    input: readInput,
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const result = await deps.service.inspect(sessionId)
      if (args.narrationAssetId) {
        const asset = result.project.assets.find(
          (a) => a.id === args.narrationAssetId,
        )
        if (
          asset?.kind !== 'audio' ||
          asset.origin?.kind !== 'generated' ||
          asset.origin.operation !== 'synthesizeSpeech'
        )
          throw new ToolError('未找到当前工程的配音素材。', 'asset_not_found')
        return JSON.stringify({
          revision: result.project.revision,
          ...readNarrationTake(asset, args.wordOffset),
        })
      }
      if (args.narrativePage)
        return JSON.stringify(narrative.read(sessionId, args.narrativePage))
      const timeline = queryTimeline(result.project, args)
      const editingBrief = await readEditingBrief(result.projectPath).catch(
        (error: unknown) => ({
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      const status = await deps.service.analysisStatus().catch(() => null)
      const transcripts = new Map<string, ProjectTranscriptView>()
      const used = new Set(result.project.clips.map((clip) => clip.assetId))
      const assetOffset = args.assetOffset ?? 0
      const visibleVideoIds = result.project.assets
        .slice(assetOffset, assetOffset + DEFAULT_ASSET_LIMIT)
        .filter((asset) => asset.kind !== 'image' && used.has(asset.id))
        .map((asset) => asset.id)
      for (const [assetId, cached] of await deps.service.transcripts(
        result,
        visibleVideoIds,
      )) {
        const text = cached.segments
          .slice(0, 3)
          .map((segment) => segment.text)
          .join(' ')
        transcripts.set(assetId, {
          available: true,
          language: cached.language,
          segmentCount: cached.segments.length,
          preview: text.slice(0, 160),
        })
      }
      const provider = status?.transcriptionProvider
      const cloud = provider === 'fun-asr'
      const qwenLocal = provider === 'qwen-local'
      const reason = !status
        ? '媒体分析服务不可用'
        : !status.ffmpegPath
          ? '没有找到 ffmpeg'
          : cloud
            ? status.funAsrConfigured
              ? null
              : '没有配置阿里云 Fun-ASR API Key'
            : qwenLocal
              ? status.localRuntime.asrReady
                ? null
                : '尚未安装本地开源 Qwen3-ASR 语音套件'
              : !status.whisperPath
                ? '没有找到 whisper-cli'
                : !status.modelPath
                  ? '没有找到 Whisper 模型'
                  : null
      const exportSettings = deps.service.getProjectManifest
        ? await deps.service
            .getProjectManifest(sessionId)
            .then((manifest) => ({
              fps: manifest.settings.fps,
              ...manifest.settings.defaultExport,
            }))
            .catch(() => undefined)
        : undefined
      const motion = await deps.service.motionSettings({ sessionId })
      return JSON.stringify({
        ...(editingBrief ? { editingBrief } : {}),
        ...(args.measureMasterAudio &&
          (await masterAudioReceipt(
            result,
            context.signal,
            status?.ffmpegPath,
          ))),
        ...projectView(result, timeline, {
          capabilities: {
            motionEnabled: motion.enabled,
            vision: deps.visionRecipient(agentOf(context)) !== null,
            transcription: {
              available: Boolean(status?.ready),
              engine: cloud
                ? 'fun-asr'
                : qwenLocal
                  ? 'qwen-local'
                  : status?.whisperPath
                    ? 'whisper.cpp'
                    : null,
              model: cloud
                ? 'fun-asr'
                : qwenLocal
                  ? (status?.localRuntime.models.asrRepo ?? null)
                  : (status?.modelPath ?? null),
              reason,
            },
          },
          transcripts,
          assetOffset,
        }),
        ...(exportSettings ? { exportSettings } : {}),
      })
    },
  })

  const preview = defineTool({
    name: 'video_edit_preview',
    description:
      'Validate one editing command (`command`) or a batch (`commands`) against the current project and return the before/after summary without writing anything. Use addCameraClip, updateCameraClip or deleteCameraClip for camera motion. Set enter=exit=0 for via points with increasing normalized at between 0 and 1, state and optional subject and easing. Repeat a state at a later point for a hold. Clear via with []. Target main picture, a clipId (screen recording or imported presenter), or a stage_pip presenter sceneId. start/end/enter/exit are timeline seconds. from/to give source framing. Use their window {x,y,width,height} for normalized on-canvas placement of a clip or presenter, including full screen {x:0,y:0,width:1,height:1}. On first edit updateCameraClip converts an old zoom with the same ID. Use video_motion_read and the motion authoring tools for an animated scene. deleteClip leaves a gap and keeps subsequent clips at their authored times. For rippleDeleteRange, start and end are absolute timeline seconds across all tracks. The preview reports intersecting subtitles that will be removed and surviving intervals where new subtitles can be generated.',
    category: 'editing',
    input: previewInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      if (
        args.pendingNarrativeAction &&
        projectOperation.getStore()?.source === 'external_mcp'
      ) {
        const current = await deps.service.inspect(sessionId)
        if (args.pendingNarrativeAction === 'cancel')
          return JSON.stringify(
            await update(current, (db) => {
              const t = own(current, db)
              if (!t.pending || t.pending.questionId !== args.questionId)
                throw new ToolError('请指定当前问题编号。', 'stale_question')
              delete t.pending
              if (!t.approved) t.previewOnly = true
              return pending(t)
            }),
          )
        const t = active(await loadTasks(current))
        return JSON.stringify(t ? pending(t) : { status: 'none' })
      }
      if (args.pendingNarrativeAction === 'status') {
        return JSON.stringify(narrative.pendingStatus(sessionId))
      }
      if (args.pendingNarrativeAction === 'cancel') {
        return JSON.stringify(narrative.cancelPending(sessionId))
      }
      const current = await deps.service.inspect(sessionId)
      const list = args.commands ?? (args.command ? [args.command] : [])
      try {
        const fps = (await deps.service.getProjectManifest?.(sessionId))
          ?.settings.fps
        let working = current
        const summaries: string[] = []
        let lastApplied: VideoProjectCommandResult | undefined
        const allRemovedRanges: Array<{ start: number; end: number }> = []
        const allRemovedSubs: string[] = []
        const allRetimeSubs: Array<{ start: number; end: number }> = []
        for (const cmd of list) {
          const applied = previewCommand(working, cmd, fps)
          summaries.push(commandSummary(working.project, cmd, applied))
          if (applied.removedTimelineRanges?.length)
            allRemovedRanges.push(...applied.removedTimelineRanges)
          if (applied.removedSubtitleIds?.length)
            allRemovedSubs.push(...applied.removedSubtitleIds)
          if (applied.retimeSubtitles?.length)
            allRetimeSubs.push(...applied.retimeSubtitles)
          working = { ...working, project: applied.project }
          lastApplied = applied
        }
        const plan = referenceForBatch(current.project, list)
        if (plan) {
          await requireReferenceVideo(
            current.projectPath,
            current.project,
            plan,
          )
          assertReferenceEdit(plan, current.project, working.project)
        }
        const review = await narrativeFor(
          sessionId,
          current,
          working.project,
          list,
          args.protectedSections,
        )
        const currentTask = await currentDirection(current)
        const firstCmd = list[0]!
        const single = list.length === 1
        return JSON.stringify({
          valid: true,
          ...(list.some((c) => c.type === 'setPictureTransition') && {
            pictureBoundaries: resolvePictureBoundaries(working.project),
          }),
          narrativeReview: narrative.preview(sessionId, review),
          ...(currentTask && {
            directionCovered: review
              ? covered(currentTask, review, current.project.revision)
              : currentTask.approved,
            taskId: currentTask.taskId,
          }),
          ...(single &&
            firstCmd.type === 'setMasterLoudness' &&
            lastApplied && {
              beforeMasterLoudness: current.project.masterLoudness ?? null,
              afterMasterLoudness: lastApplied.project.masterLoudness ?? null,
            }),
          ...(single && lastApplied
            ? { placement: placementReceipt(lastApplied, firstCmd) }
            : {}),
          summary: single
            ? summaries[0]
            : `批量预演 ${list.length} 步编辑：${summaries[0]} …`,
          summaries: single ? undefined : summaries,
          revision: current.project.revision,
          beforeDuration: timelineLayout(current.project).totalDuration,
          afterDuration: timelineLayout(working.project).totalDuration,
          selectedClipId: lastApplied?.selectedClipId ?? null,
          removedTimelineRanges: allRemovedRanges.length
            ? allRemovedRanges
            : lastApplied?.removedTimelineRanges,
          removedSubtitleIds: allRemovedSubs.length
            ? [...new Set(allRemovedSubs)]
            : lastApplied?.removedSubtitleIds,
          retimeSubtitles: allRetimeSubs.length
            ? allRetimeSubs
            : lastApplied?.retimeSubtitles,
        })
      } catch (error) {
        return JSON.stringify({
          valid: false,
          error: error instanceof Error ? error.message : String(error),
          revision: current.project.revision,
        })
      }
    },
  })

  const apply = defineTool({
    name: 'video_edit_apply',
    description:
      'Use decision alone for a pending question, only after the actual user reply. Then preview again before applying. Apply one editing command (`command`) OR an atomic batch (`commands`, up to 100 steps in one undoable revision) directly to the bound video project. For a new image use addClip with assetId, timelineStart (seconds), duration (seconds), and placement:available. Example: command {type:"updateClip",clipId:"…",audioUsage:{role:"narration",speaker:"Alex"}}. Roles: narration, dialogue, music, soundEffect, ambience. Set a field or audioUsage to null to clear it. Read clip IDs, uses and current settings with video_tree_read(includeBranchItems:true) before and after. Use setPictureTransition with boundaryId and cutFrame from video_tree_read (includeBranchItems:true). Pass kind=dissolve and durationFrames on the reported transition timebase, or kind=cut to restore a hard cut. Prefer `commands` or `assembleRoughCut` / `cutSourceRanges` over dozens of separate tool calls. In updateSubtitle.highlight use color and words [{from,to,start,end}]. Offsets are UTF-16 indexes into the corrected cue text, times are measured seconds relative to the cue start. Set highlight to null to clear. updateClip.gainKeyframes use sourceTime and gain (0–1), and ducking uses roles (narration or dialogue), gain (0–1), attack and release in seconds. Read back from video_project_read. Use setNarrationBinding for synthetic speech. replaceNarrationTake {segmentId,assetId} swaps only a bound whole take with the same words and voice. Local pause derivatives retime bound captions automatically. A re-recording requires cueTimes [{subtitleId,startSec,endSec,highlight?}] relative to the new recording. Review linked motion, camera and mixing separately. retimeNarrationSegment shifts the segment and following linked material.',
    category: 'editing',
    input: applyInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      if (args.decision)
        return JSON.stringify(
          await decide(current, args.decision, context.agent?.session.events),
        )
      if (
        args.expectedRevision !== undefined &&
        args.expectedRevision !== current.project.revision
      )
        throw new ToolError(
          '工程版本已改变，请重新读取后再应用。',
          'revision_conflict',
        )
      const list = args.commands ?? (args.command ? [args.command] : [])
      let needsMotionConsent = false
      const fps = (await deps.service.getProjectManifest?.(sessionId))?.settings
        .fps
      for (const cmd of list) {
        if ('sceneId' in cmd) {
          const consented = deps.service.hasMotionConsent
            ? deps.service.hasMotionConsent(sessionId)
            : (await deps.service.motionSettings({ sessionId })).enabled
          const sceneExists = Boolean(
            current.project.motionScenes?.some(
              (scene) => scene.id === (cmd as { sceneId: string }).sceneId,
            ),
          )
          if (!consented && !sceneExists)
            throw new ToolError(
              '请先调用 video_motion_propose 获得用户同意后再操作动效。',
              'motion_disabled',
            )
          if (!sceneExists) needsMotionConsent = true
        }
      }
      let working = current
      const summaries: string[] = []
      let lastApplied: VideoProjectCommandResult | undefined
      const allRemovedRanges: Array<{ start: number; end: number }> = []
      const allRemovedSubs: string[] = []
      const allRetimeSubs: Array<{ start: number; end: number }> = []
      for (const cmd of list) {
        const applied = previewCommand(working, cmd, fps)
        summaries.push(commandSummary(working.project, cmd, applied))
        if (applied.removedTimelineRanges?.length)
          allRemovedRanges.push(...applied.removedTimelineRanges)
        if (applied.removedSubtitleIds?.length)
          allRemovedSubs.push(...applied.removedSubtitleIds)
        if (applied.retimeSubtitles?.length)
          allRetimeSubs.push(...applied.retimeSubtitles)
        working = { ...working, project: applied.project }
        lastApplied = applied
      }
      const plan = referenceForBatch(current.project, list)
      if (plan) {
        await requireReferenceVideo(current.projectPath, current.project, plan)
        assertReferenceEdit(plan, current.project, working.project)
      }
      const single = list.length === 1
      const firstCmd = list[0]!
      const summary = single
        ? summaries[0]!
        : `批量编辑（${list.length} 步）：${summaries.slice(0, 3).join('；')}`
      const review = await narrativeFor(
        sessionId,
        current,
        working.project,
        list,
        args.protectedSections,
      )
      const activeOp = projectOperation.getStore()
      const external = activeOp?.source === 'external_mcp'
      const sharedDirection =
        external || Boolean(await currentDirection(current))
      if (sharedDirection) {
        if (review) requireReviewedSplices(review)
        if (review && review.proposalId !== args.narrativeReviewId)
          throw new ToolError(
            '请先预演当前结构并传 narrativeReviewId。',
            'narrative_preview_required',
          )
        const waiting = await checkDirection(current, review, working.project)
        // Retain the preview for text-only hosts resuming with its ID. Each
        // apply recomputes and compares the candidate again before publishing.
        if (waiting) return JSON.stringify(waiting)
      }
      await narrative.confirm(
        sessionId,
        review,
        args.narrativeReviewId,
        sharedDirection
          ? async () => {}
          : narrativeAnswerer(deps.narrativeQuestions, context),
        args.approvalTimeoutMs
          ? { timeoutMs: args.approvalTimeoutMs }
          : undefined,
      )
      if (review) {
        context.signal.throwIfAborted()
        const fresh = await deps.service.inspect(sessionId)
        if (
          fresh.project.revision !== current.project.revision ||
          fresh.project.projectId !== current.project.projectId ||
          fresh.projectPath !== current.projectPath
        )
          throw new ToolError(
            '工程已变化，请重新预演结构。',
            'revision_conflict',
          )
        await narrative.confirm(
          sessionId,
          await narrativeFor(
            sessionId,
            fresh,
            working.project,
            list,
            args.protectedSections,
          ),
          args.narrativeReviewId,
        )
      }
      if (!single && !deps.service.mutateBatch)
        throw new ToolError('该宿主无法原子应用本组编辑。', 'invalid_edit')
      if (isSameProject(working.project, current.project)) {
        return JSON.stringify({
          ...(single &&
            firstCmd.type === 'setMasterLoudness' &&
            (await masterAudioReceipt(current, context.signal))),
          applied: false,
          noChange: true,
          revision: current.project.revision,
          summary,
        })
      }
      try {
        if (
          list.some(
            (c) => c.type === 'addClip' || c.type === 'upsertMotionScene',
          )
        )
          deps.onMediaStage?.(context, 'placing')
        const result =
          !single && deps.service.mutateBatch
            ? await deps.service.mutateBatch({
                sessionId,
                expectedRevision: current.project.revision,
                commands: list,
                mutation: { source: 'agent-edit', summary },
                signal: context.signal,
              })
            : await deps.service.mutate({
                sessionId,
                expectedRevision: current.project.revision,
                command: firstCmd,
                mutation: { source: 'agent-edit', summary },
                requireMotionEnabled: needsMotionConsent,
                signal: context.signal,
              })
        if (review) approvedSeams.set(sessionId, backwardSeams(result.project))
        narrative.clear(sessionId)
        const totalDuration = timelineLayout(result.project).totalDuration
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: result.project.revision,
          selectedClipId: result.selectedClipId ?? null,
          totalDuration,
        })
        return JSON.stringify({
          ...(single &&
            firstCmd.type === 'setMasterLoudness' &&
            (await masterAudioReceipt(result, context.signal))),
          applied: true,
          ...(plan && { referencePlan: result.project.referencePlan }),
          ...(list.some(
            (c) => c.type === 'addClip' || c.type === 'upsertMotionScene',
          ) && {
            placements: mediaPlacements(current.project, result.project, list),
          }),
          ...(list.some((c) => c.type === 'setPictureTransition') && {
            pictureBoundaries: resolvePictureBoundaries(result.project),
          }),
          ...(result.selectedCameraClipId !== undefined
            ? { selectedCameraClipId: result.selectedCameraClipId }
            : {}),
          ...(single ? { placement: placementReceipt(result, firstCmd) } : {}),
          revision: result.project.revision,
          selectedClipId: result.selectedClipId ?? null,
          totalDuration,
          summary,
          ...(single ? {} : { summaries }),
          removedTimelineRanges: allRemovedRanges.length
            ? allRemovedRanges
            : lastApplied?.removedTimelineRanges,
          removedSubtitleIds: allRemovedSubs.length
            ? [...new Set(allRemovedSubs)]
            : lastApplied?.removedSubtitleIds,
          retimeSubtitles: allRetimeSubs.length
            ? allRetimeSubs
            : lastApplied?.retimeSubtitles,
        })
      } catch (error) {
        if ((error as { code?: unknown })?.code === 'revision_conflict')
          throw new ToolError(
            '时间线已在别处修改，请先读取最新工程再重试。',
            'revision_conflict',
          )
        throw new ToolError(
          error instanceof Error ? error.message : String(error),
          'invalid_edit',
        )
      }
    },
  })

  const history = defineTool({
    name: 'video_edit_history',
    description:
      'Directly undo or redo the latest edit in the bound project when requested. The history lasts for this app run.',
    category: 'editing',
    input: historyInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      const available =
        args.action === 'undo' ? current.canUndo : current.canRedo
      if (!available)
        return JSON.stringify({
          applied: false,
          noHistory: true,
          action: args.action,
          revision: current.project.revision,
          message: `没有可以${args.action === 'undo' ? '撤销' : '重做'}的操作。`,
        })
      try {
        const result =
          args.action === 'undo'
            ? await deps.service.undo({
                sessionId,
                expectedRevision: current.project.revision,
                signal: context.signal,
                source: 'agent-edit',
              })
            : await deps.service.redo({
                sessionId,
                expectedRevision: current.project.revision,
                signal: context.signal,
                source: 'agent-edit',
              })
        const totalDuration = timelineLayout(result.project).totalDuration
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: result.project.revision,
          selectedClipId: result.selectedClipId ?? null,
          totalDuration,
        })
        return JSON.stringify({
          applied: true,
          action: args.action,
          revision: result.project.revision,
          totalDuration,
        })
      } catch (error) {
        if ((error as { code?: unknown })?.code === 'revision_conflict')
          throw new ToolError(
            '时间线已在别处修改，请先读取最新工程再重试。',
            'revision_conflict',
          )
        throw new ToolError(
          error instanceof Error ? error.message : String(error),
          'invalid_edit',
        )
      }
    },
  })

  const transcribe = defineTool({
    name: 'video_transcribe',
    description:
      'Transcribe one asset using the owner-selected media analysis engine. Pass assetId or clipId. Returns timestamped segments, optional word-level tokens (includeTokens: true, filterable by source start/end), and deterministic speech cleanup candidates (detectIssues, default true: stutters, misspoken self-corrections, repeated sentences, fillers, and long pauses with exact source cutRange ready for cutSourceRanges).',
    category: 'editing',
    input: transcribeInput,
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      const asset = assetOf(current.project, args)
      try {
        const { transcript } = await deps.service.transcribe({
          sessionId,
          assetId: asset.id,
          ...(args.language === undefined ? {} : { language: args.language }),
          signal: context.signal,
        })
        const windowStart = args.start
        const windowEnd = args.end
        const filteredSegments = transcript.segments.filter((seg) => {
          if (windowStart !== undefined && seg.end <= windowStart) return false
          if (windowEnd !== undefined && seg.start >= windowEnd) return false
          return true
        })
        const offset = args.offset ?? 0
        const limit = args.limit ?? DEFAULT_TRANSCRIPT_LIMIT
        const segments = filteredSegments.slice(offset, offset + limit)
        const duration =
          asset.duration ??
          Math.max(
            0,
            ...transcript.segments.map((s) => s.end),
            ...(transcript.tokens ?? []).map((t) => t.end),
          )
        const detect = args.detectIssues !== false
        const speechIssues = detect
          ? detectSpeechIssues(transcript, duration, {
              assetId: asset.id,
              ...(windowStart !== undefined ? { windowStart } : {}),
              ...(windowEnd !== undefined ? { windowEnd } : {}),
              ...(args.minPauseSeconds !== undefined
                ? { minPauseSeconds: args.minPauseSeconds }
                : {}),
            })
          : undefined
        const tokens = args.includeTokens
          ? (transcript.tokens ?? [])
              .filter((tok) => {
                if (windowStart !== undefined && tok.end <= windowStart)
                  return false
                if (windowEnd !== undefined && tok.start >= windowEnd)
                  return false
                return true
              })
              .slice(0, 2500)
          : undefined
        return JSON.stringify({
          assetId: asset.id,
          displayName: asset.displayName,
          language: transcript.language,
          cached: transcript.cached,
          model: transcript.model,
          tokenCount: transcript.tokens?.length ?? 0,
          totalSegments: filteredSegments.length,
          offset,
          limit,
          segments,
          truncated: offset + segments.length < filteredSegments.length,
          ...(tokens !== undefined ? { tokens } : {}),
          ...(speechIssues !== undefined
            ? {
                speechSummary: {
                  total: speechIssues.length,
                  high: speechIssues.filter((i) => i.confidence === 'high')
                    .length,
                  medium: speechIssues.filter((i) => i.confidence === 'medium')
                    .length,
                },
                speechIssues: speechIssues.slice(0, 250),
              }
            : {}),
        })
      } catch (cause) {
        const code = (cause as { code?: unknown })?.code
        throw new ToolError(
          cause instanceof Error ? cause.message : String(cause),
          typeof code === 'string' ? code : 'transcription_failed',
        )
      }
    },
  })

  const speechAudit = defineTool({
    name: 'video_speech_audit',
    description:
      'Post-cut speech & subtitle consistency audit on the CURRENT timeline. Scans every retained audible clip using word-level ASR timestamps to catch surviving stutters, misspoken self-corrections, repeated sentences, fillers, dead-air pauses (>=0.55s), cross-cut word collisions, and subtitle-vs-audio mismatches (clean subtitles masking dirty uncut audio). Returns exact source cutRanges ready for cutSourceRanges.',
    category: 'editing',
    input: speechAuditInput,
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      const spokenAssets = current.project.assets.filter(
        (asset) =>
          asset.kind !== 'image' &&
          current.project.clips.some(
            (clip) =>
              clip.assetId === asset.id && !clip.muted && clip.volume > 0,
          ),
      )
      const transcripts = new Map<
        string,
        {
          segments: { start: number; end: number; text: string }[]
          tokens?: {
            start: number
            end: number
            text: string
            confidence?: number
          }[]
        }
      >()
      const cached = await deps.service.transcripts(
        current,
        spokenAssets.map((a) => a.id),
      )
      for (const asset of spokenAssets) {
        const hit = cached.get(asset.id)
        if (hit && hit.tokens?.length) {
          transcripts.set(asset.id, hit)
          continue
        }
        try {
          const { transcript } = await deps.service.transcribe({
            sessionId,
            assetId: asset.id,
            signal: context.signal,
          })
          transcripts.set(asset.id, transcript)
        } catch {
          if (hit) transcripts.set(asset.id, hit)
        }
      }
      const report = auditTimelineSpeech(current.project, transcripts, {
        ...(args.timelineStart !== undefined
          ? { timelineStart: args.timelineStart }
          : {}),
        ...(args.timelineEnd !== undefined
          ? { timelineEnd: args.timelineEnd }
          : {}),
        ...(args.minPauseSeconds !== undefined
          ? { minPauseSeconds: args.minPauseSeconds }
          : {}),
      })
      const includeMedium = args.includeMedium ?? true
      const visibleIssues = includeMedium
        ? report.issues
        : report.issues.filter((i) => i.confidence === 'high')
      const narrative = auditTimelineNarrative(current.project, {
        approvedSeams: approvedSeams.get(sessionId),
      })
      const narrativeErrors = narrative.issues.filter(
        (i) => i.severity === 'error',
      ).length
      return JSON.stringify({
        revision: current.project.revision,
        totalAuditedClips: report.totalAuditedClips,
        shortClipCount: report.shortClips.length,
        shortClips: report.shortClips.slice(0, 200),
        summary: {
          ...report.summary,
          narrativeErrors,
          narrativeWarnings: narrative.issues.length - narrativeErrors,
        },
        recommendedCutsByAsset: report.recommendedCutsByAsset,
        issues: visibleIssues.slice(0, 200),
        narrativeIssues: narrative.issues.slice(0, 100),
        splicePairs: narrative.splicePairs.slice(0, 100),
        truncated: visibleIssues.length > 200,
        nextAction:
          report.summary.highIssues > 0 ||
          report.summary.subtitleMismatches > 0 ||
          narrativeErrors > 0
            ? '检测到残留高置信度口误/重复/长停顿、音字背离或叙事断层（倒序跳接/碎片拼句/重复字幕）。请优先使用 cutSourceRanges 或 assembleRoughCut 修复，核对 splicePairs 前后句指代连贯，再调用 video_speech_audit 复核至清零。'
            : '当前保留音轨未检出高置信度重复、口误、长停顿、音字背离或叙事结构错误。可确认 splicePairs 连贯后生成最终字幕。',
      })
    },
  })

  const inspectFrames = defineTool({
    name: 'video_inspect_frames',
    description:
      'Inspect frames with the current vision model or external MCP client. Pass `assetId`/`clipId` (default `target: "asset"`) to inspect source frames or an image at time 0, OR pass `target: "timeline"` with `times` (timeline seconds, up to 6) to inspect actual composited project frames (video + motion scenes + project subtitles).',
    category: 'editing',
    input: framesInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const agent = agentOf(context)
      const recipient = deps.visionRecipient(agent)
      if (!recipient)
        throw new ToolError(
          '当前模型不支持图片输入，请在设置中切换到支持视觉的模型后再分析画面。',
          'vision_unavailable',
        )
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      if (args.target === 'timeline') {
        if (!deps.service.inspectTimelineFrames)
          throw new ToolError(
            '当前宿主不支持时间线合成帧查看。',
            'frames_unsupported',
          )
        const total = Math.max(
          0.2,
          timelineLayout(current.project).totalDuration,
        )
        const count = args.count ?? 3
        const times =
          args.times ??
          Array.from({ length: count }, (_, index) =>
            Math.min(
              total,
              Math.round(((total * (index + 0.5)) / count) * 100) / 100,
            ),
          )
        const outcome = await deps.approval.request({
          agent,
          callId: context.callId,
          toolName: 'video_inspect_frames',
          projectMedia: {
            projectId: current.project.projectId,
            projectPath: current.projectPath,
            recipient: recipient.scope,
          },
          reason: `将工程「${current.project.name}」的 ${times.length} 张时间线合成画面（时间线 ${times.map(timeText).join('、')}）发送给 ${recipient.label}。`,
          risk: 'disclosure',
          signal: context.signal,
        })
        if (outcome !== 'allowed-once')
          throw new ToolError('关键帧发送未获授权。', 'frame_disclosure_denied')
        context.signal.throwIfAborted()
        try {
          const { frames, skippedTimes } =
            await deps.service.inspectTimelineFrames({
              sessionId,
              times,
              signal: context.signal,
              expected: {
                projectId: current.project.projectId,
                projectPath: current.projectPath,
                revision: current.project.revision,
              },
            })
          const content: ContentBlock[] = []
          for (const frame of frames) {
            const ext = frame.mime === 'image/png' ? 'png' : 'jpg'
            const stored = deps.attachments.save({
              raw: frame.bytes,
              name: `timeline-${frame.time.toFixed(2)}.${ext}`,
              mime: frame.mime,
            })
            const size = imageDimensions(frame.bytes)
            content.push({
              type: 'image',
              recipientScope: recipient.scope,
              attachment: {
                attachmentId: stored.id,
                mediaType: stored.mime,
                bytes: stored.size,
                ...(size ?? {}),
              },
            })
          }
          const meta = {
            target: 'timeline',
            projectId: current.project.projectId,
            revision: current.project.revision,
            frames: frames.map((f) => ({
              time: f.time,
              source: f.source,
              ...(f.sceneId ? { sceneId: f.sceneId } : {}),
              ...(f.captionText ? { captionText: f.captionText } : {}),
            })),
            skippedTimes,
            note: frames.some((f) => f.source !== 'timeline_composited')
              ? '包含不完整预览。clip_source 仅为源素材，缺少工程字幕、动效与画面处理。motion_only 仅为动效检查图，可能缺少底片和其他图层。请直接复看成片。'
              : '已通过导出合成器抽取时间线画面，包含该帧可见的工程字幕及动效。',
          }
          content.push({ type: 'text', text: JSON.stringify(meta) })
          return { content, meta: { videoFrames: meta } }
        } catch (cause) {
          const code = (cause as { code?: unknown })?.code
          throw new ToolError(
            cause instanceof Error ? cause.message : String(cause),
            typeof code === 'string' ? code : 'frames_failed',
          )
        }
      }
      const asset = assetOf(current.project, args)
      if (asset.kind === 'audio')
        throw new ToolError('音频素材没有可查看的画面。', 'frames_unsupported')
      if (asset.kind === 'image' && args.times?.some((time) => time !== 0))
        throw new ToolError('静态图片只支持在零秒查看。', 'frame_time_invalid')
      const clip = args.clipId
        ? current.project.clips.find((item) => item.id === args.clipId)
        : null
      const from = clip ? clip.sourceIn : 0.1
      const to = clip
        ? clip.sourceOut
        : Math.max(0.2, (asset.duration ?? 1) - 0.1)
      const count = args.count ?? 3
      const times =
        asset.kind === 'image'
          ? [0]
          : (args.times ??
            Array.from({ length: count }, (_, index) =>
              Math.min(to, from + ((to - from) * (index + 0.5)) / count),
            ))
      const outcome = await deps.approval.request({
        agent,
        toolName: 'video_inspect_frames',
        projectMedia: {
          projectId: current.project.projectId,
          projectPath: current.projectPath,
          recipient: recipient.scope,
        },
        callId: context.callId,
        reason: `将「${asset.displayName}」的 ${times.length} 张画面（源时间 ${times.map(timeText).join('、')}）发送给 ${recipient.label}。`,
        risk: 'disclosure',
        signal: context.signal,
      })
      if (outcome !== 'allowed-once')
        throw new ToolError('关键帧发送未获授权。', 'frame_disclosure_denied')
      context.signal.throwIfAborted()
      try {
        const { frames } = await deps.service.inspectFrames({
          sessionId,
          assetId: asset.id,
          times,
          signal: context.signal,
          expected: {
            projectId: current.project.projectId,
            projectPath: current.projectPath,
            revision: current.project.revision,
          },
        })
        const content: ContentBlock[] = []
        for (const frame of frames) {
          const stored = deps.attachments.save({
            raw: frame.bytes,
            name: `${asset.id}-${frame.time.toFixed(2)}.jpg`,
            mime: 'image/jpeg',
          })
          const size = imageDimensions(frame.bytes)
          content.push({
            type: 'image',
            recipientScope: recipient.scope,
            attachment: {
              attachmentId: stored.id,
              mediaType: stored.mime,
              bytes: stored.size,
              ...(size ?? {}),
            },
          })
        }
        const meta = {
          assetId: asset.id,
          displayName: asset.displayName,
          times: frames.map((frame) => frame.time),
          skippedTimes: [...new Set(times)].filter(
            (time) => !frames.some((frame) => frame.time === time),
          ),
          note: '关键帧按源素材时间抽取；图片只用于本次分析。',
        }
        content.push({ type: 'text', text: JSON.stringify(meta) })
        return { content, meta: { videoFrames: meta } }
      } catch (cause) {
        const code = (cause as { code?: unknown })?.code
        throw new ToolError(
          cause instanceof Error ? cause.message : String(cause),
          typeof code === 'string' ? code : 'frames_failed',
        )
      }
    },
  })

  const focus = defineTool({
    name: 'video_project_focus',
    description:
      'Pass useId from video_tree_read(includeBranchItems:true) to locate and highlight the exact motion object or timeline clip in the saved tree or current precision draft. Returns the start/end in seconds and resolved target IDs. Select a clipId or cameraId, focus a subtitleId in the subtitles tab, or audition that cue with audition:true. Open the params or subtitles panel and/or seek the playhead. Set device previewQuality to auto, 540, 720 or 1080; use read to retrieve the saved selection. These operations leave the project and export resolution intact.',
    category: 'editing',
    input: focusInput,
    isConcurrencySafe: () => true,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const draft = await deps.focusDraft?.(agentOf(context))
      const current = draft ?? (await deps.service.inspect(sessionId))
      if (args.useId) {
        const { facts } = resolveFilmStructureTreeWithFacts(current.project)
        const use = facts.uses.find((item) => item.id === args.useId)
        if (!use)
          throw new ToolError(
            '此处素材使用已不存在，请重新读取工程树。',
            'invalid_edit',
          )
        const scene = facts.sceneEntries.find(
          (entry) =>
            entry.useId === use.id &&
            entry.start <= use.start &&
            use.start < entry.end,
        )
        const location = {
          useId: use.id,
          assetId: use.assetId,
          projectId: current.project.projectId,
          revision: current.project.revision,
          time: use.start,
          end: use.end,
          ...(draft && { runId: draft.runId, generation: draft.generation }),
          ...(scene && { sceneId: scene.sceneId }),
          ...(use.kind === 'clip'
            ? { clipId: use.clipId }
            : { motionSceneId: use.motionSceneId, objectId: use.objectId }),
        }
        deps.emit({
          event: 'video_project_focus',
          session_id: sessionId,
          ...location,
        })
        return JSON.stringify({ focused: true, start: use.start, ...location })
      }
      const total = timelineLayout(current.project).totalDuration
      let clipId = args.clipId
      let time = args.time
      const cue = args.subtitleId
        ? current.project.subtitles.find((c) => c.id === args.subtitleId)
        : undefined
      const camera = args.cameraId
        ? listCameraClips(current.project).find((c) => c.id === args.cameraId)
        : undefined
      const structureScene = args.sceneId
        ? findResolvedScene(
            resolveFilmStructureTree(current.project),
            args.sceneId,
          )
        : undefined
      if (args.cameraId && !camera)
        throw new ToolError('找不到这个镜头。', 'invalid_edit')
      if (args.subtitleId && !cue)
        throw new ToolError('找不到这条字幕。', 'invalid_edit')
      if (args.sceneId && !structureScene)
        throw new ToolError('找不到这个结构树场景。', 'invalid_edit')
      const navigation = {
        ...(draft ? { runId: draft.runId, generation: draft.generation } : {}),
        ...(cue ? { subtitleId: cue.id } : {}),
        ...(camera ? { cameraId: camera.id } : {}),
        ...(structureScene ? { sceneId: structureScene.id } : {}),
        ...(!camera && !structureScene && (args.panel || cue)
          ? { panel: args.panel ?? ('subtitles' as const) }
          : {}),
        ...(args.audition && cue ? { auditionEnd: cue.end } : {}),
        ...(args.audition && structureScene
          ? { auditionEnd: structureScene.end }
          : {}),
      }
      if (cue) time = args.audition ? cue.start : (time ?? cue.start)
      else if (structureScene)
        time = args.audition
          ? structureScene.start
          : (time ?? structureScene.start)
      else if (camera) time ??= camera.start
      else if (clipId !== undefined) {
        clipOf(current.project, clipId)
        if (time === undefined) {
          const range = timelineRange(current.project, clipId)
          time = range?.start ?? 0
        }
      } else if (time !== undefined) {
        const at = timelineClipAt(current.project, time)
        clipId = at?.clip.id
      }
      if (time !== undefined) time = Math.max(0, Math.min(time, total))
      const quality =
        args.previewQuality === undefined
          ? undefined
          : await deps.service.previewQuality({
              sessionId,
              ...(args.previewQuality === 'read'
                ? {}
                : { quality: args.previewQuality }),
            })
      if (
        args.previewQuality !== 'read' ||
        args.panel ||
        cue ||
        clipId !== undefined ||
        time !== undefined
      )
        deps.emit({
          event: 'video_project_focus',
          ...navigation,
          session_id: sessionId,
          ...(quality === undefined ? {} : { previewQuality: quality }),
          ...(clipId === undefined ? {} : { clipId }),
          ...(time === undefined ? {} : { time }),
        })
      return JSON.stringify({
        focused: true,
        ...(quality === undefined ? {} : { previewQuality: quality }),
        ...navigation,
        ...(clipId === undefined ? {} : { clipId }),
        ...(time === undefined ? {} : { time }),
        revision: current.project.revision,
      })
    },
  })

  const synthesizeSpeech = defineTool({
    name: 'video_synthesize_speech',
    description:
      'For a local pause edit, pass the exact original text and shortenPauses:{assetId,removals:[{startSec,endSec}]} in original take seconds, after listening. This produces a project-only derivative with remapped word timings, no cloud call or timeline edits. Only displayName and draft scope may accompany it. For a new take, design the delivery first, generate once, then listen before retrying. Generate spoken narration or cloned character voiceover into the current project media pool (one-off voiceovers are saved in this project only and are NEVER archived into the Global Resource Library; max 2,000 chars per call—split longer scripts along natural chapter/sentence boundaries). Uses the active Media Engine vendor (Aliyun `qwen-audio-3.1-tts-plus` defaulting to `longanhuan_v3.1`, or Volcengine Doubao `seed-icl-2.0` / `seed-tts-2.0`). Pass `voiceResourceId` (from `video_resource_search(kind="voice")`) or a bound speaker ID (e.g. `S_...`) to reuse a cloned voice. Control synthesis with explicit units: `speechRate` + `speechRateUnit` (`multiplier` 0.5–2.0 or `percent` -50..100), `pitch` + `pitchUnit` (`multiplier` 0.5–2.0 or `semitones` -12..12), `loudness` (-50..100), `instruct`, `language`, `languageHints` (Aliyun uses first entry only), `sampleRate` (24000|48000), `enableTimestamps` (returns real word timings used when `addSubtitle:true`), Aliyun-only `seed` (0–65535)/`enableSsml`/`hotFix`, and Volcengine-only `emotion`/`emotionScale`/`silenceDurationMs`/`disableMarkdownFilter`/`enableLatexTn`. Set `performance="expressive"` only for Seed Audio 1.5 expressive acting; `engine="macos-say"` for offline macOS speech.',
    category: 'editing',
    input: synthesizeSpeechInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const agent = agentOf(context)
      const sessionId = sessionOf(context)
      const current = await deps.service.inspect(sessionId)
      const expected = requestedGenerationScope(args)
      const target = await deps.generationDraft?.(agent, expected)
      if (expected && !target)
        throw new ToolError('当前没有对应的精剪草稿。', 'edit_run_inactive')
      if (target && args.insertAtTime !== undefined)
        throw new ToolError(
          '精剪中请先登记配音，再用 video_stage_edit 放入草稿。',
          'draft_placement_required',
        )
      validateGenerationLocation(
        target?.project ?? current.project,
        args.location,
      )
      if (args.shortenPauses) {
        const derive = deps.service.deriveNarrationTake
        if (!derive)
          throw new ToolError(
            '当前宿主不支持本地旁白停顿处理。',
            'unsupported_operation',
          )
        const supported = new Set([
          'shortenPauses',
          'text',
          'displayName',
          'runId',
          'generation',
        ])
        if (Object.keys(args).some((k) => !supported.has(k)))
          throw new ToolError(
            '本地处理只接受原词、删减区间、命名和草稿范围，不可同时合成或入轨。',
            'invalid_request',
          )
        const request = args.shortenPauses
        const write = (revision?: number) =>
          derive.call(deps.service, {
            sessionId,
            expectedRevision: revision ?? current.project.revision,
            projectId: current.project.projectId,
            projectPath: current.projectPath,
            request,
            text: args.text,
            displayName: args.displayName,
            signal: context.signal,
          })
        const saved = await (deps.commitGeneratedAsset?.(
          sessionId,
          target ?? undefined,
          write,
        ) ?? write())
        const project = saved.project
        const asset = project.assets.find((x) => x.id === saved.assetId)!
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: project.revision,
          selectedClipId: null,
          totalDuration: timelineLayout(project).totalDuration,
        })
        return JSON.stringify({
          projectId: project.projectId,
          revision: project.revision,
          storageScope: 'project_only',
          clipId: null,
          ...(target && { runId: target.runId, generation: target.generation }),
          ...readNarrationTake(asset),
        })
      }
      const suiteRaw = deps.mediaSuite?.loadRaw()
      const useVoiceSuite = Boolean(
        deps.voiceSuite &&
        args.engine !== 'macos-say' &&
        (args.voiceResourceId ||
          suiteRaw?.defaultVoiceResourceId ||
          args.performance === 'expressive'),
      )
      const resolvedCloudProvider = (() => {
        if (!suiteRaw) return null
        if (suiteRaw.routing.ttsProvider === 'aliyun') return 'aliyun'
        const v = suiteRaw.volcengine
        const hasDoubao = Boolean(
          (v.speechAuthMode === 'api_key' && v.speechApiKey) ||
          (v.appId && v.accessToken),
        )
        if (hasDoubao) return 'volcengine_doubao_tts'
        if (deps.seedAudio?.isReady()) return 'volcengine_seed_audio'
        return 'volcengine'
      })()
      const expectedAnalysisProvider = useVoiceSuite
        ? undefined
        : args.engine === 'macos-say'
          ? 'macos-say'
          : (await deps.service.analysisStatus()).ttsProvider
      const provider = useVoiceSuite
        ? args.performance === 'expressive' && deps.seedAudio?.isReady()
          ? 'volcengine_seed_audio'
          : (suiteRaw?.routing.ttsProvider ?? 'aliyun')
        : args.engine === 'macos-say'
          ? 'macos-say'
          : (resolvedCloudProvider ??
            expectedAnalysisProvider ??
            'aliyun-qwen-tts')
      const task = active(await loadTasks(current))
      if (task?.policy.screenplay || task?.pending?.nextPolicy?.screenplay) {
        const script = task.policy.screenplay
        if (
          !script ||
          task.pending ||
          !task.approved ||
          task.policy.input === 'footage' ||
          task.policy.input === 'shorten' ||
          (args.text !== spoken(script).trim() &&
            !script.segments.some((s) => s.speech.trim() === args.text))
        )
          throw new ToolError(
            '仅可配音已确认的正式正文或完整段落。',
            'direction_required',
          )
      }
      const engineLabel =
        (
          {
            'macos-say': 'macOS 系统语音',
            'aliyun-qwen-tts': '阿里云百炼语音',
            'qwen-local-tts': '本地 Qwen3-TTS',
            aliyun: '阿里云百炼语音',
            volcengine: '火山引擎语音',
            volcengine_doubao_tts: '火山引擎豆包语音 TTS',
            minimax: 'MiniMax Speech',
            volcengine_seed_audio:
              args.performance === 'expressive'
                ? '火山方舟 Seed Audio 1.5（表演模式）'
                : '火山方舟 Seed Audio 1.5（回退文生音频）',
          } as Record<string, string>
        )[provider] ?? provider
      const outcome = await deps.approval.request({
        agent,
        callId: context.callId,
        toolName: 'video_synthesize_speech',
        risk: 'disclosure',
        projectMedia: {
          projectId: current.project.projectId,
          projectPath: current.projectPath,
          recipient: provider,
        },
        reason: `使用${engineLabel} 生成当前工程配音（仅保存在本工程，不写入全局资源库）：${args.text.slice(0, 60)}`,
        signal: context.signal,
      })
      if (outcome !== 'allowed-once')
        throw new ToolError('用户取消了配音生成。', 'approval_rejected')
      try {
        deps.onMediaStage?.(context, 'generating')
        if (useVoiceSuite && deps.voiceSuite && deps.service.importAssets) {
          const synth = await deps.voiceSuite.synthesize(
            {
              text: args.text,
              voice: args.voice,
              voiceResourceId: args.voiceResourceId,
              performance: args.performance,
              language: args.language,
              languageHints: args.languageHints,
              styleHint: args.instruct,
              speechRate: args.speechRate,
              speechRateUnit: args.speechRateUnit,
              pitch: args.pitch,
              pitchUnit: args.pitchUnit,
              loudness: args.loudness,
              sampleRate: args.sampleRate,
              enableTimestamps: args.enableTimestamps,
              seed: args.seed,
              enableSsml: args.enableSsml,
              hotFix: args.hotFix,
              emotion: args.emotion,
              emotionScale: args.emotionScale,
              silenceDurationMs: args.silenceDurationMs,
              disableMarkdownFilter: args.disableMarkdownFilter,
              enableLatexTn: args.enableLatexTn,
              cloneOptions: args.cloneOptions,
            },
            context.signal,
          )
          const displayName =
            args.displayName?.trim() ||
            `配音 · ${synth.voiceName ?? '旁白'} · ${args.text.slice(0, 18)}`
          try {
            // One-off spoken narration / TTS stays scoped to this project only;
            // only reusable character voice samples (kind: 'voice') live in the Global Resource Library.
            const id = randomUUID()
            deps.onMediaStage?.(context, 'registering')
            const write = (revision?: number) =>
              deps.service.importAssets!({
                sessionId,
                source: 'agent-edit',
                signal: context.signal,
                expectedRevision: revision ?? current.project.revision,
                sourcePaths: [synth.savedPath],
                generatedSound: {
                  id,
                  projectId: current.project.projectId,
                  projectPath: current.projectPath,
                  displayName,
                  narrationTake: recordNarrationTake(args.text, synth),
                  duration: Math.max(1, Math.ceil(args.text.length / 4.5)),
                  origin: {
                    kind: 'generated',
                    provider: synth.provider,
                    operation: 'synthesizeSpeech',
                    model: synth.model,
                  },
                },
              })
            const saved = await (deps.commitGeneratedAsset?.(
              sessionId,
              target ?? undefined,
              write,
            ) ?? write())
            const asset = saved.project.assets.find((item) => item.id === id)
            const estimatedFallbackDuration = Math.max(
              1,
              Math.ceil(args.text.length / 4.5),
            )
            const actualDuration = asset?.duration ?? estimatedFallbackDuration
            const durationSource: 'probed' | 'estimated' =
              asset?.duration !== null && asset?.duration !== undefined
                ? 'probed'
                : 'estimated'
            let placedClipId: string | null = null
            const placedSubtitleIds: string[] = []
            let subtitleTimingSource: SpeechTimingSource | undefined
            const placedSubtitleCues: Array<TimedSpeechCue & { id: string }> =
              []
            let narrationBinding:
              import('./narration-binding-schema').NarrationBinding | undefined
            let latestProject = saved.project
            if (args.insertAtTime !== undefined && !target) {
              const clipStart = Math.max(0, args.insertAtTime)
              const placeCommands: VideoProjectCommand[] = [
                {
                  type: 'addClip',
                  assetId: id,
                  timelineStart: clipStart,
                  sourceIn: 0,
                  sourceOut: actualDuration,
                  placement: 'available',
                },
              ]
              const builtSubtitleDrafts: TimedSpeechCue[] = []
              if (args.addSubtitle) {
                let subStart = clipStart
                let subEnd =
                  Math.round((clipStart + actualDuration) * 1000) / 1000
                const sortedExisting = [...saved.project.subtitles].sort(
                  (a, b) => a.start - b.start,
                )
                for (const existing of sortedExisting) {
                  if (existing.end <= subStart + 1e-6) continue
                  if (existing.start >= subEnd - 1e-6) break
                  if (existing.start > subStart + 0.05) {
                    subEnd = Math.round(existing.start * 1000) / 1000
                    break
                  }
                  subStart = Math.round(existing.end * 1000) / 1000
                }
                if (subEnd - subStart >= 0.05) {
                  const built = buildSubtitlesFromSpeechTiming({
                    text: args.text.trim(),
                    start: clipStart,
                    duration: actualDuration,
                    wordTimestamps: synth.wordTimestamps,
                    subtitlesSrt: synth.subtitlesSrt,
                  })
                  subtitleTimingSource = built.timingSource
                  for (const cue of built.cues) {
                    const clampedStart = Math.max(subStart, cue.start)
                    const clampedEnd = Math.min(subEnd, cue.end)
                    if (clampedEnd - clampedStart < 0.05) continue
                    const finalStart = Math.round(clampedStart * 1000) / 1000
                    const finalEnd = Math.round(clampedEnd * 1000) / 1000
                    builtSubtitleDrafts.push({
                      start: finalStart,
                      end: finalEnd,
                      text: cue.text,
                      ...(cue.words ? { words: cue.words } : {}),
                    })
                    placeCommands.push({
                      type: 'addSubtitle',
                      start: finalStart,
                      end: finalEnd,
                      text: cue.text,
                    })
                  }
                }
              }
              const grant = task?.policy.screenplay
                ? {
                    assetId: id,
                    text: args.text,
                    revision: task.policy.screenplay.revision,
                  }
                : undefined
              const placed = await approvedSpeech.run(grant, async () =>
                deps.service.mutateBatch
                  ? await deps.service.mutateBatch({
                      sessionId,
                      expectedRevision: saved.project.revision,
                      commands: placeCommands,
                      mutation: {
                        source: 'agent-edit',
                        summary: '放置配音与字幕',
                      },
                      signal: context.signal,
                    })
                  : await deps.service.mutate({
                      sessionId,
                      expectedRevision: saved.project.revision,
                      command: placeCommands[0]!,
                      mutation: { source: 'agent-edit', summary: '放置配音' },
                      signal: context.signal,
                    }),
              )
              latestProject = placed.project
              placedClipId = placed.selectedClipId ?? null
              const priorSubIds = new Set(
                saved.project.subtitles.map((s) => s.id),
              )
              const addedSubs = placed.project.subtitles
                .filter((s) => !priorSubIds.has(s.id))
                .sort((a, b) => a.start - b.start)
              for (const [idx, s] of addedSubs.entries()) {
                placedSubtitleIds.push(s.id)
                const draft = builtSubtitleDrafts[idx]
                placedSubtitleCues.push({
                  id: s.id,
                  start: s.start,
                  end: s.end,
                  text: s.text,
                  ...(draft?.words ? { words: draft.words } : {}),
                })
              }
              if (placedClipId && placedSubtitleIds.length > 0) {
                const effectiveVoice =
                  (typeof synth.effectiveVoice === 'string' &&
                  synth.effectiveVoice.trim()
                    ? synth.effectiveVoice.trim()
                    : synth.voiceName?.trim()) || undefined
                const binding: import('./narration-binding-schema').NarrationBinding =
                  {
                    segmentId: `nar-${placedClipId.slice(0, 8)}`,
                    scriptText: args.text.trim().slice(0, 2500),
                    assetId: id,
                    clipId: placedClipId,
                    subtitleId: placedSubtitleIds[0]!,
                    ...(placedSubtitleIds.length > 1
                      ? { subtitleIds: placedSubtitleIds }
                      : {}),
                    voiceParams: {
                      provider: synth.provider,
                      ...(effectiveVoice ? { voice: effectiveVoice } : {}),
                      ...(synth.effectiveParams.speechRateMultiplier
                        ? { rate: synth.effectiveParams.speechRateMultiplier }
                        : {}),
                    },
                  }
                const bound = await approvedSpeech.run(grant, () =>
                  deps.service.mutate({
                    sessionId,
                    expectedRevision: latestProject.revision,
                    command: { type: 'setNarrationBinding', binding },
                    mutation: {
                      source: 'agent-edit',
                      summary: '绑定旁白与字幕',
                    },
                    signal: context.signal,
                  }),
                )
                latestProject = bound.project
                narrationBinding = binding
              }
            }
            deps.emit({
              event: 'video_project_changed',
              session_id: sessionId,
              revision: latestProject.revision,
              selectedClipId: placedClipId,
              totalDuration: timelineLayout(latestProject).totalDuration,
            })
            const wordsForReceipt = synth.wordTimestamps?.slice(0, 500)
            return JSON.stringify({
              assetId: id,
              projectId: current.project.projectId,
              storageScope: 'project_only',
              listeningStatus: 'not_verified',
              ...(target && {
                runId: target.runId,
                generation: target.generation,
              }),
              ...(args.location && { location: args.location }),
              displayName: asset?.displayName ?? displayName,
              duration: asset?.duration,
              durationSource,
              clipId: placedClipId,
              subtitleId: placedSubtitleIds[0] ?? null,
              ...(placedSubtitleIds.length
                ? { subtitleIds: placedSubtitleIds }
                : {}),
              ...(subtitleTimingSource ? { subtitleTimingSource } : {}),
              ...(placedSubtitleCues.length
                ? { subtitleCues: placedSubtitleCues }
                : {}),
              ...(narrationBinding ? { narrationBinding } : {}),
              provider: synth.provider,
              model: synth.model,
              voice: synth.voiceName ?? null,
              effectiveVoice:
                synth.effectiveVoice !== undefined
                  ? synth.effectiveVoice
                  : (synth.voiceName ?? null),
              timestampStatus: synth.timestampStatus,
              effectiveParams: synth.effectiveParams,
              ...(synth.ignoredParams?.length
                ? { ignoredParams: synth.ignoredParams }
                : {}),
              audioFormat: synth.audioFormat,
              ...(synth.wordTimestamps?.length
                ? {
                    wordTimestampsCount: synth.wordTimestamps.length,
                    wordTimestamps: wordsForReceipt,
                    ...(synth.wordTimestamps.length > 500
                      ? { wordTimestampsTruncated: true }
                      : {}),
                  }
                : {}),
              ...(synth.subtitlesSrt
                ? { subtitlesSrt: synth.subtitlesSrt }
                : {}),
              ...(synth.warnings?.length ? { warnings: synth.warnings } : {}),
              revision: latestProject.revision,
            })
          } finally {
            await rm(synth.savedPath, { force: true }).catch(() => {})
          }
        }
        const result = await deps.service.generateVoiceover({
          sessionId,
          expectedRevision: current.project.revision,
          expected: {
            projectId: current.project.projectId,
            projectPath: current.projectPath,
            provider: expectedAnalysisProvider as
              'macos-say' | 'aliyun-qwen-tts' | 'qwen-local-tts',
          },
          engine: args.engine,
          register: (write) => {
            deps.onMediaStage?.(context, 'registering')
            return (
              deps.commitGeneratedAsset?.(
                sessionId,
                target ?? undefined,
                write,
              ) ?? write()
            )
          },
          text: args.text,
          voice: args.voice,
          language: args.language,
          languageHints: args.languageHints,
          instruct: args.instruct,
          speechRate: args.speechRate,
          speechRateUnit: args.speechRateUnit,
          pitch: args.pitch,
          pitchUnit: args.pitchUnit,
          loudness: args.loudness,
          sampleRate: args.sampleRate,
          enableTimestamps: args.enableTimestamps,
          seed: args.seed,
          enableSsml: args.enableSsml,
          hotFix: args.hotFix,
          emotion: args.emotion,
          emotionScale: args.emotionScale,
          silenceDurationMs: args.silenceDurationMs,
          disableMarkdownFilter: args.disableMarkdownFilter,
          enableLatexTn: args.enableLatexTn,
          insertAtTime: args.insertAtTime,
          addSubtitle: args.addSubtitle,
          displayName: args.displayName,
          signal: context.signal,
        })
        // One-off TTS voiceover audio stays in the current project only (never archived into Global Resource Library).
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: result.project.revision,
          selectedClipId: result.clipId,
          totalDuration: timelineLayout(result.project).totalDuration,
        })
        const wordsForReceipt = result.wordTimestamps?.slice(0, 500)
        return JSON.stringify({
          assetId: result.asset.id,
          listeningStatus: 'not_verified',
          projectId: current.project.projectId,
          storageScope: 'project_only',
          ...(target && { runId: target.runId, generation: target.generation }),
          ...(args.location && { location: args.location }),
          displayName: result.asset.displayName,
          duration: result.asset.duration,
          durationSource: result.durationSource,
          clipId: result.clipId,
          subtitleId: result.subtitleId,
          ...(result.subtitleIds?.length
            ? { subtitleIds: result.subtitleIds }
            : {}),
          ...(result.subtitleTimingSource
            ? { subtitleTimingSource: result.subtitleTimingSource }
            : {}),
          ...(result.subtitleCues?.length
            ? { subtitleCues: result.subtitleCues }
            : {}),
          ...(result.narrationBinding
            ? { narrationBinding: result.narrationBinding }
            : {}),
          provider: result.provider,
          model: result.model,
          voice: result.voice || null,
          ...(result.effectiveVoice !== undefined
            ? { effectiveVoice: result.effectiveVoice }
            : {}),
          ...(result.timestampStatus
            ? { timestampStatus: result.timestampStatus }
            : {}),
          ...(result.effectiveParams
            ? { effectiveParams: result.effectiveParams }
            : {}),
          ...(result.ignoredParams?.length
            ? { ignoredParams: result.ignoredParams }
            : {}),
          ...(result.audioFormat ? { audioFormat: result.audioFormat } : {}),
          ...(result.wordTimestamps?.length
            ? {
                wordTimestampsCount: result.wordTimestamps.length,
                wordTimestamps: wordsForReceipt,
                ...(result.wordTimestamps.length > 500
                  ? { wordTimestampsTruncated: true }
                  : {}),
              }
            : {}),
          ...(result.subtitlesSrt ? { subtitlesSrt: result.subtitlesSrt } : {}),
          ...(result.warnings?.length ? { warnings: result.warnings } : {}),
          revision: result.project.revision,
        })
      } catch (cause) {
        const code = (cause as { code?: unknown })?.code
        throw new ToolError(
          cause instanceof Error ? cause.message : String(cause),
          typeof code === 'string' ? code : 'tts_failed',
        )
      }
    },
  })

  const exportSettings = defineTool({
    name: 'video_export_settings',
    description:
      'Read or update default export parameters saved in the project manifest (fps, format mp4/mov, codec h264/hevc, quality standard/recommended/high, resolutionPreset canvas/720p/1080p/2k/4k, exportVideo, exportAudio, audioFormat mp3/wav/m4a, brandOutro: append a silent two-second Cutroom credit to final video exports).',
    category: 'editing',
    input: exportSettingsInput,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const sessionId = sessionOf(context)
      const hasPatch =
        args.fps !== undefined ||
        args.format !== undefined ||
        args.codec !== undefined ||
        args.quality !== undefined ||
        args.resolutionPreset !== undefined ||
        args.exportVideo !== undefined ||
        args.exportAudio !== undefined ||
        args.audioFormat !== undefined ||
        args.brandOutro !== undefined ||
        args.exportSrt !== undefined
      if (args.action === 'get' || (args.action !== 'update' && !hasPatch)) {
        if (!deps.service.getProjectManifest)
          throw new ToolError(
            '当前环境不支持读取导出设置。',
            'export_settings_unavailable',
          )
        const manifest = await deps.service.getProjectManifest(sessionId)
        return JSON.stringify({
          fps: manifest.settings.fps,
          defaultExport: manifest.settings.defaultExport,
        })
      }
      if (!deps.service.updateProjectSettings)
        throw new ToolError(
          '当前环境不支持更新导出设置。',
          'export_settings_unavailable',
        )
      const defaultExportPatch = {
        ...(args.brandOutro !== undefined
          ? { brandOutro: args.brandOutro }
          : {}),
        ...(args.exportSrt !== undefined ? { exportSrt: args.exportSrt } : {}),
        ...(args.format !== undefined ? { format: args.format } : {}),
        ...(args.codec !== undefined ? { codec: args.codec } : {}),
        ...(args.quality !== undefined ? { quality: args.quality } : {}),
        ...(args.resolutionPreset !== undefined
          ? { resolutionPreset: args.resolutionPreset }
          : {}),
        ...(args.exportVideo !== undefined
          ? { exportVideo: args.exportVideo }
          : {}),
        ...(args.exportAudio !== undefined
          ? { exportAudio: args.exportAudio }
          : {}),
        ...(args.audioFormat !== undefined
          ? { audioFormat: args.audioFormat }
          : {}),
      }
      let changed = true
      const updated = await deps.service.updateProjectSettings(
        {
          sessionId,
          settings: {
            ...(args.fps !== undefined ? { fps: args.fps } : {}),
            ...(Object.keys(defaultExportPatch).length
              ? { defaultExport: defaultExportPatch }
              : {}),
          },
        },
        (value) => {
          changed = value
        },
      )
      if (changed) {
        const current = await deps.service.inspect(sessionId)
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: current.project.revision,
          totalDuration: timelineLayout(current.project).totalDuration,
        })
      }
      return JSON.stringify({
        updated: changed,
        fps: updated.settings.fps,
        defaultExport: updated.settings.defaultExport,
      })
    },
  })

  return [
    read,
    ...createStructureTools(deps),
    ...createResourceTools(deps),
    createHandoffTool(deps),
    createDirectorNoteTool(deps),
    ...(deps.service.importAssets
      ? [
          createVideoImportTool(
            deps,
            deps.service.importAssets.bind(deps.service),
          ),
        ]
      : []),
    ...(deps.service.reconnectLinkedVideos
      ? [
          createVideoReconnectTool(
            deps,
            deps.service.reconnectLinkedVideos.bind(deps.service),
          ),
        ]
      : []),
    preview,
    apply,
    history,
    transcribe,
    speechAudit,
    inspectFrames,
    focus,
    synthesizeSpeech,
    ...(deps.soundGenerator && deps.service.importAssets
      ? [
          createGenerateSoundTool(
            deps,
            deps.soundGenerator,
            deps.service.importAssets.bind(deps.service),
          ),
        ]
      : []),
    exportSettings,
    ...(deps.covers ? [createCoverTool(deps, deps.covers)] : []),
    ...(deps.imageGenerator
      ? [createGenerateImageTool(deps, deps.imageGenerator)]
      : []),
  ]
}
