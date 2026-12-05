import { ref } from 'vue'
import { cancelVideoExport, exportVideo } from '../../api/backend'
import type {
  VideoExportOptions,
  VideoExportOwner,
  VideoExportProgress,
  VideoExportResponse,
} from '../../../../shared/ipc-contract'

export interface EditorExportState {
  owner: VideoExportOwner
  percent: number | null
  cancelling: boolean
  options?: VideoExportOptions
  phase?: VideoExportProgress['phase']
  elapsedMs?: number
  etaMs?: number | null
  result?: VideoExportResponse
}

// The native exporter belongs to this window and outlives a mounted project or toolbar.
export const editorExport = ref<EditorExportState | null>(null)

export async function startEditorExport(
  sessionId: string,
  projectId: string,
  expectedRevision: number,
  options?: VideoExportOptions,
): Promise<void> {
  if (editorExport.value && !editorExport.value.result) return
  const owner = { sessionId, projectId, runId: crypto.randomUUID() }
  editorExport.value = {
    owner,
    percent: null,
    cancelling: false,
    ...(options ? { options } : {}),
  }
  const job = editorExport.value
  try {
    job.result = await exportVideo(
      { ...owner, expectedRevision, ...(options ? { options } : {}) },
      (percent, meta) => {
        if (job.result || job.cancelling) return
        job.percent = percent
        if (meta?.phase !== undefined) job.phase = meta.phase
        if (meta?.elapsedMs !== undefined) job.elapsedMs = meta.elapsedMs
        if (meta?.etaMs !== undefined) job.etaMs = meta.etaMs
      },
    )
  } catch (error) {
    job.result = {
      kind: 'failed',
      message: error instanceof Error ? error.message : String(error),
    }
  }
}

export async function cancelEditorExport(
  owner: VideoExportOwner,
): Promise<void> {
  const job = editorExport.value
  if (!job || job.owner.runId !== owner.runId || job.result || job.cancelling)
    return
  job.cancelling = true
  try {
    await cancelVideoExport({ ...owner })
  } catch (error) {
    job.cancelling = false
    throw error
  }
}

export function clearFinishedEditorExport(owner?: VideoExportOwner): void {
  const job = editorExport.value
  if (!job || !job.result) return
  if (owner && job.owner.runId !== owner.runId) return
  editorExport.value = null
}
