import { createHash } from 'node:crypto'
import { EmperorError } from '../../errors'
/** One selectable answer offered to the user. */
export interface UserQuestionOption {
  id?: string
  targetIds?: string[]
  label: string
  description?: string
}

/** One question in a request. */
export interface UserQuestionItem {
  /** Stable caller-provided id, echoed in the answer. */
  id: string
  question: string
  /** Optional short heading/group label. */
  header?: string
  /** Optional supporting detail (e.g. the plan markdown of a plan review). */
  detail?: string
  /** Host-derived source evidence for a structural edit decision. */
  narrativeReview?: import('../../editing/narrative-review-types').NarrativeReview
  options?: UserQuestionOption[]
  /** Whether more than one option may be selected (default single-select). */
  multiSelect?: boolean
  selectionMode?: 'decision' | 'independent_checklist'
}

/**
 * A caller-declared presentation intent. It changes presentation only, never
 * the answer encoding: `approve` names the option label that approves.
 */
export interface UserQuestionIntent {
  kind: 'plan-review'
  approve: string
}

export interface UserAnswerItem {
  selected: string[]
  selectedOptionIds?: string[]
  custom?: string
}

/** Answers keyed by question id. */
export type UserAnswers = Record<string, UserAnswerItem>

export class UserQuestionError extends EmperorError {}

/** Old callers supplied labels only. Preserve their identity across replay and reordering. */
export function questionOptionId(option: UserQuestionOption): string {
  return (
    option.id ??
    'opt_' +
      createHash('sha256').update(option.label).digest('hex').slice(0, 24)
  )
}

function invalid(message: string): never {
  throw new UserQuestionError(message, 'validation_error')
}

/** This runs only for new requests. Replay always honors the recorded multiSelect. */
export function normalizeQuestions(
  questions: readonly UserQuestionItem[],
): UserQuestionItem[] {
  const ids = new Set<string>()
  return questions.map((question) => {
    if (
      !question.id.trim() ||
      !question.question.trim() ||
      ids.has(question.id)
    ) {
      throw new UserQuestionError(
        '问题须有正文和唯一的非空 ID。',
        'validation_error',
      )
    }
    ids.add(question.id)
    const optionIds = new Set<string>()
    const labels = new Set<string>()
    const targets = new Set<string>()
    let independent =
      question.selectionMode === 'independent_checklist' &&
      (question.options?.length ?? 0) > 1
    const options = question.options?.map((option) => {
      const id = questionOptionId(option)
      if (
        !id.trim() ||
        optionIds.has(id) ||
        !option.label.trim() ||
        labels.has(option.label)
      ) {
        throw new UserQuestionError(
          '同一题的选项须有唯一的非空 ID 和标签。',
          'validation_error',
        )
      }
      optionIds.add(id)
      labels.add(option.label)
      const targetIds = option.targetIds?.map((target) => target.trim())
      if (!targetIds?.length) independent = false
      for (const target of targetIds ?? []) {
        if (!target || targets.has(target)) independent = false
        targets.add(target)
      }
      return { ...option, id, ...(targetIds ? { targetIds } : {}) }
    })
    return {
      ...question,
      ...(options ? { options } : {}),
      selectionMode: independent ? 'independent_checklist' : 'decision',
      multiSelect: independent,
    }
  })
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) {
    invalid('选项须以字符串数组提交。')
  }
  return value
}

function answerText(item: Record<string, unknown>, key: string): string {
  if (!Object.hasOwn(item, key)) return ''
  const value = item[key]
  if (typeof value !== 'string') invalid('补充内容和选项文字须为文本。')
  return value
}

function selectedOptions(
  question: UserQuestionItem,
  item: Record<string, unknown>,
): UserQuestionOption[] {
  const options = question.options ?? []
  const byId = new Map(
    options.map((option) => [questionOptionId(option), option]),
  )
  const byLabel = new Map(options.map((option) => [option.label, option]))
  const choice = answerText(item, 'choice')
  const labels = Object.hasOwn(item, 'selected')
    ? strings(item.selected)
    : undefined
  const ids = Object.hasOwn(item, 'selected_option_ids')
    ? strings(item.selected_option_ids)
    : Object.hasOwn(item, 'selectedOptionIds')
      ? strings(item.selectedOptionIds)
      : undefined
  const singleId = Object.hasOwn(item, 'option_id')
    ? answerText(item, 'option_id')
    : undefined

  if (
    singleId !== undefined &&
    ids &&
    (ids.length !== 1 || ids[0] !== singleId)
  )
    invalid('提交的选项不一致。')
  const selectedIds = ids ?? (singleId === undefined ? undefined : [singleId])
  if (selectedIds !== undefined) {
    const picked = selectedIds.map(
      (id) => byId.get(id) ?? invalid('所选项目不在当前题目中。'),
    )
    if (
      labels &&
      (labels.length !== picked.length ||
        labels.some((label, i) => label !== picked[i]?.label))
    )
      invalid('选项文字与 ID 不匹配。')
    if (choice && choice !== picked.map((option) => option.label).join(', '))
      invalid('选项文字与选择不一致。')
    return picked
  }
  if (labels && choice && choice !== labels.join(', '))
    invalid('选项文字与选择不一致。')
  // An exact label can contain commas. Only the oldest checklist clients sent a joined string.
  const selected =
    labels ??
    (!choice
      ? []
      : byLabel.has(choice) || !question.multiSelect
        ? [choice]
        : choice.split(/\s*,\s*/))
  return selected.map(
    (label) => byLabel.get(label) ?? invalid('所选项目不在当前题目中。'),
  )
}

/** Accept structured IPC answers, canonical service receipts, and older Vue label payloads. */
export function validateQuestionAnswers(
  questions: readonly UserQuestionItem[],
  raw: unknown,
): UserAnswers {
  const answers = asRecord(raw)
  if (!answers || Object.keys(answers).length !== questions.length)
    invalid('请回答本卡中的每一道题。')
  const entries = questions.map((question) => {
    if (!Object.hasOwn(answers, question.id)) invalid('答复与当前问题不匹配。')
    const value = answers[question.id]
    const item = typeof value === 'string' ? { choice: value } : asRecord(value)
    if (!item) invalid('请重新选择或填写答案。')
    const picked = selectedOptions(question, item)
    const selectedOptionIds = picked.map(questionOptionId)
    const custom = answerText(
      item,
      Object.hasOwn(item, 'custom') ? 'custom' : 'freeform',
    ).trim()
    if (new Set(selectedOptionIds).size !== picked.length)
      invalid('同一选项只能选择一次。')
    if (!question.multiSelect && picked.length > 1)
      invalid('这道题只能选择一项。')
    if (!picked.length && !custom) invalid('请选择一项或填写自定义答案。')
    return [
      question.id,
      {
        selectedOptionIds,
        selected: picked.map((option) => option.label),
        ...(custom ? { custom } : {}),
      },
    ]
  })
  return Object.fromEntries(entries)
}
