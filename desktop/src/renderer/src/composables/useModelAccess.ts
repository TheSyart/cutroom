import { computed, ref } from 'vue'
import { getCodexStatus, getModelAccessOverview } from '../api/model'
import type {
  CodexSubscriptionStatus,
  ModelAccessOverviewPayload,
} from '../types'

export type ModelAccessPhase =
  | 'idle'
  | 'loading'
  | 'refreshing'
  | 'ready'
  | 'error'

const CACHE_TTL_MS = 30_000

const overview = ref<ModelAccessOverviewPayload | null>(null)
const phase = ref<ModelAccessPhase>('idle')
const errorText = ref('')
const checkedAtMs = ref(0)

let requestSeq = 0
let inFlight: Promise<ModelAccessOverviewPayload | null> | null = null

export function resetModelAccessCache(): void {
  overview.value = null
  phase.value = 'idle'
  errorText.value = ''
  checkedAtMs.value = 0
  requestSeq += 1
  inFlight = null
}

function isFresh(): boolean {
  return (
    overview.value !== null &&
    !overview.value.probingCatalog &&
    checkedAtMs.value > 0 &&
    Date.now() - checkedAtMs.value < CACHE_TTL_MS
  )
}

export function useModelAccess() {
  async function load(
    opts: { forceRefresh?: boolean; silent?: boolean } = {},
  ): Promise<ModelAccessOverviewPayload | null> {
    if (typeof getModelAccessOverview !== 'function') return null
    const forceRefresh = Boolean(opts.forceRefresh)

    if (!forceRefresh && isFresh()) {
      return overview.value
    }
    if (!forceRefresh && inFlight) {
      return inFlight
    }

    const seq = ++requestSeq
    const coldStart = overview.value === null
    if (!opts.silent) {
      phase.value = coldStart ? 'loading' : 'refreshing'
      errorText.value = ''
    }

    let run: Promise<ModelAccessOverviewPayload | null> | null = null
    run = (async (): Promise<ModelAccessOverviewPayload | null> => {
      try {
        // Two-phase cold start: fetch ~2ms local status first so UI renders
        // accurate connected/disconnected status immediately without flashing.
        if (coldStart && !forceRefresh) {
          try {
            const fast = await getModelAccessOverview({
              mode: 'fast',
              forceRefresh: false,
            })
            if (seq === requestSeq && fast) {
              overview.value = fast
              phase.value = 'refreshing'
            }
          } catch {
            // Fall through to full fetch.
          }
        }

        const full = await getModelAccessOverview({
          mode: 'full',
          forceRefresh,
        })
        if (seq !== requestSeq) return overview.value
        overview.value = full
        checkedAtMs.value = Date.now()
        phase.value = 'ready'
        errorText.value = ''
        return full
      } catch (cause) {
        if (seq !== requestSeq) return overview.value
        if (!opts.silent) {
          errorText.value =
            cause instanceof Error ? cause.message : String(cause)
          phase.value = overview.value ? 'ready' : 'error'
        }
        return overview.value
      } finally {
        if (inFlight === run) inFlight = null
      }
    })()

    inFlight = run
    return run
  }

  /** Background non-blocking prewarm called once after app startup. */
  function prewarm(): void {
    if (isFresh() || inFlight) return
    void load({ forceRefresh: false, silent: true }).catch(() => undefined)
  }

  /** Lightweight ~1ms Codex OAuth status poll while login is in flight. */
  async function pollCodexStatus(): Promise<CodexSubscriptionStatus | null> {
    if (typeof getCodexStatus !== 'function') return null
    try {
      const status = await getCodexStatus()
      if (overview.value && status) {
        overview.value = { ...overview.value, codex: status }
      }
      return status
    } catch {
      return null
    }
  }

  function patchOverview(
    updater: (
      current: ModelAccessOverviewPayload,
    ) => ModelAccessOverviewPayload,
  ): void {
    if (!overview.value) return
    overview.value = updater(overview.value)
  }

  return {
    overview: computed(() => overview.value),
    phase: computed(() => phase.value),
    errorText: computed(() => errorText.value),
    checkedAtMs: computed(() => checkedAtMs.value),
    load,
    prewarm,
    pollCodexStatus,
    patchOverview,
  }
}
