/**
 * Mainstream API vendor balance & Coding Plan quota query service.
 *
 * Uses only the user's already-configured inference API Key over standard
 * vendor HTTP endpoints (aligned with `farion1231/cc-switch`'s verified
 * routing table). Vendors without a key-based balance/quota endpoint return
 * `null` silently so the UI omits the section without error noise.
 */
import type { ModelEntry } from '../config/model-config'

export interface ProviderQuotaWindow {
  id: 'weekly' | 'fiveHour'
  shortLabel: 'week' | '5h'
  label: string
  usedPercent: number
  resetsAt: number | null
}

export interface ProviderCodingPlanQuota {
  kind: 'coding_plan'
  provider: string
  apiBase: string
  label: string
  planLabel: string
  windows: ProviderQuotaWindow[]
  limited: boolean
  sourceHint: string
  updatedAt: string
}

export interface ProviderBalanceQuota {
  kind: 'balance'
  provider: string
  apiBase: string
  label: string
  remaining: number
  currency: 'CNY' | 'USD'
  formatted: string
  details: Array<{ label: string; value: string }>
  low: boolean
  depleted: boolean
  sourceHint: string
  updatedAt: string
}

export type ProviderAccountQuota =
  ProviderCodingPlanQuota | ProviderBalanceQuota

export type ProviderQuotaRoute =
  | {
      kind: 'coding_plan'
      id: 'kimi' | 'zhipu' | 'minimax' | 'mimo'
      host: string
      baseUrl: string
    }
  | {
      kind: 'balance'
      id:
        | 'deepseek'
        | 'siliconflow'
        | 'openrouter'
        | 'moonshot'
        | 'stepfun'
        | 'mimo'
      host: string
      baseUrl: string
    }

function parseUrlSafe(raw: string): URL | null {
  try {
    const trimmed = raw.trim()
    if (!trimmed) return null
    return new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`,
    )
  } catch {
    return null
  }
}

function hostMatches(hostname: string, targets: readonly string[]): boolean {
  const h = hostname.toLowerCase()
  return targets.some((t) => h === t || h.endsWith(`.${t}`))
}

/**
 * Strict host-label boundary detection (prevents third-party relay paths or
 * lookalike suffixes from triggering vendor balance queries).
 */
export function detectProviderQuotaRoute(
  apiBase: string | null | undefined,
): ProviderQuotaRoute | null {
  if (!apiBase) return null
  const u = parseUrlSafe(apiBase)
  if (!u) return null
  const host = u.hostname.toLowerCase()
  const path = u.pathname.toLowerCase()

  // 1. Domestic Coding Plans / Token Plans (checked before pay-as-you-go balance)
  if (
    hostMatches(host, ['api.kimi.com', 'api.kimi.ai']) &&
    path.startsWith('/coding')
  ) {
    return { kind: 'coding_plan', id: 'kimi', host, baseUrl: apiBase.trim() }
  }
  if (hostMatches(host, ['open.bigmodel.cn', 'bigmodel.cn', 'api.z.ai'])) {
    return { kind: 'coding_plan', id: 'zhipu', host, baseUrl: apiBase.trim() }
  }
  if (
    hostMatches(host, ['api.minimaxi.com', 'api.minimax.cn', 'api.minimax.io'])
  ) {
    return { kind: 'coding_plan', id: 'minimax', host, baseUrl: apiBase.trim() }
  }
  if (hostMatches(host, ['token-plan-cn.xiaomimimo.com'])) {
    return { kind: 'coding_plan', id: 'mimo', host, baseUrl: apiBase.trim() }
  }

  // 2. Mainstream Pay-as-You-Go Balance APIs
  if (hostMatches(host, ['api.deepseek.com'])) {
    return { kind: 'balance', id: 'deepseek', host, baseUrl: apiBase.trim() }
  }
  if (hostMatches(host, ['api.siliconflow.cn', 'api.siliconflow.com'])) {
    return { kind: 'balance', id: 'siliconflow', host, baseUrl: apiBase.trim() }
  }
  if (hostMatches(host, ['openrouter.ai'])) {
    return { kind: 'balance', id: 'openrouter', host, baseUrl: apiBase.trim() }
  }
  if (hostMatches(host, ['api.moonshot.cn', 'api.moonshot.ai'])) {
    return { kind: 'balance', id: 'moonshot', host, baseUrl: apiBase.trim() }
  }
  if (hostMatches(host, ['api.stepfun.com', 'api.stepfun.ai'])) {
    return { kind: 'balance', id: 'stepfun', host, baseUrl: apiBase.trim() }
  }
  if (hostMatches(host, ['api.xiaomimimo.com'])) {
    return { kind: 'balance', id: 'mimo', host, baseUrl: apiBase.trim() }
  }
  return null
}

function toNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.trim())
    return Number.isFinite(n) ? n : null
  }
  return null
}

function toEpochMs(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
    return v < 10_000_000_000 ? v * 1000 : v
  }
  if (typeof v === 'string' && v.trim()) {
    const asNum = Number(v.trim())
    if (Number.isFinite(asNum) && asNum > 0) {
      return asNum < 10_000_000_000 ? asNum * 1000 : asNum
    }
    const parsed = Date.parse(v.trim())
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function clampPct(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)))
}

function formatMoney(amount: number, currency: 'CNY' | 'USD'): string {
  const symbol = currency === 'USD' ? '$' : '¥'
  return `${symbol}${amount.toFixed(2)}`
}

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  fetchImpl: typeof fetch,
  timeoutMs = 10_000,
): Promise<Record<string, unknown> | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json', ...headers },
      signal: controller.signal,
    })
    if (!res.ok) return null
    const parsed = (await res.json()) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function buildBalance(
  provider: string,
  apiBase: string,
  label: string,
  remaining: number,
  currency: 'CNY' | 'USD',
  details: Array<{ label: string; value: string }>,
  sourceHint: string,
): ProviderBalanceQuota {
  const lowThreshold = currency === 'USD' ? 2 : 10
  return {
    kind: 'balance',
    provider,
    apiBase,
    label,
    remaining,
    currency,
    formatted: formatMoney(remaining, currency),
    details,
    low: remaining > 0 && remaining < lowThreshold,
    depleted: remaining <= 0,
    sourceHint,
    updatedAt: new Date().toISOString(),
  }
}

function buildCodingPlan(
  provider: string,
  apiBase: string,
  label: string,
  planLabel: string,
  windows: ProviderQuotaWindow[],
  sourceHint: string,
): ProviderCodingPlanQuota {
  const sorted = [...windows].sort((a, b) =>
    a.id === b.id ? 0 : a.id === 'weekly' ? -1 : 1,
  )
  return {
    kind: 'coding_plan',
    provider,
    apiBase,
    label,
    planLabel,
    windows: sorted,
    limited: sorted.some((w) => w.usedPercent >= 100),
    sourceHint,
    updatedAt: new Date().toISOString(),
  }
}

async function queryDeepSeekBalance(
  provider: string,
  apiBase: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderBalanceQuota | null> {
  const body = await fetchJsonWithTimeout(
    'https://api.deepseek.com/user/balance',
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const infos = Array.isArray(body?.balance_infos) ? body.balance_infos : []
  const first =
    infos.find((x) => (x as Record<string, unknown>)?.currency === 'CNY') ??
    infos[0]
  if (!first || typeof first !== 'object') return null
  const info = first as Record<string, unknown>
  const currency: 'CNY' | 'USD' =
    String(info.currency ?? 'CNY').toUpperCase() === 'USD' ? 'USD' : 'CNY'
  const total = toNum(info.total_balance)
  if (total === null) return null
  const topped = toNum(info.topped_up_balance)
  const granted = toNum(info.granted_balance)
  const details: Array<{ label: string; value: string }> = []
  if (topped !== null)
    details.push({ label: '充值余额', value: formatMoney(topped, currency) })
  if (granted !== null)
    details.push({ label: '赠送余额', value: formatMoney(granted, currency) })
  return buildBalance(
    provider,
    apiBase,
    'DeepSeek',
    total,
    currency,
    details,
    'GET api.deepseek.com/user/balance',
  )
}

async function querySiliconFlowBalance(
  provider: string,
  apiBase: string,
  host: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderBalanceQuota | null> {
  const isEn = host.endsWith('.com')
  const url = isEn
    ? 'https://api.siliconflow.com/v1/user/info'
    : 'https://api.siliconflow.cn/v1/user/info'
  const body = await fetchJsonWithTimeout(
    url,
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const data =
    body?.data && typeof body.data === 'object'
      ? (body.data as Record<string, unknown>)
      : null
  if (!data) return null
  const total = toNum(data.totalBalance) ?? toNum(data.balance)
  if (total === null) return null
  const currency: 'CNY' | 'USD' = isEn ? 'USD' : 'CNY'
  const charge = toNum(data.chargeBalance)
  const gift = toNum(data.balance)
  const details: Array<{ label: string; value: string }> = []
  if (charge !== null)
    details.push({ label: '充值余额', value: formatMoney(charge, currency) })
  if (gift !== null)
    details.push({ label: '赠送额度', value: formatMoney(gift, currency) })
  return buildBalance(
    provider,
    apiBase,
    '硅基流动',
    total,
    currency,
    details,
    `GET ${host}/v1/user/info`,
  )
}

async function queryOpenRouterBalance(
  provider: string,
  apiBase: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderBalanceQuota | null> {
  const body = await fetchJsonWithTimeout(
    'https://openrouter.ai/api/v1/credits',
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const data =
    body?.data && typeof body.data === 'object'
      ? (body.data as Record<string, unknown>)
      : body
  const total = toNum(data?.total_credits)
  const used = toNum(data?.total_usage)
  if (total === null || used === null) return null
  const remaining = Math.max(0, total - used)
  return buildBalance(
    provider,
    apiBase,
    'OpenRouter',
    remaining,
    'USD',
    [
      { label: '已用额度', value: formatMoney(used, 'USD') },
      { label: '总购入额', value: formatMoney(total, 'USD') },
    ],
    'GET openrouter.ai/api/v1/credits',
  )
}

async function queryMoonshotBalance(
  provider: string,
  apiBase: string,
  host: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderBalanceQuota | null> {
  const isEn = host.endsWith('.ai')
  const url = `https://${host}/v1/users/me/balance`
  const body = await fetchJsonWithTimeout(
    url,
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const data =
    body?.data && typeof body.data === 'object'
      ? (body.data as Record<string, unknown>)
      : body
  const avail = toNum(data?.available_balance)
  if (avail === null) return null
  const currency: 'CNY' | 'USD' = isEn ? 'USD' : 'CNY'
  const cash = toNum(data?.cash_balance)
  const voucher = toNum(data?.voucher_balance)
  const details: Array<{ label: string; value: string }> = []
  if (cash !== null)
    details.push({ label: '现金余额', value: formatMoney(cash, currency) })
  if (voucher !== null)
    details.push({ label: '代金券余额', value: formatMoney(voucher, currency) })
  return buildBalance(
    provider,
    apiBase,
    'Moonshot Kimi',
    avail,
    currency,
    details,
    `GET ${host}/v1/users/me/balance`,
  )
}

async function queryStepFunBalance(
  provider: string,
  apiBase: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderBalanceQuota | null> {
  const body = await fetchJsonWithTimeout(
    'https://api.stepfun.com/v1/accounts',
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const bal = toNum(body?.balance)
  if (bal === null) return null
  const cash = toNum(body?.total_cash_balance)
  const voucher = toNum(body?.total_voucher_balance)
  const details: Array<{ label: string; value: string }> = []
  if (cash !== null)
    details.push({ label: '现金余额', value: formatMoney(cash, 'CNY') })
  if (voucher !== null)
    details.push({ label: '代金券余额', value: formatMoney(voucher, 'CNY') })
  return buildBalance(
    provider,
    apiBase,
    '阶跃星辰',
    bal,
    'CNY',
    details,
    'GET api.stepfun.com/v1/accounts',
  )
}

async function queryMimoBalance(
  provider: string,
  apiBase: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderBalanceQuota | null> {
  const body = await fetchJsonWithTimeout(
    'https://api.xiaomimimo.com/v1/platform/balance',
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const infos = Array.isArray(body?.balance_infos) ? body.balance_infos : []
  const first = infos[0] as Record<string, unknown> | undefined
  if (!first) return null
  const cash = toNum(first.cash_balance) ?? 0
  const gift = toNum(first.gift_balance) ?? 0
  const total = toNum(first.total_balance) ?? cash + gift
  const currency: 'CNY' | 'USD' =
    String(first.currency ?? 'CNY').toUpperCase() === 'USD' ? 'USD' : 'CNY'
  return buildBalance(
    provider,
    apiBase,
    '小米 MiMo',
    total,
    currency,
    [
      { label: '现金余额', value: formatMoney(cash, currency) },
      { label: '赠送余额', value: formatMoney(gift, currency) },
    ],
    'GET api.xiaomimimo.com/v1/platform/balance',
  )
}

async function queryKimiCodingPlan(
  provider: string,
  apiBase: string,
  host: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderCodingPlanQuota | null> {
  const base = `https://${host}/coding/v1`
  const body = await fetchJsonWithTimeout(
    `${base}/usages`,
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  if (!body) return null
  const windows: ProviderQuotaWindow[] = []
  const hasWin = (id: 'weekly' | 'fiveHour') => windows.some((w) => w.id === id)

  if (Array.isArray(body.limits)) {
    for (const item of body.limits) {
      const detail = (item as Record<string, unknown>)?.detail as
        Record<string, unknown> | undefined
      if (!detail) continue
      const limit = toNum(detail.limit)
      const used = toNum(detail.used)
      const remaining =
        toNum(detail.remaining) ??
        (limit !== null && used !== null ? Math.max(0, limit - used) : null)
      if (limit && limit > 0 && remaining !== null && !hasWin('fiveHour')) {
        windows.push({
          id: 'fiveHour',
          shortLabel: '5h',
          label: '5h 限额',
          usedPercent: clampPct(((limit - remaining) / limit) * 100),
          resetsAt: toEpochMs(detail.resetTime),
        })
      }
    }
  }
  if (body.usage && typeof body.usage === 'object') {
    const u = body.usage as Record<string, unknown>
    const limit = toNum(u.limit)
    const used = toNum(u.used)
    const remaining =
      toNum(u.remaining) ??
      (limit !== null && used !== null ? Math.max(0, limit - used) : null)
    if (limit && limit > 0 && remaining !== null && !hasWin('weekly')) {
      windows.push({
        id: 'weekly',
        shortLabel: 'week',
        label: 'week 限额',
        usedPercent: clampPct(((limit - remaining) / limit) * 100),
        resetsAt: toEpochMs(u.resetTime),
      })
    }
  }
  if (body.usages && typeof body.usages === 'object') {
    const usages = body.usages as Record<string, unknown>
    const map: Array<[string, 'fiveHour' | 'weekly', '5h' | 'week', string]> = [
      ['limit_5h', 'fiveHour', '5h', '5h 限额'],
      ['limit_7d', 'weekly', 'week', 'week 限额'],
    ]
    for (const [field, id, shortLabel, label] of map) {
      if (hasWin(id)) continue
      const entry = usages[field] as Record<string, unknown> | undefined
      const ratio = toNum(entry?.used_ratio)
      if (ratio !== null) {
        windows.push({
          id,
          shortLabel,
          label,
          usedPercent: clampPct(ratio <= 1 ? ratio * 100 : ratio),
          resetsAt: toEpochMs(entry?.reset_time),
        })
      }
    }
  }
  if (windows.length === 0) return null
  return buildCodingPlan(
    provider,
    apiBase,
    'Kimi For Coding',
    'Coding Plan',
    windows,
    `GET ${host}/coding/v1/usages`,
  )
}

async function queryZhipuQuotaOrBalance(
  provider: string,
  apiBase: string,
  host: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderAccountQuota | null> {
  const origin = host.includes('z.ai')
    ? 'https://api.z.ai'
    : 'https://open.bigmodel.cn'
  const quotaBody = await fetchJsonWithTimeout(
    `${origin}/api/monitor/usage/quota/limit`,
    { Authorization: apiKey },
    fetchImpl,
  )
  const limits = Array.isArray(
    (quotaBody?.data as Record<string, unknown> | undefined)?.limits,
  )
    ? ((quotaBody!.data as Record<string, unknown>).limits as unknown[])
    : []
  const windows: ProviderQuotaWindow[] = []
  for (const raw of limits) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Record<string, unknown>
    if (String(item.type ?? '') !== 'TOKENS_LIMIT') continue
    const pct = toNum(item.percentage)
    if (pct === null) continue
    const unit = toNum(item.unit)
    const resetsAt = toEpochMs(item.nextResetTime)
    if (unit === 3) {
      windows.push({
        id: 'fiveHour',
        shortLabel: '5h',
        label: '5h 限额',
        usedPercent: clampPct(pct),
        resetsAt,
      })
    } else if (unit === 6) {
      windows.push({
        id: 'weekly',
        shortLabel: 'week',
        label: 'week 限额',
        usedPercent: clampPct(pct),
        resetsAt,
      })
    }
  }
  if (windows.length > 0) {
    return buildCodingPlan(
      provider,
      apiBase,
      '智谱 GLM',
      'Coding Plan',
      windows,
      `GET ${new URL(origin).host}/api/monitor/usage/quota/limit`,
    )
  }

  // Fallback to pay-as-you-go balance when account has no Coding Plan
  const balBody = await fetchJsonWithTimeout(
    `${origin}/api/biz/account/query-customer-account-report`,
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const balData =
    balBody?.data && typeof balBody.data === 'object'
      ? (balBody.data as Record<string, unknown>)
      : null
  const avail = toNum(balData?.availableBalance) ?? toNum(balData?.balance)
  if (avail === null) return null
  const frozen = toNum(balData?.frozenBalance)
  const details: Array<{ label: string; value: string }> = [
    { label: '可用余额', value: formatMoney(avail, 'CNY') },
  ]
  if (frozen !== null && frozen > 0) {
    details.push({ label: '冻结余额', value: formatMoney(frozen, 'CNY') })
  }
  return buildBalance(
    provider,
    apiBase,
    '智谱 GLM',
    avail,
    'CNY',
    details,
    `GET ${new URL(origin).host}/api/biz/account/query-customer-account-report`,
  )
}

async function queryMiniMaxCodingPlan(
  provider: string,
  apiBase: string,
  host: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderCodingPlanQuota | null> {
  const domain = host.endsWith('.io') ? 'api.minimax.io' : 'api.minimaxi.com'
  const body = await fetchJsonWithTimeout(
    `https://${domain}/v1/api/openplatform/coding_plan/remains`,
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  if (!body) return null
  const list = Array.isArray(body.model_remains) ? body.model_remains : []
  const first = list[0] as Record<string, unknown> | undefined
  if (!first) return null
  const windows: ProviderQuotaWindow[] = []
  const intervalTotal = toNum(first.current_interval_total_count)
  const intervalUsage = toNum(first.current_interval_usage_count)
  if (intervalTotal && intervalTotal > 0 && intervalUsage !== null) {
    const used = Math.max(0, intervalTotal - intervalUsage)
    windows.push({
      id: 'fiveHour',
      shortLabel: '5h',
      label: '5h 限额',
      usedPercent: clampPct((used / intervalTotal) * 100),
      resetsAt: toEpochMs(first.end_time),
    })
  }
  const weeklyTotal = toNum(first.current_weekly_total_count)
  const weeklyUsage = toNum(first.current_weekly_usage_count)
  if (weeklyTotal && weeklyTotal > 0 && weeklyUsage !== null) {
    const used = Math.max(0, weeklyTotal - weeklyUsage)
    windows.push({
      id: 'weekly',
      shortLabel: 'week',
      label: 'week 限额',
      usedPercent: clampPct((used / weeklyTotal) * 100),
      resetsAt: toEpochMs(first.weekly_end_time),
    })
  }
  if (windows.length === 0) return null
  return buildCodingPlan(
    provider,
    apiBase,
    'MiniMax',
    'Coding Plan',
    windows,
    `GET ${domain}/v1/api/openplatform/coding_plan/remains`,
  )
}

async function queryMimoTokenPlan(
  provider: string,
  apiBase: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<ProviderCodingPlanQuota | null> {
  const body = await fetchJsonWithTimeout(
    'https://token-plan-cn.xiaomimimo.com/v1/platform/token_plan',
    { Authorization: `Bearer ${apiKey}` },
    fetchImpl,
  )
  const list = Array.isArray(body?.quotas)
    ? body.quotas
    : Array.isArray((body?.data as Record<string, unknown> | undefined)?.quotas)
      ? ((body!.data as Record<string, unknown>).quotas as unknown[])
      : []
  const windows: ProviderQuotaWindow[] = []
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Record<string, unknown>
    const period = String(item.period ?? '').toLowerCase()
    const pct =
      toNum(item.used_percent) ??
      (toNum(item.used_ratio) !== null
        ? toNum(item.used_ratio)! <= 1
          ? toNum(item.used_ratio)! * 100
          : toNum(item.used_ratio)!
        : null)
    if (pct === null) continue
    if (/5h|five_hour|hour/i.test(period)) {
      windows.push({
        id: 'fiveHour',
        shortLabel: '5h',
        label: '5h 限额',
        usedPercent: clampPct(pct),
        resetsAt: toEpochMs(item.reset_time ?? item.resets_at),
      })
    } else if (/7d|week/i.test(period)) {
      windows.push({
        id: 'weekly',
        shortLabel: 'week',
        label: 'week 限额',
        usedPercent: clampPct(pct),
        resetsAt: toEpochMs(item.reset_time ?? item.resets_at),
      })
    }
  }
  if (windows.length === 0) return null
  return buildCodingPlan(
    provider,
    apiBase,
    '小米 MiMo',
    'Token Plan',
    windows,
    'GET token-plan-cn.xiaomimimo.com/v1/platform/token_plan',
  )
}

export async function querySingleProviderQuota(
  input: { provider: string; apiBase: string; apiKey: string },
  fetchImpl: typeof fetch = fetch,
): Promise<ProviderAccountQuota | null> {
  const apiKey = input.apiKey.trim()
  if (!apiKey) return null
  const route = detectProviderQuotaRoute(input.apiBase)
  if (!route) return null

  if (route.kind === 'coding_plan') {
    if (route.id === 'kimi') {
      return queryKimiCodingPlan(
        input.provider,
        input.apiBase,
        route.host,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'zhipu') {
      return queryZhipuQuotaOrBalance(
        input.provider,
        input.apiBase,
        route.host,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'minimax') {
      return queryMiniMaxCodingPlan(
        input.provider,
        input.apiBase,
        route.host,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'mimo') {
      return queryMimoTokenPlan(
        input.provider,
        input.apiBase,
        apiKey,
        fetchImpl,
      )
    }
  } else {
    if (route.id === 'deepseek') {
      return queryDeepSeekBalance(
        input.provider,
        input.apiBase,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'siliconflow') {
      return querySiliconFlowBalance(
        input.provider,
        input.apiBase,
        route.host,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'openrouter') {
      return queryOpenRouterBalance(
        input.provider,
        input.apiBase,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'moonshot') {
      return queryMoonshotBalance(
        input.provider,
        input.apiBase,
        route.host,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'stepfun') {
      return queryStepFunBalance(
        input.provider,
        input.apiBase,
        apiKey,
        fetchImpl,
      )
    }
    if (route.id === 'mimo') {
      return queryMimoBalance(input.provider, input.apiBase, apiKey, fetchImpl)
    }
  }
  return null
}

const PROVIDER_QUOTA_TTL_MS = 60_000

export class ProviderQuotaService {
  private readonly cache = new Map<
    string,
    { fetchedAt: number; quota: ProviderAccountQuota | null }
  >()

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async queryForEntries(
    entries: readonly ModelEntry[],
    opts: { forceRefresh?: boolean } = {},
  ): Promise<Record<string, ProviderAccountQuota>> {
    const now = Date.now()
    // Deduplicate by (provider, apiBase) keeping first entry that has a key.
    const targets = new Map<
      string,
      { provider: string; apiBase: string; apiKey: string }
    >()
    for (const entry of entries) {
      if (entry.authMode === 'external_cli' || entry.protocol === 'cli-bridge')
        continue
      const apiKey = entry.apiKey?.trim()
      if (!apiKey || !entry.apiBase) continue
      if (!detectProviderQuotaRoute(entry.apiBase)) continue
      const key = `${entry.provider}::${entry.apiBase}`
      if (!targets.has(key)) {
        targets.set(key, {
          provider: entry.provider,
          apiBase: entry.apiBase,
          apiKey,
        })
      }
    }

    const result: Record<string, ProviderAccountQuota> = {}
    await Promise.all(
      [...targets.entries()].map(async ([cacheKey, target]) => {
        const cached = this.cache.get(cacheKey)
        if (
          !opts.forceRefresh &&
          cached &&
          now - cached.fetchedAt < PROVIDER_QUOTA_TTL_MS
        ) {
          if (cached.quota) result[target.provider] = cached.quota
          return
        }
        const fresh = await querySingleProviderQuota(target, this.fetchImpl)
        // Keep last good result on transient failure
        const resolved = fresh ?? cached?.quota ?? null
        this.cache.set(cacheKey, { fetchedAt: Date.now(), quota: resolved })
        if (resolved) result[target.provider] = resolved
      }),
    )
    return result
  }

  clearCache(): void {
    this.cache.clear()
  }
}
