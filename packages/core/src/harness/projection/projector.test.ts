// Session projector units that the golden scripts do not isolate.
import { describe, expect, it } from 'vitest'
import type { StreamChunk } from '../../types/messages'
import type { SessionEvent } from '../../session-log/types'
import { SessionProjector, type UiEvent } from './projector'

function log(): {
  events: SessionEvent[]
  add(type: string, data: unknown): void
  chunk(chunk: StreamChunk): void
} {
  const events: SessionEvent[] = []
  const add = (type: string, data: unknown): void => {
    events.push({
      type,
      seq: events.length,
      time: 1_700_000_000_000 + events.length,
      data,
    } as unknown as SessionEvent)
  }
  return {
    events,
    add,
    chunk: (chunk) => add('assistant/chunk', { turn: 1, step: 1, chunk }),
  }
}

const retry = (retryId: string) => ({
  retryId,
  turn: 1,
  step: 1,
  provider: 'test-route',
  mode: 'normal',
  policyKey: 'normal',
  retry: 1,
  maxRetries: 2,
  delayMs: 1,
  failure: { message: 'socket closed', code: 'TRANSPORT' },
})

function project(events: SessionEvent[]): UiEvent[] {
  return SessionProjector.projectAll(events, { sessionId: 's' })
}

describe('SessionProjector', () => {
  it('recovers the complete settled answer when replayed deltas are sparse', () => {
    const l = log()
    l.add('turn/start', { turn: 1 })
    l.add('step/start', { turn: 1, step: 1 })
    l.chunk({ type: 'text-delta', index: 0, text: '复' })
    l.add('assistant/message', {
      turn: 1,
      step: 1,
      message: { content: [{ type: 'text', text: '复核结论' }] },
    })
    l.add('turn/end', { turn: 1, reason: { kind: 'completed' } })
    expect(project(l.events).at(-1)).toMatchObject({
      event: 'assistant_done',
      step: 1,
      content: '复核结论',
    })
  })

  it('emits no assistant_reset when the failed attempt streamed no text', () => {
    const l = log()
    l.add('turn/start', { turn: 1 })
    l.add('step/start', { turn: 1, step: 1 })
    l.add('llm/retry', retry('r1'))
    l.chunk({ type: 'text-delta', index: 0, text: 'ok' })
    l.add('turn/end', { turn: 1, reason: { kind: 'completed' } })
    expect(project(l.events).map((event) => event.event)).not.toContain(
      'assistant_reset',
    )
  })
})
