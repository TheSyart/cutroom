import {
  createUserMessage,
  messageText,
  type UserMessage,
} from '../../llm/message'
import type { AttachmentRef } from '../../attachments/store'
import type { Agent, MessageOutcome } from '../agent/agent'
import type { SessionEvent } from '../../session-log/types'
import type {
  BackgroundTurnOptions,
  BackgroundTurnOutcome,
  InteractionPolicy,
  SessionScope,
  TurnResult,
} from './scope'
import {
  type BackgroundTurnState,
  type SubmitInput,
  type SubmitResult,
} from './host-core'
import { referencesFit } from './message-references'
import { VideoToolsInstallerHost } from './video-tools-installer'

export abstract class SessionTurnRunnerHost extends VideoToolsInstallerHost {
  async submit(input: SubmitInput): Promise<SubmitResult> {
    return await this.deliver(input)
  }

  /**
   * Run one turn in the background (scheduler, ACP, onboarding): in
   * the session `scope` names, never the one in view, with a typed result.
   * `auto-reject` answers its approvals and questions with a rejection at
   * once (the result is `blocked`); `timeoutMs` aborts it (`aborted` by
   * `timeout`, or `blocked` on `interaction-timeout` when it was waiting on
   * the user).
   */
  async runBackgroundTurn(
    scope: SessionScope,
    content: string,
    options: BackgroundTurnOptions,
  ): Promise<BackgroundTurnOutcome> {
    const sessionId = this.scopeFor(
      scope.sessionId,
      'runBackgroundTurn',
    ).sessionId
    const policy: InteractionPolicy = options.interactionPolicy ?? 'wait'
    let state: BackgroundTurnState | undefined
    let root: Agent | undefined
    let timer: unknown = null
    let timedOut: 'idle' | 'waiting' | null = null
    const emit = options.emit ?? null
    const untap =
      emit === null
        ? null
        : this.tap(async (event) => {
            if (event.session_id === sessionId) await emit(event)
          })
    try {
      const submitted = await this.deliver(
        {
          sessionId,
          content,
          displayContent: options.displayContent ?? null,
          clientMessageId: options.clientMessageId ?? null,
          source: options.source,
          scheduler: options.scheduler ?? null,
          uiHidden: options.uiHidden ?? null,
          signal: options.signal ?? null,
          continueTask: options.continueTask,
          unconsumed: options.unconsumed ?? null,
          delivery: 'queue',
        },
        (messageId, agent) => {
          root = agent
          state = { messageId, policy, rejected: [], planRejected: false }
          const states = this.backgroundTurns.get(agent.id) ?? []
          states.push(state)
          this.backgroundTurns.set(agent.id, states)
          const limit = options.timeoutMs ?? null
          if (limit !== null && limit > 0)
            timer = this.timers.setTimeout(() => {
              timedOut = this.pending.hasPending(sessionId) ? 'waiting' : 'idle'
              agent.cancelMessage(messageId)
            }, limit)
        },
      )
      let result: TurnResult = submitted.result ?? {
        kind: 'aborted',
        by: 'system',
        turnId: submitted.turnId,
      }
      if (timedOut !== null && result.kind === 'aborted')
        result =
          timedOut === 'waiting' && result.turnId !== null
            ? {
                kind: 'blocked',
                reason: 'interaction-timeout',
                turnId: result.turnId,
              }
            : { ...result, by: 'timeout' }
      else if (
        state !== undefined &&
        state.rejected.length > 0 &&
        result.kind === 'completed'
      )
        result = {
          kind: 'blocked',
          reason: state.planRejected ? 'plan-mode' : 'interaction-rejected',
          turnId: result.turnId,
          detail: [...new Set(state.rejected)].join('、'),
        }
      return {
        sessionId,
        messageId: submitted.messageId,
        turnId: submitted.turnId,
        content: submitted.content,
        delivery: submitted.delivery,
        result,
      }
    } finally {
      if (timer !== null) this.timers.clearTimeout(timer)
      if (root !== undefined && state !== undefined) {
        const states = (this.backgroundTurns.get(root.id) ?? []).filter(
          (item) => item !== state,
        )
        if (states.length > 0) this.backgroundTurns.set(root.id, states)
        else this.backgroundTurns.delete(root.id)
      }
      untap?.()
    }
  }

  /**
   * The auto-rejecting background turn an agent's interaction belongs to:
   * its root session's current turn is the one that took a background
   * message with policy `auto-reject`.
   */
  createSubmittedUserMessage(agent: Agent, input: SubmitInput): UserMessage {
    const message: UserMessage = createUserMessage({
      content: this.userContent(input),
      source: { kind: 'user' },
    })
    const attachments = (input.attachmentIds ?? [])
      .map((id) => this.attachments.get(id))
      .filter((ref): ref is AttachmentRef => ref !== null)
      .map((ref) => ({
        id: ref.id,
        name: ref.name,
        mime: ref.mime,
        size: ref.size,
        kind: ref.kind,
      }))
    const references =
      input.references?.length &&
      referencesFit(input.displayContent ?? input.content, input.references)
        ? input.references
        : undefined
    agent.session.append('host/user-meta', {
      messageId: message.id,
      ...(input.clientMessageId
        ? { clientMessageId: input.clientMessageId }
        : {}),
      ...(input.displayContent != null
        ? { displayContent: input.displayContent }
        : {}),
      ...(references ? { references } : {}),
      ...(input.referencesDropped || (input.references?.length && !references)
        ? { referencesDropped: true }
        : {}),
      ...(attachments.length > 0 ? { attachments } : {}),
      ...(input.source ? { source: input.source } : {}),
      ...(input.scheduler ? { scheduler: input.scheduler } : {}),
      ...(input.uiHidden ? { uiHidden: true } : {}),
    })
    return message
  }

  private async deliver(
    input: SubmitInput,
    beforeSend?: (messageId: string, agent: Agent) => void,
  ): Promise<SubmitResult> {
    const agent = this.agentFor(input.sessionId)
    if (
      this.isEditingAgent(agent) &&
      this.kept.localConfig.mediaTools.imageGeneration
    )
      await this.kept.imageGenerationConfig.refresh()
    const message = this.createSubmittedUserMessage(agent, input)
    // The user (or a scheduler) asks: a new task, a fresh budget (KRN-03).
    if (!input.continueTask) this.taskTree(agent.id).beginTask()
    if (input.delivery === 'interject' && agent.status === 'running') {
      agent.steer(message)
      return {
        sessionId: agent.id,
        messageId: message.id,
        turnId: null,
        content: '',
        delivery: 'interjected',
        result: null,
      }
    }
    // The submitter's cancel reaches only this message: discarded while it
    // waits, or only the turn that took it (CORE-23).
    const onAbort = (): void => {
      agent.cancelMessage(message.id)
    }
    const outcome = agent.outcome(message.id)
    beforeSend?.(message.id, agent)
    input.signal?.addEventListener('abort', onAbort, { once: true })
    try {
      agent.followup(message)
      if (input.signal?.aborted) onAbort()
      const settled = await outcome
      const withdrawn =
        settled.kind === 'not-consumed' &&
        input.unconsumed === 'withdraw' &&
        agent.inbox.discard(message.id, 'cancelled')
      // Resolve once that turn has fully ended (the driver is idle or on to
      // the next queued turn), as callers did when submit awaited idleness.
      if (settled.kind !== 'discarded')
        await agent.whenTurnSettled(
          settled.kind === 'consumed' ? settled.turn : undefined,
        )
      const result = submitResultFor(agent, message.id, settled)
      return withdrawn ? { ...result, delivery: 'discarded' } : result
    } finally {
      input.signal?.removeEventListener('abort', onAbort)
    }
  }

  /** Generate the first title for a freshly promoted session. */
}
/** One turn's final assistant text, and whether a cost cap stopped it (logs before KRN-03). */
function turnFacts(
  events: readonly SessionEvent[],
  turn: number,
): { text: string; costCapped: boolean } {
  let inside = false
  let text = ''
  let costCapped = false
  for (const event of events) {
    if (event.type === 'turn/start') {
      if (inside) break
      inside = event.data.turn === turn
    } else if (!inside) {
      continue
    } else if (event.type === 'assistant/message') {
      const next = messageText(event.data.message).trim()
      if (next) text = next
    } else if (event.type === 'llm/cost-cap') {
      costCapped = true
    } else if (event.type === 'turn/end') {
      break
    }
  }
  return { text, costCapped }
}

/** The submit result for one message's outcome. */
function submitResultFor(
  agent: Agent,
  messageId: string,
  outcome: MessageOutcome,
): SubmitResult {
  const base = { sessionId: agent.id, messageId }
  if (outcome.kind === 'not-consumed')
    return {
      ...base,
      turnId: null,
      content: '',
      delivery: 'queued',
      result: { kind: 'not-consumed', reason: outcome.reason },
    }
  if (outcome.kind === 'discarded')
    return {
      ...base,
      turnId: null,
      content: '',
      delivery: 'discarded',
      result: {
        kind: 'aborted',
        by:
          outcome.reason === 'user' || outcome.reason === 'cancelled'
            ? 'user'
            : 'system',
        turnId: null,
      },
    }
  const turnId = `${agent.id}:${outcome.turn}`
  const { text, costCapped } = turnFacts(agent.session.events, outcome.turn)
  const reason = outcome.reason
  let result: TurnResult
  switch (reason.kind) {
    case 'error':
      result = {
        kind: 'error',
        code: reason.error.code ?? 'UNKNOWN',
        message: reason.error.message,
        turnId,
      }
      break
    case 'aborted':
      result = {
        kind: 'aborted',
        by: reason.reason?.kind === 'user' ? 'user' : 'system',
        turnId,
      }
      break
    case 'interrupted':
      result = { kind: 'aborted', by: 'system', turnId }
      break
    case 'blocked':
      result = {
        kind: 'blocked',
        reason: costCapped ? 'cost-cap' : 'prompt-rejected',
        turnId,
      }
      break
    case 'budget':
      result = {
        kind: 'blocked',
        reason: reason.limit === 'cost' ? 'cost-cap' : 'step-limit',
        turnId,
      }
      break
    default:
      result = { kind: 'completed', content: text, turnId }
  }
  return { ...base, turnId, content: text, delivery: 'completed', result }
}
