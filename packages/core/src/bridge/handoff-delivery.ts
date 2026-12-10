/**
 * Delivery-confirmed incremental history handoff (`bridge/handoff-delivery`)
 * for cross-agent and native-thread continuations (A4).
 *
 * Design guarantees:
 * 1. Per-`targetBindingId` delivery cursors advance ONLY when a handoff record
 *    reaches `state: 'accepted'` (confirmed by provider turn acceptance).
 *    `pending`, `unsent`, and `uncertain` NEVER advance the cursor.
 * 2. When a native thread resumes cleanly (`native_resumed`) with ZERO new
 *    history events and NO external project revision drift since its accepted
 *    cursor, `planIncrementalHandoff` returns `hasDelta: false` and empty
 *    history context (zero-history resend).
 * 3. Switching agents, switching back with intervening events, or falling back
 *    to a fresh native thread sends only the bounded chronological delta missing
 *    from that target binding, with slash commands safely quoted via
 *    `quoteSlashCommands` and UTF-16 surrogate-safe truncation.
 * 4. Forked sessions skip inherited seed events (`ownEventsStartIndex`) for
 *    their own delivery cursor projection while still reading inherited events
 *    as cold-start historical context.
 */
import { randomUUID } from 'node:crypto'
import type { Session } from '../session-log/session'
import type { SessionEvent } from '../session-log/types'
import { handoffDeltaBrief, type HandoffProjectContext } from './handoff-history'
import { ownEventsStartIndex } from './session-bindings'
import type { CliBridgeId } from './types'

export type HandoffDeliveryState =
  | 'pending'
  | 'accepted'
  | 'unsent'
  | 'uncertain'

export interface HandoffDeliveryRecord {
  version: 1
  id: string
  turnId: string
  projectId: string | null
  targetBindingId: string | null
  driver: CliBridgeId
  nativeSessionId: string | null
  fromSeqExclusive: number | null
  toSeqInclusive: number
  projectRevision: number | null
  draft?: { runId: string; generation: number }
  state: HandoffDeliveryState
  itemRefs: number[]
  omittedRefs: number[]
  mediaRefs?: string[]
  recordedAt: string
}

declare module '../session-log/types' {
  interface SessionEventMap {
    'bridge/handoff-delivery': HandoffDeliveryRecord
  }
}

export interface TargetBindingCursor {
  acceptedToSeq: number | null
  acceptedProjectRevision: number | null
  lastRecord: (HandoffDeliveryRecord & { seq: number }) | null
}

export interface ProjectedHandoffDeliveries {
  records: Array<HandoffDeliveryRecord & { seq: number }>
  byBindingId: Map<string, TargetBindingCursor>
}

export function projectHandoffDeliveries(
  session: Pick<Session, 'header' | 'events'>,
): ProjectedHandoffDeliveries {
  const records: Array<HandoffDeliveryRecord & { seq: number }> = []
  const byBindingId = new Map<string, TargetBindingCursor>()
  const start = ownEventsStartIndex(session)

  for (let i = start; i < session.events.length; i += 1) {
    const event: SessionEvent | undefined = session.events[i]
    if (!event || event.type !== 'bridge/handoff-delivery') continue
    const data = event.data
    if (!data || data.version !== 1 || typeof data.id !== 'string') continue
    const row = { ...data, seq: event.seq }
    records.push(row)
    if (!row.targetBindingId) continue
    const cursor = byBindingId.get(row.targetBindingId) ?? {
      acceptedToSeq: null,
      acceptedProjectRevision: null,
      lastRecord: null,
    }
    cursor.lastRecord = row
    if (row.state === 'accepted') {
      if (
        cursor.acceptedToSeq === null ||
        row.toSeqInclusive > cursor.acceptedToSeq
      ) {
        cursor.acceptedToSeq = row.toSeqInclusive
      }
      if (row.projectRevision !== null) {
        cursor.acceptedProjectRevision = row.projectRevision
      }
    }
    byBindingId.set(row.targetBindingId, cursor)
  }

  return { records, byBindingId }
}

export interface IncrementalHandoffPlan {
  id: string
  hasDelta: boolean
  contextText: string
  fromSeqExclusive: number | null
  toSeqInclusive: number
  projectRevision: number | null
  itemRefs: number[]
  omittedRefs: number[]
}

export function planIncrementalHandoff(input: {
  eventsBeforeTurn: readonly SessionEvent[]
  project?: HandoffProjectContext
  isNativeResumed: boolean
  cursor?: TargetBindingCursor | null
}): IncrementalHandoffPlan {
  const latestSeq =
    input.eventsBeforeTurn.length > 0
      ? input.eventsBeforeTurn[input.eventsBeforeTurn.length - 1]!.seq
      : -1
  const currentRevision = input.project?.revision ?? null

  if (
    input.isNativeResumed &&
    input.cursor &&
    input.cursor.acceptedToSeq !== null
  ) {
    const fromSeqExclusive = input.cursor.acceptedToSeq
    const delta = handoffDeltaBrief(input.eventsBeforeTurn, input.project, {
      fromSeqExclusive,
      includeProjectHeaderOnlyWhenChanged: true,
      previousProjectRevision: input.cursor.acceptedProjectRevision,
    })
    return {
      id: `hoff_${randomUUID()}`,
      hasDelta: delta.hasDelta,
      contextText: delta.text,
      fromSeqExclusive,
      toSeqInclusive: Math.max(fromSeqExclusive, latestSeq),
      projectRevision: currentRevision,
      itemRefs: delta.itemRefs,
      omittedRefs: delta.omittedRefs,
    }
  }

  // Cold start, switched agent, or native fallback: build bounded handoff from seq 0.
  const full = handoffDeltaBrief(input.eventsBeforeTurn, input.project, {
    fromSeqExclusive: null,
    includeProjectHeaderOnlyWhenChanged: false,
    previousProjectRevision: null,
  })
  return {
    id: `hoff_${randomUUID()}`,
    hasDelta: full.hasDelta,
    contextText: full.text,
    fromSeqExclusive: null,
    toSeqInclusive: latestSeq,
    projectRevision: currentRevision,
    itemRefs: full.itemRefs,
    omittedRefs: full.omittedRefs,
  }
}

export function recordHandoffDelivery(
  session: Session,
  record: Omit<HandoffDeliveryRecord, 'version' | 'recordedAt'>,
): HandoffDeliveryRecord {
  const payload: HandoffDeliveryRecord = {
    version: 1,
    ...record,
    recordedAt: new Date().toISOString(),
  }
  session.append('bridge/handoff-delivery', payload)
  return payload
}
