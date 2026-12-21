import { describe, expect, it } from 'vitest'
import { invokeCoreOperation } from '../../api/operations'
import { makeApi, waitFor } from '../../api/test-helpers'
import { SessionProjector } from '../projection/projector'
import type { SessionEvent } from '../../session-log/types'
import { PendingInteractions } from '../host/interactions'
import type { SessionHandle as Agent } from '../session-handle'
import {
  normalizeQuestions,
  questionOptionId,
  validateQuestionAnswers,
} from './protocol'
import type { UserQuestionItem } from './service'

// Sanitized replay of the Nov 24 caption review. The second ask is a separate clarification.
const first: UserQuestionItem = {
  id: 'caption_strategy',
  question: '两处字幕仍是 ASR 原文，是否修正？',
  multiSelect: true,
  options: [
    { label: '两处都保留 ASR 原文（推荐）' },
    { label: '两处都按语义修正' },
    { label: '只修第一处' },
  ],
}
const final: UserQuestionItem = {
  id: 'caption_final',
  question: '这两处字幕只能选一种处理方式，请定一项。',
  multiSelect: false,
  options: [{ label: '两处都保留 ASR 原文' }, { label: '两处都按语义修正' }],
}
const checklist: UserQuestionItem = {
  id: 'recheck',
  question: '哪些独立素材需要复检？',
  selectionMode: 'independent_checklist',
  options: [
    { id: 'sound', label: 'A, B', targetIds: ['clip-a', 'clip-b'] },
    { id: 'motion', label: '动效', targetIds: ['scene-c'] },
  ],
}

describe('question request semantics', () => {
  it('makes a bare multi_select on a new question single select and preserves stable caller and fallback IDs', () => {
    const [question] = normalizeQuestions([first])
    expect(question).toMatchObject({
      multiSelect: false,
      selectionMode: 'decision',
    })
    const reverse = normalizeQuestions([
      { ...first, options: [...first.options!].reverse() },
    ])[0]!
    expect(reverse.options!.map(questionOptionId).reverse()).toEqual(
      question!.options!.map(questionOptionId),
    )
    expect(normalizeQuestions([checklist])[0]).toMatchObject({
      multiSelect: true,
      options: [{ id: 'sound' }, { id: 'motion' }],
    })
  })

  it('requires disjoint, nonempty target lists for a new checklist', () => {
    for (const targetIds of [[], ['clip-b', 'scene-c'], [' '], undefined]) {
      const options = [
        checklist.options![0]!,
        { id: 'another', label: '另一项', targetIds },
      ]
      expect(normalizeQuestions([{ ...checklist, options }])[0]).toMatchObject({
        multiSelect: false,
        selectionMode: 'decision',
      })
    }
  })

  it('rejects indistinguishable options and duplicate question ids before auditing the request', () => {
    expect(() => normalizeQuestions([first, first])).toThrow()
    for (const other of [
      { id: 'sound', label: '另一项' },
      { id: 'another', label: 'A, B' },
    ]) {
      expect(() =>
        normalizeQuestions([
          { ...checklist, options: [checklist.options![0]!, other] },
        ]),
      ).toThrow()
    }
  })
})

describe('pending question replies', () => {
  it('keeps a decision pending on every invalid answer, then consumes exactly one valid retry', async () => {
    const pending = new PendingInteractions()
    const questions = normalizeQuestions([first, final])
    const wait = pending.questionAnswerer({
      id: 'q',
      agent: { id: 's' } as Agent,
      questions,
    })
    const id = 'ask_q'
    const [a, b] = questions[0]!.options!.map(questionOptionId)
    const second = { custom: '保留两处原文' }
    for (const answers of [
      {},
      { caption_final: second },
      { extra: {}, caption_final: second },
      ...[
        {},
        { custom: '  ' },
        { selected_option_ids: [a, b] },
        { selected_option_ids: [a, a] },
        { selected_option_ids: ['unknown'] },
        { selected_option_ids: [7] },
        { selected_option_ids: null },
        { selected: ['unknown'] },
        { selected: 'text' },
        { selected_option_ids: [a], choice: '错误的标签' },
        { selected_option_ids: [a], option_id: b },
        { choice: 5 },
        { freeform: true },
      ].map((caption_strategy) => ({
        caption_strategy,
        caption_final: second,
      })),
    ]) {
      expect(() => pending.answer(id, answers)).toThrow()
      expect(pending.forSession('s')).toEqual([id])
    }
    pending.answer(id, {
      caption_strategy: { selected_option_ids: [a], custom: '  逐字保留  ' },
      caption_final: second,
    })
    await expect(wait).resolves.toEqual({
      caption_strategy: {
        selected: [first.options![0]!.label],
        selectedOptionIds: [a],
        custom: '逐字保留',
      },
      caption_final: {
        selected: [],
        selectedOptionIds: [],
        custom: '保留两处原文',
      },
    })
    expect(() => pending.answer(id, {})).toThrow(/not pending/)
  })

  it('preserves comma labels with legacy choice or labels and with structured IDs', () => {
    const questions = normalizeQuestions([checklist])
    const expected = {
      selected: ['A, B', '动效'],
      selectedOptionIds: ['sound', 'motion'],
    }
    for (const reply of [
      { selected_option_ids: ['sound', 'motion'] },
      { selected: ['A, B', '动效'], choice: 'A, B, 动效' },
    ]) {
      expect(
        validateQuestionAnswers(questions, { recheck: reply }).recheck,
      ).toEqual(expected)
    }
    for (const reply of [
      'A, B',
      { choice: 'A, B' },
      { option_id: 'sound', choice: 'A, B', freeform: '' },
    ]) {
      expect(
        validateQuestionAnswers(questions, { recheck: reply }).recheck,
      ).toEqual({ selected: ['A, B'], selectedOptionIds: ['sound'] })
    }
  })

  it('accepts still-pending legacy multi-select as recorded, retains separate historical receipts on replay', async () => {
    const all = first.options!.map((option) => option.label)
    const original = { [first.id]: { selected: all } }
    const clarified = { [final.id]: { selected: [final.options![0]!.label] } }
    const pending = new PendingInteractions()
    const wait = pending.questionAnswerer({
      id: 'old',
      agent: { id: 's' } as Agent,
      questions: [first],
    })
    pending.answer('ask_old', { [first.id]: { choice: all.join(', ') } })
    await expect(wait).resolves.toMatchObject(original)
    const log: SessionEvent[] = [
      {
        seq: 1,
        time: 1,
        type: 'question/asked',
        data: { id: 'first', questions: [first] },
      },
      {
        seq: 2,
        time: 2,
        type: 'question/answered',
        data: { id: 'first', answers: original },
      },
      {
        seq: 3,
        time: 3,
        type: 'question/asked',
        data: { id: 'final', questions: [final] },
      },
      {
        seq: 4,
        time: 4,
        type: 'question/answered',
        data: { id: 'final', answers: clarified },
      },
    ]
    const replay = SessionProjector.projectAll(
      JSON.parse(JSON.stringify(log)),
      { sessionId: 's' },
    )
    const requests = replay.filter((event) => event.event === 'ask_request')
    const receipts = replay.filter((event) => event.event === 'ask_answered')
    expect(requests).toHaveLength(2)
    expect(requests[0]).toMatchObject({
      interaction: { questions: [{ multi_select: true }] },
    })
    expect(receipts.map((event) => event.interaction)).toMatchObject([
      {
        id: 'ask_first',
        answers: { [first.id]: { selected: all, choice: all.join(', ') } },
      },
      {
        id: 'ask_final',
        answers: { [final.id]: { selected: [final.options![0]!.label] } },
      },
    ])
  })

  it('does not answer after cancellation or accept a normal answer in place of a plan action', async () => {
    const pending = new PendingInteractions()
    const wait = pending.questionAnswerer({
      id: 'q',
      agent: { id: 's' } as Agent,
      questions: [first],
    })
    pending.cancel('ask_q')
    await expect(wait).rejects.toThrow(/dismissed/)
    expect(() => pending.answer('ask_q', {})).toThrow(/not pending/)
    const plan = pending.questionAnswerer({
      id: 'p',
      agent: { id: 's' } as Agent,
      questions: [{ ...first, id: 'plan-review' }],
      intent: { kind: 'plan-review', approve: 'Approve' },
    })
    expect(() =>
      pending.answer('plan_p', { 'plan-review': { custom: 'Approve' } }),
    ).toThrow()
    pending.approvePlan('plan_p')
    await expect(plan).resolves.toMatchObject({
      'plan-review': { selected: ['Approve'] },
    })
  })
})

it('runs both caption questions through IPC and reopens their persisted receipts', async () => {
  const templates = [first, final]
  const { api, root, events } = await makeApi()
  const owner = api.sessions.create({ title: '字幕确认' }).id
  try {
    const agent = api.host.agentFor(owner)
    agent.session.append('turn/start', { turn: 1 })
    const toolResults: Array<
      Awaited<ReturnType<typeof api.host.tools.execute>>
    > = []
    const run = (async () => {
      for (const { id, question, options, multiSelect } of templates) {
        toolResults.push(
          await api.host.tools.execute({
            callId: id + '_call',
            name: 'ask_user_question',
            arguments: {
              questions: [{ id, question, options, multi_select: multiSelect }],
            },
            agent,
            signal: new AbortController().signal,
          }),
        )
      }
    })()
    for (const [index, template] of templates.entries()) {
      const requests = () =>
        events.filter((event) => event.event === 'ask_request')
      await waitFor(() => requests().length === index + 1)
      const card = requests()[index]!.interaction as {
        id: string
        questions: { selection_mode: string; options: { id: string }[] }[]
      }
      const options = card.questions[0]!.options
      expect(card.questions[0]!.selection_mode).toBe('decision')
      const submit = (selected_option_ids: string[]) =>
        invokeCoreOperation(
          api,
          'control.answerInteraction',
          [
            card.id,
            { [template.id]: { selected_option_ids } },
            { sessionId: owner },
          ],
          { view: { sessionId: owner } },
        )
      if (index === 0)
        await expect(
          submit(options.map((option) => option.id)),
        ).rejects.toMatchObject({ code: 'validation_error' })
      if (index === 0) await submit([options[0]!.id])
      else
        await invokeCoreOperation(
          api,
          'control.answerInteraction',
          [
            card.id,
            {
              [template.id]: {
                choice: template.options![0]!.label,
                freeform: '',
              },
            },
          ],
          { view: { sessionId: owner } },
        )
    }
    await run
    agent.session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
    for (const [i, template] of templates.entries()) {
      expect(toolResults[i]!.meta).toMatchObject({
        answers: {
          [template.id]: {
            selected: [template.options![0]!.label],
            selectedOptionIds: [expect.any(String)],
          },
        },
      })
    }
  } finally {
    await api.close()
  }
  const reopened = await makeApi({ root })
  try {
    const readback = reopened.api.runtime
      .replay({ sessionId: owner })
      .events.filter((event) => event.event === 'ask_answered')
    expect(readback).toHaveLength(2)
    for (const [i, template] of templates.entries()) {
      expect(readback[i]).toMatchObject({
        interaction: {
          answers: {
            [template.id]: {
              selected: [template.options![0]!.label],
              selected_option_ids: [expect.any(String)],
            },
          },
        },
      })
    }
  } finally {
    await reopened.api.close()
  }
})
