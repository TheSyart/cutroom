// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, type Component } from 'vue'
import type { ToolChatData } from '../../../conversation/types'
import type { NarrativeReview } from '../../../types'
import ToolCallRow from '../nodes/ToolCallRow.vue'
import {
  cueSources,
  questionNarrative,
  reviewHighlights,
  type Passage,
} from './narrativeModel'
import { useNarrativeAudition } from './useNarrativeAudition'

const invoke = vi.hoisted(() => vi.fn())
vi.mock('../../../api/http', () => ({ core: invoke }))

function row(start: number, end: number, timelineStart: number): Passage {
  return {
    assetId: 'voice',
    assetName: '采访.wav',
    sourceStart: start,
    sourceEnd: end,
    timelineStart,
    timelineEnd: timelineStart + end - start,
    text: '原声',
    audition: 'source',
  }
}
const opening = row(0, 2, 0),
  second = row(6, 8, 2)
const review: NarrativeReview = {
  proposalId: 'review-1',
  reasons: ['顺序变化'],
  source: [opening, second],
  candidate: [row(6, 8, 0), row(0, 1, 2)],
  removed: [row(1, 2, 1)],
  protectedSections: [{ ...opening, label: '开头' }],
  sourceCaptions: [],
  candidateCaptions: [],
  repair: [],
}
let cleanup: (() => void) | undefined
afterEach(() => {
  cleanup?.()
  cleanup = undefined
  invoke.mockReset()
  vi.unstubAllGlobals()
})
function mount(component: Component, props: Record<string, unknown> = {}) {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const app = createApp({ render: () => h(component, props) })
  app.mount(root)
  cleanup = () => {
    app.unmount()
    root.remove()
  }
  return root
}

describe('narrative material and signed review receipts', () => {
  it('reports the original opening position, partial preservation and actual edited source joins', () => {
    const result = reviewHighlights(review)
    expect(result.openingChanged).toBe(true)
    expect(result.originalRetainedAt?.timelineStart).toBe(2)
    expect(result.protectedLabels).toEqual(['开头（部分保留）'])
    expect(
      result.splices.map((s) => [s.left.sourceEnd, s.right.sourceStart]),
    ).toEqual([[8, 0]])
    expect(
      reviewHighlights({ ...review, candidate: review.source }).splices,
    ).toHaveLength(0)
  })
  it('clips a cross-cut subtitle to its original source intervals and playback speed', () => {
    const result = cueSources(
      [row(6, 8, 0), { ...row(0, 2, 2), timelineEnd: 3 }],
      {
        timelineStart: 1.5,
        timelineEnd: 2.5,
        text: '跨剪口的句子',
        placeholder: false,
      },
    )
    expect(result.map((r) => [r.sourceStart, r.sourceEnd])).toEqual([
      [7.5, 8],
      [0, 1],
    ])
  })
  it('reads older combined treatment data without repeating the structural transcript', () => {
    expect(
      questionNarrative({
        narrativeReview: review,
        question: '确认？\n\n# 结构剪辑确认\n很多字幕\n\n# 精剪方案\n保留引入',
      })?.treatmentMarkdown,
    ).toBe('# 精剪方案\n保留引入')
  })
  it('replays a returned host edit as a read-only decision with the original feedback', async () => {
    const data = {
      callId: 'c',
      name: 'video_edit_apply',
      argsRaw: '{}',
      turn: 1,
      step: 1,
      time: 1,
      status: 'settled',
      approvals: [],
      question: {
        questions: [
          {
            id: 'narrative-structure',
            header: '结构',
            question: '确认？',
            narrativeReview: review,
            options: [],
          },
        ],
        outcome: 'answered',
        answers: {
          'narrative-structure': {
            selectedOptionIds: ['revise'],
            custom: '把开场留下。',
          },
        },
      },
      result: {
        seq: 1,
        time: 1,
        content: [{ type: 'text', text: '把开场留下。' }],
        isError: true,
        error: { name: 'EmperorError', code: 'narrative_review_declined' },
      },
    } as unknown as ToolChatData
    const root = mount(ToolCallRow, { data })
    expect(root.querySelector('[data-tool]')?.getAttribute('data-state')).toBe(
      'ok',
    )
    expect(root.textContent).toContain('已退回修改 · 把开场留下。')
    root.querySelector<HTMLElement>('[aria-expanded]')!.click()
    await nextTick()
    expect(
      root.querySelector('[data-replay] [role="status"]')?.textContent,
    ).toBe('已退回修改 · 把开场留下。')
    expect(root.querySelector('[data-action="narrative-approve"]')).toBeNull()
    root
      .querySelector<HTMLElement>('[data-action="narrative-transcript"]')!
      .click()
    await nextTick()
    expect(root.textContent).toContain('原稿')
  })
  it('ignores a pending source grant that arrives after the review unmounts', async () => {
    let resolve!: (prepared: { path: string }) => void
    invoke.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r
        }),
    )
    const audio = vi.fn()
    vi.stubGlobal('Audio', audio)
    let audition!: ReturnType<typeof useNarrativeAudition>
    mount(
      defineComponent({
        setup() {
          audition = useNarrativeAudition(() => 'session')
          return () => h('div')
        },
      }),
    )
    const request = audition.toggle(second)
    cleanup?.()
    cleanup = undefined
    resolve({ path: 'media/source.mp4' })
    await request
    expect(invoke).toHaveBeenCalledTimes(1)
    expect(audio).not.toHaveBeenCalled()
    expect(audition.active.value).toBe('')
  })
})
