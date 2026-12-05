import { describe, expect, it } from 'vitest'
import { Session } from '../../../session-log/session'
import { SESSION_FORMAT_VERSION } from '../../../session-log/types'
import type { ToolRunContext } from '../definition'
import { createTodoWriteTool } from './todo'

function runCtx(callId: string, session: Session): ToolRunContext {
  return {
    callId,
    name: 'todo_write',
    arguments: {},
    agent: { session } as any,
    signal: new AbortController().signal,
    deferContext: () => {},
    concludeTurn: () => {},
  }
}

describe('todo_write builtin tool', () => {
  it('persists approach, stage tags, and todos to session log and inherits omitted approach on step updates', async () => {
    const session = new Session({
      version: SESSION_FORMAT_VERSION,
      id: 'todo-test-session',
      createdAt: 1,
    })
    const tool = createTodoWriteTool()

    const first = await tool.execute(
      {
        title: '口播精剪',
        approach: '先清理重复与长停顿，再对齐字幕并补高光动效。',
        todos: [
          {
            content: '词级诊断与口播清理',
            status: 'in_progress',
            stage: 'cut',
          },
          { content: '时间线字幕对齐', status: 'pending', stage: 'captions' },
        ],
      },
      runCtx('c1', session),
    )

    expect(JSON.stringify(first)).toContain(
      '1 pending, 1 in progress, 0 completed',
    )

    const second = await tool.execute(
      {
        todos: [
          { content: '词级诊断与口播清理', status: 'completed', stage: 'cut' },
          {
            content: '时间线字幕对齐',
            status: 'in_progress',
            stage: 'captions',
          },
        ],
      },
      runCtx('c2', session),
    )

    expect(JSON.stringify(second)).toContain(
      '0 pending, 1 in progress, 1 completed',
    )
    const writeEvents = session.events.filter((e) => e.type === 'todo/write')
    expect(writeEvents).toHaveLength(2)
    expect(writeEvents[1]!.data).toEqual({
      title: '口播精剪',
      approach: '先清理重复与长停顿，再对齐字幕并补高光动效。',
      todos: [
        { content: '词级诊断与口播清理', status: 'completed', stage: 'cut' },
        { content: '时间线字幕对齐', status: 'in_progress', stage: 'captions' },
      ],
    })
    session.append('turn/start', { turn: 2 })
    await tool.execute(
      { todos: [{ content: '检查新场景', status: 'pending' }] },
      runCtx('c3', session),
    )
    expect(session.lastOf('todo/write')?.data).toEqual({
      todos: [{ content: '检查新场景', status: 'pending' }],
    })
  })
})
