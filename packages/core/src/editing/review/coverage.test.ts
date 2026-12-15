import { expect, it } from 'vitest'
import { coversPlayback, coversCues, frozenSpeech } from './coverage'
import type { Assessment } from './assessment-schema'
const cues = [
  { start: 0, end: 2, cue: '用户下单' },
  { start: 2, end: 4, cue: '分配骑手' },
]
it('intersects real holds with the narration and excludes unrelated holds', () => {
  expect(
    frozenSpeech(
      [
        { start: 0.2, end: 3.5 },
        { start: 5, end: 8 },
      ],
      cues,
    ),
  ).toEqual([expect.stringContaining('用户下单 / 分配骑手')])
})
it('rejects missing, repeated or mistimed transitions', () => {
  const a = { at: 1, before: '空手机', after: '订单' }
  const check = (changes: (typeof a)[]) =>
    coversCues({ hostReview: { changes } } as Assessment, cues)
  expect(check([a])).toBe(false)
  expect(check([a, { ...a, at: 3 }])).toBe(false)
  expect(check([a, { ...a, after: '骑手' }])).toBe(false)
  expect(check([a, { ...a, at: 3, after: '骑手' }])).toBe(true)
})
it('requires contiguous timed joint viewing through the tail', () => {
  const a = { start: 0, end: 7, rate: 1, sync: '铃响订单出现' }
  const b = { start: 7, end: 11, rate: 1, sync: '地图展开同时口播进入配送' }
  const check = (playback: (typeof a)[]) =>
    coversPlayback({ hostReview: { playback } } as Assessment, 11, true)
  expect(check([a, b])).toBe(true)
  for (const delta of [
    { start: 8 },
    { start: 6 },
    { rate: 2 },
    { end: 10 },
    { sync: a.sync },
  ])
    expect(check([a, { ...b, ...delta }])).toBe(false)
  expect(check([a])).toBe(false)
})
