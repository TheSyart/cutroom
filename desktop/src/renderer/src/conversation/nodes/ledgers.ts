// State-only Definitions: cumulative ledgers read backward by other
// Definitions through `reader.previous(kind)`.
import type {
  SessionEventMap,
  WireSessionEvent,
} from '@emperor/core/runtime-contract'
import type {
  ConversationDefinition,
  ConversationPreviousContext,
} from '../assembler'
import { isEvent } from '../events'

type UserMeta = SessionEventMap['host/user-meta']

/** One host/user-meta record chained to the previous one. */
export interface UserMetaLedger {
  readonly meta: UserMeta
  readonly previous: UserMetaLedger | undefined
}

/** How far back a user message looks for its meta record. */
const META_LOOKBACK = 256

/** Renderer-only facts logged by the host before each user message. */
export const userMetaDefinition: ConversationDefinition<UserMetaLedger> = {
  kind: 'user-meta',
  match: (event) =>
    event.type === 'host/user-meta'
      ? { id: String(event.seq), role: 'start' }
      : null,
  start: (_context, match, reader) => {
    if (!isEvent(match.event, 'host/user-meta'))
      throw new Error('user-meta start requires host/user-meta')
    return {
      meta: match.event.data,
      previous: reader.previous<UserMetaLedger>('user-meta')?.state,
    }
  },
  update: (context) => context.state,
  publication: () => 'none',
}

/** Find the meta record of one message id in a ledger chain. */
export function findUserMeta(
  ledger: ConversationPreviousContext<UserMetaLedger> | undefined,
  messageId: string,
): UserMeta | undefined {
  let cursor: UserMetaLedger | undefined = ledger?.state
  for (let depth = 0; cursor !== undefined && depth < META_LOOKBACK; depth++) {
    if (cursor.meta.messageId === messageId) return cursor.meta
    cursor = cursor.previous
  }
  return undefined
}

interface InboxIdentity {
  readonly id: string
}

/** Cumulative state after one durable inbox splice (retired; always empty in ACP mode). */
export interface InboxState {
  readonly pending: readonly InboxIdentity[]
  readonly claimed: ReadonlySet<string>
}

export const nextStepInboxDefinition: ConversationDefinition<InboxState> = {
  kind: 'inbox-next-step',
  match: () => null,
  start: () => ({ pending: [], claimed: new Set() }),
  update: (context) => context.state,
  publication: () => 'none',
}
