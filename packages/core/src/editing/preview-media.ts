import { DEFAULT_PROJECT_FPS, parseFrameRate } from './timebase'
import { readProjectManifest } from './project-manifest'
import { createEditingStaging } from './staging'
import { createHash } from 'node:crypto'
import {
  lstat,
  readdir,
  realpath,
  rename,
  rm,
  stat,
  unlink,
} from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import { EditingMediaCache } from './media-cache'
import { resolveLinkedVideo } from './linked-media'
import { EmperorError } from '../errors'
import { probeMedia, runMedia, streamInput } from './analysis/media-process'
import type { VideoAsset } from './types'
import { proxyLongEdge, type PlaybackHeight } from './preview-quality'

export type PreviewMediaKind = 'playback' | 'poster'
const scale = (edge: number) =>
  `scale=w='max(2,trunc(oh*dar/2)*2)':h='max(2,trunc(min(ih,min(${edge},${edge}/dar))/2)*2)',setsar=1`
const PROXY_CACHE_VERSION = 'v3'
const POSTER_CONCURRENCY = 3

function playbackCacheKey(
  fingerprint: string,
  assetPath: string,
  height: PlaybackHeight = 540,
  fps = DEFAULT_PROJECT_FPS,
): string {
  // The original playback proxy already has the 540p profile.
  const dimensions = height === 540 ? [] : [height]
  return createHash('sha256')
    .update(
      JSON.stringify([
        PROXY_CACHE_VERSION,
        fingerprint,
        assetPath,
        'playback',
        ...dimensions,
        ...(fps === DEFAULT_PROJECT_FPS ? [] : ['fps', fps]),
      ]),
    )
    .digest('hex')
}

function outside(root: string, file: string): boolean {
  const path = relative(root, file)
  return !path || path === '..' || path.startsWith('..' + sep)
}

export async function previewSourceIdentity(file: string): Promise<string> {
  const info = await lstat(file)
  if (!info.isFile())
    throw new EmperorError('预览素材不可读取。', 'invalid_asset_path')
  return [info.dev, info.ino, info.size, info.mtimeMs, info.ctimeMs].join(':')
}

/** Lightweight playback proxy worker + concurrent poster extraction. Repeated requests share a job. */
export class PreviewMediaCache {
  constructor(private readonly storage: EditingMediaCache) {}

  private readonly jobs = new Map<string, Promise<void>>()
  private playbackBusy = false
  private readonly foregroundPlaybackQueue: Array<() => void> = []
  private readonly backgroundPlaybackQueue: Array<() => void> = []
  private posterActive = 0
  private readonly posterWaiters: Array<() => void> = []

  private runPlaybackSlot<T>(
    priority: 'foreground' | 'background',
    task: () => Promise<T>,
  ): Promise<T> {
    const start = async () => {
      if (this.playbackBusy) {
        await new Promise<void>((resolveSlot) => {
          if (priority === 'foreground')
            this.foregroundPlaybackQueue.push(resolveSlot)
          else this.backgroundPlaybackQueue.push(resolveSlot)
        })
      }
      this.playbackBusy = true
      try {
        return await task()
      } finally {
        this.playbackBusy = false
        const next =
          this.foregroundPlaybackQueue.shift() ??
          this.backgroundPlaybackQueue.shift()
        next?.()
      }
    }
    return start()
  }

  private runPosterSlot<T>(task: () => Promise<T>): Promise<T> {
    const start = async () => {
      if (this.posterActive >= POSTER_CONCURRENCY) {
        await new Promise<void>((resolveSlot) =>
          this.posterWaiters.push(resolveSlot),
        )
      }
      this.posterActive += 1
      try {
        return await task()
      } finally {
        this.posterActive -= 1
        this.posterWaiters.shift()?.()
      }
    }
    return start()
  }

  async prepare(
    root: string,
    asset: VideoAsset,
    ffmpeg: string | null,
    kind: PreviewMediaKind,
    force: boolean,
    posterTime = 0,
    posterEnd?: number,
    priority: 'foreground' | 'background' = 'foreground',
    height?: PlaybackHeight,
  ): Promise<
    | { path: string; proxy: false }
    | { path: string; proxy: true; signature: string }
  > {
    const audioPoster = kind === 'poster' && asset.kind === 'audio'
    if (asset.kind !== 'video' && !audioPoster)
      return { path: asset.path, proxy: false }
    const source = asset.linkedSource
      ? await resolveLinkedVideo(root, asset)
      : resolve(root, asset.path)
    if (!source)
      throw new EmperorError('视频原片已离线，请重新导入。', 'asset_missing')
    if (
      !asset.linkedSource &&
      (outside(root, source) || (await realpath(source)) !== source)
    )
      throw new EmperorError('工程素材路径无效。', 'invalid_asset_path')
    const fingerprint = await previewSourceIdentity(source)
    if (!ffmpeg) {
      if (kind === 'playback' && !force)
        return { path: asset.path, proxy: false }
      throw new EmperorError('需要 FFmpeg 来生成兼容预览。', 'ffmpeg_missing')
    }
    const fps = Math.max(
      DEFAULT_PROJECT_FPS,
      (await readProjectManifest(root))?.settings.fps ?? DEFAULT_PROJECT_FPS,
    )
    let capFps: number | undefined
    if (kind === 'playback') {
      const probed = await probeMedia(ffmpeg, source).catch(() => null)
      const video = probed?.video
      const rate = parseFrameRate(video?.avg_frame_rate)
      if (Number.isFinite(rate) && rate > fps + 0.5) capFps = fps
      if (
        !force &&
        video?.codec_name === 'h264' &&
        source.toLowerCase().endsWith('.mp4') &&
        Math.max(video.width ?? 0, video.height ?? 0) <=
          (height ? proxyLongEdge(height) : 1920) &&
        (!Number.isFinite(rate) || rate <= fps + 0.5)
      )
        return { path: asset.path, proxy: false }
    }
    const seek =
      kind === 'poster'
        ? Math.max(0, Math.min(posterTime, asset.duration ?? posterTime))
        : 0
    const waveSeconds = audioPoster
      ? Math.max(
          0.01,
          Math.min(8, (posterEnd ?? asset.duration ?? seek + 8) - seek),
        )
      : 0
    const cache = await this.storage.directory(
      root,
      audioPoster ? 'waveforms' : kind === 'poster' ? 'thumbnails' : 'proxies',
    )
    const key =
      kind === 'playback'
        ? playbackCacheKey(fingerprint, asset.path, height, fps)
        : createHash('sha256')
            .update(
              JSON.stringify([
                PROXY_CACHE_VERSION,
                fingerprint,
                asset.path,
                kind,
                ...(fps === DEFAULT_PROJECT_FPS ? [] : ['fps', fps]),
                ...(seek ? [seek] : []),
                ...(waveSeconds ? ['wave', waveSeconds] : []),
              ]),
            )
            .digest('hex')
    const file = join(cache, key + (kind === 'poster' ? '.jpg' : '.mp4'))
    if (!(await this.cached(file))) {
      let job = this.jobs.get(file)
      if (!job) {
        // Register the job synchronously before any await to prevent duplicate
        // FFmpeg processes (TOCTOU) and guarantee storage.begin() release.
        const runner = async () => {
          const finish = this.storage.begin(file)
          try {
            if (await this.cached(file)) return
            let decodeSource = source
            if (kind === 'poster' && !audioPoster) {
              const proxyDir = await this.storage.directory(root, 'proxies')
              const existingProxy = join(
                proxyDir,
                playbackCacheKey(fingerprint, asset.path, 540, fps) + '.mp4',
              )
              if (await this.cached(existingProxy)) decodeSource = existingProxy
            }
            const runBuild = () =>
              this.build(
                cache,
                file,
                source,
                decodeSource,
                fingerprint,
                ffmpeg,
                kind,
                seek,
                waveSeconds,
                capFps,
                height ?? 540,
              )
            if (kind === 'playback')
              await this.runPlaybackSlot(priority, runBuild)
            else await this.runPosterSlot(runBuild)
          } finally {
            finish()
          }
        }
        job = runner()
        this.jobs.set(file, job)
        void job.finally(() => this.jobs.delete(file)).catch(() => undefined)
      }
      await job
    }
    return { path: file, proxy: true, signature: fingerprint }
  }

  private async cached(file: string): Promise<boolean> {
    const info = await lstat(file).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null
      throw error
    })
    return Boolean(info?.isFile() && info.size > 0)
  }

  private async build(
    cache: string,
    file: string,
    source: string,
    decodeSource: string,
    fingerprint: string,
    ffmpeg: string,
    kind: PreviewMediaKind,
    seek: number,
    waveSeconds: number,
    capFps: number | undefined,
    height: PlaybackHeight,
  ) {
    if ((await previewSourceIdentity(source)) !== fingerprint)
      throw new EmperorError(
        '素材已更新，请重新生成预览。',
        'preview_source_changed',
      )
    const staging = await createEditingStaging(cache)
    const work = staging.path
    const poster = kind === 'poster'
    const result = join(work, poster ? 'poster.jpg' : 'proxy.mp4')
    const filter = poster
      ? scale(360)
      : capFps
        ? `${scale(proxyLongEdge(height))},fps=${capFps}`
        : scale(proxyLongEdge(height))
    try {
      const transcode = (hardware: boolean) =>
        runMedia(
          ffmpeg,
          [
            '-nostdin',
            '-v',
            'error',
            ...(hardware ? ['-hwaccel', 'videotoolbox'] : []),
            ...(seek ? ['-ss', String(seek)] : []),
            ...streamInput(decodeSource),
            '-map',
            '0:V:0',
            '-map_metadata',
            '-1',
            '-map_chapters',
            '-1',
            '-vf',
            filter,
            ...(poster
              ? ['-frames:v', '1', '-an', '-q:v', '3', '-update', '1']
              : [
                  '-map',
                  '0:a:0?',
                  ...(capFps ? [] : ['-fps_mode', 'passthrough']),
                  ...(hardware
                    ? [
                        '-c:v',
                        'h264_videotoolbox',
                        '-allow_sw',
                        '0',
                        '-b:v',
                        { 540: '2200k', 720: '4000k', 1080: '6500k' }[height],
                        '-g',
                        '30',
                      ]
                    : [
                        '-c:v',
                        'libx264',
                        '-threads',
                        '4',
                        '-preset',
                        'ultrafast',
                        '-crf',
                        '24',
                        '-g',
                        '30',
                      ]),
                  '-pix_fmt',
                  'yuv420p',
                  '-c:a',
                  'aac',
                  '-b:a',
                  '128k',
                  '-movflags',
                  '+faststart',
                ]),
            result,
          ],
          { timeoutMs: poster ? 30_000 : 30 * 60_000 },
        )
      if (waveSeconds) {
        await runMedia(
          ffmpeg,
          [
            '-nostdin',
            '-v',
            'error',
            '-ss',
            String(seek),
            '-t',
            String(waveSeconds),
            ...streamInput(source),
            '-filter_complex',
            '[0:a:0]aformat=channel_layouts=mono,showwavespic=s=180x64:scale=sqrt:colors=0x8DB4D4[wave]',
            '-map',
            '[wave]',
            '-frames:v',
            '1',
            '-an',
            '-update',
            '1',
            result,
          ],
          { timeoutMs: 30_000 },
        )
      } else if (!poster && process.platform === 'darwin') {
        try {
          await transcode(true)
        } catch {
          await rm(result, { force: true })
          await transcode(false)
        }
      } else await transcode(false)
      if ((await previewSourceIdentity(source)) !== fingerprint)
        throw new EmperorError(
          '素材已更新，请重新生成预览。',
          'preview_source_changed',
        )
      if (!(await this.cached(result)))
        throw new EmperorError('无法生成兼容预览。', 'preview_unavailable')
      await rename(result, file)
      await this.prune(cache, file).catch(() => undefined)
    } finally {
      await staging.close()
    }
  }

  private async prune(cache: string, recent: string): Promise<void> {
    const names = (await readdir(cache)).filter((name) =>
      /^[a-f0-9]{64}\.(mp4|jpg)$/.test(name),
    )
    const files = await Promise.all(
      names.map(async (name) => {
        const path = join(cache, name)
        return { path, info: await stat(path).catch(() => null) }
      }),
    )
    let bytes = 0
    files.sort((a, b) =>
      a.path === recent
        ? -1
        : b.path === recent
          ? 1
          : (b.info?.mtimeMs ?? 0) - (a.info?.mtimeMs ?? 0),
    )
    for (const [index, { path, info }] of files.entries()) {
      bytes += info?.size ?? 0
      if (
        path !== recent &&
        !this.storage.busy(path) &&
        (index >= 256 || bytes > 2 * 1024 ** 3)
      )
        await unlink(path).catch(() => undefined)
    }
  }
}
