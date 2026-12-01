/**
 * Pending interactions: the host-side answerer for approvals and user
 * questions. A question blocks inside its tool call until the UI answers
 * through `control.*`; the answer resolves the waiting promise directly (no
 * turn pause, no resume-as-new-turn).
 *
 * Interaction ids on the wire: `approval_<id>`, `ask_<id>`, `plan_<id>`,
 * `grant_<id>` (Computer Use grant cards).
 */

import type { ApprovalAnswerer, ApprovalAnswer } from '../approval/service'
import {
  GRANT_QUESTION_ID,
  parseGrantAnswer,
  type GrantAnswer,
} from '../computer-use/grants/answer'
import type { GrantAnswerer } from '../computer-use/grants/ask'
import type { UiGrantScope } from '../computer-use/types'
import {
  PERMISSION_ALLOW,
  PERMISSION_PROJECT,
  PERMISSION_QUESTION_ID,
  PERMISSION_DENY,
  PLAN_APPROVE_LABEL,
  PLAN_KEEP_LABEL,
} from '../projection/interactions'
import {
  UserQuestionDismissed,
  UserQuestionError,
  type UserAnswers,
  type UserQuestionAnswerer,
  type UserQuestionItem,
} from '../questions/service'

import { validateQuestionAnswers } from '../questions/protocol'

export class InteractionNotPendingError extends Error {
  readonly code = 'interaction_not_pending'
  constructor(id: string) {
    super(`interaction "${id}" is not pending`)
    this.name = 'InteractionNotPendingError'
  }
}

interface PendingApproval {
  kind: 'approval'
  id: string
  sessionId: string
  offerProjectGrant: boolean
  resolve(outcome: ApprovalAnswer): void
}

interface PendingQuestion {
  kind: 'question' | 'plan'
  id: string
  sessionId: string
  questions: readonly UserQuestionItem[]
  resolve(answers: UserAnswers): void
  reject(error: Error): void
}

interface PendingGrant {
  kind: 'grant'
  id: string
  sessionId: string
  allowedScopes: readonly UiGrantScope[]
  backgroundOffered: boolean
  resolve(answer: GrantAnswer): void
}

type Pending = PendingApproval | PendingQuestion | PendingGrant

/** UI answer shape: `{ [questionId]: { option_id?, choice, freeform } }` (legacy `answers` arrays also accepted). */
export type UiAnswers = Record<string, unknown>

export class PendingInteractions {
  private readonly pending = new Map<string, Pending>()
  private readonly listeners = new Set<(sessionId: string) => void>()

  /** Notified whenever a session's pending set changes (for control_mode_update). */
  onChange(listener: (sessionId: string) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private changed(sessionId: string): void {
    for (const listener of this.listeners) {
      try {
        listener(sessionId)
      } catch {
        // ignore
      }
    }
  }

  forSession(sessionId: string): string[] {
    return [...this.pending.values()]
      .filter((entry) => entry.sessionId === sessionId)
      .map((entry) => this.wireId(entry))
  }

  hasPending(sessionId: string): boolean {
    return [...this.pending.values()].some(
      (entry) => entry.sessionId === sessionId,
    )
  }

  private wireId(entry: Pending): string {
    return entry.kind === 'approval'
      ? `approval_${entry.id}`
      : entry.kind === 'plan'
        ? `plan_${entry.id}`
        : entry.kind === 'grant'
          ? `grant_${entry.id}`
          : `ask_${entry.id}`
  }

  private take(wireId: string): Pending {
    const entry = this.pending.get(wireId)
    if (entry === undefined) throw new InteractionNotPendingError(wireId)
    this.pending.delete(wireId)
    this.changed(entry.sessionId)
    return entry
  }

  readonly approvalAnswerer: ApprovalAnswerer = (request) =>
    new Promise<ApprovalAnswer>((resolve) => {
      const wireId = `approval_${request.id}`
      const abort = () => {
        if (this.pending.get(wireId) !== entry) return
        this.pending.delete(wireId)
        this.changed(entry.sessionId)
        entry.resolve('cancelled')
      }
      const entry: PendingApproval = {
        kind: 'approval',
        offerProjectGrant: request.offerProjectGrant === true,
        id: request.id,
        sessionId: request.agent.id,
        resolve: (outcome) => {
          request.signal?.removeEventListener('abort', abort)
          resolve(outcome)
        },
      }
      this.pending.set(wireId, entry)
      request.signal?.addEventListener('abort', abort, { once: true })
      if (request.signal?.aborted) abort()
      else this.changed(entry.sessionId)
    })

  readonly questionAnswerer: UserQuestionAnswerer = (request) =>
    new Promise<UserAnswers>((resolve, reject) => {
      const abort = () => {
        if (this.pending.get(wireId) === entry) {
          this.pending.delete(wireId)
          this.changed(entry.sessionId)
          reject(new UserQuestionDismissed('the question was cancelled'))
        }
      }
      const cleanup = () => request.signal?.removeEventListener('abort', abort)
      const entry: PendingQuestion = {
        kind: request.intent?.kind === 'plan-review' ? 'plan' : 'question',
        id: request.id,
        sessionId: request.agent.id,
        questions: request.questions,
        resolve: (answers) => {
          cleanup()
          resolve(answers)
        },
        reject: (error) => {
          cleanup()
          reject(error)
        },
      }
      const wireId = this.wireId(entry)
      this.pending.set(wireId, entry)
      request.signal?.addEventListener('abort', abort, { once: true })
      if (request.signal?.aborted) abort()
      else this.changed(entry.sessionId)
    })

  /** Computer Use grant cards (`grant_<id>`); keyed by the root session. */
  readonly grantAnswerer: GrantAnswerer = (request) =>
    new Promise<GrantAnswer>((resolve) => {
      const entry: PendingGrant = {
        kind: 'grant',
        id: request.id,
        sessionId: request.session.id,
        allowedScopes: request.allowedScopes,
        backgroundOffered: request.background === true,
        resolve,
      }
      const wireId = this.wireId(entry)
      this.pending.set(wireId, entry)
      request.signal?.addEventListener(
        'abort',
        () => {
          if (this.pending.get(wireId) === entry) {
            this.pending.delete(wireId)
            this.changed(entry.sessionId)
            resolve({
              decision: 'denied',
              backgroundAllowed: false,
              cancelled: true,
            })
          }
        },
        { once: true },
      )
      this.changed(entry.sessionId)
    })

  /** Dismiss every pending grant card (switched off); optionally one session. */
  cancelGrants(sessionId?: string): number {
    let count = 0
    for (const [wireId, entry] of [...this.pending]) {
      if (entry.kind !== 'grant') continue
      if (sessionId !== undefined && entry.sessionId !== sessionId) continue
      this.cancel(wireId)
      count += 1
    }
    return count
  }

  /** Session that owns a pending interaction, if pending. */
  sessionOf(wireId: string): string | undefined {
    return this.pending.get(wireId)?.sessionId
  }

  /** Answer an approval or a question from UI answers. */
  answer(wireId: string, answers: UiAnswers): void {
    const entry = this.pending.get(wireId)
    if (entry === undefined) throw new InteractionNotPendingError(wireId)
    if (entry.kind === 'grant') {
      const decision = parseGrantAnswer(
        answers,
        entry.allowedScopes,
        entry.backgroundOffered,
      )
      if (
        Object.keys(answers).length !== 1 ||
        !Object.hasOwn(answers, GRANT_QUESTION_ID) ||
        decision.invalid
      )
        throw new UserQuestionError(
          '请在权限卡上选择有效的授权范围或拒绝。',
          'validation_error',
        )
      this.take(wireId)
      entry.resolve(decision)
      return
    }
    if (entry.kind === 'approval') {
      const item = answers[PERMISSION_QUESTION_ID]
      const optionId =
        typeof item === 'object' && item !== null && 'option_id' in item
          ? item.option_id
          : undefined
      if (
        Object.keys(answers).length !== 1 ||
        (optionId !== PERMISSION_ALLOW &&
          optionId !== PERMISSION_DENY &&
          !(entry.offerProjectGrant && optionId === PERMISSION_PROJECT))
      )
        throw new UserQuestionError(
          '请在权限卡上明确选择允许或拒绝。',
          'validation_error',
        )
      this.take(wireId)
      entry.resolve(
        optionId === PERMISSION_PROJECT
          ? 'allowed-project'
          : optionId === PERMISSION_ALLOW
            ? 'allowed-once'
            : 'rejected',
      )
      return
    }
    if (entry.kind === 'plan') {
      throw new UserQuestionError(
        '请在计划卡上批准计划或提交修改意见。',
        'validation_error',
      )
    }
    const out = validateQuestionAnswers(entry.questions, answers)
    this.take(wireId)
    entry.resolve(out)
  }

  approvePlan(wireId: string): void {
    const entry = this.pending.get(wireId)
    if (entry?.kind !== 'plan') throw new InteractionNotPendingError(wireId)
    this.take(wireId)
    entry.resolve({
      [entry.questions[0]?.id ?? 'plan-review']: {
        selected: [PLAN_APPROVE_LABEL],
      },
    })
  }

  commentPlan(wireId: string, comment: string): void {
    const entry = this.pending.get(wireId)
    if (entry?.kind !== 'plan') throw new InteractionNotPendingError(wireId)
    this.take(wireId)
    const custom = comment.trim()
    entry.resolve({
      [entry.questions[0]?.id ?? 'plan-review']: {
        selected: [PLAN_KEEP_LABEL],
        ...(custom === '' ? {} : { custom }),
      },
    })
  }

  cancel(wireId: string): void {
    const entry = this.take(wireId)
    if (entry.kind === 'approval') entry.resolve('cancelled')
    else if (entry.kind === 'grant')
      entry.resolve({
        decision: 'denied',
        backgroundAllowed: false,
        cancelled: true,
      })
    else
      entry.reject(new UserQuestionDismissed('the user dismissed the question'))
  }

  /** Cancel every pending interaction of a session (session end / stop). */
  cancelSession(sessionId: string): void {
    for (const [wireId, entry] of [...this.pending]) {
      if (entry.sessionId === sessionId) this.cancel(wireId)
    }
  }
}
