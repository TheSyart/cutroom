import { describe, expect, it } from 'vitest'
import { LogBuilder, replay } from '../../conversation/testing/fixtures'
import { editTaskSummaries } from './editTaskSummary'

function start(log: LogBuilder, turn: number, hidden = false) {
  log.add('turn/start', { turn })
  if (hidden)
    log.add('host/user-meta', {
      messageId: 'u' + turn,
      source: 'video-precision-edit',
      uiHidden: true,
    })
  log.user('u' + turn, '调整时间线')
  log.add('step/start', { turn, step: 1 })
}
function end(log: LogBuilder, turn: number, kind = 'completed') {
  log.message(turn, 1, [{ type: 'text', text: '编辑回执' }])
  log.add('turn/end', { turn, reason: { kind } })
}
function tool(log: LogBuilder, turn: number, name: string, state: string) {
  const id = name + turn
  log.call(turn, 1, id, name)
  log.result(turn, 1, id, JSON.stringify({ state, runId: 'run-1' }))
}
const summaries = (log: LogBuilder, busy = false) =>
  editTaskSummaries(replay(log.events).snapshot, busy)
describe('editor task completion', () => {
  it('hides planner timing throughout handoff and review, then summarizes both turns once', () => {
    const log = new LogBuilder()
    start(log, 1)
    tool(log, 1, 'video_start_precision_edit', 'analyzing')
    end(log, 1)
    expect(summaries(log).size).toBe(0)
    start(log, 2, true)
    tool(log, 2, 'video_analyze_workspace', 'reviewing')
    expect(summaries(log).size).toBe(0)
    tool(log, 2, 'video_finish_draft', 'delivered')
    end(log, 2)
    expect([...summaries(log).keys()]).toEqual([2])
    expect(summaries(log).get(2)).toBe(
      log.events.at(-1)!.time - log.events[0]!.time,
    )
  })
  it('keeps failed or cancelled work distinct and restores ordinary completion for the next request', () => {
    const log = new LogBuilder()
    start(log, 1)
    tool(log, 1, 'video_start_precision_edit', 'analyzing')
    end(log, 1)
    start(log, 2, true)
    end(log, 2, 'aborted')
    start(log, 3)
    end(log, 3)
    expect(summaries(log, true).size).toBe(0)
    expect([...summaries(log).keys()]).toEqual([3])
  })
  it('keeps an intervening independent request and accepts delivery of the same conflicting run', () => {
    const log = new LogBuilder()
    start(log, 1)
    tool(log, 1, 'video_start_precision_edit', 'analyzing')
    end(log, 1)
    start(log, 2, true)
    tool(log, 2, 'video_analyze_workspace', 'paused')
    end(log, 2)
    start(log, 3)
    end(log, 3)
    start(log, 4, true)
    tool(log, 4, 'video_finish_draft', 'conflict')
    end(log, 4)
    expect([...summaries(log).keys()]).toEqual([3])
    const snapshot = replay(log.events).snapshot
    const deliveredAt = log.events.at(-1)!.time + 200
    const result = editTaskSummaries(snapshot, false, {
      state: 'delivered',
      runId: 'run-1',
      deliveredAt,
    })
    expect([...result.keys()].sort()).toEqual([3, 4])
    expect(result.get(4)).toBe(deliveredAt - log.events[0]!.time)
  })
})
