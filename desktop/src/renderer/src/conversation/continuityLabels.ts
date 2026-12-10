import type { BridgeContinuitySummary } from './types'

const DRIVER_LABELS: Record<string, string> = {
  codex_cli: 'Codex',
  claude_code: 'Claude Code',
  antigravity_cli: 'Antigravity',
}

export interface ContinuityDisplay {
  readonly driverLabel: string
  readonly outcomeLabel: string
  readonly handoffLabel: string | null
  readonly acceptanceLabel: string | null
  readonly summaryLine: string
}

export function formatContinuityDisplay(
  summary: BridgeContinuitySummary,
): ContinuityDisplay {
  const driverLabel = DRIVER_LABELS[summary.driver] ?? summary.driver
  let outcomeLabel = '新会话'
  switch (summary.outcome) {
    case 'native_resumed':
      outcomeLabel = '原生续接'
      break
    case 'handoff_fallback':
      outcomeLabel = '增量交接新建'
      break
    case 'uncertain':
      outcomeLabel = '状态待核对'
      break
    case 'new_session':
    default:
      outcomeLabel = '新会话'
      break
  }

  let handoffLabel: string | null = null
  if (summary.handoff) {
    const h = summary.handoff
    if (
      summary.outcome === 'native_resumed' &&
      h.itemCount === 0 &&
      h.state === 'accepted'
    ) {
      handoffLabel = '零历史重发'
    } else if (h.itemCount > 0) {
      handoffLabel =
        h.state === 'accepted'
          ? `增量交接 ${h.itemCount} 条`
          : h.state === 'pending'
            ? `交接待确认 ${h.itemCount} 条`
            : `交接未确认 ${h.itemCount} 条`
    } else if (h.state === 'uncertain') {
      handoffLabel = '交接状态待核对'
    }
  }

  let acceptanceLabel: string | null = null
  if (summary.providerAcceptance === 'uncertain') {
    acceptanceLabel = '投递待确认'
  } else if (summary.providerTurnStatus === 'interrupted') {
    acceptanceLabel = '本轮已中止'
  }

  const parts = [outcomeLabel, handoffLabel, acceptanceLabel].filter(
    (part): part is string => Boolean(part),
  )

  return {
    driverLabel,
    outcomeLabel,
    handoffLabel,
    acceptanceLabel,
    summaryLine: parts.join(' · '),
  }
}
