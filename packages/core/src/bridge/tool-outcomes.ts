/**
 * Durable project tool execution receipts (`bridge/tool-outcome`), persistent
 * operation ID derivation, argument canonicalization, crash reconciliation,
 * and media authorization re-verification for A2.
 *
 * Design guarantees:
 * 1. Provider streaming progress (`tool_start` / `tool_end`) is kept strictly
 *    separate from Cutroom's committed project execution receipts.
 * 2. Formal external MCP clients with a verified principal and explicit
 *    `_meta["cutroom/operationId"]` get a durable `operationId` scoped by
 *    `(projectId, projectIdentity, origin='external_mcp', principal, clientOperationId)`
 *    WITHOUT the ephemeral transport connection ID, enabling safe dedup across
 *    disconnects and host restarts.
 * 3. Every mutating or tracked call persists `started` BEFORE execution. On
 *    crash recovery before a receipt is written, `timeline.json`'s
 *    `lastMutation.operationId` + `revision` + `projectId` are verified:
 *    - Exact single-write match -> `applied` (never replayed).
 *    - Overwritten / draft / media / export / missing proof -> `needs_reconcile`
 *      (never auto-replayed).
 * 4. Reusing receipts across reconnects or handoffs re-verifies current media
 *    authorization: commit facts remain readable, while image/media bytes are
 *    stripped with an explicit `media_unauthorized` status if access was revoked.
 */
import { createHash } from 'node:crypto'
import type { ProjectOperationTarget } from '../editing/mcp-operation'
import type { VideoProject } from '../editing/types'
import type { ToolExecutionResult } from '../harness/tools/definition'
import type { Session } from '../session-log/session'
import type { SessionEvent } from '../session-log/types'
import { ownEventsStartIndex } from './session-bindings'

export type ProjectToolOutcomeOrigin =
  'builtin_agent' | 'managed_cli_mcp' | 'external_mcp'

export type ProjectToolOutcomeStatus =
  | 'started'
  | 'applied'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'needs_reconcile'

export interface ProjectToolOutcomeSubordinateIds {
  connectionId?: string
  providerCallId?: string
  clientOperationId?: string
  principalHash?: string
}

export interface ProjectToolOutcome {
  version: 1
  operationId: string
  projectId: string | null
  origin: ProjectToolOutcomeOrigin
  source: string
  turnId: string
  toolName: string
  argumentsHash: string
  argumentsSummary: string
  status: ProjectToolOutcomeStatus
  mutated: boolean
  revisionBefore: number | null
  revisionAfter: number | null
  draft?: { runId: string; generation: number }
  targets: ProjectOperationTarget[]
  subordinateIds?: ProjectToolOutcomeSubordinateIds
  reconcileReason?: string
  recoveredFromLastMutation?: boolean
  mediaAttachmentIds?: string[]
  recordedAt: string
}

declare module '../session-log/types' {
  interface SessionEventMap {
    'bridge/tool-outcome': ProjectToolOutcome
  }
}

export interface ProjectedToolOutcomes {
  /** All outcome events owned by this session (excluding inherited fork prefix). */
  events: Array<ProjectToolOutcome & { seq: number }>
  /** Latest outcome state per `operationId`. */
  latestByOperationId: Map<string, ProjectToolOutcome & { seq: number }>
  /** Initial `started` outcome per `operationId` (captures original `revisionBefore` & `argumentsHash`). */
  startedByOperationId: Map<string, ProjectToolOutcome & { seq: number }>
}

/** Deterministic canonical JSON stringification (deep-sorts object keys). */
export function canonicalizeToolArguments(value: unknown): string {
  if (value === null || value === undefined) return 'null'
  if (typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeToolArguments(item)).join(',')}]`
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalizeToolArguments(v)}`).join(',')}}`
}

/** Stable SHA-256 hash of `(toolName, canonicalArgs)`. */
export function hashToolArguments(toolName: string, args: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify([toolName, canonicalizeToolArguments(args)]))
    .digest('hex')
}

/** Concise sanitized argument summary for durable receipts (never logs large base64 blobs). */
export function summarizeToolArguments(args: unknown, maxChars = 240): string {
  try {
    const raw = canonicalizeToolArguments(args)
    if (raw.length <= maxChars) return raw
    return `${raw.slice(0, maxChars - 1)}…`
  } catch {
    return '{}'
  }
}

/** Sanitized short hash of a verifiable credential/principal for subordinate tracking. */
export function hashPrincipal(principal: string): string {
  return createHash('sha256')
    .update(`cutroom-principal-v1:${principal}`)
    .digest('hex')
    .slice(0, 16)
}

/**
 * Derive a cross-reconnect persistent `operationId` for formal external MCP calls
 * that carry an explicit `_meta["cutroom/operationId"]`.
 * Ephemeral connection IDs (`this.id`) are deliberately excluded.
 */
export function derivePersistentExternalOperationId(input: {
  projectId: string
  projectIdentity: string
  principal: string
  clientOperationId: string
}): string {
  return (
    'mcp-' +
    createHash('sha256')
      .update(
        JSON.stringify([
          'cutroom-external-op-v1',
          input.projectId,
          input.projectIdentity,
          'external_mcp',
          input.principal,
          input.clientOperationId,
        ]),
      )
      .digest('hex')
      .slice(0, 32)
  )
}

function isValidToolOutcome(value: unknown): value is ProjectToolOutcome {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const rec = value as Record<string, unknown>
  return (
    rec.version === 1 &&
    typeof rec.operationId === 'string' &&
    rec.operationId.length > 0 &&
    (rec.projectId === null || typeof rec.projectId === 'string') &&
    typeof rec.origin === 'string' &&
    typeof rec.toolName === 'string' &&
    typeof rec.argumentsHash === 'string' &&
    typeof rec.status === 'string' &&
    typeof rec.recordedAt === 'string'
  )
}

/** Rebuild the read-only tool outcome projection from durable session events (skipping fork seed prefix). */
export function projectToolOutcomes(
  session: Pick<Session, 'header' | 'events'>,
): ProjectedToolOutcomes {
  const events: Array<ProjectToolOutcome & { seq: number }> = []
  const latestByOperationId = new Map<
    string,
    ProjectToolOutcome & { seq: number }
  >()
  const startedByOperationId = new Map<
    string,
    ProjectToolOutcome & { seq: number }
  >()
  const start = ownEventsStartIndex(session)
  for (let i = start; i < session.events.length; i += 1) {
    const event: SessionEvent | undefined = session.events[i]
    if (!event || event.type !== 'bridge/tool-outcome') continue
    if (!isValidToolOutcome(event.data)) continue
    const row = { ...event.data, seq: event.seq }
    events.push(row)
    if (
      row.status === 'started' &&
      !startedByOperationId.has(row.operationId)
    ) {
      startedByOperationId.set(row.operationId, row)
    }
    latestByOperationId.set(row.operationId, row)
  }
  return { events, latestByOperationId, startedByOperationId }
}

/**
 * Pure single-commit timeline mutation tools whose execution can be provably
 * reconciled after a crash solely from `timeline.json`'s `lastMutation.operationId`
 * + exact revision delta.
 *
 * Media generation, export, publishing, transcription, and draft-only tools are
 * deliberately excluded because `lastMutation` cannot prove external/file/draft state.
 */
const SINGLE_WRITE_RECONCILABLE_TOOLS = new Set([
  'video_edit_apply',
  'video_structure_apply',
  'video_edit_history',
  'video_scene3d_edit',
  'video_motion_finish',
])

export function isSingleWriteReconcilableTool(toolName: string): boolean {
  return SINGLE_WRITE_RECONCILABLE_TOOLS.has(toolName)
}

export type CrashReconciliationResult =
  | {
      kind: 'applied'
      revisionBefore: number | null
      revisionAfter: number
      summary: string
      at: string
    }
  | {
      kind: 'needs_reconcile'
      reason:
        | 'non_timeline_side_effect'
        | 'snapshot_unavailable'
        | 'project_mismatch'
        | 'overwritten_by_newer_commit'
        | 'draft_or_unproven_commit'
        | 'no_matching_commit'
      detail: string
    }

/**
 * Reconcile an interrupted operation that persisted `started` / `mcp/request`
 * before a process crash, with no `mcp/receipt` written to the session log.
 */
export function reconcileInterruptedOperation(input: {
  operationId: string
  toolName: string
  expectedProjectId: string | null
  revisionBefore: number | null
  draft?: { runId: string; generation: number }
  liveProject?: Pick<
    VideoProject,
    'projectId' | 'revision' | 'lastMutation'
  > | null
}): CrashReconciliationResult {
  if (input.draft) {
    return {
      kind: 'needs_reconcile',
      reason: 'draft_or_unproven_commit',
      detail:
        '草稿写入在回执落盘前中断，缺少等同的唯一提交证明，请先回读当前草稿代数核对。',
    }
  }
  if (!isSingleWriteReconcilableTool(input.toolName)) {
    return {
      kind: 'needs_reconcile',
      reason: 'non_timeline_side_effect',
      detail: `工具 ${input.toolName} 可能涉及媒体、导出或外部副作用，无法仅凭时间线修订证明结果，请先回读工程核对。`,
    }
  }
  const live = input.liveProject
  if (!live) {
    return {
      kind: 'needs_reconcile',
      reason: 'snapshot_unavailable',
      detail: '无法读取当前工程快照，请先回读工程核对上次操作状态。',
    }
  }
  if (input.expectedProjectId && live.projectId !== input.expectedProjectId) {
    return {
      kind: 'needs_reconcile',
      reason: 'project_mismatch',
      detail: '当前绑定工程与中断前操作的工程不一致，禁止自动重放。',
    }
  }
  const last = live.lastMutation
  if (
    last?.operationId === input.operationId &&
    last.revision === live.revision &&
    (input.revisionBefore === null ||
      last.revision === input.revisionBefore + 1)
  ) {
    return {
      kind: 'applied',
      revisionBefore: input.revisionBefore,
      revisionAfter: last.revision,
      summary: last.summary,
      at: last.at,
    }
  }
  if (
    input.revisionBefore !== null &&
    live.revision > input.revisionBefore &&
    last?.operationId !== input.operationId
  ) {
    return {
      kind: 'needs_reconcile',
      reason: 'overwritten_by_newer_commit',
      detail: `工程修订已推进至 r${live.revision}（最近提交 ${last?.operationId ?? 'unknown'} 覆盖了中断标记），请先回读工程核对。`,
    }
  }
  return {
    kind: 'needs_reconcile',
    reason: 'no_matching_commit',
    detail: `工程当前修订 r${live.revision} 未找到匹配的最近提交标记（operationId=${input.operationId}），请先回读工程核对，不会自动重发。`,
  }
}

export interface MediaDeliveryStatus {
  status: 'available' | 'unavailable'
  reason?: 'media_unauthorized'
  strippedCount?: number
}

/** Extract attachment IDs referenced by image blocks in a tool result. */
export function extractResultMediaAttachmentIds(
  result: Pick<ToolExecutionResult, 'content'>,
): string[] {
  const ids: string[] = []
  for (const block of result.content) {
    if (block.type === 'image') {
      const id = block.attachment?.attachmentId
      if (typeof id === 'string' && id) ids.push(id)
    }
  }
  return ids
}

/**
 * Re-verify media authorization before returning a cached/persisted receipt
 * across reconnects or handoffs. Commit facts stay readable; image payloads are
 * stripped with an explicit `media_unauthorized` status when access is revoked.
 */
export function applyMediaAuthorizationToReceipt(
  result: Pick<ToolExecutionResult, 'isError' | 'content' | 'meta'>,
  mediaAuthorized: boolean,
): {
  result: Pick<ToolExecutionResult, 'isError' | 'content' | 'meta'>
  mediaDelivery?: MediaDeliveryStatus
} {
  const hasImageBlocks = result.content.some((block) => block.type === 'image')
  if (!hasImageBlocks) {
    return { result }
  }
  const baseMeta =
    result.meta &&
    typeof result.meta === 'object' &&
    !Array.isArray(result.meta)
      ? (result.meta as Record<string, unknown>)
      : {}
  if (mediaAuthorized) {
    return {
      result: {
        ...result,
        meta: {
          ...baseMeta,
          mediaDelivery: { status: 'available' },
        } as ToolExecutionResult['meta'],
      },
      mediaDelivery: { status: 'available' },
    }
  }
  const stripped = result.content.filter((block) => block.type !== 'image')
  const strippedCount = result.content.length - stripped.length
  const mediaDelivery: MediaDeliveryStatus = {
    status: 'unavailable',
    reason: 'media_unauthorized',
    strippedCount,
  }
  return {
    result: {
      ...result,
      content: [
        ...stripped,
        {
          type: 'text',
          text: `（${strippedCount} 份媒体附件受当前权限限制不可读取，已返回已提交的工程操作事实。）`,
        },
      ],
      meta: {
        ...baseMeta,
        mediaDelivery: {
          status: 'unavailable',
          reason: 'media_unauthorized',
          strippedCount,
        },
      } as ToolExecutionResult['meta'],
    },
    mediaDelivery,
  }
}

export function recordToolOutcome(
  session: Session,
  outcome: Omit<ProjectToolOutcome, 'version' | 'recordedAt'>,
): ProjectToolOutcome {
  const payload: ProjectToolOutcome = {
    version: 1,
    ...outcome,
    recordedAt: new Date().toISOString(),
  }
  session.append('bridge/tool-outcome', payload)
  return payload
}
