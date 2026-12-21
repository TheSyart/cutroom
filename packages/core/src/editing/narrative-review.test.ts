import { describe, expect, it } from 'vitest'
import {
  compareNarrative,
  NarrativeReviewGate,
  requireReviewedSplices,
} from './narrative-review'
import type { VideoProject } from './types'

const tracks: VideoProject['tracks'] = [
  { id: 'main', kind: 'video', name: '画面', index: 0 },
  { id: 'voice', kind: 'audio', name: '讲解', index: 1 },
]
const asset = (id: string, kind: 'audio' | 'video') => ({
  id,
  kind,
  path: id,
  displayName: id,
  duration: 60,
  width: null,
  height: null,
})
function make(spans: [string, number, number, string?][]): VideoProject {
  let cursor = 0
  return {
    schemaVersion: 2,
    projectId: 'source',
    name: '实录',
    revision: 1,
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
    assets: [asset('A', 'video'), asset('B', 'video'), asset('V', 'audio')],
    tracks,
    canvas: { fit: 'contain', background: '#000000' },
    subtitles: [],
    clips: spans.map(([assetId, sourceIn, sourceOut, trackId = 'main'], i) => {
      const timelineStart = cursor
      cursor += sourceOut - sourceIn
      return {
        id: 'c' + i,
        assetId,
        sourceIn,
        sourceOut,
        trackId,
        timelineStart,
        muted: false,
        volume: 1,
        speed: 1,
        transform: { x: 0, y: 0, scale: 1 },
      }
    }),
  }
}
const transcript = {
  segments: [
    { start: 0, end: 1, text: '真实引入' },
    { start: 20, end: 21, text: '第五步，检查结论。' },
    { start: 40, end: 41, text: '这是结语。' },
  ],
}
const compare = (before: VideoProject, after: VideoProject) =>
  compareNarrative({
    scope: ['s', 1],
    before,
    after,
    transcripts: async () =>
      new Map([
        ['A', transcript],
        ['V', transcript],
      ]),
  })

describe('source-evidenced structure comparison', () => {
  it('keeps background music mute out of speech review while retaining the same check for unmarked speech', async () => {
    const before = make([['V', 0, 20, 'voice']])
    const after = structuredClone(before)
    after.clips[0]!.muted = true
    expect(await compare(before, after)).toBeDefined()
    before.clips[0]!.audioUsage = { role: 'music' }
    after.clips[0]!.audioUsage = { role: 'music' }
    expect(await compare(before, after)).toBeUndefined()
  })

  it('finds a different A to B join even if the previous timeline had A to B, with actual revised and placeholder captions', async () => {
    const before = make([
      ['A', 0, 20],
      ['B', 0, 20],
    ])
    const after = make([
      ['A', 0, 12],
      ['B', 9, 20],
    ])
    before.subtitles = [
      { id: 'previous', start: 1, end: 2, text: '之前校正的专名' },
    ]
    after.subtitles = [
      { id: 'new', start: 0.5, end: 1.5, text: 'Cutroom' },
      { id: 'placeholder', start: 2, end: 3, text: '待转写' },
    ]
    const report = await compare(before, after)
    expect(report?.reasons).toContain('跨素材叙事拼接')
    expect(report?.sourceCaptions).toMatchObject([{ text: '之前校正的专名' }])
    expect(report?.candidateCaptions).toEqual([
      {
        timelineStart: 0.5,
        timelineEnd: 1.5,
        text: 'Cutroom',
        placeholder: false,
      },
      { timelineStart: 2, timelineEnd: 3, text: '待转写', placeholder: true },
    ])
    expect(report?.candidate.find((r) => r.assetId === 'B')).toMatchObject({
      text: null,
      audition: '#ve-source/B/9/20',
    })
  })
  it('protects the ending of a standalone narration track even with picture on the main track', async () => {
    const before = make([
      ['B', 0, 45],
      ['V', 0, 45, 'voice'],
    ])
    const after = make([
      ['B', 0, 45],
      ['V', 0, 25, 'voice'],
    ])
    expect((await compare(before, after))?.removed).toContainEqual(
      expect.objectContaining({ assetId: 'V', text: '这是结语。' }),
    )
  })
  it('keeps validated timed words if the final word of a segment is truncated, never reconstructing the cut word', async () => {
    const before = make([['A', 0, 5]])
    const after = make([
      ['A', 2.6, 5],
      ['A', 0, 1.4],
    ])
    const report = await compareNarrative({
      scope: ['s', 0],
      before,
      after,
      transcripts: async () =>
        new Map([
          [
            'A',
            {
              segments: [{ start: 0, end: 5, text: '第一个实际例子' }],
              tokens: [
                { start: 0, end: 1, text: '第一个' },
                { start: 1, end: 2.5, text: '实际' },
                { start: 2.6, end: 5, text: '例子' },
              ],
            },
          ],
        ]),
    })
    expect(report?.candidate.map((row) => row.text)).toEqual([
      '例子',
      '第一个',
      null,
    ])
    expect(report?.candidate.at(-1)).toMatchObject({
      sourceStart: 1,
      sourceEnd: 1.4,
    })
  })
  it('requires repairing an isolated borrowed word before asking for a signature', async () => {
    const before = make([['A', 0, 45]])
    const after = make([
      ['A', 20, 30],
      ['A', 6, 6.3],
      ['A', 40, 45],
    ])
    const report = await compare(before, after)
    expect(report?.repair.length).toBeGreaterThan(0)
    expect(() => requireReviewedSplices(report!)).toThrow(/先修复/)
  })
  it('preserves a protected core identified during preview if the write omits its annotations', () => {
    const gate = new NarrativeReviewGate()
    const core = { assetId: 'A', start: 5, end: 10, label: '核心步骤' }
    expect(gate.sections('s', 'r1', [core])).toEqual([core])
    expect(gate.sections('s', 'r1')).toEqual([core])
    expect(gate.sections('s', 'r2')).toEqual([])
  })
})

it('pages the whole real caption sequence and coalesces concurrent confirmation of the identical candidate', async () => {
  const before = make([['A', 0, 45]])
  const after = make([
    ['A', 20, 30],
    ['A', 0, 15],
  ])
  after.subtitles = Array.from({ length: 180 }, (_, i) => ({
    id: String(i),
    start: i / 20,
    end: (i + 1) / 20,
    text: '字幕'.repeat(120) + i,
  }))
  const review = (await compare(before, after))!
  const gate = new NarrativeReviewGate()
  gate.preview('s', review)
  let offset: number | null = 0
  const actual = []
  while (offset !== null) {
    const page = gate.read('s', {
      proposalId: review.proposalId,
      section: 'candidateCaptions',
      offset,
    })
    actual.push(...page.rows.map((row) => row.text))
    offset = page.nextOffset
  }
  expect(actual).toEqual(after.subtitles.map((c) => c.text))
  let asked = 0
  let done!: () => void
  const wait = new Promise<void>((resolve) => {
    done = resolve
  })
  const ask = async () => {
    asked++
    await wait
  }
  const writes = [
    gate.confirm('s', review, review.proposalId, ask),
    gate.confirm('s', review, review.proposalId, ask),
  ]
  await Promise.resolve()
  expect(asked).toBe(1)
  done()
  await Promise.all(writes)
})

it('maps actual styled and corrected captions through a 1→3→4→2 assembly, splitting a cross-cut line at its verified words', async () => {
  const { remapNarrativeCaptions } = await import('./narrative-captions')
  const before = make([
    ['A', 0, 2],
    ['A', 2, 4],
    ['A', 4, 6],
    ['A', 6, 8],
  ])
  const after = make([
    ['A', 0, 2],
    ['A', 4, 6],
    ['A', 6, 8],
    ['A', 2, 4],
  ])
  before.subtitles = [
    {
      id: 'intro',
      start: 0,
      end: 1,
      text: '真实引入，Cutroom。',
      style: { fontSize: 53 },
    },
    {
      id: 'across',
      start: 1,
      end: 3,
      text: '保留前提，说明结果。',
      style: { bold: true },
    },
    { id: 'core', start: 4.1, end: 5.3, text: '已校正的专有名词' },
    { id: 'end', start: 6.1, end: 7.4, text: '原始结语' },
  ]
  const evidence = new Map([
    [
      'A',
      {
        tokens: [
          { start: 1, end: 1.7, text: '保留前提' },
          { start: 2.2, end: 2.9, text: '说明结果' },
        ],
      },
    ],
  ])
  const warnings: string[] = []
  const actual = remapNarrativeCaptions(before, after, evidence, warnings)
  expect(
    actual.map((c) => [
      Number(c.start.toFixed(2)),
      Number(c.end.toFixed(2)),
      c.text,
      c.style,
    ]),
  ).toEqual([
    [0, 1, '真实引入，Cutroom。', { fontSize: 53 }],
    [1, 2, '保留前提，', { bold: true }],
    [2.1, 3.3, '已校正的专有名词', undefined],
    [4.1, 5.4, '原始结语', undefined],
    [6, 7, '说明结果。', { bold: true }],
  ])
  expect(warnings).toEqual([])
  const manual = remapNarrativeCaptions(before, after, new Map(), warnings)
  expect(manual.filter((c) => c.text === '保留前提，说明结果。')).toHaveLength(
    1,
  )
  expect(warnings[0]).toContain('没有可靠词级分界')
})

it('reviews removed pause coordinates without mistaking a verified edit for a lost opening', async () => {
  const before = make([['speech', 0, 2, 'voice']])
  const old = {
    ...asset('speech', 'audio'),
    duration: 2,
    origin: {
      kind: 'generated',
      operation: 'synthesizeSpeech',
      provider: 'test',
      sha256: 'a'.repeat(64),
    },
    narrationTake: {
      text: '先听，再说。',
      effectiveVoice: 'speaker',
      timestampStatus: 'word_timestamps',
      wordTimestamps: [
        { text: '先听', startSec: 0.1, endSec: 0.42 },
        { text: '再说', startSec: 0.95, endSec: 1.3 },
      ],
    },
  } as const
  before.assets.push({
    ...old,
    narrationTake: {
      ...old.narrationTake,
      wordTimestamps: [...old.narrationTake.wordTimestamps],
    },
  })
  const after = structuredClone(before)
  after.clips[0]!.assetId = 'trimmed'
  after.clips[0]!.sourceOut = 1.88
  after.assets.push({
    ...asset('trimmed', 'audio'),
    duration: 1.88,
    origin: { ...old.origin, sha256: 'b'.repeat(64) },
    narrationTake: {
      ...old.narrationTake,
      wordTimestamps: [
        old.narrationTake.wordTimestamps[0],
        { text: '再说', startSec: 0.83, endSec: 1.18 },
      ],
      edit: {
        sourceAssetId: 'speech',
        sourceSha256: old.origin.sha256,
        sampleRate: 48000,
        fadeFrames: 192,
        removedFrames: 5760,
        removals: [{ startSec: 0.62, endSec: 0.74 }],
      },
    },
  })
  expect(await compare(before, after)).toBeUndefined()
  const protectedReview = await compareNarrative({
    scope: ['local', 1],
    before,
    after,
    transcripts: async () => new Map(),
    protectedSections: [
      { assetId: 'speech', label: '刻意留白', start: 0.62, end: 0.74 },
    ],
  })
  expect(protectedReview?.reasons).toContain('整段移除：刻意留白')
  expect(protectedReview?.removed).toMatchObject([
    { assetId: 'speech', sourceStart: 0.62, sourceEnd: 0.74 },
  ])
  after.assets.at(-1)!.narrationTake!.wordTimestamps![1]!.text = '改词'
  expect((await compare(before, after))?.reasons).toContain(
    '整段移除：开场片段',
  )
})
