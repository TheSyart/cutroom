import { computed, ref } from 'vue'
import * as modelApi from '../api/model'
import type { ModelAccessOverviewPayload } from '../types'

function readApiFn<K extends keyof typeof modelApi>(
  name: K,
): (typeof modelApi)[K] | undefined {
  try {
    const fn = modelApi[name]
    return typeof fn === 'function' ? fn : undefined
  } catch {
    return undefined
  }
}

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
    const fetchOverview = readApiFn('getModelAccessOverview')
    if (!fetchOverview) return null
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
        if (coldStart && !forceRefresh) {
          try {
            const fast = await fetchOverview({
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

        const full = await fetchOverview({
          mode: 'full',
          forceRefresh,
        })
        if (seq === requestSeq && full) {
          overview.value = full
          checkedAtMs.value = Date.now()
          phase.value = 'ready'
          errorText.value = ''
        }
        return overview.value
      } catch (error) {
        if (seq === requestSeq) {
          errorText.value =
            error instanceof Error ? error.message : String(error)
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

  function prime(): void {
    if (!overview.value && !inFlight) {
      void load({ silent: true })
    }
  }

  function prewarm(): void {
    prime()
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
    overview,
    phase,
    errorText,
    loading: computed(() => phase.value === 'loading'),
    refreshing: computed(() => phase.value === 'refreshing'),
    busy: computed(
      () => phase.value === 'loading' || phase.value === 'refreshing',
    ),
    load,
    prime,
    prewarm,
    patchOverview,
  }
}
