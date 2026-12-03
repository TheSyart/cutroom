import { computed, ref } from 'vue'
import * as modelApi from '../api/model'
import type {
  CodexSubscriptionStatus,
  ModelAccessOverviewPayload,
  ProviderAccountQuota,
} from '../types'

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
const PROVIDER_QUOTA_TTL_MS = 60_000

const overview = ref<ModelAccessOverviewPayload | null>(null)
const phase = ref<ModelAccessPhase>('idle')
const errorText = ref('')
const checkedAtMs = ref(0)

const providerQuotas = ref<Record<string, ProviderAccountQuota>>({})
const providerQuotasCheckedAtMs = ref(0)

let requestSeq = 0
let inFlight: Promise<ModelAccessOverviewPayload | null> | null = null
let quotasInFlight: Promise<Record<string, ProviderAccountQuota>> | null = null

export function resetModelAccessCache(): void {
  overview.value = null
  phase.value = 'idle'
  errorText.value = ''
  checkedAtMs.value = 0
  providerQuotas.value = {}
  providerQuotasCheckedAtMs.value = 0
  requestSeq += 1
  inFlight = null
  quotasInFlight = null
}

function isFresh(): boolean {
  return (
    overview.value !== null &&
    !overview.value.probingCatalog &&
    checkedAtMs.value > 0 &&
    Date.now() - checkedAtMs.value < CACHE_TTL_MS
  )
}

function isProviderQuotasFresh(): boolean {
  return (
    providerQuotasCheckedAtMs.value > 0 &&
    Date.now() - providerQuotasCheckedAtMs.value < PROVIDER_QUOTA_TTL_MS
  )
}

export function useModelAccess() {
  async function loadProviderQuotas(
    opts: { forceRefresh?: boolean } = {},
  ): Promise<Record<string, ProviderAccountQuota>> {
    const fetchQuotas = readApiFn('getProviderQuotas')
    if (!fetchQuotas) return providerQuotas.value
    const forceRefresh = Boolean(opts.forceRefresh)
    if (!forceRefresh && isProviderQuotasFresh()) {
      return providerQuotas.value
    }
    if (!forceRefresh && quotasInFlight) {
      return quotasInFlight
    }
    let run: Promise<Record<string, ProviderAccountQuota>> | null = null
    run = (async () => {
      try {
        const next = await fetchQuotas({ forceRefresh })
        if (next && typeof next === 'object') {
          providerQuotas.value = next
          providerQuotasCheckedAtMs.value = Date.now()
        }
        return providerQuotas.value
      } catch {
        return providerQuotas.value
      } finally {
        if (quotasInFlight === run) quotasInFlight = null
      }
    })()
    quotasInFlight = run
    return run
  }

  async function load(
    opts: { forceRefresh?: boolean; silent?: boolean } = {},
  ): Promise<ModelAccessOverviewPayload | null> {
    const fetchOverview = readApiFn('getModelAccessOverview')
    if (!fetchOverview) return null
    const forceRefresh = Boolean(opts.forceRefresh)

    // Kick off non-blocking API-key balance & Coding Plan quota query in parallel
    void loadProviderQuotas({ forceRefresh }).catch(() => undefined)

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

  function prewarm(): void {
    if (isFresh() || inFlight) return
    void load({ forceRefresh: false, silent: true }).catch(() => undefined)
  }

  async function pollCodexStatus(): Promise<CodexSubscriptionStatus | null> {
    const fetchCodex = readApiFn('getCodexStatus')
    if (!fetchCodex) return null
    try {
      const status = await fetchCodex()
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
    providerQuotas: computed(() => providerQuotas.value),
    phase: computed(() => phase.value),
    errorText: computed(() => errorText.value),
    checkedAtMs: computed(() => checkedAtMs.value),
    load,
    loadProviderQuotas,
    prewarm,
    pollCodexStatus,
    patchOverview,
  }
}
