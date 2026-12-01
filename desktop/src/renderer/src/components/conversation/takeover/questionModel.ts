import type {
  ControlInteraction,
  ControlPayload,
  ControlQuestion,
} from '../../../types'
import {
  permissionOperationCount,
  safeInteractionDetail,
} from './approvalModel'

export interface AskAnswerDraft {
  selectedOptionIds?: string[]
  optionId?: string
  choice?: string
  freeform?: string
  /** Picked option labels of a `multi_select` question. */
  selected?: string[]
}

export type AskAnswerDrafts = Record<string, AskAnswerDraft>

export interface AskHistoryAnswer {
  header: string
  question: string
  value: string
}

export interface AskHistoryPresentation {
  title: string
  status: string
  tone: 'waiting' | 'answered' | 'cancelled' | 'default'
  detail: string
  answers: AskHistoryAnswer[]
}

export interface AskFreeformPresentation {
  label: string
  placeholder: string
}

export interface AskPromptParts {
  headline: string
  detail: string
}

/**
 * Split a long/multi-paragraph question (such as a multi-scene motion proposal
 * whose markdown `detail` was appended after a blank line) into a concise
 * pinned headline and a scrollable/expandable detail body so the choice list
 * and submit bar are never pushed off-screen.
 */
export function splitQuestionPrompt(rawQuestion: string): AskPromptParts {
  const text = String(rawQuestion || '').trim()
  if (!text) return { headline: '', detail: '' }

  const blankBreak = /\r?\n[ \t]*\r?\n/.exec(text)
  if (blankBreak && blankBreak.index > 0) {
    const headline = text.slice(0, blankBreak.index).trim()
    const detail = text.slice(blankBreak.index + blankBreak[0].length).trim()
    if (headline && detail) return { headline, detail }
  }

  const lines = text.split(/\r?\n/)
  if (lines.length >= 4 && text.length > 140) {
    const headline = (lines[0] || '').trim()
    const detail = lines.slice(1).join('\n').trim()
    if (headline && detail) return { headline, detail }
  }

  return { headline: text, detail: '' }
}

export function activeAskInteraction(
  control?: ControlPayload | null,
): ControlInteraction | null {
  const pending = control?.pending
  if (!pending || pending.kind !== 'ask' || pending.status !== 'waiting')
    return null
  return pending
}

export function ensureAskDraft(
  drafts: AskAnswerDrafts,
  questionId: string,
): AskAnswerDraft {
  drafts[questionId] ||= { choice: '', freeform: '' }
  return drafts[questionId]
}

export function askQuestionCanContinue(answer?: AskAnswerDraft): boolean {
  const choice = (answer?.choice || '').trim()
  const freeform = (answer?.freeform || '').trim()
  return Boolean(choice || freeform)
}

export function isProfileOnboardingAsk(
  interaction: ControlInteraction,
): boolean {
  return Number(interaction.meta?.profileOnboardingVersion) === 2
}

export function askFreeformPresentation(
  profileOnboarding: boolean,
): AskFreeformPresentation {
  if (!profileOnboarding) {
    return {
      label: '自定义补充（可选）',
      placeholder:
        '输入你的想法或自定义要求（可直接输入，也可与上方选项组合提交）',
    }
  }
  return {
    label: '补充你的实际情况或其他说明（可选）',
    placeholder: '可补充选项没有覆盖的偏好',
  }
}

/** Toggle an option: single-select replaces the choice, multi-select toggles membership. */
export function toggleAskOption(
  draft: AskAnswerDraft,
  question: ControlQuestion,
  option: ControlQuestion['options'][number],
): void {
  const key = (item: ControlQuestion['options'][number]) =>
    item.id ?? item.label
  const picked = new Set(draft.selectedOptionIds ?? [])
  if (question.multi_select) {
    if (picked.has(key(option))) picked.delete(key(option))
    else picked.add(key(option))
  } else {
    const clear = picked.has(key(option))
    picked.clear()
    if (!clear) picked.add(key(option))
  }
  const ordered = question.options.filter((item) => picked.has(key(item)))
  draft.selectedOptionIds = ordered.map(key)
  draft.selected = ordered.map((item) => item.label)
  draft.choice = draft.selected.join(', ')
  draft.optionId = question.multi_select ? '' : ordered[0]?.id || ''
}

export function askOptionActive(
  draft: AskAnswerDraft,
  question: ControlQuestion,
  option: ControlQuestion['options'][number],
): boolean {
  if (draft.selectedOptionIds)
    return draft.selectedOptionIds.includes(option.id ?? option.label)
  if (question.multi_select)
    return (draft.selected || []).includes(option.label)
  return draft.choice === option.label
}

export function askSubmitLabel(index: number, total: number): string {
  return index >= total - 1 ? '提交' : '继续'
}

export function toPlainAskAnswers(
  questions: ControlQuestion[] = [],
  drafts: AskAnswerDrafts = {},
): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = Object.create(null)
  for (const question of questions) {
    const draft = drafts[question.id] || {}
    const choice = String(draft.choice || '').trim()
    const freeform = String(draft.freeform || '').trim()
    if (!choice && !freeform) continue
    if (question.options.every((item) => Boolean(item.id))) {
      const picked =
        draft.selectedOptionIds ??
        (draft.optionId
          ? [draft.optionId]
          : question.options
              .filter((option) =>
                (draft.selected ?? [choice]).includes(option.label),
              )
              .map((option) => option.id!))
      out[question.id] = {
        selected_option_ids: [...picked],
        ...(freeform ? { custom: freeform } : {}),
      }
      continue
    }
    const optionId = String(draft.optionId || '').trim()
    out[question.id] = {
      ...(optionId ? { option_id: optionId } : {}),
      choice,
      freeform,
      ...(question.multi_select
        ? { selected: [...(draft.selected || [])] }
        : {}),
    }
  }
  return out
}

export function allAskQuestionsAnswered(
  questions: ControlQuestion[] = [],
  drafts: AskAnswerDrafts = {},
): boolean {
  return (
    questions.length > 0 &&
    questions.every((question) => askQuestionCanContinue(drafts[question.id]))
  )
}

export function askHistoryPresentation(
  interaction: ControlInteraction,
): AskHistoryPresentation {
  const questions = interaction.questions || []
  const count = questions.length
  const status = String(interaction.status || '')
  const answers = answerSummaries(questions, interaction.answers || {})
  const permissionCount = permissionOperationCount(interaction)

  if (permissionCount > 0) {
    return {
      title:
        status === 'waiting'
          ? `${permissionCount} 项操作需要权限确认`
          : status === 'cancelled'
            ? '权限确认已取消'
            : `已处理 ${permissionCount} 项操作的权限决定`,
      status:
        status === 'waiting'
          ? '等待决定'
          : status === 'cancelled'
            ? '已取消'
            : '已处理',
      tone:
        status === 'waiting'
          ? 'waiting'
          : status === 'cancelled'
            ? 'cancelled'
            : 'answered',
      detail: safeInteractionDetail(interaction),
      answers: status === 'answered' ? answers : [],
    }
  }

  if (status === 'waiting') {
    return {
      title: `正在询问 ${count || 1} 个问题`,
      status: '等待回答',
      tone: 'waiting',
      detail: safeInteractionDetail(interaction, questions[0]?.question || ''),
      answers: [],
    }
  }
  if (status === 'answered') {
    return {
      title: `已回答 ${answers.length || count || 1} 个问题`,
      status: '已回答',
      tone: 'answered',
      detail: safeInteractionDetail(interaction),
      answers,
    }
  }
  if (status === 'cancelled') {
    return {
      title: '澄清问题已取消',
      status: '已取消',
      tone: 'cancelled',
      detail: safeInteractionDetail(interaction),
      answers: [],
    }
  }

  return {
    title: '澄清问题',
    status: status || '未知',
    tone: 'default',
    detail: safeInteractionDetail(interaction),
    answers,
  }
}

function answerSummaries(
  questions: ControlQuestion[],
  answers: Record<string, unknown>,
): AskHistoryAnswer[] {
  return questions.flatMap((question) => {
    const raw = answers[question.id]
    const value = answerValue(raw)
    return value
      ? [{ header: question.header, question: question.question, value }]
      : []
  })
}

function answerValue(raw: unknown): string {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    const choice = Array.isArray(obj.selected)
      ? obj.selected.filter((value) => typeof value === 'string').join('、')
      : String(obj.choice || '').trim()
    const freeform = String(obj.custom ?? obj.freeform ?? '').trim()
    return [choice, freeform].filter(Boolean).join(' · ')
  }
  return String(raw || '').trim()
}

/** Reset `drafts` and seed them from the interaction's existing answers. */
export function seedAskDrafts(
  drafts: AskAnswerDrafts,
  interaction: ControlInteraction,
): void {
  for (const key of Object.keys(drafts)) delete drafts[key]
  for (const question of interaction.questions || []) {
    const draft = ensureAskDraft(drafts, question.id)
    const existing = interaction.answers?.[question.id]
    if (!existing || typeof existing !== 'object' || Array.isArray(existing))
      continue
    const data = existing as Record<string, unknown>
    draft.freeform = String(data.custom ?? data.freeform ?? '')
    const choice = String(data.choice ?? '')
    const receiptIds = Array.isArray(data.selected_option_ids)
      ? data.selected_option_ids
      : undefined
    const labels = Array.isArray(data.selected)
      ? data.selected
      : question.options.some((option) => option.label === choice)
        ? [choice]
        : question.multi_select
          ? choice.split(/\s*,\s*/)
          : [choice]
    if (!receiptIds && !choice && !Array.isArray(data.selected)) continue
    const selected = question.options.filter((option) =>
      receiptIds
        ? option.id && receiptIds.includes(option.id)
        : labels.includes(option.label),
    )
    draft.selectedOptionIds = selected.map(
      (option) => option.id ?? option.label,
    )
    draft.selected = selected.map((option) => option.label)
    draft.choice = draft.selected.join(', ')
    draft.optionId = question.multi_select ? '' : selected[0]?.id || ''
  }
}
