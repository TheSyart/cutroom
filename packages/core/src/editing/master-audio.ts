import { createHash } from 'node:crypto'
import { lstat, realpath, rename, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { EmperorError } from '../errors'
import { probeMediaFile } from '../media/probe'
import {
  checkMediaCancelled,
  runMedia,
  withFilterGraphFile,
} from './analysis/media-process'
import { findExecutable } from './analysis/paths'
import { resolveLinkedVideo } from './linked-media'
import { createEditingStaging } from './staging'
import { timelineLayout } from './timeline'
import type { VideoAsset, VideoProjectResult } from './types'

function time(value: number) {
  return value.toFixed(6)
}

function tempoFilters(speed: number): string[] {
  // Even at 1×, atempo time-stretches small windows and shifts speech transients.
  if (speed === 1) return ['anull']
  if (speed < 0.5) return ['atempo=0.5', `atempo=${speed / 0.5}`]
  if (speed > 2) return ['atempo=2', `atempo=${speed / 2}`]
  return [`atempo=${speed}`]
}

async function sourceFile(root: string, asset: VideoAsset) {
  const fullPath = resolve(root, asset.path)
  const target = asset.linkedSource
    ? await resolveLinkedVideo(root, asset)
    : await realpath(fullPath)
  if (!target)
    throw new EmperorError(
      `素材「${asset.displayName}」已离线。`,
      'asset_missing',
    )
  const info = await lstat(target)
  const rel = relative(root, target)
  if (
    !info.isFile() ||
    (!asset.linkedSource &&
      (!rel ||
        rel === '..' ||
        rel.startsWith(`..${sep}`) ||
        target !== fullPath))
  )
    throw new EmperorError(
      '工程素材路径无效，请重新定位素材。',
      'invalid_asset_path',
    )
  return {
    path: target,
    signature: [info.dev, info.ino, info.size, info.mtimeMs, info.ctimeMs].join(
      ':',
    ),
  }
}

type Clip = VideoProjectResult['project']['clips'][number]
type MixFiles = Map<string, { path: string; audio: boolean; signature: string }>
const audioStreams = new Map<string, boolean>()

export async function inspectMixFiles(
  snapshot: VideoProjectResult,
  ffmpegPath: string,
  signal?: AbortSignal,
): Promise<MixFiles> {
  const { project } = snapshot
  const used = new Set(project.clips.map((clip) => clip.assetId))
  const usedAssets = project.assets.filter((asset) => used.has(asset.id))
  if (snapshot.missingAssetIds?.some((id) => used.has(id)))
    throw new EmperorError(
      '时间线中有离线素材，请重新定位后导出。',
      'asset_missing',
    )
  const ffprobe = findExecutable(
    'ffprobe',
    join(dirname(ffmpegPath), 'ffprobe'),
  )
  if (!ffprobe)
    throw new EmperorError(
      '没有找到 ffprobe，请安装包含 ffprobe 的 FFmpeg。',
      'ffprobe_missing',
    )
  const files: MixFiles = new Map()
  const audible = new Set(
    project.clips
      .filter((clip) => !clip.muted && clip.volume > 0)
      .map((clip) => clip.assetId),
  )
  const root = await realpath(snapshot.projectPath)
  for (const asset of usedAssets) {
    checkMediaCancelled(signal)
    const { path, signature } = await sourceFile(root, asset).catch(
      (cause: unknown) => {
        if ((cause as NodeJS.ErrnoException).code === 'ENOENT')
          throw new EmperorError(
            `素材「${asset.displayName}」已离线。`,
            'asset_missing',
          )
        throw cause
      },
    )
    let audio = false
    if (asset.kind !== 'image' && audible.has(asset.id)) {
      const key = JSON.stringify([ffprobe, path, signature])
      const cached = audioStreams.get(key)
      if (cached !== undefined) audio = cached
      else {
        const probe = await probeMediaFile(ffprobe, path, signal)
        audio = probe.hasAudio
        if (audioStreams.size >= 512)
          audioStreams.delete(audioStreams.keys().next().value!)
        audioStreams.set(key, audio)
      }
    }
    if (asset.kind === 'audio' && audible.has(asset.id) && !audio)
      throw new EmperorError(
        `素材「${asset.displayName}」缺少音频流。`,
        'invalid_audio',
      )
    files.set(asset.id, { path, audio, signature })
  }
  return files
}

export function clipAudioFilter(
  input: number,
  clip: Clip,
  entry: { start: number; duration: number },
) {
  const channel = `[audio${input}]`
  const fades = []
  if (clip.fadeIn)
    fades.push(`afade=t=in:d=${time(Math.min(entry.duration, clip.fadeIn))}`)
  if (clip.fadeOut) {
    const length = Math.min(entry.duration, clip.fadeOut)
    fades.push(
      `afade=t=out:st=${time(entry.duration - length)}:d=${time(length)}`,
    )
  }
  return `[${input}:a:0]asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,${tempoFilters(clip.speed).join(',')},atrim=end_sample=${Math.round(entry.duration * 48000)},volume=${clip.volume},${fades.length ? fades.join(',') + ',' : ''}adelay=${Math.round(entry.start * 48000)}S:all=1${channel}`
}

export function mixFilters(channels: string[], duration?: number) {
  return [
    `anullsrc=r=48000:cl=stereo${duration === undefined ? '' : ':d=' + time(duration)}[silence]`,
    `[silence]${channels.join('')}amix=inputs=${channels.length + 1}:duration=first:normalize=0[audio]`,
  ]
}

export interface LoudnessMeasurement {
  integratedLufs: number | null
  truePeakDbtp: number | null
  lraLu: number | null
}

export interface MasterAudioCalibration {
  settings: NonNullable<VideoProjectResult['project']['masterLoudness']> | null
  gainDb: number
  gainLinear: number
  limiterCeilingDbtp: number | null
  targetStatus: 'original' | 'matched' | 'peak-limited' | 'unmeasurable'
  input: LoudnessMeasurement
  encoded: LoudnessMeasurement | null
}

async function measureAudio(
  ffmpeg: string,
  args: string[],
  cwd: string,
  signal?: AbortSignal,
): Promise<LoudnessMeasurement> {
  let diagnostic = ''
  await runMedia(
    ffmpeg,
    ['-nostdin', '-hide_banner', '-nostats', ...args, '-f', 'null', '-'],
    {
      cwd,
      signal,
      timeoutMs: 24 * 60 * 60 * 1000,
      onChunk(chunk, stream) {
        if (stream === 'stderr')
          diagnostic = (diagnostic + chunk.toString()).slice(-8192)
      },
    },
  )
  const json = diagnostic.match(/\{\s*"input_i"[^{}]+\}/)?.[0]
  if (!json)
    throw new EmperorError('FFmpeg 未返回混音响度测量值。', 'invalid_audio')
  const values = JSON.parse(json) as Record<string, string>
  const metric = (key: string) =>
    Number.isFinite(Number(values[key])) ? Number(values[key]) : null
  return {
    integratedLufs: metric('input_i'),
    truePeakDbtp: metric('input_tp'),
    lraLu: metric('input_lra'),
  }
}

const calibrationCache = new Map<string, MasterAudioCalibration>()
const pendingPreviews = new Map<string, Promise<MasterAudioCalibration>>()
interface PreviewFile {
  directory: string
  file?: string
  begin?(file: string): () => void
}

export async function analyzeMix(
  snapshot: VideoProjectResult,
  ffmpeg: string,
  files: MixFiles,
  temporary: string,
  signal?: AbortSignal,
  encodeTo?: string,
  preview?: PreviewFile,
): Promise<MasterAudioCalibration> {
  const { project } = snapshot
  const layout = timelineLayout(project)
  const settings = project.masterLoudness ?? null
  const inputs: string[] = []
  const filters: string[] = []
  const channels: string[] = []
  const signatures = new Map<string, string>()
  for (const entry of layout.clips) {
    const clip = project.clips[entry.index]!
    const file = files.get(clip.assetId)!
    if (!file.audio || clip.muted || !clip.volume) continue
    signatures.set(file.path, file.signature)
    const index = channels.length
    inputs.push(
      '-ss',
      time(clip.sourceIn),
      '-t',
      time(clip.sourceOut - clip.sourceIn),
      '-protocol_whitelist',
      'file,pipe',
      '-i',
      file.path,
    )
    filters.push(clipAudioFilter(index, clip, entry))
    channels.push(`[audio${index}]`)
  }
  filters.push(...mixFilters(channels, layout.totalDuration))
  const key = createHash('sha256')
    .update(
      JSON.stringify([ffmpeg, inputs, filters, [...signatures], settings]),
    )
    .digest('hex')
  const cached = calibrationCache.get(key)
  const previewFile = preview
    ? join(preview.directory, key + '.m4a')
    : undefined
  if (
    !encodeTo &&
    cached &&
    (!previewFile ||
      !settings ||
      (await lstat(previewFile).catch(() => null))?.isFile())
  ) {
    if (preview && settings && layout.totalDuration) preview.file = previewFile
    return structuredClone(cached)
  }
  const empty = { integratedLufs: null, truePeakDbtp: null, lraLu: null }
  if (!layout.totalDuration)
    return {
      settings,
      gainDb: 0,
      gainLinear: 1,
      limiterCeilingDbtp: null,
      targetStatus: settings ? 'unmeasurable' : 'original',
      input: empty,
      encoded: null,
    }
  const compute = () =>
    processMix({
      inputs,
      graph: filters.join(';\n'),
      temporary,
      ffmpeg,
      signal,
      encodeTo,
      settings,
      cached,
      key,
      previewFile,
    })
  if (!preview || !previewFile || !settings) return compute()
  let pending = pendingPreviews.get(previewFile)
  if (!pending) {
    const release = preview.begin?.(previewFile)
    pending = compute().finally(() => {
      release?.()
      pendingPreviews.delete(previewFile)
    })
    pendingPreviews.set(previewFile, pending)
  }
  const calibration = await pending
  preview.file = previewFile
  return structuredClone(calibration)
}

async function processMix({
  inputs,
  graph,
  temporary,
  ffmpeg,
  signal,
  encodeTo,
  settings,
  cached,
  key,
  previewFile,
}: {
  inputs: string[]
  graph: string
  temporary: string
  ffmpeg: string
  signal?: AbortSignal
  encodeTo?: string
  settings: MasterAudioCalibration['settings']
  cached?: MasterAudioCalibration
  key: string
  previewFile?: string
}): Promise<MasterAudioCalibration> {
  const graphPath = join(temporary, 'audio-mix.txt')
  const meter = 'loudnorm=print_format=json'
  let input = cached?.input
  if (!input) {
    await writeFile(graphPath, graph + ';\n[audio]' + meter + '[meter]')
    input = await withFilterGraphFile((option) =>
      measureAudio(
        ffmpeg,
        [...inputs, option, graphPath, '-map', '[meter]'],
        temporary,
        signal,
      ),
    )
  }
  let gainDb =
    cached?.gainDb ??
    (settings && input.integratedLufs !== null
      ? settings.targetLufs - input.integratedLufs
      : 0)
  let limiterCeilingDbtp = cached?.limiterCeilingDbtp ?? null
  if (
    settings &&
    input.truePeakDbtp !== null &&
    input.truePeakDbtp + gainDb > settings.truePeakDbtp
  ) {
    limiterCeilingDbtp ??= settings.truePeakDbtp - 0.2
  }
  let encoded: LoudnessMeasurement | null = null
  let targetStatus: MasterAudioCalibration['targetStatus'] = 'original'
  if (settings) {
    const output = encodeTo ?? join(temporary, 'metered.m4a')
    for (let pass = 0; pass < 6; pass++) {
      const processing = [`volume=${gainDb}dB`]
      if (limiterCeilingDbtp !== null) {
        // Look ahead on a 4× oversampled waveform; latency compensation keeps cuts aligned.
        processing.push(
          'aresample=192000',
          `alimiter=limit=${10 ** (limiterCeilingDbtp / 20)}:attack=5:release=50:level=0:latency=1`,
          'aresample=48000',
        )
      }
      await writeFile(
        graphPath,
        graph + `;\n[audio]${processing.join(',')}[master]`,
      )
      await withFilterGraphFile((option) =>
        runMedia(
          ffmpeg,
          [
            '-nostdin',
            '-hide_banner',
            '-loglevel',
            'error',
            '-y',
            ...inputs,
            option,
            graphPath,
            '-map',
            '[master]',
            '-ar',
            '48000',
            '-c:a',
            'aac',
            '-b:a',
            '192k',
            output,
          ],
          { signal, cwd: temporary, timeoutMs: 24 * 60 * 60 * 1000 },
        ),
      )
      encoded = await measureAudio(
        ffmpeg,
        ['-i', output, '-map', '0:a:0', '-af', meter],
        temporary,
        signal,
      )
      const overshoot =
        encoded.truePeakDbtp === null
          ? 0
          : encoded.truePeakDbtp - settings.truePeakDbtp
      const difference =
        encoded.integratedLufs === null
          ? null
          : settings.targetLufs - encoded.integratedLufs
      targetStatus =
        difference === null
          ? 'unmeasurable'
          : Math.abs(difference) <= 0.5
            ? 'matched'
            : 'peak-limited'
      if (overshoot <= 0 && (targetStatus !== 'peak-limited' || pass === 5))
        break
      if (pass === 5)
        throw new EmperorError(
          '编码后真峰值仍超出工程上限。',
          'master_peak_exceeded',
        )
      if (overshoot > 0)
        limiterCeilingDbtp =
          (limiterCeilingDbtp ?? settings.truePeakDbtp) - overshoot - 0.2
      if (difference !== null && Math.abs(difference) > 0.5)
        gainDb += Math.max(-6, Math.min(6, difference))
    }
    if (previewFile) await rename(output, previewFile)
  }
  const result = {
    settings,
    input,
    gainDb,
    gainLinear: 10 ** (gainDb / 20),
    limiterCeilingDbtp,
    targetStatus,
    encoded,
  }
  if (calibrationCache.size >= 64)
    calibrationCache.delete(calibrationCache.keys().next().value!)
  calibrationCache.set(key, structuredClone(result))
  return result
}

/** Measures the complete timeline mix and the encoded master used for export and review. */
export async function calibrateProjectAudio(
  snapshot: VideoProjectResult,
  ffmpegPath?: string | null,
  signal?: AbortSignal,
): Promise<MasterAudioCalibration> {
  const ffmpeg = findExecutable('ffmpeg', ffmpegPath ?? undefined)
  if (!ffmpeg) throw new EmperorError('没有找到 ffmpeg。', 'ffmpeg_missing')
  const files = await inspectMixFiles(snapshot, ffmpeg, signal)
  const staging = await createEditingStaging(await realpath(tmpdir()))
  try {
    return await analyzeMix(snapshot, ffmpeg, files, staging.path, signal)
  } finally {
    await staging.close()
  }
}

export async function prepareMasterAudioPreview(
  snapshot: VideoProjectResult,
  directory: string,
  ffmpegPath?: string | null,
  begin?: PreviewFile['begin'],
) {
  const ffmpeg = findExecutable('ffmpeg', ffmpegPath ?? undefined)
  if (!ffmpeg) throw new EmperorError('没有找到 ffmpeg。', 'ffmpeg_missing')
  const files = await inspectMixFiles(snapshot, ffmpeg)
  const stage = await createEditingStaging(directory)
  const preview: PreviewFile = { directory, begin }
  try {
    const calibration = await analyzeMix(
      snapshot,
      ffmpeg,
      files,
      stage.path,
      undefined,
      undefined,
      preview,
    )
    return { calibration, file: preview.file }
  } finally {
    await stage.close()
  }
}
