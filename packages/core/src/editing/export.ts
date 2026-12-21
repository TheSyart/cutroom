import { buildClipInputs, videoRetimeFilter } from './export-clip-inputs'
import { resolvePictureBoundaries } from './picture-boundaries'
import {
  DEFAULT_PROJECT_FPS,
  firstOutputFrame,
  outputFrameForMotion,
  outputFrameRange,
} from './timebase'
import {
  resolveReviewRange,
  trimReviewAudio,
  type ReviewFrameRange,
  type ReviewRange,
} from './export-range'
import { appendPictureDissolves } from './picture-transition-render'
import { duckingRanges } from './audio-gain'
import {
  analyzeMix,
  clipAudioFilter,
  encodeMixAtSafePeak,
  hasOverlappingMix,
  inspectMixFiles,
  mixFilters,
  originalMixInputs,
  type MasterAudioCalibration,
} from './master-audio'
import { createEditingStaging } from './staging'
import { spawn } from 'node:child_process'
import {
  link,
  lstat,
  mkdir,
  readFile,
  realpath,
  rename,
  rmdir,
  writeFile,
} from 'node:fs/promises'
import { basename, dirname, extname, join, resolve } from 'node:path'
import {
  imageDimensions,
  referenceImageMediaType,
} from '../attachments/image-dimensions'
import { EmperorError } from '../errors'
import { logger } from '../util/log'
import { withFilterGraphFile } from './analysis/media-process'
import { brandOutroGraph } from './brand-outro'
import { resolveLinkedVideo } from './linked-media'
import { readProjectCoverFile, readProjectManifest } from './project-manifest'
import {
  renderMotionLayer,
  type RenderMotionFrame,
  type RenderPipAssets,
} from './motion-export'
import {
  MOTION_FPS,
  normalizeMotionMode,
  resolveMotionPipFraming,
  resolveMotionPipRect,
  resolvePipSourceCropBox,
  type MotionScene,
} from './motion'
import {
  assertVideoFrameDurations,
  timelineLayout,
  zoomViewport,
} from './timeline'
import { appendCameraFilters, appendPresenterCamera } from './camera-export'
import { fittedPictureRect } from './camera-render'
import { captionAss } from './caption-layout'
import { serializeSubtitlesToSrt } from './srt'
import { resolveCanvasSize, type VideoProjectResult } from './types'
import { recordWorkspaceOutput } from './workspace-inputs'
import {
  finalVideoDuration,
  resolveExportDimensions,
  resolveVideoBitrateBps,
  type ExportAudioFormat,
  type ExportContainerFormat,
  type ExportFps,
  type ExportQualityPreset,
  type ExportResolutionPreset,
} from './export-presets'

export {
  estimateExportSizeBytes,
  resolveExportDimensions,
  resolveVideoBitrateBps,
  type ExportAudioFormat,
  type ExportContainerFormat,
  type ExportFps,
  type ExportQualityPreset,
  type ExportResolutionPreset,
} from './export-presets'

export interface ExportProgressMeta {
  phase: 'preparing' | 'motion' | 'encoding' | 'audio'
  elapsedMs: number
  etaMs: number | null
}

export interface RenderVideoOptions {
  /** Internal short, silent card proxy. Uses the film compositor at the saved frame positions. */
  picturePreview?: {
    startFrame: number
    endFrame: number
    maxDimension: number
    /** Coordinate units. Earlier callers supply 30 author frames per second. */
    frameFps?: ExportFps
  }
  /** Short review with full mix, on the same clock as final delivery. */
  reviewRange?: ReviewRange

  destination: string
  ffmpegPath: string
  signal?: AbortSignal
  onProgress?: (percent: number, meta?: ExportProgressMeta) => void
  renderMotionFrame?: RenderMotionFrame
  renderPipAssets?: RenderPipAssets
  resolveMotionAssets?: (
    scene: MotionScene,
    signal?: AbortSignal,
  ) => Promise<Record<string, string>>
  recordWorkspaceOutput?: boolean
  /** Deliver a final video and its project cover together. */
  deliveryFolder?: boolean
  exportVideo?: boolean
  brandOutro?: boolean
  /** Write a companion SubRip (.srt) subtitle file alongside the exported media when subtitles exist. */
  exportSrt?: boolean
  /** Trusted host resource directory, never taken from a project or an IPC payload. */
  brandOutroDirectory?: string
  resolutionPreset?: ExportResolutionPreset
  format?: ExportContainerFormat
  codec?: 'h264' | 'hevc'
  quality?: ExportQualityPreset
  fps?: ExportFps
  preferHardwareEncoding?: boolean
  audioExport?: {
    enabled: boolean
    format: ExportAudioFormat
    destination?: string
  }
}

export interface VideoExportResult {
  path: string
  duration: number
  bodyDuration: number
  reviewRange?: ReviewFrameRange
  brandOutro: boolean
  revision: number
  audioPath?: string
  srtPath?: string
  sizeBytes?: number
  width?: number
  height?: number
  deliveryFolder?: string
  masterAudio?: MasterAudioCalibration
}

function audioEncodeArgs(format: ExportAudioFormat): string[] {
  if (format === 'wav') return ['-c:a', 'pcm_s16le', '-ar', '48000']
  if (format === 'mp3') return ['-c:a', 'libmp3lame', '-b:a', '320k']
  return ['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart']
}

function videoEncoderArgs(
  codec: 'h264' | 'hevc',
  quality: ExportQualityPreset,
  bitrateBps: number,
  hardware: boolean,
): string[] {
  if (hardware) {
    return [
      '-c:v',
      codec === 'hevc' ? 'hevc_videotoolbox' : 'h264_videotoolbox',
      ...(codec === 'hevc' ? ['-tag:v', 'hvc1'] : []),
      '-b:v',
      String(bitrateBps),
      '-maxrate',
      String(Math.round(bitrateBps * 1.35)),
      '-bufsize',
      String(bitrateBps * 2),
    ]
  }
  const crf =
    codec === 'hevc'
      ? quality === 'high'
        ? '19'
        : quality === 'standard'
          ? '26'
          : '22'
      : quality === 'high'
        ? '17'
        : quality === 'standard'
          ? '23'
          : '20'
  return [
    '-c:v',
    codec === 'hevc' ? 'libx265' : 'libx264',
    '-preset',
    'fast',
    '-crf',
    crf,
    ...(codec === 'hevc' ? ['-tag:v', 'hvc1'] : []),
  ]
}

function checkCancelled(signal?: AbortSignal): void {
  if (signal?.aborted)
    throw new EmperorError('导出已取消。', 'export_cancelled')
}

function time(value: number): string {
  return value.toFixed(6)
}

async function run(
  command: string,
  args: string[],
  signal?: AbortSignal,
  cwd?: string,
  onStdout?: (text: string) => void,
): Promise<string> {
  checkCancelled(signal)
  return new Promise<string>((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd,
      signal,
      killSignal: 'SIGKILL',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    let failure: Error | undefined
    child.stdout.setEncoding('utf8').on('data', (text: string) => {
      if (onStdout) onStdout(text)
      else stdout = (stdout + text).slice(-32_768)
    })
    child.stderr.setEncoding('utf8').on('data', (text: string) => {
      stderr = (stderr + text).slice(-8_192)
    })
    child.once('error', (cause) => {
      failure = cause
    })
    child.once('close', (code) => {
      if (signal?.aborted)
        reject(new EmperorError('导出已取消。', 'export_cancelled'))
      else if (!failure && code === 0) resolvePromise(stdout)
      else
        reject(
          new EmperorError(
            `视频导出失败。${failure?.message ?? stderr.trim().split('\n').slice(-4).join('\n')}`,
            'export_failed',
          ),
        )
    })
  })
}

async function destinationPath(
  snapshot: VideoProjectResult,
  destination: string,
  allowedExts: readonly string[] = ['.mp4', '.mov'],
): Promise<{ path: string; identity: string | null }> {
  const ext = extname(destination).toLowerCase()
  if (!allowedExts.includes(ext))
    throw new EmperorError(
      `请选择 ${allowedExts.join(' / ')} 文件作为导出位置。`,
      'invalid_export_destination',
    )
  const path = join(await realpath(dirname(destination)), basename(destination))
  const target = await lstat(path).catch((cause: NodeJS.ErrnoException) => {
    if (cause.code !== 'ENOENT') throw cause
    return null
  })
  const root = await realpath(snapshot.projectPath)
  const assets = snapshot.project.assets.flatMap((asset) => [
    resolve(root, asset.path),
    ...(asset.linkedSource ? [asset.linkedSource.path] : []),
  ])
  let aliasesAsset = assets.includes(path)
  if (target?.isFile() && !aliasesAsset) {
    const linkedSources = await Promise.all(
      snapshot.project.assets
        .filter((asset) => asset.linkedSource)
        .map((asset) => resolveLinkedVideo(root, asset).catch(() => null)),
    )
    for (const asset of new Set([...assets, ...linkedSources])) {
      if (!asset) continue
      const entry = await lstat(asset).catch(() => null)
      if (entry && target.dev === entry.dev && target.ino === entry.ino) {
        aliasesAsset = true
        break
      }
    }
  }
  if ((target && !target.isFile()) || aliasesAsset)
    throw new EmperorError(
      '请选择另一个位置，工程素材不能用作导出目标。',
      'invalid_export_destination',
    )
  const identity = target
    ? [target.dev, target.ino, target.size, target.mtimeMs].join(':')
    : null
  return { path, identity }
}

async function atomicPlaceOutput(
  output: string,
  destination: string,
  identity: string | null,
): Promise<number> {
  if (identity === null) {
    try {
      await link(output, destination)
    } catch (cause) {
      const code = (cause as NodeJS.ErrnoException).code
      if (
        code === 'ENOTSUP' ||
        code === 'EPERM' ||
        code === 'EXDEV' ||
        code === 'EOPNOTSUPP'
      ) {
        await rename(output, destination)
      } else {
        throw cause
      }
    }
  } else {
    await rename(output, destination)
  }
  return (await lstat(destination)).size
}

async function encodeOriginalAudio(
  options: RenderVideoOptions,
  mix: ReturnType<typeof originalMixInputs>,
  duration: number,
  output: string,
  format: ExportAudioFormat,
  ceiling?: number,
  range?: ReviewFrameRange,
) {
  const graph = [
    ...mix.filters,
    ...mixFilters(
      mix.channels,
      range ? range.endFrame / range.fps : duration,
      ceiling,
    ),
    ...(range ? [trimReviewAudio('[audio]', range)] : []),
  ]
  const graphPath = join(dirname(output), 'audio-filters.txt')
  await writeFile(graphPath, graph.join(';\n'))
  await withFilterGraphFile((option) =>
    run(
      options.ffmpegPath,
      [
        '-nostdin',
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        ...mix.inputs,
        option,
        graphPath,
        '-map',
        range ? '[reviewaudio]' : '[audio]',
        '-t',
        time(duration),
        '-vn',
        ...audioEncodeArgs(format),
        output,
      ],
      options.signal,
      dirname(output),
    ),
  )
}

async function renderAudioOnly(
  snapshot: VideoProjectResult,
  options: RenderVideoOptions,
  audioDestination: string,
  audioFormat: ExportAudioFormat,
  startedAt: number,
): Promise<{
  path: string
  sizeBytes: number
  masterAudio?: MasterAudioCalibration
}> {
  const { signal } = options
  const { project } = snapshot
  const layout = timelineLayout(project)
  const target = await destinationPath(snapshot, audioDestination, [
    '.mp3',
    '.wav',
    '.m4a',
  ])
  const files = await inspectMixFiles(snapshot, options.ffmpegPath, signal)
  checkCancelled(signal)
  const staging = await createEditingStaging(dirname(target.path))
  const temporary = staging.path
  let masterAudio: MasterAudioCalibration | undefined
  try {
    const tempOut = join(temporary, `audio-out.${audioFormat}`)
    options.onProgress?.(20, {
      phase: 'audio',
      elapsedMs: Date.now() - startedAt,
      etaMs: null,
    })
    if (project.masterLoudness) {
      const mixPath = join(temporary, 'master.m4a')
      masterAudio = await analyzeMix(
        snapshot,
        options.ffmpegPath,
        files,
        temporary,
        signal,
        mixPath,
      )
      await run(
        options.ffmpegPath,
        [
          '-nostdin',
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-i',
          mixPath,
          '-map',
          '0:a:0',
          '-t',
          time(layout.totalDuration),
          '-vn',
          ...audioEncodeArgs(audioFormat),
          tempOut,
        ],
        signal,
        temporary,
      )
    } else {
      const mix = originalMixInputs(snapshot, files, layout)
      await encodeMixAtSafePeak(
        options.ffmpegPath,
        tempOut,
        hasOverlappingMix(snapshot, files, layout),
        signal,
        (ceiling) =>
          encodeOriginalAudio(
            options,
            mix,
            layout.totalDuration,
            tempOut,
            audioFormat,
            ceiling,
          ),
      )
    }
    checkCancelled(signal)
    if (!(await lstat(tempOut)).size)
      throw new EmperorError('音频导出没有生成可用文件。', 'export_failed')
    const sizeBytes = await atomicPlaceOutput(
      tempOut,
      target.path,
      target.identity,
    )
    return { path: target.path, sizeBytes, masterAudio }
  } finally {
    await staging.close()
  }
}

async function renderVideoDelivery(
  snapshot: VideoProjectResult,
  options: RenderVideoOptions,
): Promise<VideoExportResult> {
  const parent = await realpath(dirname(options.destination))
  const extension = extname(options.destination).toLowerCase()
  const title =
    basename(options.destination, extname(options.destination)).replace(
      /^\.+$/,
      '',
    ) || '导出'
  const staging = await createEditingStaging(parent)
  try {
    const payload = join(staging.path, 'delivery')
    await mkdir(payload)
    const videoName = title + extension
    const audio = options.audioExport
    const audioName = audio?.enabled ? `${title}.${audio.format}` : undefined
    const cover = await readProjectCoverFile(snapshot.projectPath)
    const coverBytes = cover ? await readFile(cover) : undefined
    const mediaType = coverBytes && referenceImageMediaType(coverBytes)
    const coverExt =
      mediaType === 'image/png'
        ? 'png'
        : mediaType === 'image/jpeg'
          ? 'jpg'
          : mediaType === 'image/webp'
            ? 'webp'
            : coverBytes?.toString('ascii', 0, 4) === 'GIF8'
              ? 'gif'
              : undefined
    const coverName =
      coverExt && coverBytes && imageDimensions(coverBytes)
        ? `封面.${coverExt}`
        : undefined
    if (coverName && coverBytes)
      await writeFile(join(payload, coverName), coverBytes)

    const result = await renderVideoFiles(snapshot, {
      ...options,
      destination: join(payload, videoName),
      ...(audio?.enabled && audioName
        ? { audioExport: { ...audio, destination: join(payload, audioName) } }
        : {}),
      recordWorkspaceOutput: false,
      onProgress: (percent, meta) =>
        options.onProgress?.(Math.min(99, percent), meta),
    })
    checkCancelled(options.signal)
    // Reserve a fresh name across windows before publishing the complete
    // directory. On macOS/Linux rename replaces our empty reservation.
    let folder = join(parent, title)
    for (let suffix = 2; ; suffix++) {
      try {
        await mkdir(folder)
        break
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
        folder = join(parent, `${title} (${suffix})`)
      }
    }
    try {
      checkCancelled(options.signal)
      await rename(payload, folder)
    } catch (error) {
      await rmdir(folder).catch(() => {})
      throw error
    }
    const path = join(folder, videoName)
    const audioPath = audioName ? join(folder, audioName) : undefined
    const srtPath = result.srtPath
      ? join(folder, basename(result.srtPath))
      : undefined
    if (options.recordWorkspaceOutput) {
      for (const file of [
        path,
        audioPath,
        srtPath,
        coverName && join(folder, coverName),
      ]) {
        if (!file) continue
        await recordWorkspaceOutput(snapshot, file).catch(
          (error: NodeJS.ErrnoException) => {
            logger.warn('Video export receipt could not be saved', {
              code: error.code,
            })
          },
        )
      }
    }
    options.onProgress?.(100)
    return {
      ...result,
      path,
      deliveryFolder: folder,
      ...(audioPath ? { audioPath } : {}),
      ...(srtPath ? { srtPath } : {}),
    }
  } finally {
    await staging.close()
  }
}

export async function renderVideoProject(
  snapshot: VideoProjectResult,
  options: RenderVideoOptions,
): Promise<VideoExportResult> {
  checkCancelled(options.signal)
  if (
    options.reviewRange &&
    (options.picturePreview ||
      options.deliveryFolder ||
      options.exportVideo === false ||
      options.audioExport?.enabled ||
      options.exportSrt)
  )
    throw new EmperorError(
      '区间审片仅输出带混音的视频，不能与其他交付选项合用。',
      'invalid_export_range',
    )
  return options.deliveryFolder && options.exportVideo !== false
    ? renderVideoDelivery(snapshot, options)
    : renderVideoFiles(snapshot, options)
}

async function renderVideoFiles(
  snapshot: VideoProjectResult,
  options: RenderVideoOptions,
): Promise<VideoExportResult> {
  const startedAt = Date.now()
  const { signal } = options
  checkCancelled(signal)
  const { project } = snapshot
  const layout = timelineLayout(project)
  const manifest = await readProjectManifest(snapshot.projectPath)
  const settings =
    manifest?.projectId === project.projectId ? manifest.settings : undefined
  const FPS = options.fps ?? settings?.fps ?? DEFAULT_PROJECT_FPS
  const preview = options.picturePreview
  const reviewRange = options.reviewRange
    ? resolveReviewRange(options.reviewRange, layout.totalDuration, FPS)
    : undefined
  const frameFps = preview?.frameFps ?? MOTION_FPS
  const window = preview
    ? outputFrameRange(
        preview.startFrame / frameFps,
        preview.endFrame / frameFps,
        FPS,
      )
    : reviewRange
  const projectFrame = (frame: number) => outputFrameForMotion(frame, FPS)
  const boundaries = project.pictureTransitions?.length
    ? resolvePictureBoundaries(project).filter(
        ({ transition }) =>
          transition.kind === 'dissolve' &&
          (!window ||
            (projectFrame(transition.startFrame) < window.endFrame &&
              projectFrame(transition.endFrame) > window.startFrame)),
      )
    : []
  // Include both operands of every dissolve straddling the selection.
  const paintStart = Math.min(
    window?.startFrame ?? 0,
    ...boundaries.map((b) => projectFrame(b.transition.startFrame)),
  )
  const paintEnd = Math.max(
    window?.endFrame ?? firstOutputFrame(layout.totalDuration, FPS),
    ...boundaries.map((b) => projectFrame(b.transition.endFrame)),
  )
  const layers = (project.motionScenes ?? [])
    .map((scene) => ({
      scene,
      frameRange: {
        startFrame: Math.max(paintStart, projectFrame(scene.startFrame)),
        endFrame: Math.min(
          paintEnd,
          projectFrame(scene.startFrame + scene.durationFrames),
        ),
      },
    }))
    .filter(({ frameRange }) => frameRange.startFrame < frameRange.endFrame)
  const scenes = layers.map(({ scene }) => scene)
  const exportVideo = options.exportVideo !== false
  const audioOpt = options.audioExport

  const emitProgress = (
    percent: number,
    phase: ExportProgressMeta['phase'],
  ) => {
    const elapsedMs = Date.now() - startedAt
    const etaMs =
      percent > 2 && percent < 100
        ? Math.round((elapsedMs * (100 - percent)) / percent)
        : null
    options.onProgress?.(percent, { phase, elapsedMs, etaMs })
  }

  if (!exportVideo) {
    if (!audioOpt?.enabled)
      throw new EmperorError(
        '请至少选择视频导出或音频导出。',
        'invalid_export_options',
      )
    if (!layout.clips.length)
      throw new EmperorError(
        '请先添加需要导出音频的片段。',
        'empty_video_project',
      )
    const audioRes = await renderAudioOnly(
      snapshot,
      options,
      audioOpt.destination ?? options.destination,
      audioOpt.format,
      startedAt,
    )
    const srtPath = await writeSrtCompanion(snapshot, audioRes.path, options)
    if (options.recordWorkspaceOutput) {
      for (const file of [audioRes.path, srtPath]) {
        if (!file) continue
        await recordWorkspaceOutput(snapshot, file).catch((error: unknown) => {
          logger.warn('Video export receipt could not be saved', {
            code: (error as NodeJS.ErrnoException).code,
          })
        })
      }
    }
    emitProgress(100, 'audio')
    return {
      path: audioRes.path,
      audioPath: audioRes.path,
      ...(srtPath ? { srtPath } : {}),
      sizeBytes: audioRes.sizeBytes,
      duration: layout.totalDuration,
      bodyDuration: layout.totalDuration,
      brandOutro: false,
      revision: project.revision,
      ...(audioRes.masterAudio && { masterAudio: audioRes.masterAudio }),
    }
  }

  if (scenes.some((scene) => scene.anchor?.status === 'lost'))
    throw new EmperorError(
      '有动效失去了原声绑定，请重新绑定或删除后再导出。',
      'motion_anchor_lost',
    )
  if (scenes.length && !options.renderMotionFrame)
    throw new EmperorError(
      '当前宿主未提供动效绘制。',
      'motion_renderer_unavailable',
    )
  if (layout.totalDuration <= 0)
    throw new EmperorError('请先添加需要导出的片段。', 'empty_video_project')
  if (!preview) assertVideoFrameDurations(project, FPS)
  const brandOutro =
    !window &&
    (options.brandOutro ?? settings?.defaultExport.brandOutro ?? true)
  const containerExt =
    options.format === 'mov' ||
    extname(options.destination).toLowerCase() === '.mov'
      ? 'mov'
      : 'mp4'
  const target = await destinationPath(snapshot, options.destination, [
    '.mp4',
    '.mov',
  ])
  const destination = target.path
  const files = await inspectMixFiles(snapshot, options.ffmpegPath, signal)
  let masterAudio: MasterAudioCalibration | undefined
  checkCancelled(signal)
  const staging = await createEditingStaging(dirname(destination))
  const temporary = staging.path
  const canvasSize = resolveCanvasSize(project.canvas)
  const outputDuration = window
    ? (window.endFrame - window.startFrame) / FPS
    : finalVideoDuration(layout.totalDuration, FPS, brandOutro)
  const resolutionPreset: ExportResolutionPreset =
    options.resolutionPreset ?? 'canvas'
  const targetDimensions = resolveExportDimensions(
    project.canvas,
    resolutionPreset,
  )
  const maxDimension =
    preview?.maxDimension ?? options.reviewRange?.maxDimension
  const previewScale = maxDimension
    ? Math.min(
        1,
        maxDimension /
          Math.max(targetDimensions.width, targetDimensions.height),
      )
    : 1
  const WIDTH = Math.max(
    2,
    Math.round((targetDimensions.width * previewScale) / 2) * 2,
  )
  const HEIGHT = Math.max(
    2,
    Math.round((targetDimensions.height * previewScale) / 2) * 2,
  )
  const codec = options.codec ?? 'h264'
  const quality = options.quality ?? 'high'
  const scaleRatio = WIDTH / canvasSize.width
  const blurBackdrop = canvasSize.backdrop === 'blur'
  const bodyFrames = firstOutputFrame(layout.totalDuration, FPS)
  let videoSizeBytes = 0
  try {
    emitProgress(1, 'preparing')
    const inputs: string[] = []
    const filters = [
      `color=0x${project.canvas.background.slice(1)}:${WIDTH}x${HEIGHT}:${FPS},trim=end_frame=${bodyFrames}[picture0]`,
    ]
    const audioChannels: string[] = []
    const assets = new Map(project.assets.map((asset) => [asset.id, asset]))
    const cameras = project.cameraClips ?? []
    const outputCanvas = { width: WIDTH, height: HEIGHT }
    const colorPlane = (color: string) =>
      `color=c=${color}:s=${WIDTH}x${HEIGHT}:r=${FPS},trim=end_frame=${bodyFrames},format=yuva444p`
    const clipBoxes = new Map<
      string,
      { x: number; y: number; width: number; height: number }
    >()
    const sources = layout.clips.map((entry) => {
      const clip = project.clips[entry.index]!
      const asset = assets.get(clip.assetId)!
      const file = files.get(asset.id)!
      return {
        clip,
        kind: asset.kind,
        path: file.path,
        duration: entry.duration,
        audible:
          !preview &&
          !project.masterLoudness &&
          file.audio &&
          !clip.muted &&
          clip.volume > 0,
      }
    })
    // The canvas/overlay filter graph drops primaries and transfer metadata.
    // Only propagate the tag if every input picture agrees. Never relabel HDR.
    const pictures = sources.filter((s) => s.kind !== 'audio')
    const rec709 =
      pictures.length > 0 &&
      pictures.every((s) => files.get(s.clip.assetId)?.rec709)
    const clipInputs = buildClipInputs(sources, FPS)
    inputs.push(...clipInputs.args)
    filters.push(...clipInputs.filters)
    for (const [input, entry] of layout.clips.entries()) {
      const { clip, audible } = sources[input]!
      const asset = assets.get(clip.assetId)!
      const streams = clipInputs.streams[input]!
      if (asset.kind === 'audio') {
        filters.push(`[picture${input}]null[picture${input + 1}]`)
      } else {
        const firstFrame = firstOutputFrame(entry.start, FPS)
        const pastLastFrame = firstOutputFrame(entry.end, FPS)
        const gate = `gte(n,${firstFrame})*lt(n,${pastLastFrame})`
        const retime = videoRetimeFilter(clip, FPS, streams.offset)
        const position = `settb=1/${FPS},setpts=PTS+${firstFrame}`
        const width = Math.round((WIDTH * clip.transform.scale) / 2) * 2
        const height = Math.round((HEIGHT * clip.transform.scale) / 2) * 2
        const cover = project.canvas.fit === 'cover'
        const x = time((WIDTH * clip.transform.x) / 100)
        const y = time((HEIGHT * clip.transform.y) / 100)

        // Track rendered content rectangle so stage_pip crops purely inside the video pixels.
        let renderedW = width
        let renderedH = height
        if (!cover && asset.width && asset.height) {
          const assetAspect = asset.width / asset.height
          const targetAspect = width / height
          if (assetAspect > targetAspect) {
            renderedW = width
            renderedH = Math.max(2, Math.round(width / assetAspect / 2) * 2)
          } else {
            renderedH = height
            renderedW = Math.max(2, Math.round((height * assetAspect) / 2) * 2)
          }
        }
        clipBoxes.set(clip.id, {
          x: Math.max(
            0,
            Math.round(
              (WIDTH - renderedW) / 2 + (WIDTH * clip.transform.x) / 100,
            ),
          ),
          y: Math.max(
            0,
            Math.round(
              (HEIGHT - renderedH) / 2 + (HEIGHT * clip.transform.y) / 100,
            ),
          ),
          width: Math.min(WIDTH, renderedW),
          height: Math.min(HEIGHT, renderedH),
        })

        const needsBlur =
          blurBackdrop &&
          !cover &&
          Boolean(asset.width && asset.height) &&
          Math.abs(asset.width! / asset.height! - WIDTH / HEIGHT) > 0.05
        const scaling = [
          `scale=${width}:${height}:force_original_aspect_ratio=${cover ? 'increase' : 'decrease'}:force_divisible_by=2`,
          ...(cover ? [`crop=${width}:${height}`] : []),
        ]
        const clipCameras = cameras.filter(
          (c) => c.target.kind === 'clip' && c.target.clipId === clip.id,
        )
        if (clipCameras.length) {
          let foreground = streams.video
          let background = `[picture${input}]`
          if (needsBlur) {
            const outsideWindows = clipCameras
              .filter((c) => c.from.window || c.to.window)
              .map(
                (c) =>
                  `*not(between(n,${firstOutputFrame(c.start, FPS)},${firstOutputFrame(c.end, FPS) - 1}))`,
              )
              .join('')
            filters.push(
              `${foreground}split[rawbg${input}][rawfg${input}]`,
              `[rawbg${input}]${retime},scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase:force_divisible_by=2,crop=${WIDTH}:${HEIGHT},gblur=sigma=24,eq=brightness=-0.12,setsar=1,${position}[clipbg${input}]`,
              `${background}[clipbg${input}]overlay=enable='${gate}${outsideWindows}'[picbg${input}]`,
            )
            foreground = `[rawfg${input}]`
            background = `[picbg${input}]`
          }
          filters.push(
            `${colorPlane('black@0')}[camclear${input}]`,
            `${foreground}${retime},${scaling.join(',')},setsar=1,format=yuva444p,${position}[clip${input}]`,
            `[camclear${input}][clip${input}]overlay=x='(W-w)/2+(${x})':y='(H-h)/2+(${y})':format=auto:enable='${gate}'[camsource${input}]`,
          )
          const warped = appendCameraFilters(
            filters,
            `[camsource${input}]`,
            `clipcam${input}`,
            clipCameras,
            outputCanvas,
            FPS,
            layout.totalDuration,
            fittedPictureRect(
              outputCanvas,
              asset,
              project.canvas.fit,
              clip.transform,
            ),
          )
          filters.push(
            `${background}${warped}overlay=eof_action=pass[picture${input + 1}]`,
          )
        } else if (needsBlur) {
          filters.push(
            `${streams.video}${retime},split[rawbg${input}][rawfg${input}]`,
            `[rawbg${input}]scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase:force_divisible_by=2,crop=${WIDTH}:${HEIGHT},gblur=sigma=24,eq=brightness=-0.12,setsar=1,format=yuva420p,${position}[clipbg${input}]`,
            `[rawfg${input}]${scaling.join(',')},setsar=1,format=yuva420p,${position}[clip${input}]`,
            `[picture${input}][clipbg${input}]overlay=0:0:eof_action=repeat:repeatlast=1:enable='${gate}'[picbg${input}]`,
            `[picbg${input}][clip${input}]overlay=x='(W-w)/2+(${x})':y='(H-h)/2+(${y})':eof_action=repeat:repeatlast=1:enable='${gate}'[picture${input + 1}]`,
          )
        } else {
          filters.push(
            `${streams.video}${retime},${scaling.join(',')},setsar=1,format=yuva420p,${position}[clip${input}]`,
          )
          filters.push(
            `[picture${input}][clip${input}]overlay=x='(W-w)/2+(${x})':y='(H-h)/2+(${y})':eof_action=repeat:repeatlast=1:enable='${gate}'[picture${input + 1}]`,
          )
        }
      }
      if (audible) {
        const ranges = duckingRanges(
          project,
          clip,
          (id) => !!files.get(id)?.audio,
        )
        filters.push(clipAudioFilter(input, clip, entry, streams.audio, ranges))
        audioChannels.push(`[audio${input}]`)
      }
    }
    let lastPicture = `[picture${layout.clips.length}]`
    const mainCameras = cameras.filter((c) => c.target.kind === 'main')
    if (mainCameras.length) {
      const warped = appendCameraFilters(
        filters,
        lastPicture,
        'maincam',
        mainCameras,
        outputCanvas,
        FPS,
        layout.totalDuration,
      )
      filters.push(
        `${colorPlane('0x' + project.canvas.background.slice(1))}[mainback]`,
        `[mainback]${warped}overlay=eof_action=pass[mainpicture]`,
      )
      lastPicture = '[mainpicture]'
    }
    let nextInput = clipInputs.count
    const annotations = project.annotations ?? []
    const overlays = [
      ...annotations.filter((a) => a.kind === 'zoom'),
      ...layers.map(({ scene, frameRange }, index) => ({
        kind: 'motion' as const,
        scene,
        frameRange,
        index,
      })),
      ...annotations.filter((a) => a.kind === 'box'),
    ]
    const motionFrames = layers.reduce(
      (total, { scene, frameRange }) =>
        total +
        (frameRange.endFrame - frameRange.startFrame) *
          (normalizeMotionMode(scene.mode) === 'stage_pip' &&
          scene.objects.some((object) => object.layer === 'foreground')
            ? 2
            : 1),
      0,
    )
    let finishedFrames = 0
    for (const [i, a] of overlays.entries()) {
      if (a.kind === 'motion') {
        const { scene, frameRange, index } = a
        const mode = normalizeMotionMode(scene.mode)
        const sceneAssets = scene.assets?.length
          ? await options.resolveMotionAssets?.(scene, signal)
          : undefined
        const start = scene.startFrame
        const end = start + scene.durationFrames
        const paintFrom = frameRange.startFrame
        const paintCount = frameRange.endFrame - paintFrom
        const frameGate = (from: number, to: number) =>
          `enable='gte(n,${projectFrame(from)})*lt(n,${projectFrame(to)})'`
        const gate = frameGate(start, end)

        if (mode === 'stage_pip' && scene.pip) {
          const underPath = join(temporary, `motion-${index}-under.mov`)
          await renderMotionLayer(
            scene,
            underPath,
            options.ffmpegPath,
            options.renderMotionFrame!,
            signal,
            (count) =>
              emitProgress(
                Math.floor((65 * (finishedFrames + count)) / motionFrames),
                'motion',
              ),
            {
              canvas: { width: WIDTH, height: HEIGHT },
              layerFilter: 'under-pip',
              outputFps: FPS,
              frameRange,
              ...(sceneAssets ? { assets: sceneAssets } : {}),
            },
          )
          finishedFrames += paintCount
          const underInput = nextInput++
          inputs.push('-protocol_whitelist', 'file,pipe', '-i', underPath)

          const targetRect = resolveMotionPipRect(scene.pip, {
            width: WIDTH,
            height: HEIGHT,
          })
          const sceneStartSec = start / MOTION_FPS
          const trackIndexById = new Map(
            project.tracks.map((track) => [track.id, track.index]),
          )
          const overlappingClip = layout.clips
            .filter(
              (entry) =>
                entry.start <= sceneStartSec + 0.05 &&
                entry.end > sceneStartSec &&
                assets.get(project.clips[entry.index]!.assetId)?.kind !==
                  'audio',
            )
            .sort(
              (a, b) =>
                (trackIndexById.get(b.trackId) ?? 0) -
                (trackIndexById.get(a.trackId) ?? 0),
            )[0]
          const box = (overlappingClip &&
            clipBoxes.get(overlappingClip.clipId)) ?? {
            x: 0,
            y: 0,
            width: WIDTH,
            height: HEIGHT,
          }

          // Build framing segments covering [start, end) so per-segment
          // sourceCrop/focus changes export identically to preview.
          const sortedSegments = [...(scene.pip.framingSegments ?? [])].sort(
            (a, b) => a.startFrame - b.startFrame,
          )
          const rawSegments = sortedSegments
            .map((seg, segIdx) => {
              const segStart = Math.max(
                start,
                start + (seg.startFrame - scene.sourceInFrame),
              )
              const nextSeg = sortedSegments[segIdx + 1]
              const segEnd = nextSeg
                ? Math.min(
                    end,
                    start + (nextSeg.startFrame - scene.sourceInFrame),
                  )
                : end
              return {
                from: segStart,
                to: segEnd,
                localFrame: seg.startFrame,
              }
            })
            .filter((seg) => seg.to > seg.from)

          const framingSpans: Array<{
            from: number
            to: number
            localFrame: number
          }> = []
          let cursor = start
          for (const seg of rawSegments) {
            if (seg.from > cursor) {
              framingSpans.push({
                from: cursor,
                to: seg.from,
                localFrame: scene.sourceInFrame + (cursor - start),
              })
            }
            const spanStart = Math.max(cursor, seg.from)
            if (seg.to > spanStart) {
              framingSpans.push({
                from: spanStart,
                to: seg.to,
                localFrame: seg.localFrame,
              })
              cursor = seg.to
            }
          }
          if (cursor < end || framingSpans.length === 0) {
            framingSpans.push({
              from: cursor,
              to: end,
              localFrame: scene.sourceInFrame + (cursor - start),
            })
          }

          const transition = scene.pip.transition
          const fadeInSec =
            transition?.kind === 'scale-fade' && (transition.inFrames ?? 0) > 0
              ? (transition.inFrames ?? 0) / MOTION_FPS
              : 0
          const fadeOutSec =
            transition?.kind === 'scale-fade' && (transition.outFrames ?? 0) > 0
              ? (transition.outFrames ?? 0) / MOTION_FPS
              : 0
          const fadeChain = [
            ...(fadeInSec > 0
              ? [
                  `fade=t=in:st=${time(start / MOTION_FPS)}:d=${time(fadeInSec)}:alpha=1`,
                ]
              : []),
            ...(fadeOutSec > 0
              ? [
                  `fade=t=out:st=${time(Math.max(start / MOTION_FPS, (end - (transition?.outFrames ?? 0)) / MOTION_FPS))}:d=${time(fadeOutSec)}:alpha=1`,
                ]
              : []),
          ].join(',')

          filters.push(
            `${lastPicture}split[pipbase${i}][pipraw${i}]`,
            `[${underInput}:v]format=rgba,settb=1/${FPS},setpts=PTS+${paintFrom}[motionu${index}]`,
            `[pipbase${i}][motionu${index}]overlay=eof_action=pass:${gate}[pipstage${i}]`,
          )

          let maskInput: number | null = null
          let frameInput: number | null = null
          if (options.renderPipAssets) {
            const pipAssets = await options.renderPipAssets(targetRect, signal)
            const maskPath = join(temporary, `pip-mask-${index}.png`)
            const framePath = join(temporary, `pip-frame-${index}.png`)
            await writeFile(maskPath, pipAssets.maskPng)
            await writeFile(framePath, pipAssets.framePng)
            maskInput = nextInput++
            inputs.push(
              '-loop',
              '1',
              '-framerate',
              String(FPS),
              '-t',
              time(layout.totalDuration),
              '-protocol_whitelist',
              'file,pipe',
              '-i',
              maskPath,
            )
            frameInput = nextInput++
            inputs.push(
              '-loop',
              '1',
              '-framerate',
              String(FPS),
              '-t',
              time(layout.totalDuration),
              '-protocol_whitelist',
              'file,pipe',
              '-i',
              framePath,
            )
            filters.push(
              `[${maskInput}:v]scale=${targetRect.width}:${targetRect.height},format=rgba,alphaextract[pipmask${i}]`,
            )
          }

          let stageStream = `[pipstage${i}]`
          const sceneHasCamera = cameras.some(
            (c) =>
              c.start < end / MOTION_FPS &&
              c.end > start / MOTION_FPS &&
              (c.target.kind !== 'presenter' || c.target.sceneId === scene.id),
          )
          if (sceneHasCamera) {
            const mask = `[pipmask${i}]`
            if (maskInput === null) {
              // A headless export may lack a host that paints the optional PiP bezel.
              const radius = Math.min(
                targetRect.radius,
                targetRect.width / 2,
                targetRect.height / 2,
              )
              filters.push(
                `color=white:s=${targetRect.width}x${targetRect.height}:r=${FPS}:d=${time(layout.totalDuration)},format=gray,geq=lum='255*lte(hypot(max(abs(X-W/2)-(W/2-${radius}),0),max(abs(Y-H/2)-(H/2-${radius}),0)),${radius})'${mask}`,
              )
            }
            const pictureAt = (seconds: number) => {
              const visual = layout.clips
                .filter(
                  (e) =>
                    e.start <= seconds + 1e-7 &&
                    seconds < e.end &&
                    assets.get(project.clips[e.index]!.assetId)?.kind !==
                      'audio',
                )
                .sort(
                  (a, b) =>
                    (trackIndexById.get(b.trackId) ?? 0) -
                    (trackIndexById.get(a.trackId) ?? 0),
                )[0]
              if (!visual) return { x: 0, y: 0, ...outputCanvas }
              const clip = project.clips[visual.index]!
              return fittedPictureRect(
                outputCanvas,
                assets.get(clip.assetId)!,
                project.canvas.fit,
                clip.transform,
              )
            }
            stageStream = appendPresenterCamera(
              filters,
              `presenter${i}`,
              scene,
              cameras,
              outputCanvas,
              FPS,
              pictureAt,
              `[pipraw${i}]`,
              stageStream,
              mask,
              frameInput === null ? null : `[${frameInput}:v]`,
            )
          } else if (framingSpans.length === 1) {
            const span = framingSpans[0]!
            const { sourceCrop, focus } = resolveMotionPipFraming(
              scene.pip,
              span.localFrame,
            )
            const crop = resolvePipSourceCropBox(
              box.width,
              box.height,
              targetRect.width,
              targetRect.height,
              sourceCrop,
              focus,
            )
            const cropX = Math.max(
              0,
              Math.min(WIDTH - crop.width, box.x + crop.x),
            )
            const cropY = Math.max(
              0,
              Math.min(HEIGHT - crop.height, box.y + crop.y),
            )
            filters.push(
              `[pipraw${i}]crop=${crop.width}:${crop.height}:${cropX}:${cropY},scale=${targetRect.width}:${targetRect.height},setsar=1,format=rgba${fadeChain ? ',' + fadeChain : ''}[pipscaled${i}]`,
            )
            let pipStream = `[pipscaled${i}]`
            if (maskInput !== null) {
              filters.push(
                `[pipscaled${i}][pipmask${i}]alphamerge[pipmasked${i}]`,
              )
              pipStream = `[pipmasked${i}]`
            }
            filters.push(
              `${stageStream}${pipStream}overlay=x=${targetRect.x}:y=${targetRect.y}:eof_action=pass:${gate}[pipcomp${i}]`,
            )
            stageStream = `[pipcomp${i}]`
          } else {
            const splitLabels = framingSpans
              .map((_, sIdx) => `[pipraw${i}s${sIdx}]`)
              .join('')
            filters.push(
              `[pipraw${i}]split=${framingSpans.length}${splitLabels}`,
            )
            if (maskInput !== null) {
              const maskSplits = framingSpans
                .map((_, sIdx) => `[pipmask${i}s${sIdx}]`)
                .join('')
              filters.push(
                `[pipmask${i}]split=${framingSpans.length}${maskSplits}`,
              )
            }
            for (const [sIdx, span] of framingSpans.entries()) {
              const { sourceCrop, focus } = resolveMotionPipFraming(
                scene.pip,
                span.localFrame,
              )
              const crop = resolvePipSourceCropBox(
                box.width,
                box.height,
                targetRect.width,
                targetRect.height,
                sourceCrop,
                focus,
              )
              const cropX = Math.max(
                0,
                Math.min(WIDTH - crop.width, box.x + crop.x),
              )
              const cropY = Math.max(
                0,
                Math.min(HEIGHT - crop.height, box.y + crop.y),
              )
              filters.push(
                `[pipraw${i}s${sIdx}]crop=${crop.width}:${crop.height}:${cropX}:${cropY},scale=${targetRect.width}:${targetRect.height},setsar=1,format=rgba${fadeChain ? ',' + fadeChain : ''}[pipscaled${i}s${sIdx}]`,
              )
              let pipStream = `[pipscaled${i}s${sIdx}]`
              if (maskInput !== null) {
                filters.push(
                  `[pipscaled${i}s${sIdx}][pipmask${i}s${sIdx}]alphamerge[pipmasked${i}s${sIdx}]`,
                )
                pipStream = `[pipmasked${i}s${sIdx}]`
              }
              const spanGate = frameGate(span.from, span.to)
              const outLabel =
                sIdx === framingSpans.length - 1
                  ? `[pipcomp${i}]`
                  : `[pipcomp${i}s${sIdx}]`
              filters.push(
                `${stageStream}${pipStream}overlay=x=${targetRect.x}:y=${targetRect.y}:eof_action=pass:${spanGate}${outLabel}`,
              )
              stageStream = outLabel
            }
          }

          let composed = stageStream
          if (frameInput !== null && !sceneHasCamera) {
            filters.push(
              `[${frameInput}:v]format=rgba${fadeChain ? ',' + fadeChain : ''}[pipbezel${i}]`,
              `${composed}[pipbezel${i}]overlay=x=${targetRect.x}:y=${targetRect.y}:eof_action=pass:${gate}[pipframed${i}]`,
            )
            composed = `[pipframed${i}]`
          }

          if (scene.objects.some((object) => object.layer === 'foreground')) {
            const overPath = join(temporary, `motion-${index}-over.mov`)
            await renderMotionLayer(
              scene,
              overPath,
              options.ffmpegPath,
              options.renderMotionFrame!,
              signal,
              (count) =>
                options.onProgress?.(
                  Math.floor((65 * (finishedFrames + count)) / motionFrames),
                ),
              {
                canvas: { width: WIDTH, height: HEIGHT },
                layerFilter: 'over-pip',
                outputFps: FPS,
                frameRange,
                ...(sceneAssets ? { assets: sceneAssets } : {}),
              },
            )
            finishedFrames += paintCount
            const overInput = nextInput++
            inputs.push('-protocol_whitelist', 'file,pipe', '-i', overPath)
            filters.push(
              `[${overInput}:v]format=rgba,settb=1/${FPS},setpts=PTS+${paintFrom}[motiono${index}]`,
              `${composed}[motiono${index}]overlay=eof_action=pass:${gate}[anno${i}]`,
            )
          } else {
            filters.push(`${composed}null[anno${i}]`)
          }
          lastPicture = `[anno${i}]`
          continue
        }

        const path = join(temporary, `motion-${index}.mov`)
        await renderMotionLayer(
          scene,
          path,
          options.ffmpegPath,
          options.renderMotionFrame!,
          signal,
          (count) =>
            emitProgress(
              Math.floor((65 * (finishedFrames + count)) / motionFrames),
              'motion',
            ),
          {
            canvas: { width: WIDTH, height: HEIGHT },
            layerFilter: 'all',
            outputFps: FPS,
            frameRange,
            ...(sceneAssets ? { assets: sceneAssets } : {}),
          },
        )
        finishedFrames += paintCount
        const motionInput = nextInput++
        inputs.push('-protocol_whitelist', 'file,pipe', '-i', path)
        // Align both the alpha stream and the overlay gate to project seconds.
        filters.push(
          `[${motionInput}:v]format=rgba,settb=1/${FPS},setpts=PTS+${paintFrom}[motion${index}]`,
          `${lastPicture}[motion${index}]overlay=eof_action=pass:${gate}[anno${i}]`,
        )
        lastPicture = `[anno${i}]`
        continue
      }
      const enabled = `enable='gte(t,${time(a.start)})*lt(t,${time(a.end)})'`
      if (a.kind === 'box') {
        const boxThickness = Math.max(2, Math.round(5 * scaleRatio))
        filters.push(
          `${lastPicture}drawbox=x=${a.x * WIDTH}:y=${a.y * HEIGHT}:w=${a.width * WIDTH}:h=${a.height * HEIGHT}:color=0x${a.color.slice(1)}:t=${boxThickness}:${enabled}[anno${i}]`,
        )
      } else {
        const v = zoomViewport(a)
        const cropW = Math.max(
          2,
          Math.min(WIDTH, Math.round((WIDTH * v.size) / 2) * 2),
        )
        const cropH = Math.max(
          2,
          Math.min(HEIGHT, Math.round((HEIGHT * v.size) / 2) * 2),
        )
        const cropX = Math.max(
          0,
          Math.min(WIDTH - cropW, Math.round(WIDTH * v.x)),
        )
        const cropY = Math.max(
          0,
          Math.min(HEIGHT - cropH, Math.round(HEIGHT * v.y)),
        )
        filters.push(
          `${lastPicture}split[base${i}][region${i}]`,
          `[region${i}]crop=${cropW}:${cropH}:${cropX}:${cropY},scale=${WIDTH}:${HEIGHT},setsar=1[zoom${i}]`,
          `[base${i}][zoom${i}]overlay=0:0:${enabled}[anno${i}]`,
        )
      }
      lastPicture = `[anno${i}]`
    }
    lastPicture = appendPictureDissolves(filters, lastPicture, boundaries, FPS)
    const hiddenCaptionIntervals = scenes
      .filter((scene) => scene.hideProjectCaptions)
      .map((scene) => ({
        start: scene.startFrame / MOTION_FPS,
        end: (scene.startFrame + scene.durationFrames) / MOTION_FPS,
      }))
    if (layout.subtitles.length) {
      await writeFile(
        join(temporary, 'captions.ass'),
        captionAss(
          layout.subtitles,
          project.captionStyle,
          false,
          canvasSize,
          hiddenCaptionIntervals,
          FPS,
        ),
      )
      filters.push(
        `${lastPicture}subtitles=filename=captions.ass,format=yuv420p[video]`,
      )
    } else {
      filters.push(`${lastPicture}format=yuv420p[video]`)
    }
    let videoMap = '[video]'
    if (brandOutro) {
      const outro = brandOutroGraph(
        WIDTH,
        HEIGHT,
        FPS,
        nextInput,
        options.brandOutroDirectory,
      )
      nextInput += 2
      inputs.push(...outro.inputs)
      filters.push(
        ...outro.filters,
        '[video][outro]concat=n=2:v=1:a=0[finalvideo]',
      )
      videoMap = '[finalvideo]'
    }
    let audioMap = '[audio]'
    if (window) {
      filters.push(
        `[video]trim=start_frame=${window.startFrame}:end_frame=${window.endFrame},setpts=PTS-STARTPTS[previewvideo]`,
      )
      videoMap = '[previewvideo]'
    }
    if (!preview && project.masterLoudness) {
      const mixPath = join(temporary, 'master.m4a')
      masterAudio = await analyzeMix(
        snapshot,
        options.ffmpegPath,
        files,
        temporary,
        signal,
        mixPath,
      )
      // Copy the verified AAC packets unchanged. Their stream ends with the
      // body, so the remaining video plays silently without a lossy re-encode.
      audioMap = `${nextInput}:a:0`
      inputs.push('-i', mixPath)
      if (reviewRange)
        filters.push(trimReviewAudio(`[${audioMap}]`, reviewRange))
    }
    if (reviewRange) audioMap = '[reviewaudio]'
    const output = join(temporary, `output.${containerExt}`)
    const bitrateBps = resolveVideoBitrateBps(
      WIDTH,
      HEIGHT,
      FPS,
      codec,
      quality,
    )
    const tryHw =
      options.preferHardwareEncoding ?? process.platform === 'darwin'
    const runEncodePass = async (hardware: boolean) => {
      let progressBuffer = ''
      let lastPercent = -1
      await withFilterGraphFile((option) =>
        run(
          options.ffmpegPath,
          [
            '-nostdin',
            '-hide_banner',
            '-loglevel',
            'error',
            '-y',
            '-filter_complex_threads',
            '2',
            ...inputs,
            option,
            'filters.txt',
            '-map',
            videoMap,
            ...(preview && window
              ? [
                  '-an',
                  '-r',
                  String(FPS),
                  '-frames:v',
                  String(window.endFrame - window.startFrame),
                ]
              : ['-map', audioMap, '-t', time(outputDuration)]),
            ...videoEncoderArgs(codec, quality, bitrateBps, hardware),
            ...(rec709
              ? [
                  '-colorspace',
                  'bt709',
                  '-color_trc',
                  'bt709',
                  '-color_primaries',
                  'bt709',
                  '-bsf:v',
                  codec +
                    '_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
                ]
              : []),
            '-pix_fmt',
            'yuv420p',
            '-threads',
            '4',
            '-c:a',
            ...(masterAudio && !reviewRange
              ? ['copy']
              : ['aac', '-b:a', '192k']),
            '-movflags',
            '+faststart',
            '-progress',
            'pipe:1',
            output,
          ],
          signal,
          temporary,
          (chunk) => {
            progressBuffer += chunk
            const lines = progressBuffer.split('\n')
            progressBuffer = lines.pop() ?? ''
            for (const line of lines) {
              if (!line.startsWith('out_time_us=')) continue
              const timestamp = Number(line.slice('out_time_us='.length))
              if (!Number.isFinite(timestamp)) continue
              const percent = Math.max(
                0,
                Math.min(
                  99,
                  Math.floor(
                    (motionFrames ? 65 : 0) +
                      ((motionFrames ? 0.35 : 1) * timestamp) /
                        10_000 /
                        outputDuration,
                  ),
                ),
              )
              if (percent > lastPercent) emitProgress(percent, 'encoding')
              lastPercent = percent
            }
          },
        ),
      )
    }
    const mixOriginal = !preview && !project.masterLoudness
    await encodeMixAtSafePeak(
      options.ffmpegPath,
      output,
      mixOriginal && hasOverlappingMix(snapshot, files, layout),
      signal,
      async (ceiling, retry) => {
        if (retry) {
          // Re-encode the original mix, keeping the video packets and the silent outro.
          const audio = join(temporary, 'limited.m4a')
          const remuxed = join(temporary, `limited.${containerExt}`)
          await encodeOriginalAudio(
            options,
            originalMixInputs(snapshot, files, layout),
            outputDuration,
            audio,
            'm4a',
            ceiling,
            reviewRange,
          )
          await run(
            options.ffmpegPath,
            [
              '-nostdin',
              '-hide_banner',
              '-loglevel',
              'error',
              '-y',
              '-i',
              output,
              '-i',
              audio,
              '-map',
              '0:v:0',
              '-map',
              '1:a:0',
              '-c',
              'copy',
              '-movflags',
              '+faststart',
              remuxed,
            ],
            signal,
            temporary,
          )
          await rename(remuxed, output)
          return
        }
        const graph = mixOriginal
          ? [
              ...filters,
              ...mixFilters(audioChannels, undefined, ceiling),
              ...(reviewRange ? [trimReviewAudio('[audio]', reviewRange)] : []),
            ]
          : filters
        await writeFile(join(temporary, 'filters.txt'), graph.join(';\n'))
        if (tryHw) {
          try {
            await runEncodePass(true)
          } catch (cause) {
            if (signal?.aborted) throw cause
            logger.warn(
              'Hardware video export failed, falling back to software encoder',
              {
                codec,
                message: cause instanceof Error ? cause.message : String(cause),
              },
            )
            await runEncodePass(false)
          }
        } else {
          await runEncodePass(false)
        }
      },
    )
    checkCancelled(signal)
    const encodedSize = (await lstat(output)).size
    if (!encodedSize)
      throw new EmperorError('导出没有生成可用的视频文件。', 'export_failed')
    const finalTarget = await destinationPath(snapshot, destination, [
      '.mp4',
      '.mov',
    ])
    if (
      finalTarget.path !== target.path ||
      finalTarget.identity !== target.identity
    )
      throw new EmperorError(
        '导出位置在渲染期间发生了变化，请重新选择。',
        'invalid_export_destination',
      )
    checkCancelled(signal)
    videoSizeBytes = await atomicPlaceOutput(
      output,
      destination,
      target.identity,
    )
  } finally {
    await staging.close()
  }
  let audioPath: string | undefined
  if (audioOpt?.enabled && audioOpt.destination) {
    const audioRes = await renderAudioOnly(
      snapshot,
      options,
      audioOpt.destination,
      audioOpt.format,
      startedAt,
    )
    audioPath = audioRes.path
  }
  const srtPath = await writeSrtCompanion(snapshot, destination, options)
  if (options.recordWorkspaceOutput) {
    for (const file of [destination, audioPath, srtPath]) {
      if (!file) continue
      await recordWorkspaceOutput(snapshot, file).catch((error: unknown) => {
        logger.warn('Video export receipt could not be saved', {
          code: (error as NodeJS.ErrnoException).code,
        })
      })
    }
  }
  emitProgress(100, 'encoding')
  return {
    path: destination,
    duration: outputDuration,
    bodyDuration: window ? outputDuration : layout.totalDuration,
    ...(reviewRange && { reviewRange }),
    brandOutro,
    revision: project.revision,
    sizeBytes: videoSizeBytes,
    width: WIDTH,
    height: HEIGHT,
    ...(audioPath ? { audioPath } : {}),
    ...(srtPath ? { srtPath } : {}),
    ...(masterAudio && { masterAudio }),
  }
}

async function writeSrtCompanion(
  snapshot: VideoProjectResult,
  mediaPath: string,
  options: RenderVideoOptions,
): Promise<string | undefined> {
  if (!options.exportSrt || options.picturePreview) return undefined
  const srt = serializeSubtitlesToSrt(snapshot.project.subtitles)
  if (!srt) return undefined
  const stem = basename(mediaPath, extname(mediaPath)) || 'subtitles'
  const srtDest = join(dirname(mediaPath), `${stem}.srt`)
  const target = await destinationPath(snapshot, srtDest, ['.srt'])
  const staging = await createEditingStaging(dirname(target.path))
  try {
    const temp = join(staging.path, 'subtitles.srt')
    await writeFile(temp, srt, 'utf8')
    await atomicPlaceOutput(temp, target.path, target.identity)
    return target.path
  } finally {
    await staging.close()
  }
}
