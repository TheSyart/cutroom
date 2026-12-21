import { randomUUID } from 'node:crypto'
import { EmperorError } from '../../errors'
import type { VideoProjectResult } from '../types'
import type { Action, Pilot } from './schema'

type Target = Pick<VideoProjectResult, 'sessionId' | 'projectPath' | 'project'>
type Render = Extract<Action, { kind: 'render' }>
type View = {
  jobId: string
  pilotId: string
  sourceId: string
  version: string
  revision: number
  runId?: string
  generation?: number
  status: 'running' | 'ready' | 'failed' | 'cancelled'
  startedAt: number
  finishedAt?: number
  step?: { index: number; count: number; label: string }
  error?: string
}
type Job = {
  owner: string
  signature: string
  view: View
  controller: AbortController
  work: Promise<void>
  candidate?: Pilot
}
type Progress = (index: number, count: number, label: string) => void

const owner = (ctx: Target) =>
  JSON.stringify([ctx.projectPath, ctx.project.projectId, ctx.sessionId])
function missing(): never {
  throw new EmperorError(
    '渲染任务已失效，请回读制作源和试片后再决定是否重做。',
    'production_job_missing',
  )
}

// A long render can outlive a tool call. Only a verified content-addressed
// candidate survives here. No detached task owns a timeline or draft write.
export class RenderJobs {
  private readonly jobs = new Map<string, Job>()
  private closing = false

  private prune() {
    const cutoff = Date.now() - 24 * 3600_000
    for (const [id, job] of this.jobs) {
      if (job.view.finishedAt && job.view.finishedAt < cutoff)
        this.jobs.delete(id)
    }
  }
  list(ctx: Target) {
    this.prune()
    const key = owner(ctx)
    return [...this.jobs.values()]
      .filter((j) => j.owner === key)
      .map((j) => ({
        ...j.view,
        elapsedMs: (j.view.finishedAt ?? Date.now()) - j.view.startedAt,
      }))
  }
  private get(ctx: Target, id: string) {
    this.prune()
    const job = this.jobs.get(id)
    if (!job || job.owner !== owner(ctx)) return missing()
    return job
  }

  start(
    ctx: Target,
    a: Render,
    signature: string,
    render: (signal: AbortSignal, step: Progress) => Promise<Pilot>,
  ): View {
    if (this.closing) return missing()
    const active = this.list(ctx).filter(
      (j) => j.status === 'running' || j.status === 'ready',
    )
    const pending = active.find((j) => j.pilotId === a.id)
    if (pending) {
      if (this.get(ctx, pending.jobId).signature !== signature)
        throw new EmperorError(
          '同名试拍已有任务，请先核对或取消原任务。',
          'production_job_conflict',
        )
      return pending
    }
    if (this.jobs.size >= 128) {
      for (const [id, job] of this.jobs) {
        if (job.view.status === 'failed' || job.view.status === 'cancelled')
          this.jobs.delete(id)
      }
    }
    if (
      this.jobs.size >= 128 ||
      active.length >= 8 ||
      [...this.jobs.values()].filter((j) => j.view.status === 'running')
        .length >= 4
    )
      throw new EmperorError(
        '请先完成或取消已有的后台渲染。',
        'production_queue_full',
      )
    const controller = new AbortController()
    const view: View = {
      jobId: randomUUID(),
      pilotId: a.id,
      sourceId: a.sourceId,
      version: a.version,
      revision: a.expectedRevision,
      runId: a.runId,
      generation: a.generation,
      status: 'running',
      startedAt: Date.now(),
    }
    const job: Job = {
      owner: owner(ctx),
      signature,
      controller,
      view,
      work: Promise.resolve(),
    }
    this.jobs.set(view.jobId, job)
    job.work = Promise.resolve().then(async () => {
      try {
        controller.signal.throwIfAborted()
        const pilot = await render(controller.signal, (index, count, label) => {
          view.step = { index, count, label }
        })
        controller.signal.throwIfAborted()
        job.candidate = pilot
        view.status = 'ready'
      } catch (e) {
        if (controller.signal.aborted) view.status = 'cancelled'
        else {
          view.status = 'failed'
          view.error =
            e instanceof EmperorError ? e.code : 'production_render_failed'
        }
      } finally {
        view.finishedAt = Date.now()
      }
    })
    return { ...view }
  }
  result(ctx: Target, id: string, signature: string) {
    const job = this.get(ctx, id)
    if (job.signature !== signature)
      throw new EmperorError(
        '制作条件已改变，请核对试拍基版和制作请求。',
        'revision_conflict',
      )
    if (!job.candidate || job.view.status !== 'ready')
      throw new EmperorError(
        '任务未就绪，请回读后台任务的状态。',
        job.view.error ?? 'production_not_ready',
      )
    return {
      pilot: structuredClone(job.candidate),
      signal: job.controller.signal,
    }
  }
  async cancel(ctx: Target, id: string, preview = false) {
    const job = this.get(ctx, id)
    if (!preview) {
      job.controller.abort()
      await job.work
      job.candidate = undefined
      job.view.status = 'cancelled'
    }
    return { ...job.view }
  }
  complete(id: string) {
    this.jobs.delete(id)
  }
  async close() {
    this.closing = true
    const jobs = [...this.jobs.values()]
    for (const job of jobs) job.controller.abort()
    await Promise.allSettled(jobs.map((j) => j.work))
    this.jobs.clear()
  }
}
