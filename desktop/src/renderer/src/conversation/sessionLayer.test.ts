// Session-layer (A1/A3/A4) durable bridge events folded into the chat
// snapshot: native continuity, incremental handoff and attachment delivery.
import { describe, expect, it } from 'vitest'
import { deepEqual } from './assembler'
import { formatContinuityDisplay } from './continuityLabels'
import {
  LogBuilder,
  loadKernelLog,
  nodeOf,
  replay,
  stream,
  structural,
} from './testing/fixtures'

function dispatch(
  log: LogBuilder,
  turnId: string,
  extra: Record<string, unknown>,
): void {
  log.add('bridge/dispatch', {
    version: 1,
    turnId,
    bindingId: 'bind-1',
    driver: 'codex_cli',
    nativeSessionId: 'thread-1',
    dispatchedAt: '2026-12-10T00:00:00Z',
    ...extra,
  })
}

describe('session-layer bridge facts', () => {
  it('leaves legacy logs without bridge events unchanged', () => {
    const { snapshot } = replay(loadKernelLog().root.events)
    expect(snapshot.bridgeContinuity).toBeNull()
    expect(snapshot.bridgeContinuityByDriver).toEqual({})
    expect(nodeOf(snapshot, 'user').data.attachmentDeliveries).toBeUndefined()
  })

  it('summarizes native resume with zero-history resend and never downgrades acceptance', () => {
    const log = new LogBuilder()
    log.user('m1', '首条字幕只改样式')
    dispatch(log, 't1', {
      outcome: 'new_session',
      providerAcceptance: 'accepted',
    })
    log.add('bridge/handoff-delivery', {
      version: 1,
      id: 'h2',
      turnId: 't2',
      projectId: 'p1',
      targetBindingId: 'bind-1',
      driver: 'codex_cli',
      nativeSessionId: 'thread-1',
      fromSeqExclusive: 3,
      toSeqInclusive: 3,
      projectRevision: 18,
      state: 'accepted',
      itemRefs: [],
      omittedRefs: [],
      recordedAt: '2026-12-10T00:00:01Z',
    })
    dispatch(log, 't2', {
      outcome: 'native_resumed',
      providerAcceptance: 'accepted',
    })
    dispatch(log, 't2', {
      outcome: 'native_resumed',
      providerAcceptance: 'uncertain',
      providerTurnStatus: 'interrupted',
    })
    const { snapshot } = replay(log.events)
    const summary = snapshot.bridgeContinuity!
    expect(summary).toMatchObject({
      driver: 'codex_cli',
      turnId: 't2',
      outcome: 'native_resumed',
      providerAcceptance: 'accepted',
      providerTurnStatus: 'interrupted',
      handoff: { state: 'accepted', itemCount: 0 },
    })
    expect(snapshot.bridgeContinuityByDriver?.codex_cli?.turnId).toBe('t2')
    expect(formatContinuityDisplay(summary).summaryLine).toBe(
      '原生续接 · 零历史重发 · 本轮已中止',
    )
    expect(
      deepEqual(structural(stream(log.events).snapshot), structural(snapshot)),
    ).toBe(true)
  })

  it('labels incremental handoff and uncertain delivery', () => {
    const log = new LogBuilder()
    log.add('bridge/handoff-delivery', {
      version: 1,
      id: 'h1',
      turnId: 't1',
      projectId: 'p1',
      targetBindingId: 'bind-c',
      driver: 'claude_code',
      nativeSessionId: null,
      fromSeqExclusive: 167,
      toSeqInclusive: 734,
      projectRevision: 19,
      state: 'pending',
      itemRefs: [170, 180, 190],
      omittedRefs: [],
      recordedAt: '2026-12-10T00:00:01Z',
    })
    log.add('bridge/dispatch', {
      version: 1,
      turnId: 't1',
      bindingId: 'bind-c',
      driver: 'claude_code',
      outcome: 'handoff_fallback',
      reason: 'native_missing',
      providerAcceptance: 'uncertain',
      dispatchedAt: '2026-12-10T00:00:02Z',
    })
    const display = formatContinuityDisplay(
      replay(log.events).snapshot.bridgeContinuity!,
    )
    expect(display.driverLabel).toBe('Claude Code')
    expect(display.summaryLine).toBe(
      '增量交接新建 · 交接待确认 3 条 · 投递待确认',
    )
  })

  it('attaches CLI attachment delivery receipts to their user message', () => {
    const log = new LogBuilder()
    log.user('m1', '看图里的短码')
    log.add('bridge/attachment-delivery', {
      version: 1,
      turnId: 't1',
      messageId: 'm1',
      projectId: 'p1',
      driver: 'codex_cli',
      items: [
        {
          attachmentId: 'att-1',
          kind: 'image',
          mime: 'image/png',
          name: 'code.png',
          status: 'sent',
          deliveryMethod: 'local_image_path',
        },
        {
          attachmentId: 'att-2',
          kind: 'image',
          mime: 'image/png',
          status: 'missing',
          reason: 'attachment_missing',
        },
      ],
      recordedAt: '2026-12-10T00:00:01Z',
    })
    const { snapshot } = replay(log.events)
    expect(
      nodeOf(snapshot, 'user').data.attachmentDeliveries?.map((i) => i.status),
    ).toEqual(['sent', 'missing'])
    expect(
      deepEqual(structural(stream(log.events).snapshot), structural(snapshot)),
    ).toBe(true)
  })
})
