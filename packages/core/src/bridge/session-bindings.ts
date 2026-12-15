/**
 * Durable native CLI session binding events and read-only projections on
 * Cutroom's `SessionLogStore`.
 *
 * Design guarantees:
 * 1. Application chat identity is defined by the owning SessionLog's `sessionId`.
 * 2. Each binding records `version`, `bindingId`, `projectId`,
 *    `providerInstanceKey`, normalized `workspaceIdentity`, `driver`, and
 *    `nativeSessionId`; `modelId` is tracked separately so switching models
 *    within the same verified provider instance can reuse the native thread
 *    when the adapter supports it.
 * 3. Forked child sessions skip inherited events inside `header.seedLength`
 *    (and up to `session/end-seed`) when projecting active bindings, so a child
 *    chat never inherits its parent's native handle or write authority while
 *    still being able to read inherited history for context handoff.
 */
import { createHash, randomUUID } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Session } from '../session-log/session'
import type { SessionEvent } from '../session-log/types'
import type { CliBridgeProviderId as CliBridgeId } from '../config/model-config'

export type ProviderSessionDriver = CliBridgeId

export interface ProviderSessionBinding {
  version: 1
  bindingId: string
  projectId: string | null
  providerInstanceKey: string
  workspaceIdentity: string
  driver: ProviderSessionDriver
  nativeSessionId: string
  modelId?: string
  reasoningEffort?: string | null
  boundAt: string
}

export type ProviderDispatchOutcome =
  'native_resumed' | 'new_session' | 'handoff_fallback' | 'uncertain'

export type ProviderDispatchReason =
  | 'native_missing'
  | 'native_unsupported'
  | 'user_new_context'
  | 'timeout'
  | 'disconnected'
  | 'unauthenticated'
  | 'ambiguous_delivery'
  | 'model_switch_unsupported'
  | 'instance_unverified'

export interface ProviderDispatch {
  version: 1
  turnId: string
  bindingId: string | null
  driver: ProviderSessionDriver
  nativeSessionId?: string | null
  outcome: ProviderDispatchOutcome
  reason?: ProviderDispatchReason
  providerAcceptance?: 'accepted' | 'rejected' | 'uncertain'
  providerTurnStatus?: 'completed' | 'interrupted' | 'failed'
  modelId?: string
  dispatchedAt: string
}

declare module '../session-log/types' {
  interface SessionEventMap {
    'bridge/session-binding': ProviderSessionBinding
    'bridge/dispatch': ProviderDispatch
  }
}

export interface BindingScope {
  projectId: string | null
  providerInstanceKey: string
  workspaceIdentity: string
  driver: ProviderSessionDriver
}

export interface ProjectedSessionBindings {
  /** Active (most recently confirmed) binding per `(driver, projectId, providerInstanceKey, workspaceIdentity)`. */
  activeByScope: Map<string, ProviderSessionBinding>
  /** All bindings recorded by this session (excluding inherited fork prefix), indexed by `bindingId`. */
  byId: Map<string, ProviderSessionBinding>
  /** Dispatch records belonging to this session (excluding inherited fork prefix). */
  dispatches: Array<ProviderDispatch & { seq: number }>
  /** Latest dispatch per `bindingId`. */
  lastDispatchByBindingId: Map<string, ProviderDispatch & { seq: number }>
}

/** Normalize a workspace or project directory path for stable cross-restart comparison. */
export function normalizeWorkspaceIdentity(
  path: string | null | undefined,
): string {
  const raw = typeof path === 'string' ? path.trim() : ''
  if (!raw) return ''
  const abs = resolve(raw)
  try {
    return realpathSync(abs)
  } catch {
    return abs
  }
}

/**
 * Derive a deterministic, sanitized `providerInstanceKey` from verifiable
 * executable, profile/config scope, and verified account identity.
 * Never embeds raw credentials or tokens.
 */
export function buildProviderInstanceKey(input: {
  driver: ProviderSessionDriver
  executablePath?: string | null
  profileScope?: string | null
  accountIdentity: string
}): string {
  const normalizedExec = input.executablePath
    ? normalizeWorkspaceIdentity(input.executablePath)
    : ''
  const normalizedProfile = input.profileScope
    ? normalizeWorkspaceIdentity(input.profileScope)
    : ''
  const trimmedAccount = input.accountIdentity.trim()
  // Preserve case for opaque provider account IDs (e.g. `id:Fixture-ID-A` vs
  // `id:Fixture-ID-a`); only normalize email addresses to lowercase.
  const normalizedAccount = trimmedAccount.startsWith('id:')
    ? trimmedAccount
    : trimmedAccount.startsWith('email:') || trimmedAccount.includes('@')
      ? trimmedAccount.toLowerCase()
      : trimmedAccount
  const digest = createHash('sha256')
    .update(
      JSON.stringify([
        'cutroom-provider-instance-v1',
        input.driver,
        normalizedExec,
        normalizedProfile,
        normalizedAccount,
      ]),
    )
    .digest('hex')
    .slice(0, 32)
  return `${input.driver}:${digest}`
}

/** Composite lookup key for matching a binding against current project/workspace/instance scope. */
export function bindingScopeKey(scope: BindingScope): string {
  return JSON.stringify([
    scope.driver,
    scope.projectId ?? '',
    scope.providerInstanceKey,
    scope.workspaceIdentity,
  ])
}

/**
 * First event index owned by this session rather than inherited from a fork
 * parent. Covers both KRN-12 referenced seeds (`header.seedLength`) and older
 * copied-prefix forks (`session/end-seed`).
 */
export function ownEventsStartIndex(
  session: Pick<Session, 'header' | 'events'>,
): number {
  let start = session.header.seedLength ?? 0
  if (start < 0) start = 0
  if (start > session.events.length) start = session.events.length
  for (let i = start; i < session.events.length; i += 1) {
    if (session.events[i]?.type === 'session/end-seed') {
      start = i + 1
    }
  }
  return start
}

function isValidBinding(value: unknown): value is ProviderSessionBinding {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const rec = value as Record<string, unknown>
  return (
    rec.version === 1 &&
    typeof rec.bindingId === 'string' &&
    rec.bindingId.length > 0 &&
    (rec.projectId === null || typeof rec.projectId === 'string') &&
    typeof rec.providerInstanceKey === 'string' &&
    rec.providerInstanceKey.length > 0 &&
    typeof rec.workspaceIdentity === 'string' &&
    typeof rec.driver === 'string' &&
    typeof rec.nativeSessionId === 'string' &&
    rec.nativeSessionId.length > 0 &&
    typeof rec.boundAt === 'string'
  )
}

function isValidDispatch(value: unknown): value is ProviderDispatch {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const rec = value as Record<string, unknown>
  return (
    rec.version === 1 &&
    typeof rec.turnId === 'string' &&
    (rec.bindingId === null || typeof rec.bindingId === 'string') &&
    typeof rec.driver === 'string' &&
    typeof rec.outcome === 'string' &&
    typeof rec.dispatchedAt === 'string'
  )
}

/** Rebuild the read-only native session binding projection from durable session events. */
export function projectSessionBindings(
  session: Pick<Session, 'header' | 'events'>,
): ProjectedSessionBindings {
  const activeByScope = new Map<string, ProviderSessionBinding>()
  const byId = new Map<string, ProviderSessionBinding>()
  const dispatches: Array<ProviderDispatch & { seq: number }> = []
  const lastDispatchByBindingId = new Map<
    string,
    ProviderDispatch & { seq: number }
  >()
  const start = ownEventsStartIndex(session)
  for (let i = start; i < session.events.length; i += 1) {
    const event: SessionEvent | undefined = session.events[i]
    if (!event) continue
    if (event.type === 'bridge/session-binding') {
      if (!isValidBinding(event.data)) continue
      const binding = event.data
      byId.set(binding.bindingId, binding)
      activeByScope.set(bindingScopeKey(binding), binding)
    } else if (event.type === 'bridge/dispatch') {
      if (!isValidDispatch(event.data)) continue
      const record = { ...event.data, seq: event.seq }
      dispatches.push(record)
      if (record.bindingId) {
        lastDispatchByBindingId.set(record.bindingId, record)
      }
    }
  }
  return { activeByScope, byId, dispatches, lastDispatchByBindingId }
}

/** Look up the latest verified binding for the exact `(driver, projectId, providerInstanceKey, workspaceIdentity)`. */
export function resolveActiveSessionBinding(
  session: Pick<Session, 'header' | 'events'>,
  scope: BindingScope,
): ProviderSessionBinding | null {
  const projected = projectSessionBindings(session)
  return projected.activeByScope.get(bindingScopeKey(scope)) ?? null
}

/**
 * Append a durable native session binding if this native session is new or its
 * recorded model selection changed. Returns the active binding (reusing
 * `bindingId` when the native session id and scope match).
 */
export function recordSessionBinding(
  session: Session,
  input: {
    projectId: string | null
    providerInstanceKey: string
    workspaceIdentity: string
    driver: ProviderSessionDriver
    nativeSessionId: string
    modelId?: string
    reasoningEffort?: string | null
    existingBinding?: ProviderSessionBinding | null
  },
): ProviderSessionBinding {
  const scope: BindingScope = {
    projectId: input.projectId,
    providerInstanceKey: input.providerInstanceKey,
    workspaceIdentity: input.workspaceIdentity,
    driver: input.driver,
  }
  const current =
    input.existingBinding &&
    bindingScopeKey(input.existingBinding) === bindingScopeKey(scope) &&
    input.existingBinding.nativeSessionId === input.nativeSessionId
      ? input.existingBinding
      : resolveActiveSessionBinding(session, scope)
  const sameNative =
    current !== null && current.nativeSessionId === input.nativeSessionId
  const normalizedModel = input.modelId || undefined
  const normalizedEffort = input.reasoningEffort ?? null
  if (
    sameNative &&
    current.modelId === normalizedModel &&
    (current.reasoningEffort ?? null) === normalizedEffort
  ) {
    return current
  }
  const binding: ProviderSessionBinding = {
    version: 1,
    bindingId: sameNative ? current.bindingId : `bind_${randomUUID()}`,
    projectId: input.projectId,
    providerInstanceKey: input.providerInstanceKey,
    workspaceIdentity: input.workspaceIdentity,
    driver: input.driver,
    nativeSessionId: input.nativeSessionId,
    ...(normalizedModel ? { modelId: normalizedModel } : {}),
    ...(normalizedEffort !== null ? { reasoningEffort: normalizedEffort } : {}),
    boundAt: new Date().toISOString(),
  }
  session.append('bridge/session-binding', binding)
  return binding
}

/** Append a durable turn dispatch outcome event to the session log. */
export function recordProviderDispatch(
  session: Session,
  input: Omit<ProviderDispatch, 'version' | 'dispatchedAt'> & {
    dispatchedAt?: string
  },
): ProviderDispatch {
  const record: ProviderDispatch = {
    version: 1,
    turnId: input.turnId,
    bindingId: input.bindingId,
    driver: input.driver,
    ...(input.nativeSessionId !== undefined
      ? { nativeSessionId: input.nativeSessionId }
      : {}),
    outcome: input.outcome,
    ...(input.reason ? { reason: input.reason } : {}),
    ...(input.providerAcceptance
      ? { providerAcceptance: input.providerAcceptance }
      : {}),
    ...(input.providerTurnStatus
      ? { providerTurnStatus: input.providerTurnStatus }
      : {}),
    ...(input.modelId ? { modelId: input.modelId } : {}),
    dispatchedAt: input.dispatchedAt ?? new Date().toISOString(),
  }
  session.append('bridge/dispatch', record)
  return record
}
