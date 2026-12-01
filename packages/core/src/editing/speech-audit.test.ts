import { describe, expect, it } from 'vitest'
import {
  findMissingSpeechAnchors,
  verifyRetakeAnchor,
  findSpeechDisfluencies,
} from './speech-audit'
import type { VideoProject } from './types'

describe('rendered take restart checks', () => {
  it.each([
    [4.4, '我们给了第，', 5.12, '我们给他定了岗位，'],
    [17.35, '那如果要招，', 18.31, '那如果要交整份的周报，'],
    [24.07, '那谁教什么？', 25.63, '那谁教了什么呢？'],
    [34.48, '在我们这个群里，', 35.28, '也就是在我们这个群里呢，'],
    [49.16, '来进行，', 50.4, '来进行专精，'],
    [53.36, '对上期的，', 54.28, '那就是对上期的升级还有补充。'],
    [56.64, '那本期视频到这里，', 57.88, '那本期视频到这里也就结束了。'],
  ] as const)('locates the failed take at %s', (start, first, next, clean) => {
    const tokens = [
      { start, end: start + 0.6, text: first },
      { start: next, end: next + 1, text: clean },
    ]
    const segments = [{ start, end: next + 1, text: first + clean }]
    expect(findSpeechDisfluencies({ segments, tokens }, 64)[0]?.remove).toEqual(
      { start, end: next },
    )
    expect(findSpeechDisfluencies({ segments }, 64)[0]?.remove).toBeUndefined()
  })
  it('keeps distinct parallel clauses and distant repetitions', () => {
    const segments = [
      '来进行专精，',
      '来进行沉淀，',
      '来进行净化。',
      '来进行净化。',
    ].map((text, i) => ({ text, start: i * 3, end: i * 3 + 1 }))
    expect(findSpeechDisfluencies({ segments }, 20)).toEqual([])
  })
  it('preserves neighboring complete sentences that develop the same thought', () => {
    const segments = ['我们做到了。', '我们做到了以前做不到的事。'].map(
      (text, i) => ({ text, start: i, end: i + 0.9 }),
    )
    expect(findSpeechDisfluencies({ segments }, 5)).toEqual([])
  })
  it('flags a restarted summary when the next sentence restates its opening and conclusion', () => {
    const segments = [
      { start: 41.72, end: 43.56, text: '那就是对上期视频的补充。' },
      { start: 43.56, end: 45.64, text: '那就是对上期的升级还有补充。' },
    ]
    expect(findSpeechDisfluencies({ segments }, 52)).toMatchObject([
      {
        code: 'speech_repeat',
        severity: 'error',
        remove: { start: 41.72, end: 43.56 },
      },
    ])
  })
  it('drops both failed attempts before the clean restart', () => {
    const segments = [
      '再把我的反馈保留到了，',
      '再把我们，',
      '再把我的反馈保留到他的记忆中去了。',
    ].map((text, i) => ({ text, start: i, end: i + 0.9 }))
    expect(
      findSpeechDisfluencies({ segments }, 5).map((x) => x.remove),
    ).toEqual([{ start: 0, end: 2 }])
  })
  it('locates an explicit correction when the speaker restarts the same sentence', () => {
    const segments = [
      '我们现在点删除，',
      '不对，说错了。',
      '我们现在点导出，',
    ].map((text, i) => ({ text, start: i, end: i + 0.8 }))
    const tokens = [
      segments[0]!,
      { start: 1, end: 1.24, text: '不对' },
      { start: 1.25, end: 1.8, text: '说错了' },
      segments[2]!,
    ]
    expect(findSpeechDisfluencies({ segments, tokens }, 5)).toMatchObject([
      {
        code: 'speech_false_start',
        severity: 'error',
        remove: { start: 0, end: 2 },
      },
    ])
  })
})

it('unions audible intervals, handles output end, speed and muted takes', () => {
  const clip = {
    assetId: 'a',
    sourceIn: 1,
    sourceOut: 2,
    timelineStart: 0,
    speed: 2,
    volume: 1,
    muted: false,
  }
  const project = {
    clips: [
      clip,
      { ...clip, timelineStart: 0.5, sourceIn: 2, sourceOut: 3 },
      { ...clip, muted: true, timelineStart: 1, sourceIn: 3, sourceOut: 4 },
    ],
  } as VideoProject
  const anchor = { assetId: 'a', start: 0.95, end: 3, text: '关键句' }
  expect(findMissingSpeechAnchors(project, [anchor], 2)).toEqual([])
  expect(findMissingSpeechAnchors(project, [anchor], 0.6)).toHaveLength(1)
  expect(
    findMissingSpeechAnchors(project, [{ ...anchor, start: 3, end: 4 }], 2)[0],
  ).toMatchObject({ code: 'speech_missing', start: 1 })
})

const protectedSpeech = {
  assetId: 'video',
  start: 0,
  end: 2,
  text: '那由于这个应用比较复杂',
}
const retakeWords = [
  { start: 0, end: 0.72, text: '那由于这个硬要' },
  { start: 0.8, end: 1.3, text: '那由于这个' },
  { start: 1.3, end: 2, text: '应用比较复杂。' },
]
it('tightens a protected anchor only at a verified word boundary of its clean retake', () => {
  expect(verifyRetakeAnchor(protectedSpeech, 0.8, retakeWords)).toMatchObject({
    after: { start: 0.8, end: 2, text: '那由于这个应用比较复杂。' },
    removedText: '那由于这个硬要',
  })
  for (const [start, words] of [
    [0.9, retakeWords],
    [0.8, []],
    [
      0.8,
      [{ ...retakeWords[0]!, text: '先确认重要前提' }, ...retakeWords.slice(1)],
    ],
  ] as const)
    expect(() => verifyRetakeAnchor(protectedSpeech, start, words)).toThrow()
})

it('downgrades a coverage gap only for a whole phrase in contiguous rendered speech', () => {
  const project = { clips: [] } as unknown as VideoProject
  const rendered = [
    { start: 1, end: 1.4, text: '那由于这个' },
    { start: 1.5, end: 2, text: '应用比较复杂。' },
  ]
  expect(
    findMissingSpeechAnchors(project, [protectedSpeech], 4, rendered)[0]
      ?.severity,
  ).toBe('warning')
  expect(
    findMissingSpeechAnchors(
      project,
      [protectedSpeech],
      4,
      rendered.slice(0, 1),
    )[0]?.severity,
  ).toBe('error')
  expect(
    findMissingSpeechAnchors(project, [protectedSpeech], 10, [
      rendered[0]!,
      { ...rendered[1]!, start: 8, end: 9 },
    ])[0]?.severity,
  ).toBe('error')
})

it('preserves separate affirmative facts and rejects a negated rendered quote', () => {
  const facts = { ...protectedSpeech, text: '我喜欢茶，我喜欢咖啡' }
  expect(() =>
    verifyRetakeAnchor(facts, 1, [
      { start: 0, end: 1, text: '我喜欢茶，' },
      { start: 1, end: 2, text: '我喜欢咖啡' },
    ]),
  ).toThrow()
  const project = { clips: [] } as unknown as VideoProject
  for (const [quote, said] of [
    ['可以导出视频', '不可以导出视频'],
    ['can export', 'We cannot export'],
    ['已经启用', '已经启用了另一个功能'],
  ]) {
    expect(
      findMissingSpeechAnchors(project, [{ ...facts, text: quote! }], 2, [
        { start: 0, end: 2, text: said! },
      ])[0]?.severity,
    ).toBe('error')
  }
})

it.each([
  ['我们用 GPT-5', '我们用 GPT-5.1', 'error'],
  ['我们用 GPT-51', '我们用 GPT-5.1', 'error'],
  ['我们用 GPT-5.1', '我们用 GPT-51', 'error'],
  ['总数是 1', '总数是 1,500', 'error'],
  ['我们用 GPT-5.1', '我们用 GPT-5.1。', 'warning'],
  ['总数是 1,500', '总数是１，５００。', 'warning'],
])(
  'protects numeric punctuation when comparing %s against %s',
  (quote, said, severity) => {
    const project = { clips: [] } as unknown as VideoProject
    expect(
      findMissingSpeechAnchors(
        project,
        [{ ...protectedSpeech, text: quote }],
        2,
        [{ start: 0, end: 2, text: said }],
      )[0]?.severity,
    ).toBe(severity)
  },
)
