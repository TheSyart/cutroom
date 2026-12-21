import { createHash, randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import {
  estimateSeedAudioCost,
  type SeedAudioMode,
  type SeedAudioReferenceAudio,
} from '../media-gen/seed-audio-service'
import { findExecutable } from './analysis/paths'
import {
  generationLocationSchema,
  generationScopeFields,
  requestedGenerationScope,
  validateGenerationLocation,
} from './generation-location'
import type { VideoProjectToolDeps } from './project-tool-types'
import { reviewStatus as resourceReviewStatus } from '../media/resource-review'
import { generateResource, libraryGenerationFields } from './resource-tools'
import { timelineLayout } from './timeline-layout'

const execFileAsync = promisify(execFile)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const clipRefSchema = z
  .object({
    assetId: z.string().trim().min(1).max(128),
    start: z.number().finite().min(0).optional(),
    end: z.number().finite().positive().optional(),
  })
  .strict()

async function prepareClipSegment(options: {
  ffmpeg: string
  sourcePath: string
  start?: number
  end?: number
  outputPath: string
  audioOnly: boolean
  signal?: AbortSignal
}): Promise<string> {
  if (
    options.start === undefined &&
    options.end === undefined &&
    !options.audioOnly
  ) {
    return options.sourcePath
  }
  const args = ['-y', '-v', 'error']
  if (options.start !== undefined) args.push('-ss', String(options.start))
  if (options.end !== undefined) {
    const dur = Math.max(0.5, options.end - (options.start ?? 0))
    args.push('-t', String(dur))
  }
  args.push('-i', options.sourcePath)
  if (options.audioOnly) {
    args.push(
      '-vn',
      '-ac',
      '2',
      '-ar',
      '48000',
      '-c:a',
      'pcm_s16le',
      options.outputPath,
    )
  } else {
    args.push(
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-c:a',
      'aac',
      options.outputPath,
    )
  }
  await execFileAsync(options.ffmpeg, args, {
    timeout: 120_000,
    signal: options.signal,
  })
  return options.outputPath
}

export function createGenerateSoundTool(
  deps: VideoProjectToolDeps,
  generator: NonNullable<VideoProjectToolDeps['soundGenerator']>,
  importAssets: NonNullable<VideoProjectToolDeps['service']['importAssets']>,
) {
  return defineTool({
    name: 'video_generate_sound',
    category: 'editing',
    description:
      'All-in-one Volcengine Seed Audio 1.5 audio studio tool (requires Seed Audio 1.5 enabled in Settings › Media Engine). Supports 4 modes via optional `mode`: (1) `text_to_audio` (default): precise short SFX, ambient, music or expressive speech with laughs/emotions (¥1/min); (2) `reference_to_audio`: pass up to 6 `referenceVoiceIds` from Global Resource Library (use numbered prompt tags from audio-designer data/narration.zh-CN.json, 2–30s / <=15MB WAV or MP3, ¥1/min, 0 slot fee) and/or `referenceVideo` synced foley (¥6/min, high-cost approval); (3) `dubbing_video`: 30-language cross-language video dubbing (`dubbingVideo` + `targetLanguage`, ¥4/min, returns audio + optional SRT); (4) `separate_audio`: semantic stem separation up to 6 tracks (`separateAudio` + `prompt`, ¥0.35/min/stem). Note: `estimatedDurationSec` (max 360s) is for local CNY cost estimation only and does not cap output duration; control pacing with `speechRate` (-50..100) and prompt text, and set `includeSubtitles: true` to receive official sentence-level SRT & word-level JSONL subtitles. Reusable SFX, music and stems are archived pending review. Use video_resource_collect with resourceId and review. Narration and dubbing remain project-only.',
    input: z
      .object({
        mode: z
          .enum([
            'text_to_audio',
            'reference_to_audio',
            'dubbing_video',
            'separate_audio',
          ])
          .optional(),
        prompt: z.string().trim().min(1).max(2400).optional(),
        displayName: z.string().trim().min(1).max(160),
        referenceVoiceIds: z.array(digest).max(6).optional(),
        referenceVideo: clipRefSchema.optional(),
        referenceImageAssetId: z.string().trim().min(1).max(128).optional(),
        dubbingVideo: clipRefSchema
          .extend({ targetLanguage: z.string().trim().min(1).max(32) })
          .optional(),
        separateAudio: clipRefSchema
          .extend({ stemCount: z.number().int().min(1).max(6).optional() })
          .optional(),
        estimatedDurationSec: z
          .number()
          .finite()
          .positive()
          .max(360)
          .optional(),
        sampleRate: z.union([z.literal(24000), z.literal(48000)]).optional(),
        speechRate: z.number().finite().min(-50).max(100).optional(),
        loudnessRate: z.number().finite().min(-50).max(100).optional(),
        pitchRate: z.number().finite().min(-50).max(100).optional(),
        includeSubtitles: z.boolean().optional(),
        location: generationLocationSchema.optional(),
        ...generationScopeFields,
        ...libraryGenerationFields,
      })
      .strict(),
    timeoutMs: 450_000,
    isConcurrencySafe: () => false,
    execute: async (args, context) => {
      const mode: SeedAudioMode =
        args.mode ??
        (args.dubbingVideo
          ? 'dubbing_video'
          : args.separateAudio
            ? 'separate_audio'
            : args.referenceVoiceIds?.length ||
                args.referenceVideo ||
                args.referenceImageAssetId
              ? 'reference_to_audio'
              : 'text_to_audio')

      // Preserve fast path for simple text_to_audio SFX via ResourceLibrary deduplication
      // (bypass when official subtitles are requested so subtitlesSrt/subtitlesJsonl return directly)
      if (
        mode === 'text_to_audio' &&
        !args.referenceVoiceIds?.length &&
        !args.referenceVideo &&
        !args.referenceImageAssetId &&
        !args.includeSubtitles &&
        deps.resourceLibrary &&
        deps.resourceCandidates &&
        args.prompt
      ) {
        return JSON.stringify(
          await generateResource(deps, context, {
            ...args,
            prompt: args.prompt,
            kind: 'audio',
            name: args.displayName,
            audio: {
              estimatedDurationSec: args.estimatedDurationSec,
              sampleRate: args.sampleRate,
              speechRate: args.speechRate,
              loudnessRate: args.loudnessRate,
              pitchRate: args.pitchRate,
            },
          }),
        )
      }

      const agent = context.agent
      if (!agent)
        throw new ToolError('生成音频需要当前剪辑工程。', 'agent_required')
      const sessionId = agent.session.id
      const current = await deps.service.inspect(sessionId)
      const expected = requestedGenerationScope(args)
      const target = await deps.generationDraft?.(agent, expected)
      if (expected && !target)
        throw new ToolError('当前没有对应的精剪草稿。', 'edit_run_inactive')
      validateGenerationLocation(
        target?.project ?? current.project,
        args.location,
      )
      const provider = 'volcengine_seed_audio'
      const project = {
        projectPath: current.projectPath,
        projectId: current.project.projectId,
      }

      const resolveProjectAsset = (assetId: string) => {
        const asset = current.project.assets.find((a) => a.id === assetId)
        if (!asset) {
          throw new ToolError(
            `工程中未找到素材 ${assetId}。`,
            'asset_not_found',
          )
        }
        return {
          asset,
          absPath: isAbsolute(asset.path)
            ? asset.path
            : resolve(current.projectPath, asset.path),
        }
      }

      // Compute duration & CNY cost estimate for transparent cost-guardrail approval
      const clipRange =
        args.dubbingVideo ?? args.separateAudio ?? args.referenceVideo
      const clipAsset = clipRange
        ? resolveProjectAsset(clipRange.assetId).asset
        : undefined
      const estimatedDurationSec =
        args.estimatedDurationSec ??
        (clipRange?.start !== undefined && clipRange?.end !== undefined
          ? Math.max(1, clipRange.end - clipRange.start)
          : (clipAsset?.duration ?? 5))
      const costEstimate = estimateSeedAudioCost({
        mode,
        hasReferenceVideo: Boolean(args.referenceVideo),
        durationSeconds: estimatedDurationSec,
        stemCount: args.separateAudio?.stemCount,
      })

      const approvalReason = costEstimate.highCost
        ? `【Seed Audio 1.5 高价能力确认】${costEstimate.summary}。将生成「${args.displayName}」并归档至全局资源库。`
        : `将描述发送至火山方舟 Seed Audio 1.5（${costEstimate.summary}），生成「${args.displayName}」。`

      const allowed = await deps.approval.request({
        agent,
        callId: context.callId,
        toolName: 'video_generate_sound',
        risk: 'disclosure',
        signal: context.signal,
        projectMedia: { ...project, recipient: provider },
        reason: approvalReason,
      })
      if (allowed !== 'allowed-once')
        throw new ToolError('用户取消了音频生成。', 'approval_rejected')
      context.signal.throwIfAborted()
      deps.onMediaStage?.(context, 'generating')

      // Advanced Seed Audio 1.5 modes via SeedAudioService
      if (
        deps.seedAudio &&
        (mode !== 'text_to_audio' || deps.seedAudio.isReady())
      ) {
        const stageDir = await mkdtemp(join(tmpdir(), 'cutroom-seed-stage-'))
        const ffmpeg =
          (await deps.service.analysisStatus().catch(() => null))?.ffmpegPath ??
          findExecutable('ffmpeg')
        try {
          const referenceAudios: SeedAudioReferenceAudio[] = []
          if (args.referenceVoiceIds?.length) {
            if (!deps.resourceLibrary) {
              throw new ToolError(
                '角色音色库不可用。',
                'resource_library_unavailable',
              )
            }
            for (const voiceId of args.referenceVoiceIds) {
              const rec = deps.resourceLibrary.get(voiceId)
              const path = await deps.resourceLibrary.originalPath(voiceId)
              referenceAudios.push({ pathOrUri: path, label: rec.name })
            }
          }

          let referenceVideoPath: string | undefined
          if (args.referenceVideo) {
            const { absPath } = resolveProjectAsset(args.referenceVideo.assetId)
            referenceVideoPath =
              ffmpeg &&
              (args.referenceVideo.start !== undefined ||
                args.referenceVideo.end !== undefined)
                ? await prepareClipSegment({
                    ffmpeg,
                    sourcePath: absPath,
                    start: args.referenceVideo.start,
                    end: args.referenceVideo.end,
                    outputPath: join(stageDir, 'ref-video.mp4'),
                    audioOnly: false,
                    signal: context.signal,
                  })
                : absPath
          }

          let referenceImagePath: string | undefined
          if (args.referenceImageAssetId) {
            referenceImagePath = resolveProjectAsset(
              args.referenceImageAssetId,
            ).absPath
          }

          let dubbingVideoPath: string | undefined
          if (args.dubbingVideo) {
            const { absPath } = resolveProjectAsset(args.dubbingVideo.assetId)
            dubbingVideoPath =
              ffmpeg &&
              (args.dubbingVideo.start !== undefined ||
                args.dubbingVideo.end !== undefined)
                ? await prepareClipSegment({
                    ffmpeg,
                    sourcePath: absPath,
                    start: args.dubbingVideo.start,
                    end: args.dubbingVideo.end,
                    outputPath: join(stageDir, 'dub-video.mp4'),
                    audioOnly: false,
                    signal: context.signal,
                  })
                : absPath
          }

          let separateAudioPath: string | undefined
          if (args.separateAudio) {
            const { absPath } = resolveProjectAsset(args.separateAudio.assetId)
            if (!ffmpeg) {
              separateAudioPath = absPath
            } else {
              separateAudioPath = await prepareClipSegment({
                ffmpeg,
                sourcePath: absPath,
                start: args.separateAudio.start,
                end: args.separateAudio.end,
                outputPath: join(stageDir, 'separate-input.wav'),
                audioOnly: true,
                signal: context.signal,
              })
            }
          }

          const outcome = await deps.seedAudio.generate(
            {
              mode,
              prompt: args.prompt,
              referenceAudios: referenceAudios.length
                ? referenceAudios
                : undefined,
              referenceVideoPath,
              referenceImagePath,
              dubbingVideoPath,
              targetLanguage: args.dubbingVideo?.targetLanguage,
              separateAudioPath,
              estimatedDurationSec,
              estimatedStemCount: args.separateAudio?.stemCount,
              sampleRate: args.sampleRate,
              speechRate: args.speechRate,
              loudnessRate: args.loudnessRate,
              pitchRate: args.pitchRate,
              includeSubtitles: args.includeSubtitles,
            },
            context.signal,
          )
          if (!outcome.ok || !outcome.tracks.length) {
            throw new ToolError(outcome.message, 'sound_generation_failed')
          }

          deps.onMediaStage?.(context, 'registering')
          const importedAssets: Array<{
            assetId: string
            resourceId?: string
            reviewStatus?: string
            displayName: string
            duration: number
            label?: string
          }> = []
          let latestRevision = current.project.revision
          let latestDuration = timelineLayout(current.project).totalDuration

          for (const [idx, track] of outcome.tracks.entries()) {
            const trackName =
              outcome.tracks.length > 1
                ? `${args.displayName} · ${track.label || `分轨 ${idx + 1}`}`
                : args.displayName
            let resourceId: string | undefined
            const id = randomUUID()
            let reviewStatus = 'project_only'
            // Spoken narration / reference-cloned voiceovers and video-specific dubbing stay in the
            // project only; only reusable SFX / BGM / stems enter the Global Resource Library.
            const shouldArchiveInLibrary =
              mode !== 'reference_to_audio' &&
              mode !== 'dubbing_video' &&
              !args.includeSubtitles
            if (deps.resourceLibrary && shouldArchiveInLibrary) {
              const buf = await readFile(track.savedPath)
              const sha = createHash('sha256').update(buf).digest('hex')
              const subtype = mode === 'separate_audio' ? 'stem' : 'sfx'
              const resRecord = await deps.resourceLibrary.importOriginal({
                kind: 'audio',
                name: trackName,
                purpose: args.purpose ?? trackName,
                originalPath: track.savedPath,
                expectedSha256: sha,
                source: {
                  projectId: project.projectId,
                  projectName: current.project.name,
                  assetId: id,
                  usage: args.usage ?? trackName,
                  provider: outcome.provider,
                  model: outcome.model,
                  subtype,
                  mode,
                  duration: track.duration,
                  generatedAt: new Date().toISOString(),
                  ...(args.prompt ? { prompt: args.prompt } : {}),
                  ...(outcome.requestId
                    ? { receiptId: outcome.requestId }
                    : {}),
                },
              })
              resourceId = resRecord.id
              reviewStatus = resourceReviewStatus(resRecord.review)
            }
            const sound = {
              id,
              ...project,
              displayName: trackName,
              duration: track.duration,
              origin: {
                kind: 'generated' as const,
                provider: outcome.provider,
                operation: `seedAudio:${mode}`,
                model: outcome.model,
                taskId: outcome.generationId,
                receiptId: outcome.requestId,
              },
            }
            const write = (revision?: number) =>
              importAssets({
                sessionId,
                source: 'agent-edit',
                signal: context.signal,
                expectedRevision: revision ?? latestRevision,
                sourcePaths: [track.savedPath],
                generatedSound: sound,
              })
            const saved = await (deps.commitGeneratedAsset?.(
              sessionId,
              target ?? undefined,
              write,
            ) ?? write())
            latestRevision = saved.project.revision
            latestDuration = timelineLayout(saved.project).totalDuration
            const asset = saved.project.assets.find((item) => item.id === id)
            importedAssets.push({
              assetId: id,
              resourceId,
              reviewStatus,
              displayName: asset?.displayName ?? trackName,
              duration: asset?.duration ?? track.duration,
              label: track.label,
            })
            await rm(track.savedPath, { force: true }).catch(() => {})
          }

          deps.emit({
            event: 'video_project_changed',
            session_id: sessionId,
            revision: latestRevision,
            totalDuration: latestDuration,
          })

          const primary = importedAssets[0]!
          return JSON.stringify({
            assetId: primary.assetId,
            assetIds: importedAssets.map((a) => a.assetId),
            tracks: importedAssets,
            projectId: project.projectId,
            revision: latestRevision,
            displayName: primary.displayName,
            duration: primary.duration,
            provider: outcome.provider,
            model: outcome.model,
            mode,
            costEstimate: outcome.costEstimate,
            ...(outcome.subtitlesSrt
              ? { subtitlesSrt: outcome.subtitlesSrt }
              : {}),
            ...(outcome.subtitlesJsonl
              ? { subtitlesJsonl: outcome.subtitlesJsonl }
              : {}),
            ...(args.location && { location: args.location }),
            ...(target && {
              runId: target.runId,
              generation: target.generation,
            }),
          })
        } finally {
          await rm(stageDir, { recursive: true, force: true }).catch(() => {})
        }
      }

      // Legacy text_to_audio fallback path (preserves existing unit tests when seedAudio is not injected)
      const file = await generator.testSynthesize(
        { provider, text: args.prompt ?? args.displayName },
        context.signal,
      )
      if (!file.ok || !file.savedPath)
        throw new ToolError(file.message, 'sound_generation_failed')
      const path = file.savedPath
      try {
        if (!file.duration)
          throw new ToolError('音效缺少 WAV 时长。', 'invalid_generated_audio')
        const id = randomUUID()
        const sound = {
          id,
          ...project,
          displayName: args.displayName,
          duration: file.duration,
          origin: {
            kind: 'generated' as const,
            provider,
            operation: 'generateSound',
            model: file.model,
            taskId: file.generationId,
            receiptId: file.requestId,
          },
        }
        context.signal.throwIfAborted()
        deps.onMediaStage?.(context, 'registering')
        const write = (revision?: number) =>
          importAssets({
            sessionId,
            source: 'agent-edit',
            signal: context.signal,
            expectedRevision: revision ?? current.project.revision,
            sourcePaths: [path],
            generatedSound: sound,
          })
        const saved = await (deps.commitGeneratedAsset?.(
          sessionId,
          target ?? undefined,
          write,
        ) ?? write())
        const asset = saved.project.assets.find((item) => item.id === id)!
        deps.emit({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: saved.project.revision,
          totalDuration: timelineLayout(saved.project).totalDuration,
        })
        return JSON.stringify({
          assetId: id,
          projectId: project.projectId,
          revision: saved.project.revision,
          displayName: asset.displayName,
          duration: asset.duration,
          origin: asset.origin,
          ...(args.location && { location: args.location }),
          ...(target && { runId: target.runId, generation: target.generation }),
        })
      } finally {
        await rm(path, { force: true }).catch(() => {})
      }
    },
  })
}
