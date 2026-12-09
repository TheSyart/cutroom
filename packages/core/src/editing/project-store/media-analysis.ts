import { synthesizeMacSpeech } from '../analysis/macos-speech'
import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import {
  buildSubtitlesFromSpeechTiming,
  type SpeechTimingSource,
  type TimedSpeechCue,
} from '../analysis/captions'
import type {
  AliyunHotFix,
  PitchUnit,
  SpeechRateUnit,
  TtsAudioFormatReceipt,
  TtsEffectiveParams,
  TtsIgnoredParam,
  TtsTimestampStatus,
  WordTimestamp,
} from '../../media-gen/voice-suite-service'
import { resolveCanvasSize } from '../canvas-size'
import { motionInspectionCaptions } from '../motion-authoring'
import type { NarrationBinding } from '../narration-binding-schema'
import { setNarrationBinding } from '../narration-bindings'
import { MIN_CLIP_SECONDS, timelineLayout } from '../timeline'
import type {
  AnalysisConfig,
  LocalHfMirror,
  LocalSpeechModelTier,
  ResolvedAnalysisConfig,
  TtsProvider,
} from '../analysis/config'
import type { LocalSpeechHardwareAdvice } from '../analysis/hardware-advisor'
import type { LocalSpeechRuntimeStatus } from '../analysis/local-speech-runtime'
import type {
  AnalysisStatus,
  TranscriptCache,
  TranscriptResult,
  VideoAnalysisService,
} from '../analysis/service'
import { type VideoAsset, type VideoProjectResult } from '../types'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

export class ProjectAnalysis {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'history' | 'options' | 'repository'
    >,
  ) {}
  async analysisStatus(): Promise<AnalysisStatus> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.services.options.analysis.status()
  }

  async getAnalysisConfig(): Promise<ResolvedAnalysisConfig> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.services.options.analysis.readConfig()
  }

  async setAnalysisConfig(
    input: AnalysisConfig,
  ): Promise<ResolvedAnalysisConfig> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.services.options.analysis.saveConfig(input)
  }

  async speechHardwareAdvice(
    force = false,
  ): Promise<LocalSpeechHardwareAdvice> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.services.options.analysis.hardwareAdvice(force)
  }

  async installLocalSpeech(input?: {
    tier?: LocalSpeechModelTier
    mirror?: LocalHfMirror
    components?: ('runtime' | 'asr' | 'tts')[]
  }): Promise<LocalSpeechRuntimeStatus> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    return this.services.options.analysis.installLocalSpeech({
      ...(input ?? {}),
      onProgress: (progress) =>
        this.services.options.onSpeechSetupProgress?.(progress),
    })
  }

  cancelLocalSpeechInstall(): { cancelled: boolean } {
    if (!this.services.options.analysis) return { cancelled: false }
    return {
      cancelled: this.services.options.analysis.cancelLocalSpeechInstall(),
    }
  }

  async previewTts(input: {
    text: string
    voice?: string
    language?: 'auto' | 'zh' | 'en'
    instruct?: string
  }): Promise<{
    url: string
    duration: number
    provider: string
    model: string
    voice: string
  }> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    if (!this.services.options.grantPreview)
      error('音频试听预览服务不可用。', 'preview_unavailable')
    const baseDir = join(
      this.services.options.stateRoot ?? join(homedir(), '.cutroom'),
      'media',
      'tts-preview',
    )
    await mkdir(baseDir, { recursive: true })
    // Keep preview directory tidy by removing old samples.
    try {
      const existing = await readdir(baseDir)
      if (existing.length > 12) {
        const ordered = existing.sort()
        for (const stale of ordered.slice(0, existing.length - 10)) {
          await unlink(join(baseDir, stale)).catch(() => undefined)
        }
      }
    } catch {
      // Ignore cleanup errors.
    }
    const outputPath = join(
      baseDir,
      `${Date.now()}-${randomUUID().slice(0, 8)}.wav`,
    )
    const generated = await this.services.options.analysis.synthesizeSpeech({
      text: input.text,
      outputPath,
      voice: input.voice,
      language: input.language,
      instruct: input.instruct,
    })
    const url = this.services.options.grantPreview({
      sessionId: 'tts-preview',
      file: generated.path,
      source: generated.path,
    })
    return {
      url,
      duration: generated.duration,
      provider: generated.provider,
      model: generated.model,
      voice: generated.voice,
    }
  }

  async generateVoiceover(input: {
    sessionId: string
    expectedRevision?: number
    engine?: 'macos-say'
    register?: <T extends VideoProjectResult>(
      write: (expectedRevision?: number) => Promise<T>,
    ) => Promise<T>
    expected?: {
      projectId: string
      projectPath: string
      provider: TtsProvider | 'macos-say'
    }
    text: string
    voice?: string
    language?: 'auto' | 'zh' | 'en'
    languageHints?: string[]
    instruct?: string
    speechRate?: number
    speechRateUnit?: SpeechRateUnit
    pitch?: number
    pitchUnit?: PitchUnit
    loudness?: number
    sampleRate?: number
    enableTimestamps?: boolean
    seed?: number
    enableSsml?: boolean
    hotFix?: AliyunHotFix
    emotion?: string
    emotionScale?: number
    silenceDurationMs?: number
    disableMarkdownFilter?: boolean
    enableLatexTn?: boolean
    insertAtTime?: number
    trackId?: string
    addSubtitle?: boolean
    displayName?: string
    signal?: AbortSignal
  }): Promise<
    VideoProjectResult & {
      asset: VideoAsset
      clipId: string | null
      subtitleId: string | null
      subtitleIds?: string[]
      subtitleTimingSource?: SpeechTimingSource
      subtitleCues?: Array<TimedSpeechCue & { id: string }>
      narrationBinding?: NarrationBinding
      durationSource: 'probed' | 'estimated'
      provider: string
      model: string
      voice: string
      effectiveVoice?: string | null
      wordTimestamps?: WordTimestamp[]
      subtitlesSrt?: string
      timestampStatus?: TtsTimestampStatus
      effectiveParams?: TtsEffectiveParams
      ignoredParams?: TtsIgnoredParam[]
      audioFormat?: TtsAudioFormatReceipt
      warnings?: string[]
    }
  > {
    if (!this.services.options.analysis && !input.engine)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    if (
      input.expected &&
      (input.expected.provider === 'macos-say') !==
        (input.engine === 'macos-say')
    )
      error('配音引擎已切换，请重新确认生成。', 'tts_recipient_changed')
    const root = await this.services.files.rootForSession(input.sessionId)
    // Pre-validate binding and track capacity before slow TTS synthesis so we
    // never hold the project lock during synthesis or waste synthesis calls.
    const origin = await this.services.repository.serialized(root, async () => {
      input.signal?.throwIfAborted()
      const current = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      const placesClip =
        input.insertAtTime !== undefined || Boolean(input.trackId)
      if (
        input.expectedRevision !== undefined &&
        (!input.expected || placesClip)
      )
        this.services.repository.assertRevision(current, input.expectedRevision)
      if (
        input.expected &&
        (input.expected.projectPath !== root ||
          input.expected.projectId !== current.projectId)
      )
        error('工程已修改，请重新确认配音生成。', 'revision_conflict')
      if (input.insertAtTime !== undefined || input.trackId) {
        const existingAudio = input.trackId
          ? current.tracks.find(
              (item) => item.id === input.trackId && item.kind === 'audio',
            )
          : current.tracks.find((item) => item.kind === 'audio')
        if (!existingAudio && current.tracks.length >= 8)
          error(
            '轨道数量已达上限（8 条），请删除空轨道后再插入配音。',
            'track_limit_reached',
          )
      }
      await this.services.files.ensureDirectory(root, 'assets')
      return { revision: current.revision, projectId: current.projectId }
    })

    const assetId = randomUUID()
    const relPath = `assets/${assetId}.wav`
    const absPath = this.services.files.assetPath(root, relPath)
    let generated: Awaited<
      ReturnType<
        VideoAnalysisService['synthesizeSpeech'] | typeof synthesizeMacSpeech
      >
    >
    try {
      const synthesis = {
        text: input.text,
        outputPath: absPath,
        voice: input.voice,
        language: input.language,
        languageHints: input.languageHints,
        instruct: input.instruct,
        speechRate: input.speechRate,
        speechRateUnit: input.speechRateUnit,
        pitch: input.pitch,
        pitchUnit: input.pitchUnit,
        loudness: input.loudness,
        sampleRate: input.sampleRate,
        enableTimestamps: input.enableTimestamps,
        seed: input.seed,
        enableSsml: input.enableSsml,
        hotFix: input.hotFix,
        emotion: input.emotion,
        emotionScale: input.emotionScale,
        silenceDurationMs: input.silenceDurationMs,
        disableMarkdownFilter: input.disableMarkdownFilter,
        enableLatexTn: input.enableLatexTn,
        signal: input.signal,
      }
      const provider = input.expected?.provider
      generated =
        input.engine === 'macos-say'
          ? await synthesizeMacSpeech(synthesis)
          : await this.services.options.analysis!.synthesizeSpeech({
              ...synthesis,
              expectedProvider: provider === 'macos-say' ? undefined : provider,
            })
    } catch (cause) {
      await unlink(absPath).catch(() => undefined)
      throw cause
    }

    const register = (commitRevision?: number) =>
      this.services.repository.serialized(root, async () => {
        input.signal?.throwIfAborted()
        const current = await this.services.repository.readBoundProject(
          root,
          input.sessionId,
        )
        if (origin.projectId !== current.projectId)
          error('配音生成期间工程已切换。', 'revision_conflict')
        if (commitRevision !== undefined)
          this.services.repository.assertRevision(current, commitRevision)
        if (input.insertAtTime !== undefined || input.trackId)
          this.services.repository.assertRevision(current, origin.revision)
        const hasProbedDuration =
          Number.isFinite(generated.duration) && generated.duration > 0
        const rawDuration = hasProbedDuration
          ? Math.round(generated.duration * 1000) / 1000
          : Math.max(
              1,
              Math.round(input.text.trim().length * 0.25 * 100) / 100,
            )
        const durationSource: 'probed' | 'estimated' = hasProbedDuration
          ? 'probed'
          : 'estimated'
        const duration = Math.max(MIN_CLIP_SECONDS, rawDuration)
        const shortTitle = input.text.trim().replace(/\s+/g, ' ').slice(0, 18)
        const asset: VideoAsset = {
          id: assetId,
          kind: 'audio',
          path: relPath,
          origin: {
            kind: 'generated',
            provider: generated.provider,
            operation: 'synthesizeSpeech',
            model: generated.model,
            sha256: createHash('sha256')
              .update(await readFile(absPath))
              .digest('hex'),
          },
          displayName:
            input.displayName?.trim() ||
            `配音-${generated.voice || generated.provider}-${shortTitle || '语音'}.wav`,
          duration,
          width: null,
          height: null,
        }
        const next = structuredClone(current)
        next.assets.push(asset)
        let clipId: string | null = null
        let subtitleId: string | null = null
        const subtitleIds: string[] = []
        let subtitleTimingSource: SpeechTimingSource | undefined
        const subtitleCues: Array<TimedSpeechCue & { id: string }> = []
        let narrationBinding: NarrationBinding | undefined
        const generatedWords =
          'wordTimestamps' in generated ? generated.wordTimestamps : undefined
        const generatedSrt =
          'subtitlesSrt' in generated ? generated.subtitlesSrt : undefined
        if (input.insertAtTime !== undefined || input.trackId) {
          let track = input.trackId
            ? next.tracks.find(
                (item) => item.id === input.trackId && item.kind === 'audio',
              )
            : next.tracks.find((item) => item.kind === 'audio')
          if (!track && next.tracks.length < 8) {
            const maxIndex = next.tracks.reduce(
              (max, item) => Math.max(max, item.index),
              0,
            )
            track = {
              id: `audio-${randomUUID().slice(0, 8)}`,
              kind: 'audio',
              name: '配音',
              index: maxIndex + 1,
            }
            next.tracks.push(track)
          }
          if (track) {
            let start = Math.max(0, input.insertAtTime ?? 0)
            // Avoid overlapping an existing clip on the same audio track.
            const trackClips = next.clips
              .filter((clip) => clip.trackId === track!.id)
              .sort((a, b) => a.timelineStart - b.timelineStart)
            for (const existing of trackClips) {
              const existingEnd =
                existing.timelineStart +
                (existing.sourceOut - existing.sourceIn) / existing.speed
              if (
                start < existingEnd - 1e-4 &&
                start + duration > existing.timelineStart + 1e-4
              ) {
                start = existingEnd
              }
            }
            start = Math.round(start * 1000) / 1000
            clipId = randomUUID()
            next.clips.push({
              id: clipId,
              assetId: asset.id,
              trackId: track.id,
              timelineStart: start,
              sourceIn: 0,
              sourceOut: duration,
              speed: 1,
              volume: 1,
              muted: false,
              transform: { scale: 1, x: 0, y: 0 },
            })
            if (input.addSubtitle) {
              // Find a non-overlapping span inside [start, start + duration]; if
              // existing subtitles fully occupy it, skip the subtitle cleanly
              // instead of failing and unlinking the synthesized WAV asset.
              let subStart = start
              let subEnd = Math.round((start + duration) * 1000) / 1000
              const sortedCues = [...next.subtitles].sort(
                (a, b) => a.start - b.start,
              )
              for (const cue of sortedCues) {
                if (cue.end <= subStart + 1e-6) continue
                if (cue.start >= subEnd - 1e-6) break
                if (cue.start > subStart + 0.05) {
                  subEnd = Math.round(cue.start * 1000) / 1000
                  break
                }
                subStart = Math.round(cue.end * 1000) / 1000
              }
              if (subEnd - subStart >= 0.05) {
                const built = buildSubtitlesFromSpeechTiming({
                  text: input.text.trim(),
                  start,
                  duration,
                  wordTimestamps: generatedWords,
                  subtitlesSrt: generatedSrt,
                })
                subtitleTimingSource = built.timingSource
                for (const cue of built.cues) {
                  const clampedStart = Math.max(subStart, cue.start)
                  const clampedEnd = Math.min(subEnd, cue.end)
                  if (clampedEnd - clampedStart < 0.05) continue
                  const id = randomUUID()
                  subtitleIds.push(id)
                  const finalStart = Math.round(clampedStart * 1000) / 1000
                  const finalEnd = Math.round(clampedEnd * 1000) / 1000
                  next.subtitles.push({
                    id,
                    start: finalStart,
                    end: finalEnd,
                    text: cue.text,
                  })
                  subtitleCues.push({
                    id,
                    start: finalStart,
                    end: finalEnd,
                    text: cue.text,
                    ...(cue.words ? { words: cue.words } : {}),
                  })
                }
                subtitleId = subtitleIds[0] ?? null
                next.subtitles.sort((a, b) => a.start - b.start)
                if (clipId && subtitleId) {
                  const effectiveVoice =
                    'effectiveVoice' in generated &&
                    typeof generated.effectiveVoice === 'string' &&
                    generated.effectiveVoice.trim()
                      ? generated.effectiveVoice.trim()
                      : generated.voice?.trim() || undefined
                  const effectiveRate =
                    'effectiveParams' in generated &&
                    generated.effectiveParams?.speechRateMultiplier
                      ? generated.effectiveParams.speechRateMultiplier
                      : undefined
                  const binding: NarrationBinding = {
                    segmentId: `nar-${clipId.slice(0, 8)}`,
                    scriptText: input.text.trim().slice(0, 2500),
                    assetId: asset.id,
                    clipId,
                    subtitleId,
                    ...(subtitleIds.length > 1 ? { subtitleIds } : {}),
                    voiceParams: {
                      provider: generated.provider,
                      ...(effectiveVoice ? { voice: effectiveVoice } : {}),
                      ...(effectiveRate ? { rate: effectiveRate } : {}),
                    },
                  }
                  setNarrationBinding(next, binding)
                  narrationBinding = binding
                }
              }
            }
          }
        }
        const saved = await this.services.repository.saveNext(
          root,
          current,
          next,
          {
            source: input.expected ? 'agent-edit' : 'user-ui',
            summary: '生成配音',
            ...(!clipId && { generatedAssetId: assetId }),
          },
          input.signal,
        )
        const history = this.services.history.history(root, current)
        this.services.history.pushUndo(history, current, saved.revision)
        return {
          ...this.services.history.result(
            root,
            input.sessionId,
            saved,
            clipId ?? undefined,
            subtitleId ?? undefined,
          ),
          asset,
          clipId,
          subtitleId,
          ...(subtitleIds.length ? { subtitleIds } : {}),
          ...(subtitleTimingSource ? { subtitleTimingSource } : {}),
          ...(subtitleCues.length ? { subtitleCues } : {}),
          ...(narrationBinding ? { narrationBinding } : {}),
          durationSource,
          provider: generated.provider,
          model: generated.model,
          voice: generated.voice,
          ...('effectiveVoice' in generated &&
          generated.effectiveVoice !== undefined
            ? { effectiveVoice: generated.effectiveVoice }
            : {}),
          ...(generatedWords?.length ? { wordTimestamps: generatedWords } : {}),
          ...(generatedSrt ? { subtitlesSrt: generatedSrt } : {}),
          ...('timestampStatus' in generated && generated.timestampStatus
            ? { timestampStatus: generated.timestampStatus }
            : {}),
          ...('effectiveParams' in generated && generated.effectiveParams
            ? { effectiveParams: generated.effectiveParams }
            : {}),
          ...('ignoredParams' in generated && generated.ignoredParams?.length
            ? { ignoredParams: generated.ignoredParams }
            : {}),
          ...('audioFormat' in generated && generated.audioFormat
            ? { audioFormat: generated.audioFormat }
            : {}),
          ...('warnings' in generated && generated.warnings?.length
            ? { warnings: generated.warnings }
            : {}),
        }
      })
    return (input.register ? input.register(register) : register()).catch(
      async (cause) => {
        await unlink(absPath).catch(() => undefined)
        throw cause
      },
    )
  }

  async transcribe(input: {
    sessionId: string
    assetId: string
    language?: 'auto' | 'zh' | 'en'
    force?: boolean
    signal?: AbortSignal
  }): Promise<{ asset: VideoAsset; transcript: TranscriptResult }> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    const root = await this.services.files.rootForSession(input.sessionId)
    const project = await this.services.repository.readBoundProject(
      root,
      input.sessionId,
    )
    const asset = project.assets.find((item) => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const transcript = await this.services.options.analysis.transcribe(
      root,
      asset,
      { language: input.language, force: input.force, signal: input.signal },
      (progress) =>
        this.services.options.onAnalysisProgress?.({
          sessionId: input.sessionId,
          assetId: asset.id,
          stage: progress.stage,
          progress: progress.progress,
        }),
    )
    return { asset, transcript }
  }

  async waveform(input: {
    sessionId: string
    assetId: string
  }): Promise<number[]> {
    const analysis = this.services.options.analysis
    if (!analysis) return []
    const root = await this.services.files.rootForSession(input.sessionId)
    const project = await this.services.repository.readBoundProject(
      root,
      input.sessionId,
    )
    const asset = project.assets.find((item) => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const { ffmpegPath } = await analysis.status()
    return analysis.waveform(root, asset, ffmpegPath, undefined, 'timeline')
  }

  async transcript(input: {
    sessionId: string
    assetId: string
  }): Promise<{ asset: VideoAsset; transcript: TranscriptCache } | null> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    const root = await this.services.files.rootForSession(input.sessionId)
    const project = await this.services.repository.readBoundProject(
      root,
      input.sessionId,
    )
    const asset = project.assets.find((item) => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const status = await this.services.options.analysis.status()
    const transcript = await this.services.options.analysis.readTranscript(
      root,
      asset,
      status,
    )
    if (!transcript) return null
    const peaks = await this.services.options.analysis.waveform(
      root,
      asset,
      status.ffmpegPath,
    )
    return { asset, transcript: { ...transcript, peaks } }
  }

  async transcripts(
    snapshot: VideoProjectResult,
    assetIds: readonly string[],
  ): Promise<Map<string, TranscriptCache>> {
    const result = new Map<string, TranscriptCache>()
    const analysis = this.services.options.analysis
    if (!analysis || assetIds.length === 0) return result
    const status = await analysis.status()
    const ids = new Set(assetIds)
    const missing = new Set(snapshot.missingAssetIds)
    const assets = snapshot.project.assets.filter(
      (asset) =>
        asset.kind !== 'image' && ids.has(asset.id) && !missing.has(asset.id),
    )
    for (let i = 0; i < assets.length; i += 8) {
      await Promise.all(
        assets.slice(i, i + 8).map(async (asset) => {
          const transcript = await analysis.readTranscript(
            snapshot.projectPath,
            asset,
            status,
          )
          if (transcript) result.set(asset.id, transcript)
        }),
      )
    }
    return result
  }

  async inspectFrames(input: {
    sessionId: string
    assetId: string
    times: number[]
    signal?: AbortSignal
    expected?: { projectId: string; revision: number; projectPath?: string }
  }): Promise<{
    asset: VideoAsset
    frames: Awaited<ReturnType<VideoAnalysisService['frames']>>
  }> {
    if (!this.services.options.analysis)
      error('媒体分析服务不可用。', 'analysis_unavailable')
    const root = await this.services.files.rootForSession(input.sessionId)
    const project = await this.services.repository.readBoundProject(
      root,
      input.sessionId,
    )
    if (input.expected) {
      if (
        project.projectId !== input.expected.projectId ||
        (input.expected.projectPath !== undefined &&
          input.expected.projectPath !== root)
      )
        error('工程已修改，请重新确认要发送的关键帧。', 'revision_conflict')
      this.services.repository.assertRevision(project, input.expected.revision)
    }
    const asset = project.assets.find((item) => item.id === input.assetId)
    if (!asset) error('找不到这个素材。', 'asset_not_found')
    const frames = await this.services.options.analysis.frames(
      root,
      asset,
      input.times,
      input.signal,
    )
    return { asset, frames }
  }

  async inspectTimelineFrames(input: {
    sessionId: string
    times: number[]
    signal?: AbortSignal
    expected?: { projectId: string; revision: number; projectPath?: string }
  }): Promise<{
    frames: Array<{
      time: number
      bytes: Buffer
      mime: 'image/png' | 'image/jpeg'
      source: 'motion_composited' | 'clip_source'
      sceneId?: string
      captionText?: string
    }>
    skippedTimes: number[]
  }> {
    const root = await this.services.files.rootForSession(input.sessionId)
    const project = await this.services.repository.readBoundProject(
      root,
      input.sessionId,
    )
    if (input.expected) {
      if (
        project.projectId !== input.expected.projectId ||
        (input.expected.projectPath !== undefined &&
          input.expected.projectPath !== root)
      )
        error('工程已修改，请重新确认要发送的关键帧。', 'revision_conflict')
      this.services.repository.assertRevision(project, input.expected.revision)
    }
    const fps = 30
    const canvas = resolveCanvasSize(project.canvas)
    const layout = timelineLayout(project)
    const totalFrames = Math.max(1, Math.round(layout.totalDuration * fps))
    const scenes = (project.motionScenes ?? [])
      .slice()
      .sort((a, b) => a.startFrame - b.startFrame)
    const frames: Array<{
      time: number
      bytes: Buffer
      mime: 'image/png' | 'image/jpeg'
      source: 'motion_composited' | 'clip_source'
      sceneId?: string
      captionText?: string
    }> = []
    const skippedTimes: number[] = []
    const uniqueTimes = [...new Set(input.times)].sort((a, b) => a - b)

    for (const time of uniqueTimes) {
      input.signal?.throwIfAborted()
      const timelineFrame = Math.max(0, Math.round(time * fps))
      const caption = project.subtitles.find(
        (cue) => time >= cue.start - 1e-3 && time <= cue.end + 1e-3,
      )
      const activeScene = scenes.find((scene) => {
        const end = scene.startFrame + scene.durationFrames
        return timelineFrame >= scene.startFrame && timelineFrame < end
      })
      const activeVisualClip = project.clips
        .filter((clip) => {
          const asset = project.assets.find((a) => a.id === clip.assetId)
          if (!asset || asset.kind === 'audio') return false
          const end =
            clip.timelineStart + (clip.sourceOut - clip.sourceIn) / clip.speed
          return time >= clip.timelineStart - 1e-3 && time <= end + 1e-3
        })
        .sort((a, b) => {
          const ta = project.tracks.find((t) => t.id === a.trackId)?.index ?? 0
          const tb = project.tracks.find((t) => t.id === b.trackId)?.index ?? 0
          return tb - ta
        })[0]

      if (activeScene && this.services.options.inspectMotionScene) {
        const relFrame = Math.min(
          Math.max(0, activeScene.durationFrames - 1),
          Math.max(0, timelineFrame - activeScene.startFrame),
        )
        const { captionAt } = motionInspectionCaptions(
          project,
          activeScene,
          [],
        )
        const inspected = await this.services.options.inspectMotionScene(
          activeScene,
          {
            canvas,
            frames: [relFrame],
            probes: [],
            captions: [captionAt(timelineFrame)],
            signal: input.signal,
          },
        )
        if (inspected.contactSheetJpeg?.length) {
          let bytes: Buffer = Buffer.from(inspected.contactSheetJpeg)
          let mime: 'image/png' | 'image/jpeg' = 'image/jpeg'
          if (
            activeScene.mode === 'overlay' &&
            activeVisualClip &&
            this.services.options.analysis
          ) {
            const clipAsset = project.assets.find(
              (a) => a.id === activeVisualClip.assetId,
            )
            const status = await this.services.options.analysis
              .status()
              .catch(() => null)
            if (clipAsset && status?.ffmpegPath) {
              const sourceTime =
                clipAsset.kind === 'image'
                  ? 0
                  : Math.max(
                      activeVisualClip.sourceIn,
                      Math.min(
                        activeVisualClip.sourceOut,
                        activeVisualClip.sourceIn +
                          (time - activeVisualClip.timelineStart) *
                            activeVisualClip.speed,
                      ),
                    )
              const baseFrames = await this.services.options.analysis
                .frames(root, clipAsset, [sourceTime], input.signal)
                .catch(() => [])
              if (baseFrames[0]) {
                const execFileAsync = promisify(execFile)
                const basePath = join(
                  tmpdir(),
                  `cutroom-base-${randomUUID()}.jpg`,
                )
                const ovPath = join(tmpdir(), `cutroom-ov-${randomUUID()}.png`)
                const outPath = join(
                  tmpdir(),
                  `cutroom-comp-${randomUUID()}.png`,
                )
                try {
                  await writeFile(basePath, baseFrames[0].bytes)
                  await writeFile(ovPath, bytes)
                  await execFileAsync(
                    status.ffmpegPath,
                    [
                      '-y',
                      '-v',
                      'error',
                      '-i',
                      basePath,
                      '-i',
                      ovPath,
                      '-filter_complex',
                      `[0:v]scale=${canvas.width}:${canvas.height}:force_original_aspect_ratio=decrease,pad=${canvas.width}:${canvas.height}:(ow-iw)/2:(oh-ih)/2[bg];[1:v]scale=${canvas.width}:${canvas.height}[fg];[bg][fg]overlay=0:0:shortest=1`,
                      '-frames:v',
                      '1',
                      outPath,
                    ],
                    { timeout: 20_000, signal: input.signal },
                  )
                  bytes = await readFile(outPath)
                  mime = 'image/png'
                } catch {
                  // Keep rendered motion frame when overlay composite fails
                } finally {
                  await Promise.all([
                    unlink(basePath).catch(() => undefined),
                    unlink(ovPath).catch(() => undefined),
                    unlink(outPath).catch(() => undefined),
                  ])
                }
              }
            }
          }
          frames.push({
            time,
            bytes,
            mime,
            source: 'motion_composited',
            sceneId: activeScene.id,
            ...(caption ? { captionText: caption.text } : {}),
          })
          continue
        }
      }

      if (activeVisualClip && this.services.options.analysis) {
        const clipAsset = project.assets.find(
          (a) => a.id === activeVisualClip.assetId,
        )
        if (clipAsset) {
          const sourceTime =
            clipAsset.kind === 'image'
              ? 0
              : Math.max(
                  activeVisualClip.sourceIn,
                  Math.min(
                    activeVisualClip.sourceOut,
                    activeVisualClip.sourceIn +
                      (time - activeVisualClip.timelineStart) *
                        activeVisualClip.speed,
                  ),
                )
          const extracted = await this.services.options.analysis.frames(
            root,
            clipAsset,
            [sourceTime],
            input.signal,
          )
          if (extracted[0]) {
            frames.push({
              time,
              bytes: extracted[0].bytes,
              mime: 'image/jpeg',
              source: 'clip_source',
              ...(activeScene ? { sceneId: activeScene.id } : {}),
              ...(caption ? { captionText: caption.text } : {}),
            })
            continue
          }
        }
      }

      skippedTimes.push(time)
    }

    return { frames, skippedTimes }
  }
}
