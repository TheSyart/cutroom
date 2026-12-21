import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, readdir, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { z } from 'zod'
import { EmperorError } from '../errors'
import { writeJsonAtomic } from '../store/atomic-json'
import { reviewRangeSchema } from './export-range'
export { reviewRangeSchema } from './export-range'
import { probeMedia } from './analysis/media-process'
import {
  renderVideoProject,
  type RenderVideoOptions,
  type VideoExportResult,
} from './export'
import { portableDigest, PROJECT_PRIVATE_DIR } from './project-layout'
import { readProjectManifest } from './project-manifest'
import { DEFAULT_PROJECT_FPS, SUPPORTED_EXPORT_FPS } from './timebase'
import type { VideoProjectResult } from './types'
import { recordWorkspaceOutput } from './workspace-inputs'

export const exportPresetFields = {
  resolutionPreset: z.enum(['canvas', '720p', '1080p', '2k', '4k']),
  format: z.enum(['mp4', 'mov']),
  codec: z.enum(['h264', 'hevc']),
  quality: z.enum(['standard', 'recommended', 'high']),
  fps: z.literal(SUPPORTED_EXPORT_FPS),
}
const exportOptions = z
  .object({
    ...exportPresetFields,
    reviewRange: reviewRangeSchema,
    exportVideo: z.boolean(),
    brandOutro: z.boolean(),
    exportSrt: z.boolean(),
    audioExport: z.object({
      enabled: z.boolean(),
      format: z.enum(['mp3', 'wav', 'm4a']),
    }),
  })
  .partial()
const mediaSchema = z.object({
  path: z.string(),
  sizeBytes: z.number(),
  duration: z.number(),
  sha256: z.string(),
  mtimeMs: z.number(),
  ctimeMs: z.number().optional(),
  videoCodec: z.string().optional(),
  audioCodec: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  frameRate: z.string().optional(),
})
const jobSchema = z.object({
  jobId: z.uuid(),
  projectId: z.string(),
  revision: z.number().int(),
  reviewOnly: z.boolean().optional(),
  source: z.enum(['manual', 'agent', 'managed']),
  createdAt: z.number(),
  finishedAt: z.number().optional(),
  status: z.enum([
    'running',
    'succeeded',
    'failed',
    'cancelled',
    'interrupted',
  ]),
  pid: z.number().int().positive(),
  preset: z.string(),
  settings: exportOptions.optional(),
  progress: z.number(),
  output: mediaSchema.optional(),
  audioOutput: mediaSchema.optional(),
  srtPath: z.string().optional(),
  error: z.string().optional(),
})
type Job = z.infer<typeof jobSchema>
type Media = z.infer<typeof mediaSchema>
type Availability = 'available' | 'missing' | 'changed' | 'inaccessible'
type JobView = Job & {
  availability?: Availability
  audioAvailability?: Availability
}

function portablePath(root: string, path: string) {
  const rel = relative(root, path)
  return rel && rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel)
    ? rel
    : path
}

async function outputReceipt(
  root: string,
  file: string,
  ffmpeg: string,
): Promise<Media> {
  const path = await realpath(file)
  const stat = await lstat(path)
  const [sha256, media] = await Promise.all([
    portableDigest(path),
    probeMedia(ffmpeg, path),
  ])
  const verified = await lstat(path)
  if (
    !sha256 ||
    !media.duration ||
    (!media.audio && !media.video) ||
    verified.ino !== stat.ino ||
    verified.dev !== stat.dev ||
    verified.ctimeMs !== stat.ctimeMs ||
    verified.size !== stat.size
  )
    throw new EmperorError(
      '无法确认导出文件的内容和时长。',
      'export_invalid_output',
    )
  return {
    path: portablePath(root, path),
    sizeBytes: stat.size,
    duration: media.duration,
    sha256,
    mtimeMs: stat.mtimeMs,
    ctimeMs: stat.ctimeMs,
    videoCodec: media.video?.codec_name,
    audioCodec: media.audio?.codec_name,
    width: media.video?.width,
    height: media.video?.height,
    frameRate: media.video?.avg_frame_rate,
  }
}

// Use one atomic record per job so distinct windows/processes never rewrite each other's history.
async function ledger(root: string, create: boolean) {
  const parent = join(root, PROJECT_PRIVATE_DIR)
  if (create) await mkdir(parent, { recursive: true, mode: 0o700 })
  else if (
    !(await lstat(parent).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') throw err
    }))
  )
    return undefined
  if ((await realpath(parent)) !== parent)
    throw new EmperorError('工程记录目录无效。', 'invalid_project_directory')
  const dir = join(parent, 'export-jobs')
  if (create) await mkdir(dir, { recursive: true, mode: 0o700 })
  try {
    if (!(await lstat(dir)).isDirectory())
      throw new EmperorError('导出作业目录无效。', 'invalid_project_directory')
  } catch (err) {
    if (!create && (err as NodeJS.ErrnoException).code === 'ENOENT')
      return undefined
    throw err
  }
  return dir
}

async function availability(
  media: Media,
): Promise<NonNullable<JobView['availability']>> {
  try {
    const stat = await lstat(media.path)
    if (!stat.isFile() || stat.size !== media.sizeBytes) return 'changed'
    if (stat.mtimeMs === media.mtimeMs && stat.ctimeMs === media.ctimeMs)
      return 'available'
    return (await portableDigest(media.path)) === media.sha256
      ? 'available'
      : 'changed'
  } catch (err) {
    if (['EACCES', 'EPERM'].includes((err as NodeJS.ErrnoException).code ?? ''))
      return 'inaccessible'
    if (
      ['ENOENT', 'ENOTDIR'].includes((err as NodeJS.ErrnoException).code ?? '')
    )
      return 'missing'
    throw err
  }
}

type Task = {
  root: string
  projectId: string
  controller: AbortController
  job: Job
  done: Promise<VideoExportResult>
}

export class ExportJobService {
  constructor(
    private readonly onDelivery?: (
      snapshot: VideoProjectResult,
    ) => Promise<void>,
  ) {}
  private readonly tasks = new Map<string, Task>()
  private closed = false

  private async save(root: string, job: Job) {
    const dir = await ledger(root, true)
    await writeJsonAtomic(join(dir!, job.jobId + '.json'), job, { mode: 0o600 })
  }

  async start(
    snapshot: VideoProjectResult,
    source: 'agent' | 'manual',
    options: RenderVideoOptions & { reviewOnly?: boolean },
  ) {
    const supplied = exportOptions.parse(options)
    if (supplied.reviewRange && !options.reviewOnly)
      throw new EmperorError('区间输出仅供审片。', 'invalid_export_range')
    options.signal?.throwIfAborted()
    const missing = new Set(snapshot.missingAssetIds)
    if (snapshot.project.clips?.some((clip) => missing.has(clip.assetId)))
      throw new EmperorError(
        '请先重新定位时间线上的离线素材。',
        'export_asset_missing',
      )
    const root = snapshot.projectPath
    const manifest = await readProjectManifest(root)
    const settings =
      manifest?.projectId === snapshot.project.projectId
        ? manifest.settings
        : undefined
    const fps = supplied.fps ?? settings?.fps ?? DEFAULT_PROJECT_FPS
    const format = options.destination.toLowerCase().endsWith('.mov')
      ? 'mov'
      : (supplied.format ?? 'mp4')
    const brandOutro =
      supplied.exportVideo === false || supplied.reviewRange
        ? false
        : (supplied.brandOutro ?? settings?.defaultExport.brandOutro ?? true)
    const exportSrt = supplied.reviewRange
      ? false
      : (supplied.exportSrt ?? settings?.defaultExport.exportSrt ?? false)
    const job: Job = {
      jobId: randomUUID(),
      projectId: snapshot.project.projectId,
      revision: snapshot.project.revision,
      createdAt: Date.now(),
      status: 'running',
      source,
      ...(options.reviewOnly ? { reviewOnly: true } : {}),
      pid: process.pid,
      progress: 0,
      settings: {
        ...supplied,
        fps,
        format,
        brandOutro,
        exportSrt,
        exportVideo: supplied.exportVideo ?? true,
        resolutionPreset: supplied.resolutionPreset ?? 'canvas',
        codec: supplied.codec ?? 'h264',
        quality: supplied.quality ?? 'high',
      },
      preset:
        options.exportVideo === false
          ? (options.audioExport?.format ?? 'audio')
          : [
              format,
              options.resolutionPreset ?? 'canvas',
              options.codec ?? 'h264',
              options.quality ?? 'high',
              fps + 'fps',
            ].join('/'),
    }
    if (this.closed)
      throw new EmperorError('导出服务已关闭。', 'export_service_closed')
    const controller = new AbortController()
    const signal = options.signal
      ? AbortSignal.any([controller.signal, options.signal])
      : controller.signal
    const initialSave = this.save(root, job)
    const execute = async () => {
      try {
        await initialSave
        signal.throwIfAborted()
        const result = await renderVideoProject(snapshot, {
          ...options,
          fps,
          brandOutro,
          exportSrt,
          signal,
          onProgress: (percent, meta) => {
            job.progress = Math.min(99, percent)
            options.onProgress?.(percent, meta)
          },
        })
        job.output = await outputReceipt(root, result.path, options.ffmpegPath)
        if (!options.reviewOnly)
          await recordWorkspaceOutput(snapshot, result.path, {
            sha256: job.output.sha256,
            sizeBytes: job.output.sizeBytes,
            revision: job.revision,
            source: 'export',
          }).catch(() => undefined)
        if (result.audioPath && result.audioPath !== result.path) {
          job.audioOutput = await outputReceipt(
            root,
            result.audioPath,
            options.ffmpegPath,
          )
          await recordWorkspaceOutput(snapshot, result.audioPath, {
            sha256: job.audioOutput.sha256,
            sizeBytes: job.audioOutput.sizeBytes,
            revision: job.revision,
            source: 'export',
          }).catch(() => undefined)
        }
        if (result.srtPath)
          job.srtPath = portablePath(root, await realpath(result.srtPath))
        job.progress = 100
        job.status = 'succeeded'
        return result
      } catch (error) {
        job.status = signal.aborted ? 'cancelled' : 'failed'
        job.error = error instanceof Error ? error.message : String(error)
        throw error
      } finally {
        job.finishedAt = Date.now()
        try {
          await this.save(root, job)
          if (
            job.status === 'succeeded' &&
            !options.reviewOnly &&
            !snapshot.readOnlyReason &&
            options.exportVideo !== false
          )
            await this.onDelivery?.(snapshot).catch(() => undefined)
        } finally {
          this.tasks.delete(job.jobId)
        }
      }
    }
    const done = execute()
    this.tasks.set(job.jobId, {
      root,
      projectId: job.projectId,
      controller,
      job,
      done,
    })
    void done.catch(() => {}) // Background jobs surface errors through status.
    await initialSave
    return { jobId: job.jobId, done }
  }

  async recordReviewed(
    snapshot: VideoProjectResult,
    jobId: string,
    path: string,
    digest: string,
    ffmpeg: string,
    deliveredAt = Date.now(),
  ) {
    z.uuid().parse(jobId)
    const root = snapshot.projectPath
    const previous = await this.status(snapshot, jobId).catch(
      (err: unknown) => {
        if (!(err instanceof EmperorError && err.code === 'export_job_missing'))
          throw err
      },
    )
    if (previous && previous.source !== 'managed')
      throw new EmperorError('作业编号已用于其他导出。', 'export_job_conflict')
    if (
      previous?.output?.path === resolve(root, path) &&
      previous.output.sha256 === digest &&
      previous.revision === snapshot.project.revision &&
      previous.availability === 'available'
    )
      return
    const output = await outputReceipt(root, path, ffmpeg)
    if (output.sha256 !== digest || !output.videoCodec)
      throw new EmperorError(
        '交付文件与已审成片不一致。',
        'draft_export_mismatch',
      )
    await this.save(root, {
      jobId,
      source: 'managed',
      projectId: snapshot.project.projectId,
      revision: snapshot.project.revision,
      createdAt: previous?.createdAt ?? deliveredAt,
      finishedAt: deliveredAt,
      pid: process.pid,
      preset: 'reviewed-mp4',
      status: 'succeeded',
      progress: 100,
      output,
    })
    await recordWorkspaceOutput(snapshot, path, {
      sha256: output.sha256,
      sizeBytes: output.sizeBytes,
      revision: snapshot.project.revision,
      source: 'managed',
    }).catch(() => undefined)
    if (!previous && !snapshot.readOnlyReason)
      await this.onDelivery?.(snapshot).catch(() => undefined)
  }

  async status(snapshot: VideoProjectResult, jobId: string): Promise<JobView> {
    z.uuid().parse(jobId)
    const {
      projectPath: root,
      project: { projectId },
    } = snapshot
    const task = this.tasks.get(jobId)
    if (
      task &&
      task.root === root &&
      task.projectId === projectId &&
      task.job.status === 'running'
    )
      return { ...task.job }
    const dir = await ledger(root, false)
    const file = dir && join(dir, jobId + '.json')
    const stat =
      file &&
      (await lstat(file).catch((err: NodeJS.ErrnoException) => {
        if (err.code !== 'ENOENT') throw err
      }))
    if (!file || !stat || !stat.isFile() || stat.size > 65536)
      throw new EmperorError('本工程没有此导出作业。', 'export_job_missing')
    const job = jobSchema.parse(JSON.parse(await readFile(file, 'utf8')))
    if (job.projectId !== projectId || job.jobId !== jobId)
      throw new EmperorError('导出作业归属不匹配。', 'export_job_missing')
    if (
      job.status === 'running' &&
      (!task || task.root !== root || task.projectId !== projectId)
    ) {
      if (job.pid === process.pid) job.status = 'interrupted'
      else
        try {
          process.kill(job.pid, 0)
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code === 'ESRCH')
            job.status = 'interrupted'
        }
    }
    const view: JobView = job
    if (view.output) {
      view.output.path = resolve(root, view.output.path)
      view.availability = await availability(view.output)
    }
    if (view.audioOutput) {
      view.audioOutput.path = resolve(root, view.audioOutput.path)
      view.audioAvailability = await availability(view.audioOutput)
    }
    if (view.srtPath) {
      view.srtPath = resolve(root, view.srtPath)
    }
    return view
  }

  async history(snapshot: VideoProjectResult) {
    const dir = await ledger(snapshot.projectPath, false)
    const jobs: JobView[] = []
    const unreadableJobIds: string[] = []
    if (!dir) return { jobs, unreadableJobIds }
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue
      const id = entry.name.slice(0, -5)
      if (!z.uuid().safeParse(id).success) continue
      try {
        jobs.push(await this.status(snapshot, id))
      } catch {
        unreadableJobIds.push(id)
      }
    }
    jobs.sort(
      (a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt),
    )
    return { jobs: jobs.filter((j) => !j.reviewOnly), unreadableJobIds }
  }

  async list(snapshot: VideoProjectResult) {
    return (await this.history(snapshot)).jobs
  }

  async cancel(snapshot: VideoProjectResult, jobId: string) {
    const task = this.tasks.get(jobId)
    if (
      task &&
      task.root === snapshot.projectPath &&
      task.projectId === snapshot.project.projectId
    ) {
      task.controller.abort()
      await task.done.catch(() => {})
    }
    return this.status(snapshot, jobId)
  }

  busy(root: string) {
    return [...this.tasks.values()].some((task) => task.root === root)
  }

  async close() {
    this.closed = true
    const tasks = [...this.tasks.values()]
    for (const task of tasks) task.controller.abort()
    await Promise.allSettled(tasks.map((task) => task.done))
  }
}
