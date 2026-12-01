import { offloadMessageImages } from '../../llm/content'
import {
  estimateTextTokens,
  type ImagePricing,
} from '../../llm/token-estimate'
import type { ContentBlock, Message } from '../../llm/types'
import type { Session } from '../../session-log/session'
import { deriveEventMessage } from '../../session-log/surface'
import {
  DEFAULT_IMAGE_PRICING,
  ROLE_OVERHEAD,
  estimateMessage,
  recipientImageBoundaryIndex,
  type TokenMeasurement,
} from './token-meter'

const BLOCK_OVERHEAD = 4

export type ContextBreakdownCategoryKey =
  | 'system'
  | 'tools'
  | 'instructions'
  | 'compactionSummary'
  | 'conversation'
  | 'toolResults'

export interface ContextBreakdownCategory {
  key: ContextBreakdownCategoryKey
  label: string
  tokens: number
  /** Share of total contextWindow (0..1). */
  ratio: number
  /** Share of usedTokens (0..1). */
  shareOfUsed: number
  detail?: string
}

export interface ContextLastUsageSummary {
  inputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  outputTokens: number
  cacheHitRate: number | null
}

export type ContextCompactDisabledReason =
  | 'empty'
  | 'too_short'
  | 'external_cli'
  | 'compacting'

export interface SessionContextBreakdown {
  sessionId: string
  source: 'api_calibrated' | 'estimated' | 'idle' | 'external_cli'
  usedTokens: number
  contextWindow: number
  ratio: number
  remainingTokens: number
  autoCompactEnabled: boolean
  autoCompactAtTokens: number | null
  categories: ContextBreakdownCategory[]
  lastUsage: ContextLastUsageSummary | null
  canCompact: boolean
  isBusy: boolean
  isCompacting: boolean
  compactDisabledReason: ContextCompactDisabledReason | null
  model: string | null
  provider: string | null
}

function countLiveImages(blocks: readonly ContentBlock[]): number {
  let count = 0
  for (const block of blocks) {
    if (block.type === 'image') count += 1
    else if (block.type === 'tool-result') count += countLiveImages(block.content)
  }
  return count
}

function isCompactionRunning(session: Session): boolean {
  let running = false
  for (const event of session.events) {
    if (event.type === 'compaction/start') running = true
    else if (event.type === 'compaction/end') running = false
  }
  return running
}

export interface ComputeContextBreakdownInput {
  sessionId: string
  session: Session | undefined
  measurement: TokenMeasurement | null
  pricing?: ImagePricing
  budget?: { contextWindow: number; triggerTokens: number }
  compactionConfig: { auto: boolean }
  fallbackContextWindow: number
  hasCompactableRange: boolean
  isBusy: boolean
  isExternalCli: boolean
  model?: string | null
  provider?: string | null
}

export function computeContextBreakdown(
  input: ComputeContextBreakdownInput,
): SessionContextBreakdown {
  const {
    sessionId,
    session,
    measurement,
    pricing = DEFAULT_IMAGE_PRICING,
    budget,
    compactionConfig,
    fallbackContextWindow,
    hasCompactableRange,
    isBusy,
    isExternalCli,
    model = null,
    provider = null,
  } = input

  const contextWindow = Math.max(
    0,
    Math.floor(budget?.contextWindow ?? fallbackContextWindow),
  )
  const autoCompactAtTokens =
    !isExternalCli && budget ? budget.triggerTokens : null

  const emptyResult = (
    source: SessionContextBreakdown['source'],
    reason: ContextCompactDisabledReason,
  ): SessionContextBreakdown => ({
    sessionId,
    source,
    usedTokens: 0,
    contextWindow,
    ratio: 0,
    remainingTokens: contextWindow,
    autoCompactEnabled: !isExternalCli && compactionConfig.auto,
    autoCompactAtTokens,
    categories: [],
    lastUsage: null,
    canCompact: false,
    isBusy,
    isCompacting: false,
    compactDisabledReason: reason,
    model,
    provider,
  })

  if (!session || !measurement) {
    return emptyResult(
      isExternalCli ? 'external_cli' : 'idle',
      isExternalCli ? 'external_cli' : 'empty',
    )
  }

  const isCompacting = isCompactionRunning(session)
  const header = session.requestHeader()
  const nodes = session.surface.nodes
  const events = session.events
  const offloaded = session.offloadedImages()
  const boundary = recipientImageBoundaryIndex(
    nodes.map((seq) => ({ seq })),
    events,
  )

  const rawBuckets: Record<ContextBreakdownCategoryKey, number> = {
    system: 0,
    tools: 0,
    instructions: 0,
    compactionSummary: 0,
    conversation: 0,
    toolResults: 0,
  }

  if (header?.system) {
    rawBuckets.system = estimateTextTokens(header.system) + ROLE_OVERHEAD
  }
  const toolCount = header?.tools?.length ?? 0
  if (header?.tools && toolCount > 0) {
    rawBuckets.tools =
      estimateTextTokens(JSON.stringify(header.tools)) + BLOCK_OVERHEAD
  }

  let instructionCount = 0
  let compactionCount = 0
  let userTurnCount = 0
  let conversationCount = 0
  let toolResultCount = 0
  let liveFrameCount = 0

  for (let idx = 0; idx < nodes.length; idx += 1) {
    const seq = nodes[idx]!
    const event = events[seq]
    if (!event) continue
    const derived = deriveEventMessage(event)
    if (!derived) continue

    const stripScoped = !(idx > boundary && event.type === 'tool/result')
    const effective: Message =
      offloaded.has(seq) || stripScoped
        ? offloadMessageImages(derived)
        : derived
    const rawTokens = estimateMessage(effective, pricing)

    if (event.type === 'tool/result') {
      rawBuckets.toolResults += rawTokens
      toolResultCount += 1
      liveFrameCount += countLiveImages(effective.content)
      continue
    }
    if (event.type === 'user/message') {
      if (derived.source.kind === 'context') {
        if (derived.source.producer === 'compaction') {
          rawBuckets.compactionSummary += rawTokens
          compactionCount += 1
        } else {
          rawBuckets.instructions += rawTokens
          instructionCount += 1
        }
      } else {
        rawBuckets.conversation += rawTokens
        userTurnCount += 1
        conversationCount += 1
      }
      continue
    }
    if (event.type === 'assistant/message') {
      rawBuckets.conversation += rawTokens
      conversationCount += 1
    }
  }

  const rawTotal = Object.values(rawBuckets).reduce((sum, n) => sum + n, 0)
  const usedTokens = Math.max(0, Math.round(measurement.totalTokens))

  const orderedDefs: Array<{
    key: ContextBreakdownCategoryKey
    label: string
    detail?: string
  }> = [
    { key: 'system', label: '系统提示词' },
    {
      key: 'tools',
      label: '工具定义',
      ...(toolCount > 0 ? { detail: `${toolCount} 个工具` } : {}),
    },
    {
      key: 'instructions',
      label: '规则与技能',
      ...(instructionCount > 0 ? { detail: `${instructionCount} 段注入` } : {}),
    },
    {
      key: 'compactionSummary',
      label: '历史压缩摘要',
      ...(compactionCount > 0 ? { detail: '已保留摘要' } : {}),
    },
    {
      key: 'conversation',
      label: '对话消息',
      ...(userTurnCount > 0
        ? { detail: `${userTurnCount} 轮对话` }
        : conversationCount > 0
          ? { detail: `${conversationCount} 条` }
          : {}),
    },
    {
      key: 'toolResults',
      label: '工具结果与画面帧',
      ...(toolResultCount > 0
        ? {
            detail:
              liveFrameCount > 0
                ? `${toolResultCount} 次 · ${liveFrameCount} 帧`
                : `${toolResultCount} 次结果`,
          }
        : {}),
    },
  ]

  const scaledTokens: Record<ContextBreakdownCategoryKey, number> = {
    system: 0,
    tools: 0,
    instructions: 0,
    compactionSummary: 0,
    conversation: 0,
    toolResults: 0,
  }
  if (rawTotal > 0 && usedTokens > 0) {
    let allocated = 0
    let largestKey: ContextBreakdownCategoryKey | null = null
    let largestRaw = -1
    for (const def of orderedDefs) {
      const raw = rawBuckets[def.key]
      if (raw <= 0) continue
      const scaled = Math.round((raw / rawTotal) * usedTokens)
      scaledTokens[def.key] = scaled
      allocated += scaled
      if (raw > largestRaw) {
        largestRaw = raw
        largestKey = def.key
      }
    }
    const diff = usedTokens - allocated
    if (largestKey && diff !== 0) {
      scaledTokens[largestKey] = Math.max(0, scaledTokens[largestKey] + diff)
    }
  }

  const categories: ContextBreakdownCategory[] = orderedDefs
    .filter((def) => scaledTokens[def.key] > 0)
    .map((def) => {
      const tokens = scaledTokens[def.key]
      return {
        key: def.key,
        label: def.label,
        tokens,
        ratio: contextWindow > 0 ? Math.min(1, tokens / contextWindow) : 0,
        shareOfUsed: usedTokens > 0 ? tokens / usedTokens : 0,
        ...(def.detail ? { detail: def.detail } : {}),
      }
    })

  let lastUsage: ContextLastUsageSummary | null = null
  if (measurement.baseline.kind === 'usage') {
    const u = measurement.baseline.usage
    const cacheRead = u.cacheReadTokens ?? 0
    const cacheWrite = u.cacheWriteTokens ?? 0
    const totalPrompt = u.inputTokens + cacheRead + cacheWrite
    lastUsage = {
      inputTokens: u.inputTokens,
      cacheReadTokens: cacheRead,
      cacheWriteTokens: cacheWrite,
      outputTokens: u.outputTokens,
      cacheHitRate: totalPrompt > 0 ? cacheRead / totalPrompt : null,
    }
  }

  const source: SessionContextBreakdown['source'] = isExternalCli
    ? 'external_cli'
    : measurement.baseline.kind === 'usage'
      ? 'api_calibrated'
      : usedTokens > 0
        ? 'estimated'
        : 'idle'

  let compactDisabledReason: ContextCompactDisabledReason | null = null
  if (isExternalCli) compactDisabledReason = 'external_cli'
  else if (isCompacting) compactDisabledReason = 'compacting'
  else if (nodes.length === 0) compactDisabledReason = 'empty'
  else if (!hasCompactableRange) compactDisabledReason = 'too_short'

  return {
    sessionId,
    source,
    usedTokens,
    contextWindow,
    ratio: contextWindow > 0 ? Math.min(1, usedTokens / contextWindow) : 0,
    remainingTokens: Math.max(0, contextWindow - usedTokens),
    autoCompactEnabled: !isExternalCli && compactionConfig.auto,
    autoCompactAtTokens,
    categories,
    lastUsage,
    canCompact: compactDisabledReason === null,
    isBusy,
    isCompacting,
    compactDisabledReason,
    model: header?.config.model ?? model,
    provider: header?.config.provider ?? provider,
  }
}
