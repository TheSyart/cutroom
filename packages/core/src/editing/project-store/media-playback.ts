import { createHash } from 'node:crypto'
import { lstat, realpath } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { readJson, writeJsonAtomic } from '../../store/atomic-json'
import { findExecutable } from '../analysis/paths'
import { readProjectOutputFps } from '../project-manifest'
import { EditingMediaCache } from '../media-cache'
import { isManagedVideoPath, isLibraryAssetPath } from '../linked-media'
import type { PreviewMediaCache, PreviewMediaKind } from '../preview-media'
import {
  previewQualitySchema,
  type PlaybackHeight,
  type PreviewQuality,
} from '../preview-quality'
import { type VideoAsset, type VideoProjectResult } from '../types'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

export class ProjectPlayback {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'motion' | 'options' | 'repository' | 'settings' | 'workspace'
    >,
  ) {
    this.mediaCache =
      services.options.analysis?.mediaCache ??
      new EditingMediaCache(services.options.stateRoot ?? 'cutroom')
  }
  readonly mediaCache: EditingMediaCache

  private readonly boundaryJobs = new Map<string, Promise<unknown>>()

  private previewCache?: Promise<PreviewMediaCache>

  private inMemoryQuality: PreviewQuality = 'auto'

  previews(): Promise<PreviewMediaCache> {
    this.previewCache ??= import('../preview-media').then(
      ({ PreviewMediaCache }) => new PreviewMediaCache(this.mediaCache),
    )
    return this.previewCache
  }

  async resolveFfmpegPath(): Promise<string | null> {
    if (this.services.options.analysis) {
      return (
        (await this.services.options.analysis.status().catch(() => null))
          ?.ffmpegPath ?? null
      )
    }
    return findExecutable('ffmpeg')
  }

  async previewQuality(input: {
    sessionId: string
    quality?: PreviewQuality
  }): Promise<PreviewQuality> {
    // Validate the bound editing session even though this is a device preference.
    await this.services.workspace.inspect(input.sessionId)
    const root = this.services.options.stateRoot
    const file = root && join(root, 'editor-preview-quality.json')
    if (input.quality !== undefined) {
      const quality = previewQualitySchema.parse(input.quality)
      if (file) await writeJsonAtomic(file, quality, { mode: 0o600 })
      else this.inMemoryQuality = quality
    }
    return file
      ? readJson<PreviewQuality>(file, 'auto', {
          validate: (value) => previewQualitySchema.parse(value),
        })
      : this.inMemoryQuality
  }

  async previewMedia(input: {
    sessionId: string
    assetId: string
    kind: PreviewMediaKind | 'source'
    height?: PlaybackHeight
    posterTime?: number
    posterEnd?: number
    force?: boolean
  }) {
    const snapshot = await this.services.workspace.inspect(input.sessionId)
    const asset = await this.previewAsset(snapshot, input.assetId)
    if (input.kind === 'source') return { path: asset.path, proxy: false }
    const ffmpeg = this.services.options.analysis
      ? (await this.services.options.analysis.status()).ffmpegPath
      : findExecutable('ffmpeg')
    const result = await (
      await this.previews()
    ).prepare(
      snapshot.projectPath,
      asset,
      ffmpeg,
      input.kind,
      input.force ?? false,
      input.posterTime,
      input.posterEnd,
      'foreground',
      input.height,
    )
    if (!result.proxy && !asset.linkedSource)
      return { path: result.path, proxy: false }
    const source = await this.services.files.resolveAssetFile(
      snapshot.projectPath,
      asset,
    )
    if (!source) error('视频原片不可用。', 'asset_missing')
    const media = result.proxy
      ? { file: result.path, signature: result.signature }
      : {
          file: source,
          signature: await (
            await import('../preview-media')
          ).previewSourceIdentity(source),
        }
    const handle = this.mediaCache.handle({
      sessionId: input.sessionId,
      projectId: snapshot.project.projectId,
      assetId: asset.id,
      source,
      ...media,
    })
    return { path: 'cutroom-preview:' + handle, proxy: result.proxy }
  }

  async linkedVideoMediaUrl(
    sessionId: string,
    path: string,
  ): Promise<string | null> {
    if (
      (!isManagedVideoPath(path) && !isLibraryAssetPath(path)) ||
      !this.services.options.grantPreview
    )
      return null
    const root = await this.services.files
      .rootForSession(sessionId)
      .catch(() => null)
    if (!root) return null
    const info = await lstat(join(root, path)).catch(() => null)
    if (!info?.isSymbolicLink()) return null
    const project = await this.services.repository.readBoundProject(
      root,
      sessionId,
    )
    const asset = project.assets.find(
      (item) => item.path === path && item.linkedSource,
    )
    if (!asset) return null
    const file = await this.services.files.resolveAssetFile(root, asset)
    if (!file) error('素材原件不可用。', 'asset_missing')
    const { previewSourceIdentity } = await import('../preview-media')
    return this.services.options.grantPreview({
      sessionId,
      file,
      source: file,
      identity: await previewSourceIdentity(file),
    })
  }

  warmPlaybackProxies(root: string, assets: readonly VideoAsset[]): void {
    if (!this.services.options.grantPreview) return
    const videos = assets.filter(
      (asset) =>
        asset.kind === 'video' && asset.duration !== null && asset.duration > 0,
    )
    if (!videos.length) return
    void (async () => {
      const ffmpeg =
        typeof this.services.options.analysis?.status === 'function'
          ? (await this.services.options.analysis.status()).ffmpegPath
          : findExecutable('ffmpeg')
      if (!ffmpeg) return
      const cache = await this.previews()
      for (const asset of videos) {
        await cache
          .prepare(
            root,
            asset,
            ffmpeg,
            'playback',
            false,
            0,
            undefined,
            'background',
          )
          .catch(() => undefined)
      }
    })().catch(() => undefined)
  }

  private async previewAsset(snapshot: VideoProjectResult, assetId: string) {
    const live = snapshot.project.assets.find((asset) => asset.id === assetId)
    if (live) return live
    const runs = await this.services.options.editRuns?.()
    const draft = await runs?.draftSnapshot(snapshot.sessionId)
    const asset = draft?.project.assets.find((asset) => asset.id === assetId)
    if (!asset) error('当前工程没有此素材。', 'asset_not_found')
    return asset
  }

  async pictureBoundaryPreview(input: {
    sessionId: string
    boundaryId: string
    cutFrame: number
    revision: number
    runId?: string
    generation?: number
  }) {
    const live = await this.services.workspace.inspect(input.sessionId)
    const draft = input.runId
      ? await this.services.settings.editRunDraft(input)
      : null
    const snapshot = draft
      ? {
          ...live,
          project: draft.project,
          missingAssetIds: draft.missingAssetIds,
        }
      : live
    if (
      input.revision !== snapshot.project.revision ||
      input.runId !== draft?.runId ||
      input.generation !== draft?.generation
    )
      error('画面交界的修订已变化。', 'revision_conflict')
    const { resolvePictureBoundaries, picturePreviewRange } =
      await import('../picture-boundaries')
    const boundary = resolvePictureBoundaries(snapshot.project).find(
      (b) => b.id === input.boundaryId && b.frame === input.cutFrame,
    )
    if (!boundary) error('当前修订没有这个画面交界。', 'boundary_missing')
    const range = picturePreviewRange(boundary)
    const fps = await readProjectOutputFps(
      snapshot.projectPath,
      snapshot.project.projectId,
    )
    const used = new Set(snapshot.project.clips.map((c) => c.assetId))
    for (const scene of snapshot.project.motionScenes ?? [])
      if (
        scene.startFrame < range.endFrame &&
        scene.startFrame + scene.durationFrames > range.startFrame
      )
        for (const ref of scene.assets ?? []) used.add(ref.assetId)
    const { previewSourceIdentity } = await import('../preview-media')
    const identities = await Promise.all(
      snapshot.project.assets
        .filter((a) => used.has(a.id))
        .map(async (a) => {
          const path = await this.services.files.resolveAssetFile(
            snapshot.projectPath,
            a,
          )
          if (!path) error('转场预览的素材已离线。', 'asset_missing')
          return [a.id, await previewSourceIdentity(path)]
        }),
    )
    const key = createHash('sha256')
      .update(
        JSON.stringify([
          'picture-boundary-v4',
          fps,
          snapshot.project,
          input.runId,
          input.generation,
          boundary,
          identities,
        ]),
      )
      .digest('hex')
    const directory = await this.mediaCache.directory(
      snapshot.projectPath,
      'proxies',
    )
    const file = join(directory, key + '.mp4')
    if (!(await lstat(file).catch(() => null))?.isFile()) {
      let job = this.boundaryJobs.get(file)
      if (!job) {
        const render = async () => {
          const release = this.mediaCache.begin(file)
          try {
            const ffmpegPath = await this.resolveFfmpegPath()
            if (!ffmpegPath)
              error('生成镜头交界预览需要 FFmpeg。', 'ffmpeg_missing')
            const { renderVideoProject } = await import('../export')
            return await renderVideoProject(snapshot, {
              destination: file,
              ffmpegPath,
              fps,
              brandOutro: false,
              recordWorkspaceOutput: false,
              preferHardwareEncoding: false,
              picturePreview: { ...range, maxDimension: 960 },
              renderMotionFrame: this.services.options.renderMotionFrame,
              renderPipAssets: this.services.options.renderPipAssets,
              resolveMotionAssets: (scene, signal) =>
                this.services.motion.resolveMotionAssets(
                  input.sessionId,
                  snapshot.project,
                  scene,
                  signal,
                ),
            })
          } finally {
            release()
            this.boundaryJobs.delete(file)
          }
        }
        job = render()
        this.boundaryJobs.set(file, job)
      }
      await job
    }
    const url = this.services.options.grantPreview?.({
      sessionId: input.sessionId,
      file,
      source: file,
    })
    if (!url) error('当前宿主无法播放镜头交界。', 'preview_unavailable')
    return {
      url,
      ...range,
      boundaryId: boundary.id,
      revision: snapshot.project.revision,
      runId: draft?.runId,
      generation: draft?.generation,
    }
  }

  async masterAudio(input: { sessionId: string; runId?: string }) {
    const live = await this.services.workspace.inspect(input.sessionId)
    const draft = input.runId
      ? await this.services.settings.editRunDraft(input)
      : null
    if (input.runId && !draft) error('精剪草稿已失效。', 'edit_run_inactive')
    const snapshot = draft
      ? {
          ...live,
          project: draft.project,
          missingAssetIds: draft.missingAssetIds,
        }
      : live
    const directory = await this.mediaCache.directory(
      snapshot.projectPath,
      'proxies',
    )
    const { prepareMasterAudioPreview } = await import('../master-audio')
    const ffmpeg = (await this.services.options.analysis?.status())?.ffmpegPath
    const { calibration, file } = await prepareMasterAudioPreview(
      snapshot,
      directory,
      ffmpeg,
      (file) => this.mediaCache.begin(file),
    )
    const url =
      file && this.services.options.grantPreview
        ? this.services.options.grantPreview({
            sessionId: input.sessionId,
            file,
            source: file,
          })
        : null
    const handle =
      file && url
        ? this.mediaCache.handle({
            sessionId: input.sessionId,
            projectId: snapshot.project.projectId,
            assetId: 'master',
            file,
            source: file,
            signature: basename(file),
          })
        : null
    return {
      revision: snapshot.project.revision,
      runId: draft?.runId,
      generation: draft?.generation,
      calibration,
      url,
      handle,
    }
  }

  async cacheMediaUrl(input: { sessionId: string; handle: string }) {
    const snapshot = await this.services.workspace.inspect(input.sessionId)
    const entry = this.mediaCache.resolveHandle(input.sessionId, input.handle)
    const asset = await this.previewAsset(snapshot, entry.assetId)
    const { previewSourceIdentity } = await import('../preview-media')
    let valid = false
    try {
      valid =
        entry.projectId === snapshot.project.projectId &&
        entry.source ===
          (await this.services.files.resolveAssetFile(
            snapshot.projectPath,
            asset,
          )) &&
        (await realpath(entry.source)) === entry.source &&
        (await previewSourceIdentity(entry.source)) === entry.signature &&
        Boolean(this.services.options.grantPreview) &&
        (await realpath(entry.file)) === entry.file &&
        (await lstat(entry.file)).isFile()
    } catch {
      valid = false
    }
    if (!valid || !this.services.options.grantPreview)
      error('预览文件已失效。', 'preview_unavailable')
    return {
      url: this.services.options.grantPreview({
        sessionId: input.sessionId,
        file: entry.file,
        source: entry.source,
        ...(asset.linkedSource && entry.file === entry.source
          ? { identity: entry.signature }
          : {}),
      }),
    }
  }
}
