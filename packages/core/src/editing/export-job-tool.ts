import { mkdir, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import { exportPresetFields, type ExportJobService } from './export-jobs'
import type { VideoProjectService } from './project-store'
import type { RenderVideoOptions } from './export'

type Renderer = Pick<
  RenderVideoOptions,
  'brandOutroDirectory' | 'renderMotionFrame' | 'renderPipAssets'
>
export interface AgentExportDeps {
  jobs: ExportJobService
  renderer: Renderer
  onExportJob?: (
    sessionId: string,
    job: {
      jobId: string
      status:
        | 'queued'
        | 'running'
        | 'succeeded'
        | 'failed'
        | 'cancelled'
        | 'interrupted'
      progress: number
      outputPath?: string
      error?: string
    },
  ) => void
}

export function createExportJobTool(
  projects: VideoProjectService,
  deps: AgentExportDeps,
  precisionActive: (sessionId: string) => boolean,
) {
  return defineTool({
    name: 'video_export',
    description:
      'Export the saved project as an MP4 into its exports directory. start waits for a verified file unless background=true. Read status by jobId or omit it for the latest available successful output; list includes manual and reviewed managed deliveries. During precision editing use video_finish_draft to deliver the reviewed MP4.',
    category: 'editing',
    input: z
      .object({
        action: z.enum(['start', 'status', 'list', 'cancel']),
        jobId: z.uuid().optional(),
        expectedRevision: z.number().int().nonnegative().optional(),
        filename: z
          .string()
          .trim()
          .min(1)
          .max(100)
          .regex(/^[^/\\:\p{Cc}]+$/u)
          .optional(),
        preset: z.enum(['recommended', '4k', 'audio_only']).optional(),
        resolutionPreset: exportPresetFields.resolutionPreset.optional(),
        exportSrt: z.boolean().optional(),
        background: z.boolean().optional(),
      })
      .strict(),
    isConcurrencySafe: () => false,
    execute: async (args, ctx) => {
      const sessionId = ctx.agent?.session.id
      if (!sessionId)
        throw new ToolError('请先打开剪辑工程。', 'video_project_required')
      const snapshot = await projects.inspect(sessionId)
      if (args.action === 'list')
        return JSON.stringify(await deps.jobs.history(snapshot))
      if (args.action === 'status') {
        if (args.jobId)
          return JSON.stringify(await deps.jobs.status(snapshot, args.jobId))
        const { jobs, unreadableJobIds } = await deps.jobs.history(snapshot)
        const latest = jobs.find(
          (job) =>
            job.status === 'succeeded' &&
            job.availability === 'available' &&
            (!job.audioOutput || job.audioAvailability === 'available'),
        )
        return JSON.stringify({ latest: latest ?? null, unreadableJobIds })
      }
      if (args.action === 'cancel') {
        if (!args.jobId)
          throw new ToolError(
            '请提供要取消的导出作业 ID。',
            'export_job_required',
          )
        return JSON.stringify(await deps.jobs.cancel(snapshot, args.jobId))
      }
      if (precisionActive(sessionId))
        throw new ToolError(
          '请先通过 video_finish_draft 审核并交付精剪草稿，再回读导出记录。',
          'draft_export_requires_review',
        )
      if (
        args.expectedRevision !== undefined &&
        args.expectedRevision !== snapshot.project.revision
      )
        throw new ToolError('工程版本已改变，请重新读取。', 'revision_conflict')
      const [{ settings }, { ffmpegPath }] = await Promise.all([
        projects.getProjectManifest(sessionId),
        projects.analysisStatus(),
      ])
      if (!ffmpegPath)
        throw new ToolError('请先配置 FFmpeg。', 'ffmpeg_missing')
      const directory = join(snapshot.projectPath, 'exports')
      await mkdir(directory, { recursive: true })
      if ((await realpath(directory)) !== directory)
        throw new ToolError('工程交付目录无效。', 'invalid_project_directory')
      const stem =
        (args.filename ?? snapshot.project.name)
          .replace(/[\\/:\p{Cc}]/gu, '_')
          .replace(/\.(mp4|mov|mp3|wav|m4a)$/i, '')
          .slice(0, 100) || '成片'
      const audioOnly = args.preset === 'audio_only'
      const resolvedResolutionPreset =
        args.resolutionPreset ??
        (args.preset === '4k'
          ? '4k'
          : args.preset === 'recommended'
            ? '1080p'
            : settings.defaultExport.resolutionPreset)
      const resolvedCodec =
        args.preset === '4k'
          ? 'hevc'
          : args.preset === 'recommended'
            ? 'h264'
            : settings.defaultExport.codec
      const resolvedQuality =
        args.preset === '4k'
          ? 'high'
          : args.preset === 'recommended'
            ? 'recommended'
            : settings.defaultExport.quality
      const resolvedExportSrt =
        args.exportSrt ?? settings.defaultExport.exportSrt ?? false
      const report = (job: {
        jobId: string
        status:
          | 'queued'
          | 'running'
          | 'succeeded'
          | 'failed'
          | 'cancelled'
          | 'interrupted'
        progress: number
        output?: { path: string } | null
        error?: string
      }) =>
        deps.onExportJob?.(sessionId, {
          jobId: job.jobId,
          status: job.status,
          progress: job.progress,
          ...(job.output?.path ? { outputPath: job.output.path } : {}),
          ...(job.error ? { error: job.error } : {}),
        })
      let lastProgress = -1
      let runningJobId = ''
      const task = await deps.jobs.start(snapshot, 'agent', {
        ...deps.renderer,
        onProgress: (percent) => {
          const progress = Math.max(0, Math.min(100, Math.round(percent)))
          if (!runningJobId || progress === lastProgress) return
          lastProgress = progress
          deps.onExportJob?.(sessionId, {
            jobId: runningJobId,
            status: 'running',
            progress,
          })
        },
        ffmpegPath,
        destination: join(directory, stem + (audioOnly ? '.mp3' : '.mp4')),
        exportVideo: !audioOnly,
        ...(audioOnly
          ? { audioExport: { enabled: true, format: 'mp3' as const } }
          : {}),
        format: 'mp4',
        fps: settings.fps,
        resolutionPreset: resolvedResolutionPreset,
        codec: resolvedCodec,
        quality: resolvedQuality,
        brandOutro: audioOnly ? false : settings.defaultExport.brandOutro,
        exportSrt: resolvedExportSrt,
        recordWorkspaceOutput: true,
        deliveryFolder: !audioOnly,
        resolveMotionAssets: (scene, signal) =>
          projects.resolveMotionAssets(
            sessionId,
            snapshot.project,
            scene,
            signal,
          ),
        signal: args.background ? undefined : ctx.signal,
      })
      runningJobId = task.jobId
      report({ jobId: task.jobId, status: 'running', progress: 0 })
      if (args.background)
        void task.done
          .then(() => deps.jobs.status(snapshot, task.jobId))
          .then(report)
          .catch(() => undefined)
      else await task.done.catch(() => {})
      const job = await deps.jobs.status(snapshot, task.jobId)
      report(job)
      return {
        content: [{ type: 'text', text: JSON.stringify(job) }],
        isError: job.status === 'failed' || job.status === 'interrupted',
      }
    },
  })
}
