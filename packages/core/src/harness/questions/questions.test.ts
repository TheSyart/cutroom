import { describe, expect, it } from 'vitest'
import { SessionLogStore } from '../../session-log/store'
import type { SessionEvent } from '../../session-log/types'
import { createSessionHandle, type SessionHandle } from '../session-handle'
import { textOf } from '../tools/definition'
import { ToolRegistry } from '../tools/registry'
import {
  createAskUserQuestionTool,
  DELEGATED_CALLER_MESSAGE,
  questionRepair,
  UserQuestionService,
  type UserQuestionRequest,
} from './index'

const QUESTIONS = [
  {
    id: 'mode',
    question: 'Which mode?',
    options: [{ label: 'fast' }, { label: 'safe', description: 'slower' }],
  },
]

let nextId = 0
function openAgent(options?: { id?: string; owner?: string }) {
  const store = new SessionLogStore({ root: '/tmp/unused', persist: false })
  const session = store.create({ id: options?.id ?? `s-${++nextId}` })
  const base = createSessionHandle(session)
  const agent: SessionHandle =
    options?.owner === undefined ? base : { ...base, owner: options.owner }
  agent.session.append('turn/start', { turn: 1 })
  return { store, agent }
}

function questionEvents(events: readonly SessionEvent[]) {
  return events.filter(
    (e) => e.type === 'question/asked' || e.type === 'question/answered',
  )
}

describe('UserQuestionService', () => {
  it('asks the answerer and logs asked + answered', async () => {
    const service = new UserQuestionService()
    const seen: Array<UserQuestionRequest & { id: string }> = []
    service.setAnswerer(async (request) => {
      seen.push(request)
      return { mode: { selected: ['safe'] } }
    })
    const { agent } = openAgent()
    const outcome = await service.ask({
      agent,
      callId: 'c1',
      questions: QUESTIONS,
      signal: new AbortController().signal,
    })
    expect(outcome).toEqual({
      outcome: 'answered',
      answers: {
        mode: { selected: ['safe'], selectedOptionIds: [expect.any(String)] },
      },
    })
    const events = questionEvents(agent.session.events)
    expect(events.map((e) => e.type)).toEqual([
      'question/asked',
      'question/answered',
    ])
    expect(events[0]!.data).toMatchObject({
      id: seen[0]!.id,
      callId: 'c1',
      questions: QUESTIONS,
    })
    expect(events[1]!.data).toEqual({
      id: seen[0]!.id,
      answers: {
        mode: { selected: ['safe'], selectedOptionIds: [expect.any(String)] },
      },
    })
  })

  it('settles cancelled on abort', async () => {
    const service = new UserQuestionService()
    service.setAnswerer(() => new Promise(() => {}))
    const { agent } = openAgent()
    const controller = new AbortController()
    const pending = service.ask({
      agent,
      questions: QUESTIONS,
      signal: controller.signal,
    })
    controller.abort()
    await expect(pending).resolves.toEqual({ outcome: 'cancelled' })
    expect(agent.session.lastOf('question/answered')?.data).toMatchObject({
      outcome: 'cancelled',
    })
  })

  it('is unavailable without an answerer or when the answerer throws', async () => {
    const service = new UserQuestionService()
    const { agent } = openAgent()
    await expect(service.ask({ agent, questions: QUESTIONS })).resolves.toEqual(
      { outcome: 'unavailable' },
    )
    service.setAnswerer(async () => {
      throw new Error('ui gone')
    })
    await expect(service.ask({ agent, questions: QUESTIONS })).resolves.toEqual(
      { outcome: 'unavailable' },
    )
    expect(questionEvents(agent.session.events)).toHaveLength(4)
  })

  it('refuses delegated child agents before logging', async () => {
    const service = new UserQuestionService()
    service.setAnswerer(async () => ({}))
    const { agent: parent } = openAgent()
    const { agent: child } = openAgent({ id: 'child', owner: parent.id })
    await expect(
      service.ask({ agent: child, questions: QUESTIONS }),
    ).rejects.toMatchObject({
      code: 'DELEGATED_CALLER',
      message: DELEGATED_CALLER_MESSAGE,
    })
    expect(questionEvents(child.session.events)).toHaveLength(0)
  })

  it('validates plan-review intents and requires an open turn', async () => {
    const service = new UserQuestionService()
    const { agent } = openAgent()
    await expect(
      service.ask({
        agent,
        questions: QUESTIONS,
        intent: { kind: 'plan-review', approve: 'nope' },
      }),
    ).rejects.toMatchObject({ code: 'BAD_INTENT' })
    await expect(
      service.ask({
        agent,
        questions: QUESTIONS,
        intent: { kind: 'plan-review', approve: 'fast' },
      }),
    ).rejects.toMatchObject({ code: 'BAD_INTENT' })
    await expect(service.ask({ agent, questions: [] })).rejects.toMatchObject({
      code: 'EMPTY_QUESTIONS',
    })
    agent.session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
    await expect(service.ask({ agent, questions: QUESTIONS })).rejects.toThrow(
      'outside an open turn',
    )
  })

  it('repair closes unanswered asks as unavailable', () => {
    const events = [
      {
        type: 'question/asked',
        seq: 1,
        time: 0,
        data: { id: 'q1', questions: QUESTIONS },
      },
      {
        type: 'question/asked',
        seq: 2,
        time: 0,
        data: { id: 'q2', questions: QUESTIONS },
      },
      {
        type: 'question/answered',
        seq: 3,
        time: 0,
        data: { id: 'q1', answers: {} },
      },
    ] as SessionEvent[]
    expect(questionRepair.repair(events)).toEqual([
      {
        type: 'question/answered',
        data: { id: 'q2', outcome: 'unavailable' },
        openedAt: expect.any(Number),
      },
    ])
  })
})

describe('ask_user_question tool', () => {
  it('exposes the dsh schema field names', () => {
    const tool = createAskUserQuestionTool(new UserQuestionService())
    const items = (tool.parameters as any).properties.questions.items
      .properties as Record<string, unknown>
    expect(Object.keys(items).sort()).toEqual([
      'header',
      'id',
      'multi_select',
      'options',
      'question',
      'selection_mode',
    ])
  })

  it('runs end to end: tool asks, answerer replies, tool returns the answers', async () => {
    const service = new UserQuestionService()
    let asked: UserQuestionRequest | undefined
    service.setAnswerer(async (request) => {
      asked = request
      return { mode: { selected: ['fast'], custom: 'but careful' } }
    })
    const tools = new ToolRegistry()
    tools.register(createAskUserQuestionTool(service))
    const { agent } = openAgent()
    const result = await tools.execute({
      callId: 'ask1',
      name: 'ask_user_question',
      arguments: {
        questions: [
          {
            id: 'mode',
            question: 'Which mode?',
            header: 'Mode',
            options: [{ id: 'keep-fast', label: 'fast' }],
            multi_select: true,
          },
        ],
      },
      agent,
      signal: new AbortController().signal,
    })
    expect(asked?.callId).toBe('ask1')
    expect(asked?.questions).toEqual([
      {
        id: 'mode',
        question: 'Which mode?',
        header: 'Mode',
        options: [{ id: 'keep-fast', label: 'fast' }],
        multiSelect: false,
        selectionMode: 'decision',
      },
    ])
    expect(result.isError).toBe(false)
    expect(textOf(result.content)).toBe(
      JSON.stringify({
        answers: [
          {
            id: 'mode',
            selected: ['fast'],
            selected_option_ids: ['keep-fast'],
            custom: 'but careful',
          },
        ],
      }),
    )
    expect(result.meta).toEqual({
      answers: {
        mode: {
          selected: ['fast'],
          selectedOptionIds: ['keep-fast'],
          custom: 'but careful',
        },
      },
    })
  })

  it('reports unavailable as a tool error', async () => {
    const tools = new ToolRegistry()
    tools.register(createAskUserQuestionTool(new UserQuestionService()))
    const { agent } = openAgent()
    const result = await tools.execute({
      callId: 'a',
      name: 'ask_user_question',
      arguments: { questions: QUESTIONS },
      agent,
      signal: new AbortController().signal,
    })
    expect(result.isError).toBe(true)
    expect(textOf(result.content)).toBe(
      'Error: no user-questions answerer is available',
    )
  })
})
