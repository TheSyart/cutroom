import { describe, expect, it } from 'vitest'
import { deepEqual } from './assembler'
import {
  describeNodes,
  loadKernelLog,
  nodeOf,
  replay,
  stream,
  structural,
} from './testing/fixtures'

describe('chat assembly over the recorded kernel log', () => {
  const log = loadKernelLog()

  it('projects the root session into the expected chat rows', () => {
    const { snapshot } = replay(log.root.events)
    expect(describeNodes(snapshot)).toEqual([
      'user: pick a color (shown)',
      'context: runtime-context',
      'context: memory',
      'assistant[settled]: reasoning=I should look first. | text=Checking. | call=bash | call=bash',
      'tool[settled]: bash',
      'tool[settled]: bash',
      'tool[settled]: ask_user_question question=answered',
      'tool[settled]: subagent',
      'assistant[settled]: text=Blue it is.',
      'turnTail: turn 1 steps=4',
    ])
    expect(snapshot.running).toBe(false)
    expect(snapshot.turnStatus).toBeNull()
    expect(snapshot.todos).toEqual([])
  })

  it('merges host/user-meta into the user row', () => {
    const { snapshot } = replay(log.root.events)
    const user = nodeOf(snapshot, 'user')
    expect(user.data).toMatchObject({
      text: 'pick a color (shown)',
      clientMessageId: 'client-1',
      steering: false,
      content: [{ type: 'text', text: 'pick a color' }],
    })
    expect(user.turn).toBe(1)
  })

  it('attaches results, subagent and question to their tool rows', () => {
    const { snapshot } = replay(log.root.events)
    const bashA = nodeOf(snapshot, 'tool', 0)
    expect(bashA.data).toMatchObject({
      callId: 'call_bash_a',
      status: 'settled',
      turn: 1,
      step: 1,
      result: {
        isError: false,
        content: [{ type: 'text', text: 'alpha\n' }],
      },
    })
    expect(nodeOf(snapshot, 'tool', 1).data.callId).toBe('call_bash_b')
    const ask = nodeOf(snapshot, 'tool', 2)
    expect(ask.data.question).toMatchObject({
      outcome: 'answered',
      answers: { color: { selected: ['blue'] } },
    })
  })

  it('records turn metrics and context usage', () => {
    const { snapshot } = replay(log.root.events)
    const tail = nodeOf(snapshot, 'turnTail')
    expect(tail.data).toMatchObject({
      turn: 1,
      steps: 4,
      closingText: 'Blue it is.',
      usage: { inputTokens: 340, outputTokens: 62, cacheReadTokens: 30 },
    })
    expect(tail.data.ttftMs).toBeGreaterThan(0)
    expect(tail.data.tokensPerSecond).toBeGreaterThan(0)
    expect(snapshot.contextUsage).toMatchObject({
      usedTokens: 212,
      contextWindow: 100_000,
      provider: 'test-route',
      model: 'test-model',
    })
  })

  it('streams to the same snapshot as a full replay', () => {
    const replayed = replay(log.root.events).snapshot
    const streamed = stream(log.root.events).snapshot
    expect(deepEqual(structural(streamed), structural(replayed))).toBe(true)
  })

  it('projects the delegated child session', () => {
    const child = log.children[0]
    expect(child).toBeDefined()
    const { snapshot } = replay(child?.events ?? [])
    expect(describeNodes(snapshot)).toEqual([
      'context: subagent',
      'context: runtime-context',
      'assistant[settled]: text=child found x',
      'turnTail: turn 1 steps=1',
    ])
  })
})
