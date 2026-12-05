import type {
  CliBridgeQuota,
  CliBridgeQuotaPool,
  ProviderAccountQuota,
} from '../types'

export type QuotaTone = 'ok' | 'warn' | 'error' | 'neutral'

export interface DockQuotaWindowItem {
  id: 'weekly' | 'fiveHour'
  shortLabel: 'week' | '5h'
  percent: number
  resetsText: string
  tone: QuotaTone
}

export type DockQuotaSummary =
  | {
      kind: 'windows'
      title: '套餐额度'
      windows: DockQuotaWindowItem[]
      tooltipTitle: string
      tooltipLines: string[]
    }
  | {
      kind: 'balance'
      title: '账户余额'
      formatted: string
      currency: 'CNY' | 'USD'
      tone: QuotaTone
      tooltipTitle: string
      tooltipLines: string[]
    }

export function percentTone(
  percent: number | null | undefined,
  limited = false,
): QuotaTone {
  if (limited || (typeof percent === 'number' && percent >= 100)) {
    return 'error'
  }
  if (typeof percent === 'number' && percent >= 80) {
    return 'warn'
  }
  return 'ok'
}

export function quotaTone(quota: CliBridgeQuota | null | undefined): QuotaTone {
  if (!quota) return 'neutral'
  if (quota.pools && quota.pools.length > 0) {
    const primary =
      quota.pools.find((p) => p.id === 'gemini') ?? quota.pools[0]!
    const pct = primary.weeklyUsedPercent ?? primary.fiveHourUsedPercent
    return percentTone(pct, quota.limited || primary.limited)
  }
  if (
    quota.limited ||
    (quota.usedPercent !== null && quota.usedPercent >= 100)
  ) {
    return 'error'
  }
  if (quota.usedPercent !== null && quota.usedPercent >= 80) {
    return 'warn'
  }
  return 'ok'
}

export function poolTone(pool: CliBridgeQuotaPool): QuotaTone {
  const pct = pool.weeklyUsedPercent ?? pool.fiveHourUsedPercent
  return percentTone(pct, pool.limited)
}

export function formatResetCountdown(
  resetsAt: number | null | undefined,
  nowMs = Date.now(),
): string {
  if (!resetsAt || !Number.isFinite(resetsAt)) return ''
  const diffMs = resetsAt - nowMs
  if (diffMs <= 0) return '即将重置'
  const mins = Math.round(diffMs / 60_000)
  if (mins < 60) return `${mins} 分钟后重置`
  const hours = Math.floor(mins / 60)
  const remMins = mins % 60
  if (hours < 24) {
    return remMins > 0
      ? `${hours} 小时 ${remMins} 分钟后重置`
      : `${hours} 小时后重置`
  }
  const days = Math.floor(hours / 24)
  const remHours = hours % 24
  return remHours > 0 ? `${days} 天 ${remHours} 小时后重置` : `${days} 天后重置`
}

export function formatWindowShort(quota: CliBridgeQuota): string {
  if (quota.windowLabel?.includes('7 天') || quota.windowLabel?.includes('周'))
    return 'week'
  if (quota.windowLabel?.includes('5 小时')) return '5h'
  if (quota.windowLabel) return quota.windowLabel.replace('窗口', '')
  return quota.mode === 'exact' ? 'week' : '5h'
}

/**
 * Selects the single quota pool belonging to the active model so Dock never
 * renders stacked multi-pool rows (e.g. Antigravity Gemini vs Claude/GPT).
 */
export function selectActiveModelPool(
  quota: CliBridgeQuota | null | undefined,
  modelId: string | null | undefined,
): CliBridgeQuotaPool | null {
  if (!quota?.pools || quota.pools.length === 0) return null
  if (quota.pools.length === 1) return quota.pools[0]!
  const id = (modelId ?? '').toLowerCase()
  if (
    id.includes('claude') ||
    id.includes('opus') ||
    id.includes('sonnet') ||
    id.includes('gpt')
  ) {
    return (
      quota.pools.find(
        (p) =>
          p.id.toLowerCase().includes('claude') ||
          p.id.toLowerCase().includes('gpt'),
      ) ?? quota.pools[0]!
    )
  }
  if (id.includes('gemini') || id.includes('orchestrator')) {
    return (
      quota.pools.find((p) => p.id.toLowerCase().includes('gemini')) ??
      quota.pools[0]!
    )
  }
  return quota.pools[0]!
}

/**
 * Formats the single-row pinned quota/balance footer inside Dock ModelPicker.
 * Returns `null` when the active provider does not expose quota or balance.
 */
export function formatDockQuotaSummary(opts: {
  bridgeQuota?: CliBridgeQuota | null
  providerQuota?: ProviderAccountQuota | null
  modelId?: string | null
  providerLabel?: string
  nowMs?: number
}): DockQuotaSummary | null {
  const nowMs = opts.nowMs ?? Date.now()
  if (opts.bridgeQuota) {
    const q = opts.bridgeQuota
    const pool = selectActiveModelPool(q, opts.modelId)
    const windows: DockQuotaWindowItem[] = []
    if (pool) {
      if (pool.weeklyUsedPercent !== null) {
        windows.push({
          id: 'weekly',
          shortLabel: 'week',
          percent: Math.round(pool.weeklyUsedPercent),
          resetsText: formatResetCountdown(pool.weeklyResetsAt, nowMs),
          tone: percentTone(pool.weeklyUsedPercent, pool.limited),
        })
      }
      if (pool.fiveHourUsedPercent !== null) {
        windows.push({
          id: 'fiveHour',
          shortLabel: '5h',
          percent: Math.round(pool.fiveHourUsedPercent),
          resetsText: formatResetCountdown(pool.fiveHourResetsAt, nowMs),
          tone: percentTone(pool.fiveHourUsedPercent, pool.limited),
        })
      }
    } else if (q.usedPercent !== null) {
      const isFiveHour = formatWindowShort(q) === '5h'
      windows.push({
        id: isFiveHour ? 'fiveHour' : 'weekly',
        shortLabel: isFiveHour ? '5h' : 'week',
        percent: Math.round(q.usedPercent),
        resetsText: formatResetCountdown(q.resetsAt, nowMs),
        tone: percentTone(q.usedPercent, q.limited),
      })
    }
    if (windows.length === 0) return null
    const tooltipLines = windows.map(
      (w) =>
        `${w.shortLabel} 已用 ${w.percent}%${w.resetsText ? ` · ${w.resetsText}` : ''}`,
    )
    if (q.creditsBalance) {
      tooltipLines.push(`积分余额：${q.creditsBalance}`)
    }
    const headerParts = [opts.providerLabel, pool?.label, q.planLabel].filter(
      Boolean,
    )
    return {
      kind: 'windows',
      title: '套餐额度',
      windows,
      tooltipTitle: headerParts.join(' · ') || '套餐额度',
      tooltipLines,
    }
  }

  if (opts.providerQuota) {
    if (opts.providerQuota.kind === 'coding_plan') {
      const windows: DockQuotaWindowItem[] = opts.providerQuota.windows.map(
        (w) => ({
          id: w.id,
          shortLabel: w.shortLabel,
          percent: Math.round(w.usedPercent),
          resetsText: formatResetCountdown(w.resetsAt, nowMs),
          tone: percentTone(
            w.usedPercent,
            opts.providerQuota!.kind === 'coding_plan' &&
              opts.providerQuota!.limited,
          ),
        }),
      )
      if (windows.length === 0) return null
      return {
        kind: 'windows',
        title: '套餐额度',
        windows,
        tooltipTitle: `${opts.providerQuota.label} · ${opts.providerQuota.planLabel}`,
        tooltipLines: windows.map(
          (w) =>
            `${w.shortLabel} 已用 ${w.percent}%${w.resetsText ? ` · ${w.resetsText}` : ''}`,
        ),
      }
    }
    if (opts.providerQuota.kind === 'balance') {
      const b = opts.providerQuota
      const tone: QuotaTone = b.depleted ? 'error' : b.low ? 'warn' : 'ok'
      return {
        kind: 'balance',
        title: '账户余额',
        formatted: `${b.formatted} ${b.currency}`,
        currency: b.currency,
        tone,
        tooltipTitle: `${b.label} 账户余额`,
        tooltipLines:
          b.details.length > 0
            ? b.details.map((d) => `${d.label}：${d.value}`)
            : [`当前可用：${b.formatted} ${b.currency}`],
      }
    }
  }
  return null
}

export function formatQuotaPillText(
  quota: CliBridgeQuota | null | undefined,
): string {
  if (!quota) return 'CLI'
  if (quota.pools && quota.pools.length > 0) {
    const primary =
      quota.pools.find((p) => p.id === 'gemini') ?? quota.pools[0]!
    if (primary.limited || quota.limited) return `${primary.shortLabel} 已限流`
    if (primary.weeklyUsedPercent !== null) {
      return `${primary.shortLabel} week ${primary.weeklyUsedPercent}%`
    }
    if (primary.fiveHourUsedPercent !== null) {
      return `${primary.shortLabel} 5h ${primary.fiveHourUsedPercent}%`
    }
  }
  if (quota.mode === 'managed') {
    return quota.limited ? '429 受限' : '套餐托管'
  }
  const win = formatWindowShort(quota)
  if (quota.limited) return `${win} 已限流`
  if (quota.usedPercent !== null) return `${win} ${quota.usedPercent}%`
  return quota.mode === 'passive' ? '对话同步' : '已连接'
}

export function formatPoolBadges(
  quota: CliBridgeQuota | null | undefined,
): Array<{ text: string; tone: QuotaTone }> {
  if (!quota) return []
  if (quota.pools && quota.pools.length > 0) {
    return quota.pools.map((pool) => {
      const tone = poolTone(pool)
      if (pool.limited) {
        return { text: `${pool.shortLabel} 已限流`, tone: 'error' }
      }
      if (pool.weeklyUsedPercent !== null) {
        return {
          text: `${pool.shortLabel} week ${pool.weeklyUsedPercent}%`,
          tone,
        }
      }
      if (pool.fiveHourUsedPercent !== null) {
        return {
          text: `${pool.shortLabel} 5h ${pool.fiveHourUsedPercent}%`,
          tone,
        }
      }
      return { text: pool.shortLabel, tone: 'neutral' }
    })
  }
  return [{ text: formatQuotaPillText(quota), tone: quotaTone(quota) }]
}

export function formatLocalStatsSummary(
  quota: CliBridgeQuota | null | undefined,
): string {
  if (!quota) return ''
  const parts: string[] = []
  if (quota.localStats.turnsToday > 0) {
    parts.push(`今日对话 ${quota.localStats.turnsToday} 次`)
  }
  if (quota.localStats.imagesToday > 0) {
    parts.push(`生图 ${quota.localStats.imagesToday} 张`)
  }
  if (quota.localStats.sessionTokens && quota.localStats.sessionTokens > 0) {
    const k = (quota.localStats.sessionTokens / 1000).toFixed(1)
    parts.push(`本机累计 ${k}k tokens`)
  }
  return parts.join(' · ')
}
