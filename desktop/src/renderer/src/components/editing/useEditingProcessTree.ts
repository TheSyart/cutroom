import { shallowRef, watch } from 'vue'
import type { EditingProcessTree } from '@emperor/core/editing'
import { onSessionEvents, onCoreEvent } from '../../api/backend'
import { core } from '../../api/http'

export function useEditingProcessTree(
  session: () => string,
  project: () => string | undefined,
  view: () => 'draft' | 'live',
  run: () => string | undefined,
  version: () => number | undefined,
) {
  const tree = shallowRef<EditingProcessTree>({ boards: [], nodes: [] })
  watch(
    [session, project, view, run],
    ([sessionId, projectId, target, runId], _, cleanup) => {
      tree.value = { boards: [], nodes: [] }
      if (!sessionId || !projectId || (target === 'draft' && !runId)) return
      let disposed = false,
        reading = false,
        dirty = false
      let timer: ReturnType<typeof setTimeout> | undefined
      async function refresh() {
        if (disposed) return
        if (reading) {
          dirty = true
          return
        }
        reading = true
        const requestedVersion = version()
        try {
          const next = await core('videoProject.processTree', {
            sessionId,
            projectId: projectId!,
            target,
            ...(target === 'draft' && { runId }),
          })
          if (!disposed && next && requestedVersion === version())
            tree.value = next
        } catch {
          /* Session can close while a project is switching. */
        } finally {
          reading = false
          if (dirty && !disposed) {
            dirty = false
            schedule()
          }
        }
      }
      function schedule() {
        if (timer !== undefined) return
        timer = setTimeout(() => {
          timer = undefined
          void refresh()
        }, 50)
      }
      const unsubscribe = onSessionEvents((batch) => {
        if (
          batch.sessionId === sessionId &&
          batch.events.some((e) =>
            [
              'tool/call',
              'tool/result',
              'editing/media-progress',
              'approval/asked',
              'approval/decided',
              'turn/end',
              'mcp/request',
              'mcp/receipt',
            ].includes(e.type),
          )
        )
          schedule()
      })
      const stopActivity = onCoreEvent((event) => {
        const data = event as { session_id?: string; event?: string } | null
        if (
          data?.session_id === sessionId &&
          [
            'video_agent_activity',
            'video_motion_work',
            'video_project_changed',
            'video_edit_draft_changed',
          ].includes(data.event ?? '')
        )
          schedule()
      })
      const unwatchVersion = watch(version, schedule)
      void refresh()
      cleanup(() => {
        disposed = true
        clearTimeout(timer)
        unwatchVersion()
        unsubscribe()
        stopActivity()
      })
    },
    { immediate: true },
  )
  return tree
}
