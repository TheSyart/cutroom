import {
  active,
  loadTasks,
  own,
  previewTask,
  stageSchema,
} from './review/tasks'
import { reviewRangeSchema } from './export-range'
import type { ReviewServer } from './review/server'
import { mkdir, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { defineTool, ToolError } from '../harness/tools/definition'
import { exportPresetFields, type ExportJobService } from './export-jobs'
import type { VideoProjectService } from './project-store'
import type { VideoProjectToolDeps } from './project-tool-types'
import type { RenderVideoOptions } from './export'

type Renderer = Pick<
  RenderVideoOptions,
  'brandOutroDirectory' | 'renderMotionFrame' | 'renderPipAssets'
>
export interface AgentExportDeps {
  getReviewServer?: () => Promise<ReviewServer>
  reviewSiteDirectory?: string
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
  focusDraft?: VideoProjectToolDeps['focusDraft'],
) {
  return defineTool({
    name: 'video_export',
    description:
      'Review an isolated production pilot with action=review and pilotId alone. Use reviewRange {start,end,handles?,maxDimension?} for a timed, audible pilot on review only. Times in seconds. On rough/fine/revision completion call review with that stage. On request use review stage requested. review_link resumes the local review site. prepare_final creates a checked private candidate. deliver needs its versionId, qa summary and actual confirmation for ordinary tasks. Video delivery requires a full director self-check and fresh host subagent review of that exact candidate. deliver accepts exportSrt for companion subtitles. start supports audio_only only. Read status by jobId or omit it for the latest available successful output; list includes manual and reviewed managed deliveries. During precision editing use video_finish_draft to deliver the reviewed MP4.',
    category: 'editing',
    input: z
      .object({
        action: z.enum([
          'start',
          'status',
          'list',
          'cancel',
          'review',
          'review_link',
          'revoke_review',
          'prepare_final',
          'deliver',
        ]),
        jobId: z.uuid().optional(),
        pilotId: z.string().min(1).max(128).optional(),
        reviewRange: reviewRangeSchema.optional(),
        stage: stageSchema.exclude(['final']).optional(),
        versionId: z.uuid().optional(),
        qa: z.string().trim().min(1).max(1600).optional(),
        confirmation: z.string().trim().min(1).max(1600).optional(),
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
      .strict()
      .refine(
        (v) => {
          if (v.pilotId && (v.action !== 'review' || v.reviewRange || v.stage))
            return false
          if ((v.stage || v.reviewRange) && v.action !== 'review') return false
          if (v.action !== 'deliver' && (v.confirmation || v.qa || v.versionId))
            return false
          if (
            [
              'review',
              'prepare_final',
              'deliver',
              'review_link',
              'revoke_review',
            ].includes(v.action)
          )
            return (
              !v.jobId &&
              !v.filename &&
              !v.resolutionPreset &&
              !v.preset &&
              (v.action === 'deliver' || v.exportSrt === undefined)
            )
          return true
        },
        { message: '请只提供当前审片或交付动作需要的参数。' },
      ),
    isConcurrencySafe: () => false,
    execute: async (args, ctx) => {
      const sessionId = ctx.agent?.session.id
      if (!sessionId)
        throw new ToolError('请先打开剪辑工程。', 'video_project_required')
      const snapshot = await projects.inspect(sessionId)
      if (args.action === 'list')
        return JSON.stringify(await deps.jobs.history(snapshot))
      if (args.action === 'status') {
        if (args.jobId) {
          const job = await deps.jobs.status(snapshot, args.jobId)
          if (!job.reviewOnly) return JSON.stringify(job)
          const task = active(await loadTasks(snapshot))
          const edition = task?.versions.find((v) => v.jobId === args.jobId)
          const { isChecking, reviewLink } = await import('./review/render')
          if (edition && job.availability === 'available')
            return JSON.stringify({
              status: 'succeeded',
              versionId: edition.versionId,
              jobId: job.jobId,
              sha256: edition.sha256,
              reviewUrl:
                (await reviewLink(snapshot, deps)) + '#' + edition.versionId,
              reviewRange: edition.reviewRange,
              qc: edition.qc,
              holds: edition.holds,
              scenes: edition.scenes,
              intents: edition.intents,
            })
          return JSON.stringify({
            jobId: job.jobId,
            status:
              job.status === 'succeeded'
                ? isChecking(job.jobId)
                  ? 'checking'
                  : 'interrupted'
                : job.status,
            progress: job.progress,
            error: job.error,
          })
        }
        const { jobs, unreadableJobIds } = await deps.jobs.history(snapshot)
        const latest = jobs.find(
          (job) =>
            job.status === 'succeeded' &&
            job.availability === 'available' &&
            (!job.audioOutput || job.audioAvailability === 'available'),
        )
        return JSON.stringify({ latest: latest ?? null, unreadableJobIds })
      }
      if (args.action === 'start' && args.preset !== 'audio_only')
        throw new ToolError(
          '视频仅可先 review 预览，创建并确认制作任务后 prepare_final，自检及宿主子 Agent 复审通过后 deliver。',
          'delivery_unverified',
        )
      const taskState = await loadTasks(snapshot)
      const currentTask = active(taskState)
      if (args.action === 'review_link')
        return JSON.stringify({
          reviewUrl: await (
            await import('./review/render')
          ).reviewLink(snapshot, deps),
        })
      if (currentTask) own(snapshot, taskState)
      if (args.action === 'revoke_review') {
        ;(await deps.getReviewServer?.())?.revoke(snapshot.projectPath)
        return JSON.stringify({ revoked: true })
      }
      if (args.action === 'cancel') {
        if (!args.jobId)
          throw new ToolError(
            '请提供要取消的导出作业 ID。',
            'export_job_required',
          )
        return JSON.stringify(await deps.jobs.cancel(snapshot, args.jobId))
      }
      const running = precisionActive(sessionId)
      const draft =
        running && args.pilotId && ctx.agent
          ? await focusDraft?.(ctx.agent)
          : undefined
      if (running && !draft)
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
      if (args.action === 'deliver') {
        if (!args.versionId || !args.qa)
          throw new ToolError('请提供版本和复检结论。', 'delivery_unverified')
        const { deliver } = await import('./review/render')
        const delivered = await deliver(
          snapshot,
          settings,
          args.versionId,
          args.qa,
          currentTask?.delegation ? undefined : args.confirmation,
          async () => ({
            snapshot: await projects.inspect(sessionId),
            settings: (await projects.getProjectManifest(sessionId)).settings,
          }),
          args.exportSrt,
          async () =>
            (await projects.editingPermission({ sessionId })).mode ===
            'managed',
        )
        projects.captureReuse?.(snapshot.project)
        return JSON.stringify(delivered)
      }
      if (args.action === 'review' || args.action === 'prepare_final') {
        const { reviewLink, renderReview } = await import('./review/render')
        if (!currentTask && args.action === 'review')
          await previewTask(snapshot)
        const reviewUrl = await reviewLink(snapshot, deps)
        if (args.pilotId) {
          const edition = await (
            await import('./review/render')
          ).reviewPilot(
            draft ? { ...snapshot, project: draft.project } : snapshot,
            args.pilotId,
            undefined,
            currentTask?.creative
              ? { ffmpegPath, signal: ctx.signal }
              : undefined,
          )
          return JSON.stringify({
            reviewUrl: reviewUrl + '#' + edition.versionId,
            versionId: edition.versionId,
            pilotId: edition.pilotId,
            sha256: edition.sha256,
            duration: edition.duration,
            revision: edition.revision,
          })
        }
        let notify!: (jobId: string) => void
        const started = new Promise<{ jobId: string }>((resolve) => {
          notify = (jobId) => resolve({ jobId })
        })
        const work = renderReview(
          snapshot,
          settings,
          {
            ...deps,
            speech: await (
              await import('./review/speech-cues')
            ).readSpeechCues(projects, snapshot),
          },
          args.action === 'prepare_final'
            ? 'final'
            : (args.stage ?? 'requested'),
          {
            ...deps.renderer,
            ffmpegPath,
            signal: args.background ? undefined : ctx.signal,
            reviewRange: args.reviewRange,
            destination: '',
            fps: settings.fps,
            quality: settings.defaultExport.quality,
            resolveMotionAssets: (scene, signal) =>
              projects.resolveMotionAssets(
                sessionId,
                snapshot.project,
                scene,
                signal,
              ),
          },
          notify,
        )
        const v = await (args.background ? Promise.race([work, started]) : work)
        if (!('versionId' in v))
          return JSON.stringify({
            status: 'running',
            jobId: v.jobId,
            reviewUrl,
          })
        return JSON.stringify({
          reviewUrl: reviewUrl + '#' + v.versionId,
          versionId: v.versionId,
          stage: v.stage,
          reviewRange: v.reviewRange,
          revision: v.revision,
          sha256: v.sha256,
          duration: v.duration,
          hasAudio: v.hasAudio,
          jobId: v.jobId,
          ...(currentTask?.delegation &&
            v.stage === 'final' &&
            !v.qc.length && {
              next: '已获本次托管权限。立即调用 video_handoff_note 并且只传入下列 requestAssessment。运行中原样轮询。双审通过后调用 video_export deliver，无需另问确认。不得自行伪造听看记录。',
              requestAssessment: {
                autoDirector: true,
                versionId: v.versionId,
                sha256: v.sha256,
              },
            }),
          qc: v.qc,
          holds: v.holds,
          scenes: v.scenes,
          intents: v.intents,
        })
      }
      const directory = join(snapshot.projectPath, 'exports')
      await mkdir(directory, { recursive: true })
      if ((await realpath(directory)) !== directory)
        throw new ToolError('工程交付目录无效。', 'invalid_project_directory')
      const stem =
        (args.filename ?? snapshot.project.name)
          .replace(/[\\/:\p{Cc}]/gu, '_')
          .replace(/\.(mp4|mov|mp3|wav|m4a)$/i, '')
          .slice(0, 100) || '成片'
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
        destination: join(directory, stem + '.mp3'),
        exportVideo: false,
        audioExport: { enabled: true, format: 'mp3' as const },
        format: 'mp4',
        fps: settings.fps,
        brandOutro: false,
        exportSrt: resolvedExportSrt,
        recordWorkspaceOutput: true,
        deliveryFolder: false,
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
