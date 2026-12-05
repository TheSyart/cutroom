import { synthesizeMacSpeech } from '../analysis/macos-speech'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { MIN_CLIP_SECONDS } from '../timeline'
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
    provider: TtsProvider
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
    instruct?: string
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
      provider: TtsProvider | 'macos-say'
      model: string
      voice: string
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
        instruct: input.instruct,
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
        const rawDuration =
          Number.isFinite(generated.duration) && generated.duration > 0
            ? Math.round(generated.duration * 1000) / 1000
            : Math.max(
                1,
                Math.round(input.text.trim().length * 0.25 * 100) / 100,
              )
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
            `配音-${generated.voice}-${shortTitle || '语音'}.wav`,
          duration,
          width: null,
          height: null,
        }
        const next = structuredClone(current)
        next.assets.push(asset)
        let clipId: string | null = null
        let subtitleId: string | null = null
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
                subtitleId = randomUUID()
                next.subtitles.push({
                  id: subtitleId,
                  start: subStart,
                  end: subEnd,
                  text: input.text.trim().slice(0, 200),
                })
                next.subtitles.sort((a, b) => a.start - b.start)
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
          provider: generated.provider,
          model: generated.model,
          voice: generated.voice,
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
}
