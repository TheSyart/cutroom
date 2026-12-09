/**
 * U2/U3 event isolation guard for EditorPage.
 * Ensures concurrent Core events from another open project/session never leak
 * into the active EditorPage canvas, cover gallery, or Activity Island.
 */
export const EXTERNAL_MCP_STALE_RESET_MS = 90_000

export function matchesActiveEditorEvent(
  data: Record<string, unknown>,
  activeSessionId: string | null | undefined,
  activeProjectId: string | null | undefined,
): boolean {
  if (!activeSessionId) return false
  if (data.session_id !== activeSessionId) return false
  const eventProjectId =
    typeof data.projectId === 'string'
      ? data.projectId
      : typeof data.project_id === 'string'
        ? data.project_id
        : undefined
  if (eventProjectId && activeProjectId && eventProjectId !== activeProjectId) {
    return false
  }
  return true
}
