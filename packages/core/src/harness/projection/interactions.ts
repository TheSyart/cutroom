/**
 * Renderer interaction payloads (`ControlInteraction` in the desktop types)
 * built from session-log facts: sandbox-escalation approvals, user questions,
 * and plan reviews.
 */

import type { SessionEventMap } from '../../session-log/types'
import { questionOptionId } from '../questions/protocol'
import type { UserAnswers, UserQuestionItem } from '../questions/service'

export type InteractionPayload = Record<string, unknown> & {
  id: string
  kind: 'ask' | 'plan'
  status: 'waiting' | 'answered' | 'approved' | 'commented' | 'cancelled'
}

export const PERMISSION_QUESTION_ID = 'permission'
export const PERMISSION_ALLOW = 'allow_once'
export const PERMISSION_PROJECT = 'allow_project'
export const PERMISSION_DENY = 'deny'
export const PLAN_APPROVE_LABEL = 'Approve'
export const PLAN_KEEP_LABEL = 'Keep planning'

export function approvalInteractionId(approvalId: string): string {
  return `approval_${approvalId}`
}

export function questionInteractionId(questionId: string): string {
  return `ask_${questionId}`
}

export function planInteractionId(questionId: string): string {
  return `plan_${questionId}`
}

/** Pending sandbox-escalation approval as an ask interaction. */
export function approvalInteraction(
  asked: SessionEventMap['approval/asked'],
  toolArguments: Record<string, unknown> | undefined,
  time: number,
): InteractionPayload {
  const reason = asked.reason ?? `tool "${asked.toolName}" requires approval`
  const command =
    typeof toolArguments?.command === 'string'
      ? toolArguments.command
      : undefined
  const path =
    typeof toolArguments?.file_path === 'string'
      ? toolArguments.file_path
      : undefined
  const summary = command ?? path ?? ''
  return {
    id: approvalInteractionId(asked.id),
    kind: 'ask',
    status: 'waiting',
    created_at: time,
    updated_at: time,
    parent_call_id: asked.callId ?? null,
    context: reason,
    questions: [
      {
        id: PERMISSION_QUESTION_ID,
        header: '权限',
        question: reason,
        options: [
          {
            id: PERMISSION_ALLOW,
            label: asked.offerProjectGrant ? '仅本次' : '允许本次',
          },
          ...(asked.offerProjectGrant
            ? [
                {
                  id: PERMISSION_PROJECT,
                  label: '本工程允许',
                  description: '在本工程内记住此操作及其接收方。',
                },
              ]
            : []),
          { id: PERMISSION_DENY, label: '拒绝' },
        ],
      },
    ],
    answers: {},
    meta: {
      interaction_type: 'permission',
      approval_id: asked.id,
      permission: {
        version: 2,
        operation_count: 1,
        operations: [
          {
            tool_name: asked.toolName,
            risk: asked.risk ?? 'escalation',
            reason,
            summary,
            requested_mode:
              typeof toolArguments?.sandbox_permissions === 'string'
                ? toolArguments.sandbox_permissions
                : null,
          },
        ],
      },
    },
  }
}

export function decidedApprovalInteraction(
  base: InteractionPayload,
  outcome: SessionEventMap['approval/decided']['outcome'],
  time: number,
  scope?: 'project',
): InteractionPayload {
  const answered = outcome === 'allowed-once' || outcome === 'rejected'
  const option =
    outcome === 'rejected'
      ? { option_id: PERMISSION_DENY, choice: '拒绝' }
      : scope === 'project'
        ? { option_id: PERMISSION_PROJECT, choice: '本工程允许' }
        : { option_id: PERMISSION_ALLOW, choice: '允许本次' }
  return {
    ...base,
    status: answered ? 'answered' : 'cancelled',
    updated_at: time,
    answers: answered
      ? { [PERMISSION_QUESTION_ID]: { ...option, freeform: '' } }
      : {},
  }
}

function uiQuestions(
  questions: readonly UserQuestionItem[],
): Array<Record<string, unknown>> {
  return questions.map((question) => ({
    id: question.id,
    ...(question.narrativeReview
      ? { narrativeReview: question.narrativeReview }
      : {}),
    header: question.header ?? '',
    question:
      question.detail === undefined
        ? question.question
        : `${question.question}\n\n${question.detail}`,
    options: (question.options ?? []).map((option) => ({
      id: questionOptionId(option),
      ...(option.targetIds ? { target_ids: option.targetIds } : {}),
      label: option.label,
      ...(option.description === undefined
        ? {}
        : { description: option.description }),
    })),
    ...(question.selectionMode
      ? { selection_mode: question.selectionMode }
      : {}),
    ...(question.multiSelect === true ? { multi_select: true } : {}),
  }))
}

export const CONSENT_OPTION_IDS: Record<string, string> = {
  本次允许: PERMISSION_ALLOW,
  以后都允许: 'allow_always',
  不允许: PERMISSION_DENY,
}

/**
 * External-executor consent (AGT-05) as an approval card: the composer's
 * approval takeover renders 不允许 / 本次允许 / 以后都允许 from these options.
 * The answer still travels as an ordinary question answer (option labels).
 */
function consentInteraction(
  asked: SessionEventMap['question/asked'],
  consent: NonNullable<SessionEventMap['question/asked']['consent']>,
  time: number,
): InteractionPayload {
  const question = asked.questions[0]
  const reason = question?.question ?? ''
  return {
    id: questionInteractionId(asked.id),
    kind: 'ask',
    status: 'waiting',
    created_at: time,
    updated_at: time,
    parent_call_id: asked.callId ?? null,
    context: reason,
    questions: [
      {
        id: question?.id ?? 'executor-consent',
        header: question?.header ?? '子智能体',
        question: reason,
        options: (question?.options ?? []).map((option) => ({
          id: CONSENT_OPTION_IDS[option.label] ?? option.label,
          label: option.label,
        })),
      },
    ],
    answers: {},
    meta: {
      interaction_type: 'permission',
      question_id: asked.id,
      executor_consent: {
        backend: consent.backend,
        profileId: consent.profileId,
      },
      permission: {
        version: 2,
        operation_count: 1,
        operations: [
          {
            tool_name: consent.backend === 'codex' ? 'Codex' : 'Claude Code',
            risk: 'quota',
            reason,
            summary: consent.description,
          },
        ],
      },
    },
  }
}

/** A pending `ask_user_question` or plan review. */
export function questionInteraction(
  asked: SessionEventMap['question/asked'],
  time: number,
): InteractionPayload {
  if (asked.consent) return consentInteraction(asked, asked.consent, time)
  if (asked.intent?.kind === 'plan-review') {
    const review = asked.questions[0]
    const plan = review?.detail ?? ''
    const heading = /^#{1,6}\s+(.+?)\s*$/m.exec(plan)?.[1]
    return {
      id: planInteractionId(asked.id),
      kind: 'plan',
      status: 'waiting',
      created_at: time,
      updated_at: time,
      parent_call_id: asked.callId ?? null,
      title: heading ?? '计划',
      plan_markdown: plan,
      comments: [],
      meta: {
        question_id: asked.id,
        review_question_id: review?.id ?? null,
        plan_stream_id: asked.callId ?? asked.id,
      },
    }
  }
  return {
    id: questionInteractionId(asked.id),
    kind: 'ask',
    status: 'waiting',
    created_at: time,
    updated_at: time,
    parent_call_id: asked.callId ?? null,
    questions: uiQuestions(asked.questions),
    answers: {},
    meta: {
      interaction_type: 'question',
      question_id: asked.id,
      // An external subagent's question: its page answers it too (AGT-10).
      ...(asked.external
        ? {
            external_delegation_id: asked.external.delegationId,
            external_run_id: asked.external.runId,
          }
        : {}),
    },
  }
}

export function answeredQuestionInteraction(
  base: InteractionPayload,
  answered: SessionEventMap['question/answered'],
  time: number,
): {
  interaction: InteractionPayload
  outcome: 'answered' | 'approved' | 'commented' | 'cancelled'
  comment?: string
} {
  if ('outcome' in answered) {
    return {
      interaction: { ...base, status: 'cancelled', updated_at: time },
      outcome: 'cancelled',
    }
  }
  const answers: UserAnswers = answered.answers
  if (base.kind === 'plan') {
    const reviewId = String(
      (base.meta as Record<string, unknown> | undefined)?.review_question_id ??
        '',
    )
    const review = answers[reviewId] ?? Object.values(answers)[0]
    const approved =
      review?.selected.length === 1 &&
      review.selected[0] === PLAN_APPROVE_LABEL &&
      review.custom === undefined
    if (approved)
      return {
        interaction: { ...base, status: 'approved', updated_at: time },
        outcome: 'approved',
      }
    const comment = review?.custom ?? ''
    const comments = [
      ...(Array.isArray(base.comments) ? (base.comments as unknown[]) : []),
      { content: comment, timestamp: time },
    ]
    return {
      interaction: { ...base, status: 'commented', updated_at: time, comments },
      outcome: 'commented',
      comment,
    }
  }
  const uiAnswers: Record<string, unknown> = {}
  for (const [id, answer] of Object.entries(answers)) {
    uiAnswers[id] = {
      selected: [...answer.selected],
      ...(answer.selectedOptionIds
        ? { selected_option_ids: [...answer.selectedOptionIds] }
        : {}),
      choice: answer.selected.join(', '),
      freeform: answer.custom ?? '',
    }
  }
  return {
    interaction: {
      ...base,
      status: 'answered',
      updated_at: time,
      answers: uiAnswers,
    },
    outcome: 'answered',
  }
}
