import type { CliBridgeQuota, CliBridgeQuotaPool } from '../types'

export type QuotaTone = 'ok' | 'warn' | 'error' | 'neutral'

export interface DockQuotaWindowItem {
  id: 'weekly' | 'fiveHour'
  shortLabel: 'week' | '5h'
  percent: number
  resetsText: string
  tone: QuotaTone
}

export type DockQuotaSummary = {
  kind: 'windows'
  title: '套餐额度'
  windows: DockQuotaWindowItem[]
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

export function formatDockQuotaSummary(opts: {
  bridgeQuota?: CliBridgeQuota | null
  modelId?: string | null
  providerLabel?: string
  nowMs?: number
}): DockQuotaSummary | null {
  const nowMs = opts.nowMs ?? Date.now()
  if (!opts.bridgeQuota) return null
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
  const lines: string[] = []
  if (q.planLabel) lines.push(`套餐：${q.planLabel}`)
  for (const w of windows) {
    lines.push(
      `${w.shortLabel === 'week' ? '7 天周期' : '5 小时窗口'}：已用 ${w.percent}%${w.resetsText ? ` · ${w.resetsText}` : ''}`,
    )
  }
  if (q.creditsBalance) lines.push(`额度点数：${q.creditsBalance}`)
  if (q.localStats.turnsToday > 0) {
    lines.push(
      `今日：${q.localStats.turnsToday} 轮${q.localStats.imagesToday > 0 ? ` · ${q.localStats.imagesToday} 图` : ''}`,
    )
  }
  return {
    kind: 'windows',
    title: '套餐额度',
    windows,
    tooltipTitle: opts.providerLabel
      ? `${opts.providerLabel} · ${pool?.shortLabel ?? '套餐额度'}`
      : 'ACP 套餐额度',
    tooltipLines: lines,
  }
}

export function formatQuotaSummary(
  quota: CliBridgeQuota | null | undefined,
  nowMs = Date.now(),
): string {
  if (!quota) return ''
  if (quota.pools && quota.pools.length > 0) {
    return quota.pools
      .map((pool) => {
        const pct = pool.weeklyUsedPercent ?? pool.fiveHourUsedPercent
        return pct === null
          ? `${pool.shortLabel}`
          : `${pool.shortLabel} ${Math.round(pct)}%`
      })
      .join(' · ')
  }
  if (quota.usedPercent !== null) {
    const win = formatWindowShort(quota)
    const reset = formatResetCountdown(quota.resetsAt, nowMs)
    return `${win} 已用 ${Math.round(quota.usedPercent)}%${reset ? ` · ${reset}` : ''}`
  }
  if (quota.creditsBalance) return `额度点数 ${quota.creditsBalance}`
  if (quota.localStats.turnsToday > 0) {
    return `今日 ${quota.localStats.turnsToday} 轮`
  }
  return quota.planLabel ?? ''
}

export function formatQuotaPillText(
  quota: CliBridgeQuota | null | undefined,
): string {
  if (!quota) return 'CLI'
  if (quota.pools && quota.pools.length > 0) {
    const primary =
      quota.pools.find((p) => p.id === 'gemini') ?? quota.pools[0]!
    const pct = primary.weeklyUsedPercent ?? primary.fiveHourUsedPercent
    const win = primary.weeklyUsedPercent !== null ? 'week' : '5h'
    if (pct !== null) return `${primary.shortLabel} ${win} ${Math.round(pct)}%`
    if (primary.limited || quota.limited) return '429 受限'
    return primary.shortLabel
  }
  if (quota.limited && quota.usedPercent === null) return '429 受限'
  if (quota.usedPercent !== null) {
    return `${formatWindowShort(quota)} ${Math.round(quota.usedPercent)}%`
  }
  if (quota.mode === 'passive') return '对话同步'
  if (quota.mode === 'managed') return '套餐托管'
  return 'CLI'
}

export function formatPoolBadges(
  quota: CliBridgeQuota | null | undefined,
): Array<{ text: string; tone: QuotaTone }> {
  if (!quota?.pools || quota.pools.length === 0) return []
  return quota.pools.map((pool) => {
    const pct = pool.weeklyUsedPercent ?? pool.fiveHourUsedPercent
    const win = pool.weeklyUsedPercent !== null ? 'week' : '5h'
    return {
      text:
        pct !== null
          ? `${pool.shortLabel} ${win} ${Math.round(pct)}%`
          : pool.shortLabel,
      tone: poolTone(pool),
    }
  })
}

export function formatLocalStatsSummary(
  quota: CliBridgeQuota | null | undefined,
): string {
  if (!quota?.localStats) return ''
  const parts: string[] = []
  if (quota.localStats.turnsToday > 0) {
    parts.push(`今日对话 ${quota.localStats.turnsToday} 次`)
  }
  if (quota.localStats.imagesToday > 0) {
    parts.push(`生图 ${quota.localStats.imagesToday} 张`)
  }
  if (
    typeof quota.localStats.sessionTokens === 'number' &&
    quota.localStats.sessionTokens > 0
  ) {
    const tok = quota.localStats.sessionTokens
    const formatted =
      tok >= 1_000_000
        ? `${(tok / 1_000_000).toFixed(1)}M`
        : tok >= 1_000
          ? `${(tok / 1_000).toFixed(1)}k`
          : String(tok)
    parts.push(`本机累计 ${formatted} tokens`)
  }
  return parts.join(' · ')
}
