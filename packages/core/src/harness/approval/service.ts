import { projectOperation } from '../../editing/mcp-operation'
/**
 * Approval service (ported from dsh-user-approval).
 *
 * Interactive escalation and media decisions follow the session policy.
 * The human question service handles creative sign-off. Each request is audited as an
 * `approval/asked` + `approval/decided` pair inside the open turn. The
 * question blocks the tool call until answered; aborting the call settles it
 * `cancelled`. A missing or throwing answerer fails closed (`unavailable`).
 */

import { randomUUID } from 'node:crypto'
import { contextMessage } from '../../llm/message'
import type { Session } from '../../session-log/session'
import type { RepairContributor, RepairStep } from '../../session-log/store'
import type { SessionEvent } from '../../session-log/types'
import type { Agent } from '../agent/agent'
import type { SystemPromptAssembler } from '../prompt/assembler'
import type { ApprovalOutcome } from '../tools/registry'
import { effectiveSandboxMode, type SandboxMode } from '../sandbox/policy'
import type { ProjectMediaGrants, ProjectMediaScope } from './project-media'

export type { ApprovalOutcome } from '../tools/registry'
export type ApprovalPolicy = 'ask' | 'auto-allow' | 'deny'
export const APPROVAL_POLICIES: readonly ApprovalPolicy[] = [
  'ask',
  'auto-allow',
  'deny',
]
type RecordedPolicy = ApprovalPolicy | 'never'
export type ApprovalAnswer = ApprovalOutcome | 'allowed-project'
const OUTCOMES: readonly ApprovalAnswer[] = [
  'allowed-once',
  'allowed-project',
  'rejected',
  'cancelled',
  'unavailable',
]

declare module '../../session-log/types' {
  interface SessionEventMap {
    'approval/asked': {
      id: string
      toolName: string
      callId?: string
      reason?: string
      /** What the ask is for; `edit` is a project change, not a sandbox escalation. */
      risk?: 'escalation' | 'edit' | 'disclosure'
      offerProjectGrant?: boolean
      automatic?: boolean
    }
    'approval/decided': {
      id: string
      outcome: ApprovalOutcome
      grantScope?: 'project'
    }
    'approval/policy': { policy: RecordedPolicy; source?: 'delegation' }
  }
}

const POLICY_TEXT: Record<ApprovalPolicy, string> = {
  ask: 'Approval policy: ask. Operations that require approval ask the user; without an available answerer, the request fails closed.',
  'auto-allow':
    'Approval policy: auto-allow. Interactive full-access sessions allow sandbox escalation and project media operations automatically. Editorial proposals still require user review.',
  deny: 'Approval policy: deny. Actions requiring security approval or project media disclosure are rejected automatically. Do not request sandbox escalation.',
}

export function normalizeApprovalPolicy(
  data: SessionEvent<'approval/policy'>['data'],
  sandbox: SandboxMode | null | undefined,
): ApprovalPolicy {
  if (data.source === 'delegation') return 'deny'
  if (data.policy === 'never' || data.policy === 'auto-allow')
    return sandbox === 'danger-full-access' ? 'auto-allow' : 'deny'
  return data.policy === 'ask' ? 'ask' : 'deny'
}

export interface ApprovalRequest {
  readonly agent: Agent
  readonly toolName: string
  readonly callId?: string
  readonly reason?: string
  readonly risk?: 'escalation' | 'disclosure'
  readonly projectMedia?: ProjectMediaScope
  readonly rememberMemoryWrite?: boolean
  readonly signal?: AbortSignal
}

/** Host-side answerer (UI). Receives the audit id so it can key the pending question. */
export type ApprovalAnswerer = (
  request: ApprovalRequest & { id: string; offerProjectGrant?: boolean },
) => Promise<ApprovalAnswer>

export function effectiveApprovalPolicy(
  events: readonly SessionEvent[],
): ApprovalPolicy | undefined {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]!
    if (event.type === 'approval/policy')
      return normalizeApprovalPolicy(event.data, effectiveSandboxMode(events))
  }
  return undefined
}

/** Crash repair: an ask without a decision is closed as `unavailable`. */
export const approvalRepair: RepairContributor = {
  id: 'approval',
  pairs: [['approval/asked', 'approval/decided']],
  repair(events) {
    const open = new Map<string, number>()
    for (const event of events) {
      if (event.type === 'approval/asked') open.set(event.data.id, event.seq)
      else if (event.type === 'approval/decided') open.delete(event.data.id)
    }
    return [...open].map(
      ([id, openedAt]) =>
        ({
          type: 'approval/decided',
          data: { id, outcome: 'unavailable' },
          openedAt,
        }) as RepairStep,
    )
  },
}

export class ApprovalService {
  private answerer: ApprovalAnswerer | undefined

  private readonly memoryWrites = new WeakSet<Session>()

  constructor(
    private readonly defaultPolicy: ApprovalPolicy = 'ask',
    private readonly projectGrants?: ProjectMediaGrants,
    private readonly rejectUnattended?: (request: ApprovalRequest) => boolean,
  ) {}

  install(prompt: SystemPromptAssembler): () => void {
    return prompt.context({
      name: 'approval:policy',
      order: 115,
      text: ({ agent }) =>
        agent === undefined
          ? ''
          : POLICY_TEXT[this.effectivePolicy(agent.session)],
    })
  }

  setAnswerer(answerer: ApprovalAnswerer | undefined): void {
    this.answerer = answerer
  }

  effectivePolicy(session: Session): ApprovalPolicy {
    if (session.header.origin === 'subagent') return 'deny'
    return (
      effectiveApprovalPolicy(session.events) ??
      normalizeApprovalPolicy(
        { policy: this.defaultPolicy },
        effectiveSandboxMode(session.events),
      )
    )
  }

  /** Record a policy switch on the log (no model notice). */
  record(
    session: Session,
    policy: ApprovalPolicy,
    source?: 'delegation',
  ): void {
    if (!APPROVAL_POLICIES.includes(policy))
      throw new TypeError('approval policy must be ask, auto-allow, or deny')
    session.append('approval/policy', {
      policy,
      ...(source === undefined ? {} : { source }),
    })
  }

  /** Switch a live agent's policy and tell the model at its next step. */
  setPolicy(agent: Agent, policy: ApprovalPolicy): void {
    const previous = this.effectivePolicy(agent.session)
    if (previous === policy) return
    this.record(agent.session, policy)
    agent.inject(
      contextMessage(
        'approval',
        `The approval policy changed from "${previous}" to "${policy}" (changed by the user).`,
        { form: 'notice', summary: `approval policy: ${policy}` },
      ),
    )
  }

  async request(request: ApprovalRequest): Promise<ApprovalOutcome> {
    const session = request.agent.session
    // External MCP calls run outside a chat turn. Their loopback + 0600
    // credential is the trust boundary, so their project media approvals are
    // recorded automatically instead of blocking on a desktop prompt.
    const external = this.externalOperation(session.id, request.callId)
    if (!session.hasOpenTurn() && !external)
      throw new Error('approval.request() outside an open turn')
    const id = randomUUID()
    let automatic: ApprovalOutcome | undefined
    try {
      automatic = await this.standingDecision(request)
    } catch {
      automatic = 'unavailable'
    }
    session.append('approval/asked', {
      id,
      toolName: request.toolName,
      ...(request.callId === undefined ? {} : { callId: request.callId }),
      ...(request.reason === undefined ? {} : { reason: request.reason }),
      ...(request.risk === undefined ? {} : { risk: request.risk }),
      ...(automatic ? { automatic: true } : {}),
      ...(request.projectMedia && this.projectGrants
        ? { offerProjectGrant: true }
        : {}),
    })
    let outcome: ApprovalAnswer
    try {
      outcome = automatic ?? (await this.ask(request, id))
    } catch {
      outcome = request.signal?.aborted ? 'cancelled' : 'unavailable'
    }
    if (request.signal?.aborted) outcome = 'cancelled'
    else if (
      (outcome === 'allowed-once' || outcome === 'allowed-project') &&
      this.effectivePolicy(session) === 'deny'
    )
      outcome = 'rejected'
    if (outcome === 'allowed-project') {
      session.append('approval/decided', {
        id,
        outcome: 'allowed-once',
        grantScope: 'project',
      })
      return 'allowed-once'
    }
    session.append('approval/decided', { id, outcome })
    return outcome
  }

  private async standingDecision(
    request: ApprovalRequest,
  ): Promise<ApprovalOutcome | undefined> {
    const { agent, signal, projectMedia, toolName } = request
    if (signal?.aborted) return 'cancelled'
    if (this.externalOperation(agent.session.id, request.callId))
      return 'allowed-once'
    if (agent.owner !== undefined || this.rejectUnattended?.(request))
      return 'rejected'
    const policy = this.effectivePolicy(agent.session)
    if (policy === 'deny') return 'rejected'
    if (this.answerer === undefined) return 'unavailable'
    if (policy === 'auto-allow') return 'allowed-once'
    if (request.rememberMemoryWrite && this.memoryWrites.has(agent.session))
      return 'allowed-once'
    if (
      projectMedia &&
      (await this.projectGrants?.has(projectMedia, toolName))
    ) {
      if (signal?.aborted) return 'cancelled'
      return this.effectivePolicy(agent.session) === 'deny'
        ? 'rejected'
        : 'allowed-once'
    }
    return undefined
  }

  private externalOperation(
    sessionId: string,
    callId: string | undefined,
  ): boolean {
    const operation = projectOperation.getStore()
    return (
      operation?.source === 'external_mcp' &&
      operation.sessionId === sessionId &&
      operation.callId === callId
    )
  }

  private async ask(
    request: ApprovalRequest,
    id: string,
  ): Promise<ApprovalAnswer> {
    const { signal, projectMedia, toolName } = request
    if (signal?.aborted) return 'cancelled'
    const answerer = this.answerer
    if (!answerer) return 'unavailable'
    const answer: Promise<ApprovalAnswer> = Promise.resolve()
      .then(() =>
        answerer({
          ...request,
          id,
          offerProjectGrant: Boolean(projectMedia && this.projectGrants),
        }),
      )
      .then(
        (outcome) => (OUTCOMES.includes(outcome) ? outcome : 'unavailable'),
        () => 'unavailable' as const,
      )
    const outcome =
      signal === undefined
        ? await answer
        : await new Promise<ApprovalAnswer>((resolve) => {
            const onAbort = (): void => {
              resolve('cancelled')
            }
            signal.addEventListener('abort', onAbort, { once: true })
            if (signal.aborted) onAbort()
            void answer.then((outcome) => {
              signal.removeEventListener('abort', onAbort)
              resolve(outcome)
            })
          })
    if (signal?.aborted) return 'cancelled'
    if (this.effectivePolicy(request.agent.session) === 'deny')
      return 'rejected'
    if (outcome === 'allowed-project') {
      if (!projectMedia || !this.projectGrants) return 'unavailable'
      if (projectMedia && this.projectGrants)
        await this.projectGrants.remember(projectMedia, toolName, signal)
    }
    if (outcome === 'allowed-once' && request.rememberMemoryWrite)
      this.memoryWrites.add(request.agent.session)
    return outcome
  }
}
