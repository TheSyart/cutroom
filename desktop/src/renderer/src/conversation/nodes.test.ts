import { describe, expect, it } from 'vitest'
import { deepEqual } from './assembler'
import { chatSnapshotOf, createConversationAssembler } from './chatSnapshot'
import { TOOL_DRAFT_LIMIT } from './events'
import {
  describeNodes,
  LogBuilder,
  nodeOf,
  replay,
  stream,
  structural,
} from './testing/fixtures'

function expectConverges(log: LogBuilder): void {
  const replayed = replay(log.events).snapshot
  const streamed = stream(log.events).snapshot
  expect(deepEqual(structural(streamed), structural(replayed))).toBe(true)
}

describe('assistant streaming', () => {
  it('folds chunks into blocks and publishes deltas per frame', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    const assembler = createConversationAssembler()
    assembler.replaceWindow(log.events, false)
    assembler.flush()
    expect(chatSnapshotOf(assembler).running).toBe(true)
    expect(chatSnapshotOf(assembler).turnStatus?.turn).toBe(1)

    const steps: Array<[unknown, string]> = [
      [
        { type: 'block-start', index: 0, blockType: 'reasoning' },
        'animation-frame',
      ],
      [{ type: 'reasoning-delta', index: 0, text: 'think' }, 'animation-frame'],
      [{ type: 'block-start', index: 1, blockType: 'text' }, 'animation-frame'],
      [{ type: 'text-delta', index: 1, text: 'Hel' }, 'animation-frame'],
      [{ type: 'text-delta', index: 1, text: 'lo' }, 'animation-frame'],
      [
        { type: 'block-start', index: 2, blockType: 'tool-call' },
        'animation-frame',
      ],
      [
        {
          type: 'tool-call-delta',
          index: 2,
          id: 'c1',
          name: 'bash',
          argumentsDelta: '{"co',
        },
        'animation-frame',
      ],
      [{ type: 'usage', usage: { inputTokens: 5, outputTokens: 7 } }, 'none'],
    ]
    for (const [chunk, publication] of steps) {
      expect(assembler.append(log.chunk(1, 1, chunk))).toBe(publication)
    }
    assembler.flush()
    const running = nodeOf(chatSnapshotOf(assembler), 'assistant')
    expect(running.data.status).toBe('running')
    expect(running.data.blocks).toEqual([
      { kind: 'reasoning', text: 'think' },
      { kind: 'text', text: 'Hello' },
      // DSH-23: the arguments streamed so far ride along while preparing.
      { kind: 'tool-call', callId: 'c1', name: 'bash', draft: '{"co' },
    ])
    expect(running.data.usage).toEqual({ inputTokens: 5, outputTokens: 7 })

    expect(
      assembler.append(
        log.message(1, 1, [
          { type: 'reasoning', text: 'think' },
          { type: 'text', text: 'Hello' },
        ]),
      ),
    ).toBe('immediate')
    assembler.flush()
    const settled = nodeOf(chatSnapshotOf(assembler), 'assistant')
    expect(settled.data.status).toBe('settled')
    expect(settled.data.timing?.firstTokenTime).not.toBeNull()
    expect(settled.anchorSeq).toBe(log.events.at(-1)?.seq)
  })

  it('keeps a running tool call name when a later delta from an older log carries an empty one', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.chunk(1, 1, { type: 'block-start', index: 0, blockType: 'text' })
    log.chunk(1, 1, { type: 'text-delta', index: 0, text: 'Listing.' })
    log.chunk(1, 1, { type: 'block-start', index: 1, blockType: 'tool-call' })
    log.chunk(1, 1, {
      type: 'tool-call-delta',
      index: 1,
      id: 'c1',
      name: 'bash',
      argumentsDelta: '{"co',
    })
    log.chunk(1, 1, {
      type: 'tool-call-delta',
      index: 1,
      id: '',
      name: '',
      argumentsDelta: 'mmand":"ls"}',
    })
    const running = nodeOf(replay(log.events).snapshot, 'assistant')
    expect(running.data.blocks).toEqual([
      { kind: 'text', text: 'Listing.' },
      {
        kind: 'tool-call',
        callId: 'c1',
        name: 'bash',
        draft: '{"command":"ls"}',
      },
    ])
  })

  it('keeps a capped draft of the streamed arguments until the message lands (DSH-23)', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.chunk(1, 1, { type: 'block-start', index: 0, blockType: 'tool-call' })
    log.chunk(1, 1, {
      type: 'tool-call-delta',
      index: 0,
      id: 'c1',
      name: 'write',
      argumentsDelta: '{"file_path":"a.ts","content":"',
    })
    log.chunk(1, 1, {
      type: 'tool-call-delta',
      index: 0,
      id: 'c1',
      name: 'write',
      argumentsDelta: 'x'.repeat(TOOL_DRAFT_LIMIT * 2),
    })
    const draft = (): string | undefined => {
      // A step holding only a call is a hidden node: read it by kind.
      const node = [...replay(log.events).snapshot.nodes.values()].find(
        (item) => item.kind === 'assistant',
      )
      const block = node?.kind === 'assistant' ? node.data.blocks[0] : undefined
      return block?.kind === 'tool-call' ? block.draft : undefined
    }
    expect(draft()?.startsWith('{"file_path":"a.ts","content":"x')).toBe(true)
    expect(draft()).toHaveLength(TOOL_DRAFT_LIMIT)
    // block-end carries the assembled call: the draft is its capped arguments.
    log.chunk(1, 1, {
      type: 'block-end',
      index: 0,
      block: {
        type: 'tool-call',
        id: 'c1',
        name: 'write',
        arguments: '{"file_path":"a.ts","content":"short"}',
      },
    })
    expect(draft()).toBe('{"file_path":"a.ts","content":"short"}')
    log.message(1, 1, [
      {
        type: 'tool-call',
        id: 'c1',
        name: 'write',
        arguments: '{"file_path":"a.ts","content":"short"}',
      },
    ])
    expect(draft()).toBeUndefined()
    expectConverges(log)
  })
})

describe('interruption', () => {
  it('keeps a stopped hypothesis separate from the next step in live and replayed history', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.chunk(1, 1, { type: 'text-delta', index: 0, text: '初步推测' })
    log.add('step/end', { turn: 1, step: 1 })
    log.add('step/start', { turn: 1, step: 2 })
    log.message(1, 2, [{ type: 'text', text: '复核结论' }])
    log.add('step/end', { turn: 1, step: 2 })
    log.add('turn/end', { turn: 1, reason: { kind: 'completed' } })
    expect(
      describeNodes(replay(log.events).snapshot).filter((row) =>
        row.startsWith('assistant['),
      ),
    ).toEqual([
      'assistant[interrupted]: text=初步推测',
      'assistant[settled]: text=复核结论',
    ])
    expectConverges(log)
  })
  it('freezes the partial assistant and running tools when the turn aborts', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.user('u1', 'go')
    log.add('step/start', { turn: 1, step: 1 })
    log.message(1, 1, [
      { type: 'tool-call', id: 'c1', name: 'bash', arguments: '{}' },
    ])
    log.call(1, 1, 'c1', 'bash', { command: 'sleep 100' })
    log.add('step/end', { turn: 1, step: 1 })
    log.add('step/start', { turn: 1, step: 2 })
    log.chunk(1, 2, { type: 'block-start', index: 0, blockType: 'text' })
    log.chunk(1, 2, { type: 'text-delta', index: 0, text: 'partial' })
    const before = replay(log.events).snapshot
    expect(before.running).toBe(true)
    expect(describeNodes(before)).toEqual([
      'user: go',
      'tool[interrupted]: bash',
      'assistant[running]: text=partial',
    ])
    const end = log.add('turn/end', {
      turn: 1,
      reason: { kind: 'aborted', reason: { kind: 'user' } },
    })
    const after = replay(log.events).snapshot
    expect(after.running).toBe(false)
    expect(describeNodes(after)).toEqual([
      'user: go',
      'tool[interrupted]: bash',
      'assistant[interrupted]: text=partial',
    ])
    expect(nodeOf(after, 'assistant').anchorSeq).toBeCloseTo(end.seq - 0.9)
    expectConverges(log)
  })

  it('marks a crash-repaired turn interrupted and a live tool running', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.call(1, 1, 'c1', 'read', {})
    expect(nodeOf(replay(log.events).snapshot, 'tool').data.status).toBe(
      'running',
    )
    log.add('turn/end', { turn: 1, reason: { kind: 'interrupted' } })
    expect(nodeOf(replay(log.events).snapshot, 'tool').data.status).toBe(
      'interrupted',
    )
  })
})

describe('tools', () => {
  it('keeps parallel calls in call order with their own results', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.call(1, 1, 'a', 'read', { path: 'a' })
    log.call(1, 1, 'b', 'read', { path: 'b' })
    log.result(1, 1, 'b', 'B!')
    log.result(1, 1, 'a', 'A!', { isError: true })
    const { snapshot } = replay(log.events)
    expect(describeNodes(snapshot)).toEqual([
      'tool[settled]: read',
      'tool[settled]: read',
    ])
    expect(nodeOf(snapshot, 'tool', 0).data).toMatchObject({
      callId: 'a',
      argsRaw: '{"path":"a"}',
      result: { isError: true, content: [{ type: 'text', text: 'A!' }] },
    })
    expect(nodeOf(snapshot, 'tool', 1).data.result?.content).toEqual([
      { type: 'text', text: 'B!' },
    ])
    expectConverges(log)
  })

  it('attaches approval escalations to the call', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.call(1, 1, 'w', 'bash', { command: 'touch x' })
    log.add('approval/asked', {
      id: 'ap1',
      toolName: 'bash',
      callId: 'w',
      reason: 'escalate sandbox',
    })
    expect(describeNodes(replay(log.events).snapshot)).toEqual([
      'tool[running]: bash approvals=pending',
    ])
    log.add('approval/decided', { id: 'ap1', outcome: 'allowed-once' })
    log.result(1, 1, 'w', '')
    const tool = nodeOf(replay(log.events).snapshot, 'tool')
    expect(tool.data.approvals).toEqual([
      {
        id: 'ap1',
        toolName: 'bash',
        reason: 'escalate sandbox',
        outcome: 'allowed-once',
      },
    ])
  })
})

describe('messages and notices', () => {
  it('classifies steering, hides uiHidden messages, and shows context', () => {
    const log = new LogBuilder()
    log.add('host/user-meta', { messageId: 'u1', displayContent: 'shown text' })
    log.add('turn/start', { turn: 1 })
    log.user('u1', 'model text')
    log.add('instructions/baseline', { digest: 'x', files: ['AGENTS.md'] })
    log.add('memory/baseline', { digest: 'y' })
    log.add(
      'user/message',
      {
        id: 'ctx1',
        role: 'user',
        content: [{ type: 'text', text: 'snapshot' }],
        source: {
          kind: 'context',
          producer: 'runtime-context',
          form: 'snapshot',
        },
      },
      { surfaceOp: 'append' },
    )
    log.add('step/start', { turn: 1, step: 1 })
    log.add('agent/inbox/spliced', {
      target: 'next-step',
      start: 0,
      inserted: [
        { id: 'u2', role: 'user', content: [], source: { kind: 'user' } },
      ],
    })
    log.add('agent/inbox/spliced', {
      target: 'next-step',
      start: 0,
      removedCount: 1,
      inserted: [],
    })
    log.user('u2', 'also this')
    log.add('host/user-meta', { messageId: 'u3', uiHidden: true })
    log.user('u3', 'secret nudge')
    const { snapshot } = replay(log.events)
    expect(describeNodes(snapshot)).toEqual([
      'user: shown text',
      'context: runtime-context',
      'user: also this',
    ])
    const hidden = [...snapshot.nodes.values()].find(
      (node) => node.kind === 'user' && node.data.messageId === 'u3',
    )
    expect(hidden?.visibility).toBe('hidden')
    expectConverges(log)
  })

  it('keeps the chips of a message sent from the rich composer', () => {
    const log = new LogBuilder()
    const references = [
      {
        kind: 'skill' as const,
        id: 'image-gen',
        label: 'Image Gen',
        start: 3,
        end: 13,
      },
    ]
    log.add('host/user-meta', {
      messageId: 'u1',
      displayContent: '请用 /image-gen 画猫',
      references,
    })
    log.add('turn/start', { turn: 1 })
    log.user('u1', '请用 /image-gen 画猫')
    const { snapshot } = replay(log.events)
    const user = [...snapshot.nodes.values()].find(
      (node) => node.kind === 'user',
    )
    expect(user?.kind === 'user' && user.data.references).toEqual(references)
    expectConverges(log)
  })

  it('shows only the latest task board after replay and incremental updates', () => {
    const log = new LogBuilder()
    const board = {
      title: '银河系',
      todos: [{ content: '制作旋臂', status: 'completed' as const }],
    }
    function check(expected: typeof board | null) {
      expect(stream(log.events).snapshot.todoBoard).toEqual(expected)
      expect(replay(log.events).snapshot.todoBoard).toEqual(expected)
    }
    log.add('turn/start', { turn: 1 })
    log.user('g1', '制作银河系')
    log.add('todo/write', board)
    log.add('turn/end', { turn: 1, reason: { kind: 'completed' } })
    check(board)
    log.add('turn/start', { turn: 2 })
    check(null)
    log.user('g2', '检查太阳标注')
    const next = {
      title: '标注',
      todos: [{ content: '检查标注', status: 'completed' as const }],
    }
    log.add('todo/write', next)
    check(next)
    log.add('todo/write', { todos: [] })
    check(null)
  })

  it('renders turn-level errors, goal rows and todo facts', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.add('todo/write', {
      todos: [{ content: 'a', status: 'in_progress' }],
    })
    log.add('goal/change', {
      kind: 'goal/change',
      version: 1,
      operation: 'create',
      goal: {
        id: 'g1',
        revision: 1,
        objective: 'ship it',
        phase: 'active',
        maxGoalRounds: 5,
      },
      roundsStarted: 0,
      createdAt: 1,
      updatedAt: 1,
    })
    log.add('step/end', { turn: 1, step: 1 })
    log.add('turn/end', {
      turn: 1,
      reason: {
        kind: 'error',
        error: { message: 'provider down', code: 'SERVER' },
      },
    })
    log.add('todo/write', { todos: [{ content: 'a', status: 'completed' }] })
    log.add('goal/change', {
      kind: 'goal/change',
      version: 1,
      operation: 'clear',
      cleared: { id: 'g1', revision: 2 },
      clearedAt: 2,
    })
    const { snapshot } = replay(log.events)
    expect(describeNodes(snapshot)).toEqual([
      'goal: create active',
      'turnError: provider down',
      'goal: clear',
    ])
    expect(snapshot.todos).toEqual([{ content: 'a', status: 'completed' }])
    expectConverges(log)
  })
})

describe('turn footer', () => {
  it('summarizes a turn the user ended by dismissing the plan review', () => {
    const log = new LogBuilder()
    log.user('u1', 'plan it')
    log.add('turn/start', { turn: 1 })
    log.add('step/start', { turn: 1, step: 1 })
    log.message(1, 1, [{ type: 'text', text: 'Here is the plan.' }])
    log.add('step/end', { turn: 1, step: 1 })
    log.add('turn/end', { turn: 1, reason: { kind: 'plan-dismissed' } })
    const { snapshot } = replay(log.events)
    expect(describeNodes(snapshot).at(-1)).toBe('turnTail: turn 1 steps=1')
    expectConverges(log)
  })
})
