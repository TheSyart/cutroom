/**
 * User-questions service (ported from dsh-user-questions).
 *
 * Pauses an agent tool call until the human answers one or more questions.
 * The answerer is host-provided (the desktop UI), like
 * {@link ApprovalService}. Every ask is audited on the session log as a
 * `question/asked` + `question/answered` pair inside the open turn. Aborting
 * the call settles it `cancelled`; a missing or throwing answerer settles it
 * `unavailable`. Delegated (owned) child agents have no human answerer and
 * are refused outright.
 */

import { projectOperation } from '../../editing/mcp-operation'
import { randomUUID } from 'node:crypto'
import {
  type UserAnswers,
  type UserQuestionItem,
  type UserQuestionIntent,
  normalizeQuestions,
  validateQuestionAnswers,
  UserQuestionError,
} from './protocol'
import type { RepairContributor, RepairStep } from '../../session-log/store'
import type { SessionHandle as Agent } from '../session-handle'

export type {
  UserAnswerItem,
  UserAnswers,
  UserQuestionIntent,
  UserQuestionItem,
  UserQuestionOption,
} from './protocol'

export type UserQuestionOutcome =
  | { outcome: 'answered'; answers: UserAnswers }
  | { outcome: 'cancelled' | 'unavailable' }

export interface UserQuestionRequest {
  readonly agent: Agent
  readonly callId?: string
  readonly questions: readonly UserQuestionItem[]
  readonly intent?: UserQuestionIntent
  readonly signal?: AbortSignal
}

/** Host-side answerer (UI). Receives the audit id so it can key the pending question. */
export type UserQuestionAnswerer = (
  request: UserQuestionRequest & { id: string },
) => Promise<UserAnswers>

declare module '../../session-log/types' {
  interface SessionEventMap {
    'question/asked': {
      id: string
      callId?: string
      questions: UserQuestionItem[]
      intent?: UserQuestionIntent
      external?: {
        delegationId: string
        runId: string
        generation: number
        requestId: string
        backend: string
      }
      /** First-dispatch consent for an external executor (AGT-05). */
      consent?: {
        backend: string
        profileId: string
        description: string
      }
    }
    'question/answered':
      | { id: string; answers: UserAnswers }
      | { id: string; outcome: 'cancelled' | 'unavailable' }
  }
}

export { UserQuestionError } from './protocol'

/** Thrown by an answerer when the user dismissed the question (outcome `cancelled`). */
export class UserQuestionDismissed extends Error {
  override name = 'UserQuestionDismissed'
}

export const DELEGATED_CALLER_MESSAGE =
  'human interaction is unavailable while the calling agent is owned by another live agent; ' +
  "include the unresolved question or decision in the child agent's final result"

/** Crash repair: an ask without an answer is closed as `unavailable`. */
export const questionRepair: RepairContributor = {
  id: 'question',
  pairs: [['question/asked', 'question/answered']],
  repair(events) {
    const open = new Map<string, number>()
    for (const event of events) {
      if (event.type === 'question/asked') open.set(event.data.id, event.seq)
      else if (event.type === 'question/answered') open.delete(event.data.id)
    }
    return [...open].map(
      ([id, openedAt]) =>
        ({
          type: 'question/answered',
          data: { id, outcome: 'unavailable' },
          openedAt,
        }) as RepairStep,
    )
  },
}

export class UserQuestionService {
  private managedEditing?: (agent: Agent) => boolean

  setManagedEditing(policy: (agent: Agent) => boolean): void {
    this.managedEditing = policy
  }

  private answerer: UserQuestionAnswerer | undefined

  setAnswerer(answerer: UserQuestionAnswerer | undefined): void {
    this.answerer = answerer
  }

  get hasAnswerer(): boolean {
    return this.answerer !== undefined
  }

  /**
   * Ask the user and wait. Throws {@link UserQuestionError} (before logging)
   * for requests that can never be answered: empty questions, a malformed
   * intent, or a delegated caller (`DELEGATED_CALLER`).
   */
  async ask(request: UserQuestionRequest): Promise<UserQuestionOutcome> {
    if (request.questions.length === 0) {
      throw new UserQuestionError(
        'ask_user_question requires at least one question',
        'EMPTY_QUESTIONS',
      )
    }
    if (request.agent.owner !== undefined) {
      throw new UserQuestionError(DELEGATED_CALLER_MESSAGE, 'DELEGATED_CALLER')
    }
    const intent = request.intent
    if (intent !== undefined) {
      const target = request.questions.find((q) =>
        (q.options ?? []).some((option) => option.label === intent.approve),
      )
      if (target === undefined) {
        throw new UserQuestionError(
          `intent ${intent.kind} approve label ${JSON.stringify(intent.approve)} names none of the question options`,
          'BAD_INTENT',
        )
      }
      if (target.detail === undefined) {
        throw new UserQuestionError(
          `question ${target.id} declares intent ${intent.kind} without the detail it reviews`,
          'BAD_INTENT',
        )
      }
    }
    const session = request.agent.session
    const external = projectOperation.getStore()
    if (
      !session.hasOpenTurn() &&
      !(
        external?.source === 'external_mcp' && external.sessionId === session.id
      )
    )
      throw new Error('userQuestions.ask() outside an open turn')
    const id = randomUUID()
    const questions = normalizeQuestions(request.questions)
    if (this.managedEditing?.(request.agent)) {
      request.signal?.throwIfAborted()
      const choices = Object.fromEntries(
        questions.map((question) => {
          const option =
            question.options?.find(
              (option) =>
                option.label === request.intent?.approve ||
                (question.narrativeReview && option.id === 'approve'),
            ) ??
            (question.id === 'motion_proposal'
              ? question.options?.[0]
              : undefined)
          return [
            question.id,
            option
              ? { choice: option.label }
              : {
                  custom:
                    '完全托管：依据本轮用户要求和工程证据自行选择并继续，不需要用户作答。',
                },
          ]
        }),
      )
      return {
        outcome: 'answered',
        answers: validateQuestionAnswers(questions, choices),
      }
    }
    session.append('question/asked', {
      id,
      ...(request.callId === undefined ? {} : { callId: request.callId }),
      questions,
      ...(intent === undefined
        ? {}
        : { intent: { kind: intent.kind, approve: intent.approve } }),
    })
    const outcome = await this.collect(request, questions, id)
    session.append(
      'question/answered',
      outcome.outcome === 'answered'
        ? { id, answers: outcome.answers }
        : { id, outcome: outcome.outcome },
    )
    return outcome
  }

  private async collect(
    request: UserQuestionRequest,
    questions: UserQuestionItem[],
    id: string,
  ): Promise<UserQuestionOutcome> {
    const signal = request.signal
    if (signal?.aborted) return { outcome: 'cancelled' }
    const answerer = this.answerer
    if (answerer === undefined) return { outcome: 'unavailable' }
    const answer: Promise<UserQuestionOutcome> = Promise.resolve()
      .then(() => answerer({ ...request, questions, id }))
      .then(
        (raw) => {
          try {
            return {
              outcome: 'answered' as const,
              answers: validateQuestionAnswers(questions, raw),
            }
          } catch (error) {
            if (error instanceof UserQuestionError)
              return { outcome: 'unavailable' as const }
            throw error
          }
        },
        (error: unknown) =>
          error instanceof UserQuestionDismissed
            ? { outcome: 'cancelled' as const }
            : { outcome: 'unavailable' as const },
      )
    if (signal === undefined) return answer
    return new Promise<UserQuestionOutcome>((resolve) => {
      const onAbort = (): void => {
        resolve({ outcome: 'cancelled' })
      }
      signal.addEventListener('abort', onAbort, { once: true })
      void answer.then((outcome) => {
        signal.removeEventListener('abort', onAbort)
        resolve(outcome)
      })
    })
  }
}
