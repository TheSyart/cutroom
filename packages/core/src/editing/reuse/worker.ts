import type { VideoProjectToolDeps } from '../project-tool-types'
import type { VideoProjectResult } from '../types'
import { capture, enabled, ownerId, status, work } from './jobs'
import { renderPackage } from './audition'

type Services = Pick<
  VideoProjectToolDeps,
  'service' | 'agentExport' | 'resourceLibrary' | 'resourceCandidates'
>
const workers = new Map<string, ReturnType<typeof setTimeout>>()
// Durable leases prevent a manual nomination and a resumed worker from racing.
// Never start a model, grant review, or write a timeline from this worker.
export function resume(snap: VideoProjectResult, deps: Services) {
  const library = deps.resourceLibrary
  if (!library || snap.readOnlyReason || !enabled('capture')) return
  const owner = ownerId(snap.project),
    root = library.reuseRoot
  capture(root, snap.project)
  clearTimeout(workers.get(owner))
  workers.delete(owner)
  if (
    !deps.resourceCandidates ||
    !enabled('audition') ||
    process.env.CUTROOM_REUSE_AUTO_TRIAL === '0'
  )
    return
  const pending = status(root, owner, undefined, true)
  if (!pending.length) return
  const next = pending[0]!
  const timer = setTimeout(
    async () => {
      workers.delete(owner)
      try {
        const live = await deps.service.inspect(snap.sessionId)
        if (
          live.readOnlyReason ||
          live.project.projectId !== snap.project.projectId
        )
          return
        if (live.project.revision !== snap.project.revision)
          return resume(live, deps)
        const signal = AbortSignal.timeout(300000)
        await work(root, owner, String(next.id), (p) =>
          renderPackage({ snap: live, owner, library, signal }, deps, p),
        ).catch(() => {})
        if (!workers.has(owner))
          resume(await deps.service.inspect(snap.sessionId), deps)
      } catch {
        /* Closed project. Resume from the durable queue on open. */
      }
    },
    Math.max(250, Number(next.untilMs) - Date.now()),
  )
  workers.set(owner, timer.unref())
}
