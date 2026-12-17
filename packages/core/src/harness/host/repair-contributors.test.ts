// SEC-03 (PLAN-V020, CORE-3 / CORE-43): after a crash, opening a session
// closes every marker pair the dead process left open — compaction, workflow
// runs and members, background jobs, delegated children — in the order they
// were opened, once, and marked as repaired.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Session } from '../../session-log/session'
import { SessionLogStore } from '../../session-log/store'
import type { SessionEvent } from '../../session-log/types'

import { REPAIR_CONTRIBUTORS } from './repair-contributors'

function store(root = mkdtempSync(join(tmpdir(), 'repair-matrix-'))) {
  return new SessionLogStore({
    root,
    writeBatchMaxDelayMs: 1,
    repairContributors: [...REPAIR_CONTRIBUTORS],
  })
}

function append(session: Session, type: string, data: unknown): void {
  ;(session.append as (type: string, data: unknown) => void).call(
    session,
    type,
    data,
  )
}

/** Write a log, "crash" (close without closers), reopen with repair. */
function crashAndReopen(write: (session: Session) => void): {
  session: Session
  s: SessionLogStore
  before: number
} {
  const s = store()
  const session = s.create({ id: 'x' })
  write(session)
  const before = session.events.length
  s.close('x')
  const fresh = store(s.root)
  return { session: fresh.open('x'), s: fresh, before }
}

const tail = (session: Session, before: number): SessionEvent[] =>
  session.events.slice(before)

describe('crash repair contributors', () => {
  it('keeps interrupted historical jobs and child records read-only', () => {
    const { session, before } = crashAndReopen((s) => {
      append(s, 'tool-workflow/run-start', { runId: 'r1', name: 'review' })
      append(s, 'job/started', { jobId: 'j', kind: 'bash', command: 'x' })
      append(s, 'subagent/started', {
        subagentId: 'old',
        description: 'archived',
        mode: 'spawn',
        background: true,
      })
    })
    expect(tail(session, before)).toEqual([])
  })

  it('leaves closed markers alone', () => {
    const { session, before } = crashAndReopen((s) => {
      append(s, 'approval/asked', { id: 'a1', request: {} })
      append(s, 'approval/decided', { id: 'a1', outcome: 'allowed-once' })
      append(s, 'question/asked', { id: 'q1', questions: [] })
      append(s, 'question/answered', { id: 'q1', answers: {} })
      append(s, 'job/started', { jobId: 'j', kind: 'bash', command: 'true' })
      append(s, 'job/finished', {
        jobId: 'j',
        kind: 'bash',
        command: 'true',
        status: 'completed',
      })
      append(s, 'tool-workflow/run-start', { runId: 'r', name: 'n' })
      append(s, 'tool-workflow/run-end', {
        runId: 'r',
        stopReason: 'completed',
      })
    })
    expect(tail(session, before)).toEqual([])
  })

  it('closes several open markers in the order they were opened', () => {
    const { session, before } = crashAndReopen((s) => {
      append(s, 'job/started', { jobId: 'j', kind: 'bash', command: 'x' })
      append(s, 'approval/asked', { id: 'a1', request: {} })
      append(s, 'question/asked', { id: 'q1', questions: [] })
    })
    expect(tail(session, before).map((e) => e.type)).toEqual([
      'approval/decided',
      'question/answered',
    ])
  })

  it('repairs once: a second crash after the repair adds nothing', () => {
    const { session, s, before } = crashAndReopen((x) => {
      append(x, 'approval/asked', { id: 'a1', request: {} })
      append(x, 'question/asked', { id: 'q1', questions: [] })
      append(x, 'tool-workflow/run-start', { runId: 'r', name: 'n' })
      append(x, 'job/started', { jobId: 'j', kind: 'bash', command: 'x' })
    })
    const repaired = session.events.length
    expect(repaired).toBeGreaterThan(before)
    s.close('x')
    expect(store(s.root).open('x').events).toHaveLength(repaired)
  })
})
