// @vitest-environment jsdom
import { createApp, h, markRaw, nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import type { SessionEventBatch } from '../../api/backend'
import { ConversationStore } from '../../conversation/store'
import {
  FakeHistoryApi,
  LogBuilder,
  settle,
  replay,
} from '../../conversation/testing/fixtures'
import EditorTurnConversation from './EditorTurnConversation.vue'
import { currentExchange, replyLines } from './editingCurrentTurn'

describe('the current editing conversation', () => {
  it('switches on admission, streams in place, and retains earlier turns in history', async () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1, source: 'codex_cli' })
    log.user('first', '上一轮要求')
    log.add('step/start', { turn: 1, step: 1 })
    log.message(1, 1, [{ type: 'text', text: '上一轮结果' }])
    log.add('turn/end', { turn: 1, reason: { kind: 'completed' } })
    const history = new FakeHistoryApi([...log.events])
    let push!: (batch: SessionEventBatch) => void
    const store = new ConversationStore({
      api: history,
      watch: async () => {},
      subscribe: (fn) => {
        push = fn
        return () => {}
      },
      scheduler: { frame: queueMicrotask, microtask: queueMicrotask },
    })
    const handle = markRaw(store.open('film'))
    const el = document.createElement('div')
    const app = createApp({
      render: () =>
        h(EditorTurnConversation, {
          sessionId: 'film',
          conversation: handle,
          asking: false,
        }),
    })
    async function append(...events: LogBuilder['events']) {
      push({ sessionId: 'film', events })
      await settle(20)
      handle.flushNow()
      await nextTick()
    }
    try {
      await settle(20)
      handle.flushNow()
      app.mount(el)
      expect(el.textContent).toContain('上一轮结果')
      await append(log.add('turn/start', { turn: 2, source: 'claude_code' }))
      expect(el.textContent).not.toContain('上一轮')
      await append(log.user('second', '本轮要求'))
      expect(el.textContent).toContain('正在回复')
      await append(
        log.add('step/start', { turn: 2, step: 1 }),
        log.chunk(2, 1, { type: 'text-delta', index: 0, text: '新片' }),
      )
      expect(el.textContent).toContain('Claude Code')
      const snapshot = handle.snapshot.value
      await append(
        log.chunk(2, 1, { type: 'text-delta', index: 0, text: '已完成' }),
      )
      expect(handle.snapshot.value).toBe(snapshot)
      expect(el.textContent).toContain('新片已完成')
      await append(
        log.message(2, 1, [{ type: 'text', text: '已导出成片' }]),
        log.add('turn/end', { turn: 2, reason: { kind: 'completed' } }),
      )
      expect(el.textContent).toContain('已导出成片')
      expect(el.textContent).not.toMatch(/上一轮|新片已完成/)
      expect(
        [...handle.snapshot.value.nodes.values()].some(
          (n) => n.kind === 'user' && n.data.text === '上一轮要求',
        ),
      ).toBe(true)
    } finally {
      app.unmount()
      store.dispose()
    }
  })

  it('keeps a clarification and its answer within the same request', () => {
    const log = new LogBuilder()
    log.add('turn/start', { turn: 1 })
    log.user('u1', '处理字幕')
    log.add('step/start', { turn: 1, step: 1 })
    log.call(1, 1, 'ask', 'ask_user_question')
    log.add('question/asked', {
      id: 'q',
      callId: 'ask',
      questions: [{ id: 'size', question: '多大？' }],
    })
    const texts = () => {
      const { snapshot } = replay(log.events)
      return currentExchange(snapshot)
        .keys.flatMap((key) => replyLines(snapshot.nodes.get(key)!))
        .map((line) => line.text)
    }
    expect(texts()).toEqual([])
    log.add('question/answered', {
      id: 'q',
      answers: { size: { custom: '大一号' } },
    })
    expect(texts()).toEqual(['多大？', '大一号'])
    log.user('u2', '下一条要求')
    expect(texts()).toEqual([])
  })
})
