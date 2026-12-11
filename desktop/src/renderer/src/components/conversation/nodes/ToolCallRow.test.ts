// @vitest-environment jsdom
/**
 * BUG-02: a plan is shown in full once. While it waits for the user the
 * conversation row stays one line (the review card below holds the plan);
 * once decided the row opens; a row the reader opened stays open.
 */
import { afterEach, describe, expect, it } from 'vitest'
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  type Component,
  type Ref,
} from 'vue'
import type { ToolChatData } from '../../../conversation/types'
import { createExpansionStore, provideChatContext } from '../chatContext'
import ToolCallRow from './ToolCallRow.vue'

let container: HTMLDivElement | null = null
afterEach(() => {
  container?.remove()
  container = null
})

const PLAN = '# 给 README 加一节安装说明\n\n1. 在「快速开始」前加「安装」一节'

function plan(result?: { text: string; meta?: unknown }): ToolChatData {
  return {
    callId: 'call-plan',
    name: 'exit_plan_mode',
    argsRaw: JSON.stringify({ plan: PLAN }),
    turn: 1,
    step: 1,
    time: 0,
    status: result === undefined ? 'running' : 'settled',
    approvals: [],
    ...(result === undefined
      ? {}
      : {
          result: {
            seq: 1,
            time: 1,
            content: [{ type: 'text', text: result.text }],
            isError: false,
            ...(result.meta === undefined
              ? {}
              : { meta: result.meta as never }),
          },
        }),
  } as ToolChatData
}

function mount(data: Ref<ToolChatData>): HTMLDivElement {
  container = document.createElement('div')
  document.body.appendChild(container)
  const Host = defineComponent({
    setup() {
      provideChatContext({
        actions: {
          inspect: () => undefined,
          openSubagent: () => undefined,
          editMessage: () => undefined,
        },
        expansion: createExpansionStore(),
        sessionId: () => 's1',
      })
      // A plain Component keeps tsc from expanding the SFC's prop types.
      return () => h(ToolCallRow as Component, { data: data.value })
    },
  })
  createApp(Host).mount(container)
  return container
}

const expanded = (root: HTMLElement) =>
  root.querySelector('[aria-expanded]')?.getAttribute('aria-expanded')

describe('ToolCallRow · exit_plan_mode (BUG-02)', () => {
  it('stays one line while the plan waits for the review card below', () => {
    const root = mount(shallowRef(plan()))
    expect(expanded(root)).toBe('false')
    expect(root.querySelector('.body')).toBeNull()
    expect(root.textContent).toContain('给 README 加一节安装说明')
    expect(root.textContent).toContain('等待你在下方确认')
  })

  it('stays a clean standalone single row once approved and opens on demand or zoom modal', async () => {
    const data = shallowRef(plan())
    const root = mount(data)
    expect(expanded(root)).toBe('false')
    data.value = plan({ text: 'ok', meta: { approved: true } })
    await nextTick()
    expect(expanded(root)).toBe('false')
    expect(root.textContent).toContain('已批准')
    expect(root.querySelector('[data-action="plan-row-zoom"]')).not.toBeNull()
    root.querySelector<HTMLElement>('[aria-expanded]')!.click()
    await nextTick()
    expect(expanded(root)).toBe('true')
    expect(root.querySelector('.body')).not.toBeNull()
  })

  it('keeps a decided plan from history collapsed as one row until clicked', () => {
    const root = mount(
      shallowRef(plan({ text: 'ok', meta: { approved: true } })),
    )
    expect(expanded(root)).toBe('false')
    expect(root.textContent).toContain('放大阅读')
  })

  it('keeps a row the reader opened while waiting', async () => {
    const root = mount(shallowRef(plan()))
    root.querySelector<HTMLElement>('[aria-expanded]')!.click()
    await nextTick()
    expect(expanded(root)).toBe('true')
  })
})

describe('ToolCallRow · durable operation receipts (A2)', () => {
  function receiptRow(meta: unknown, isError = true): ToolChatData {
    return {
      callId: 'op-1',
      name: 'video_edit_apply',
      argsRaw: '{}',
      turn: 1,
      step: 1,
      time: 0,
      status: 'settled',
      approvals: [],
      result: {
        seq: 2,
        time: 2,
        content: [{ type: 'text', text: '证据不足，需先回读工程核对。' }],
        isError,
        meta: meta as never,
      },
    } as ToolChatData
  }

  it('marks needs_reconcile as pending verification with a read-only check action', () => {
    const root = mount(
      shallowRef(
        receiptRow({
          code: 'needs_reconcile',
          operation: { callId: 'op-1', status: 'needs_reconcile' },
        }),
      ),
    )
    const row = root.querySelector('.tool-row')!
    expect(row.getAttribute('data-state')).toBe('stopped')
    expect(
      root.querySelector('[data-testid="tool-receipt-badge"]')?.textContent,
    ).toContain('待核对')
    expect(
      root.querySelector('[data-action="tool-reconcile-check"]'),
    ).not.toBeNull()
  })

  it('labels operation id conflicts and recovered receipts without a check action', () => {
    const conflict = mount(
      shallowRef(receiptRow({ code: 'id_conflict', operation: {} })),
    )
    expect(conflict.textContent).toContain('操作标识冲突')
    expect(
      conflict.querySelector('[data-action="tool-reconcile-check"]'),
    ).toBeNull()
    container?.remove()
    const recovered = mount(
      shallowRef(
        receiptRow(
          { operation: { callId: 'op-1', recoveredFromLastMutation: true } },
          false,
        ),
      ),
    )
    expect(recovered.textContent).toContain('已核对恢复')
  })

  it('names revoked media authorization while keeping commit facts', () => {
    const root = mount(
      shallowRef(
        receiptRow(
          {
            mediaDelivery: {
              status: 'unavailable',
              reason: 'media_unauthorized',
            },
          },
          false,
        ),
      ),
    )
    expect(root.textContent).toContain('媒体受限')
  })

  it('shows nothing extra for plain results', () => {
    const root = mount(shallowRef(receiptRow({ revision: 3 }, false)))
    expect(root.querySelector('[data-testid="tool-receipt-badge"]')).toBeNull()
  })
})
