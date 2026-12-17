import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkSkillFolder } from '../skills/validate'
import { applyVideoProjectCommand } from './commands'
import { auditTimelineSpeech, detectSpeechIssues } from './speech-cleanup'
import type { VideoProject } from './types'

const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..', '..')

function makeTokens(items: Array<[number, number, string]>) {
  return items.map(([start, end, text]) => ({ start, end, text }))
}

function makeProject(
  clips: VideoProject['clips'],
  subtitles: VideoProject['subtitles'] = [],
): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'p-speech',
    name: 'Speech Test',
    revision: 1,
    createdAt: '2026-11-24T00:00:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
    canvas: {
      width: 1920,
      height: 1080,
      aspectRatio: '16:9',
      fit: 'contain',
      background: '#121110',
      backdrop: 'solid',
    },
    assets: [
      {
        id: 'a1',
        kind: 'video',
        path: 'assets/talk.mov',
        displayName: 'talk.mov',
        duration: 620,
        width: 1920,
        height: 1080,
      },
    ],
    tracks: [{ id: 'v1', kind: 'video', name: '主画面', index: 0 }],
    clips,
    subtitles,
  }
}

describe('speech-cleanup 5-class deterministic detection', () => {
  it('counts a word straddling a continuous cut once, but detects a second utterance or replay', () => {
    const clip = {
      trackId: 'v1',
      assetId: 'a1',
      speed: 1,
      volume: 1,
      muted: false,
      transform: { scale: 1, x: 0, y: 0 },
    }
    const audit = (
      cut: number,
      start: number,
      end: number,
      tokens: ReturnType<typeof makeTokens>,
    ) =>
      auditTimelineSpeech(
        makeProject([
          {
            ...clip,
            id: 'left',
            timelineStart: 0,
            sourceIn: 168.94,
            sourceOut: cut,
          },
          {
            ...clip,
            id: 'right',
            timelineStart: cut - 168.94,
            sourceIn: start,
            sourceOut: end,
          },
        ]),
        new Map([['a1', { segments: [], tokens }]]),
      )
    const once = makeTokens([
      [168.94, 169.62, '天花板'],
      [169.62, 170, '重度创作者'],
    ])
    expect(audit(169.52, 169.52, 170, once).issues).toEqual([])
    const twice = makeTokens([
      [168.94, 169.62, '天花板'],
      [169.62, 170.18, '天花板'],
    ])
    for (const report of [
      audit(169.62, 169.62, 170.18, twice),
      audit(169.62, 168.94, 170, once),
    ]) {
      expect(report.issues).toContainEqual(
        expect.objectContaining({ kind: 'stutter', removedText: '天花板' }),
      )
    }
  })

  it('detects intra-clause 4x stutter and 4.08s dead-air pause with surgical boundaries', () => {
    const tokens = makeTokens([
      [549.85, 550.01, '那'],
      [550.01, 550.45, '大家选择'],
      [550.45, 552.77, '按需选择'],
      [556.85, 558.41, '不要光追求所谓的数字'],
      [558.61, 558.85, '那你'],
      [558.85, 559.45, '可以在'],
      [559.45, 559.69, '那你'],
      [559.69, 560.17, '可以在'],
      [560.17, 560.37, '那你'],
      [560.37, 560.69, '可以在'],
      [560.69, 562.21, '一个套餐实际体验过后'],
      [563.05, 563.33, '那你'],
      [563.33, 563.65, '可以在'],
      [563.65, 564.85, '一个套餐实际体验过后'],
      [564.85, 565.57, '再做出判断'],
    ])
    const issues = detectSpeechIssues({ segments: [], tokens }, 600, {
      assetId: 'a1',
    })
    const pause = issues.find((i) => i.kind === 'long_pause')
    expect(pause).toBeDefined()
    expect(pause?.confidence).toBe('high')
    expect(pause?.cutRange.start).toBeCloseTo(552.87, 2)
    expect(pause?.cutRange.end).toBeCloseTo(556.75, 2)

    const repeat = issues.find(
      (i) => i.kind === 'sentence_repeat' || i.kind === 'stutter',
    )
    expect(repeat).toBeDefined()
    expect(repeat?.confidence).toBe('high')
    expect(repeat?.cutRange.start).toBeCloseTo(558.61, 2)
    expect(repeat?.cutRange.end).toBeCloseTo(563.05, 2)
  })

  it('detects implicit misspoken self-corrections and cross-period repeated sentences', () => {
    const tokens = makeTokens([
      [396.09, 396.25, '那'],
      [396.25, 396.65, '老用户'],
      [396.65, 396.73, '呢'],
      [396.81, 398.05, '可以保留原有资格'],
      [398.13, 398.41, '那'],
      [399.01, 399.29, '但是'],
      [399.45, 399.65, '但是'],
      [399.65, 400.05, '老用户'],
      [400.05, 400.09, '呢'],
      [400.17, 400.65, '就可以保'],
      [400.73, 400.93, '但是'],
      [400.93, 401.29, '老用户'],
      [401.29, 401.33, '呢'],
      [401.41, 402.65, '可以保留原有资格'],
      // Implicit model-name self-correction: kimi q -> kimi k3 -> kimi k3.1 pro
      [587.28, 587.44, '那'],
      [587.44, 587.76, '本期'],
      [587.76, 588.04, '关于'],
      [588.04, 588.32, 'kimi'],
      [588.32, 588.56, 'q'],
      [588.92, 589.32, '本期'],
      [589.32, 589.64, '关于'],
      [589.64, 590.0, 'kimi'],
      [590.0, 590.8, 'k3'],
      [590.88, 591.24, '本期'],
      [591.24, 591.52, '关于'],
      [591.52, 591.84, 'kimi'],
      [591.84, 592.56, 'k3.1'],
      [592.56, 592.72, 'pro'],
    ])
    const issues = detectSpeechIssues(
      {
        segments: [
          {
            start: 396.09,
            end: 398.05,
            text: '那老用户呢，可以保留原有资格。',
          },
          {
            start: 398.13,
            end: 402.65,
            text: '那，但是，但是老用户呢，就可以保，但是老用户呢，可以保留原有资格。',
          },
          {
            start: 587.28,
            end: 592.72,
            text: '那本期关于 kimi q 本期关于 kimi k3 本期关于 kimi k3.1 pro',
          },
        ],
        tokens,
      },
      600,
    )
    const crossPeriod = issues.find((i) => i.cutRange.start < 397)
    expect(crossPeriod?.confidence).toBe('high')
    expect(crossPeriod?.cutRange).toEqual({ start: 396.09, end: 400.73 })

    const modelCorrection = issues.find((i) => i.cutRange.start >= 587)
    expect(modelCorrection?.confidence).toBe('high')
    expect(modelCorrection?.cutRange).toEqual({ start: 587.28, end: 590.88 })
  })

  it('produces zero false positives on clean parallel clauses, multi-digit numbers, and compound nouns', () => {
    const tokens = makeTokens([
      [10.0, 10.4, '老套餐'],
      [10.4, 10.7, '有'],
      [10.7, 11.2, '5小时'],
      [11.2, 11.6, '限制'],
      [11.65, 11.9, '周'],
      [11.9, 12.2, '限制'],
      [12.25, 12.8, '还有共享月池'],
      [13.0, 13.4, '我们旧的'],
      [13.4, 13.5, '9'],
      [13.5, 13.6, '9'],
      [13.6, 13.8, '元'],
      [13.8, 14.0, '和'],
      [14.0, 14.08, '1'],
      [14.08, 14.16, '9'],
      [14.16, 14.24, '9'],
      [14.24, 14.44, '元'],
      [14.44, 15.1, '测试使用K3'],
    ])
    const issues = detectSpeechIssues({ segments: [], tokens }, 20)
    const high = issues.filter((i) => i.confidence === 'high')
    expect(high).toEqual([])
  })

  it('flags subtitle_audio_mismatch when clean subtitles mask uncut dirty audio, and clears to zero after cutSourceRanges', () => {
    const tokens = makeTokens([
      [127.58, 127.7, '那'],
      [127.7, 127.82, '我们'],
      [127.82, 128.14, '这里'],
      [128.14, 128.34, '需要'],
      [128.42, 128.5, '那'],
      [128.5, 128.62, '我们'],
      [128.62, 128.86, '这里'],
      [128.86, 129.06, '需要'],
      [129.06, 129.9, '讲清楚的一点是'],
      [130.0, 131.5, '5小时是观察值'],
    ])
    const project = makeProject(
      [
        {
          id: 'c1',
          trackId: 'v1',
          assetId: 'a1',
          timelineStart: 0,
          sourceIn: 127.4,
          sourceOut: 131.8,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
      ],
      [
        {
          id: 's1',
          start: 0,
          end: 4.3,
          // Clean subtitle text hiding the repeated audio!
          text: '我们这里需要讲清楚的一点是5小时是观察值',
        },
      ],
    )
    const map = new Map([['a1', { segments: [], tokens }]])
    const before = auditTimelineSpeech(project, map)
    expect(before.summary.subtitleMismatches).toBeGreaterThan(0)
    expect(before.recommendedCutsByAsset['a1']?.length).toBeGreaterThan(0)

    const cut = applyVideoProjectCommand(project, {
      type: 'cutSourceRanges',
      assetId: 'a1',
      ranges: before.recommendedCutsByAsset['a1']!,
    })
    const after = auditTimelineSpeech(cut.project, map)
    expect(after.summary.highIssues).toBe(0)
    expect(after.summary.subtitleMismatches).toBe(0)
  })
})

describe('shipped built-in editing skills validation', () => {
  it('validates all eight shipped specialist skills with zero errors, warnings, or broken references', () => {
    const expectedReferences: Record<string, number> = {
      'editorial-director': 1,
      'precision-editing': 3,
      'subtitle-craft': 1,
      'camera-and-transitions': 2,
      'motion-director': 13,
      'audio-designer': 1,
      'video-cover': 1,
      'platform-publish': 2,
    }
    for (const [skillName, minimum] of Object.entries(expectedReferences)) {
      const folder = resolve(REPO_ROOT, 'skills', skillName)
      const result = checkSkillFolder(folder, { folderName: skillName })
      expect(result.valid, `${skillName}: ${result.errors.join('; ')}`).toBe(
        true,
      )
      expect(result.errors).toEqual([])
      expect(result.warnings).toEqual([])
      expect(result.references.length).toBeGreaterThanOrEqual(minimum)
    }
  })
})

it('warns on sub-0.45s timeline fragments, including muted clips, without recommending deletion', () => {
  const c = {
    id: 'fast',
    assetId: 'a1',
    sourceIn: 0,
    sourceOut: 0.84,
    timelineStart: 3,
    speed: 2,
    muted: true,
    volume: 1,
  } as VideoProject['clips'][number]
  const project = makeProject([
    c,
    { ...c, id: 'boundary', sourceOut: 0.9, timelineStart: 1 },
  ])
  const report = auditTimelineSpeech(project, new Map())
  expect(report.shortClips).toEqual([
    {
      code: 'short_clip',
      severity: 'warning',
      clipId: 'fast',
      assetId: 'a1',
      start: 3,
      end: 3.42,
    },
  ])
  expect(report.recommendedCutsByAsset).toEqual({})
  expect(
    auditTimelineSpeech(project, new Map(), { timelineEnd: 2 }).shortClips,
  ).toEqual([])
})
