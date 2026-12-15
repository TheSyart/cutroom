import { reactive } from 'vue'
import { MAX_SELECTED_MOTION_STYLES } from './motionStyleCatalog'

const motionStylesBySession = reactive(new Map<string, string[]>())
const FALLBACK_KEY = '__workspace__'

function keyOf(sessionId?: string | null): string {
  return sessionId?.trim() || FALLBACK_KEY
}

export function selectedMotionStyleIdsFor(
  sessionId?: string | null,
): readonly string[] {
  return motionStylesBySession.get(keyOf(sessionId)) ?? []
}

export function setSelectedMotionStyleIds(
  sessionId: string | null | undefined,
  ids: readonly string[],
): void {
  const key = keyOf(sessionId)
  const next = ids.slice(0, MAX_SELECTED_MOTION_STYLES)
  if (next.length === 0) motionStylesBySession.delete(key)
  else motionStylesBySession.set(key, [...next])
}

export function removeSelectedMotionStyle(
  sessionId: string | null | undefined,
  styleId: string,
): void {
  const current = selectedMotionStyleIdsFor(sessionId)
  setSelectedMotionStyleIds(
    sessionId,
    current.filter((id) => id !== styleId),
  )
}

export function resetSelectedMotionStylesForTests(): void {
  motionStylesBySession.clear()
}
