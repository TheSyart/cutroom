import { describe, expect, it } from 'vitest'
import { auditTimelineNarrative } from './narrative-audit'
import type { VideoProject } from './types'

function baseProject(overrides: Partial<VideoProject> = {}): VideoProject {
  return {
    schemaVersion: 2,
    projectId: 'p1',
    name: 'test',
    revision: 1,
    createdAt: '2026-11-26T00:00:00.000Z',
    updatedAt: '2026-11-26T00:00:00.000Z',
    assets: [
      {
        id: 'a1',
        kind: 'video',
        path: 'assets/talk.mov',
        displayName: 'talk.mov',
        duration: 1000,
        width: 1080,
        height: 1920,
      },
    ],
    tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
    clips: [],
    subtitles: [],
    canvas: { fit: 'contain', background: '#000000' },
    ...overrides,
  }
}

describe('auditTimelineNarrative', () => {
  it('catches backward jumps, duplicate source intervals, micro fragments, duplicate subtitles, and dangling splices', () => {
    const project = baseProject({
      clips: [
        {
          id: 'c1',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 0,
          sourceIn: 875.33,
          sourceOut: 877.09,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
        {
          id: 'c2',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 1.76,
          sourceIn: 580.08,
          sourceOut: 580.44,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
        {
          id: 'c3',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 2.12,
          sourceIn: 637.32,
          sourceOut: 641.32,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
        {
          id: 'c4',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 6.12,
          sourceIn: 638.48,
          sourceOut: 639.76,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
        {
          id: 'c5',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 7.4,
          sourceIn: 891.79,
          sourceOut: 894.23,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
      ],
      subtitles: [
        { id: 's1', start: 0, end: 1.7, text: '完全是交给 Agent 进行运行的。' },
        {
          id: 's2',
          start: 1.76,
          end: 2.12,
          text: '但是，战神入职的那家公司，',
        },
        {
          id: 's3',
          start: 2.15,
          end: 4.0,
          text: '接的模型，是在他们公司服务器上部署的一个',
        },
        {
          id: 's4',
          start: 4.05,
          end: 5.5,
          text: '接的模型，是在他们公司服务器上部署的一个',
        },
        {
          id: 's5',
          start: 7.4,
          end: 9.8,
          text: '这种空想呢，只能在不同程度上实现。',
        },
      ],
    })

    const report = auditTimelineNarrative(project)
    const codes = report.issues.map((i) => i.code)
    expect(codes).toContain('narrative_backward_jump')
    expect(codes).toContain('narrative_micro_fragment')
    expect(codes).toContain('narrative_duplicate_source')
    expect(codes).toContain('subtitle_duplicate_clause')
    expect(codes).toContain('narrative_abrupt_splice')
    expect(report.splicePairs.length).toBeGreaterThanOrEqual(3)
  })

  it('passes chronological non-overlapping clips with clean subtitles', () => {
    const project = baseProject({
      clips: [
        {
          id: 'c1',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 0,
          sourceIn: 2,
          sourceOut: 6.5,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
        {
          id: 'c2',
          trackId: 'main',
          assetId: 'a1',
          timelineStart: 4.5,
          sourceIn: 18,
          sourceOut: 22.5,
          speed: 1,
          volume: 1,
          muted: false,
          transform: { scale: 1, x: 0, y: 0 },
        },
      ],
      subtitles: [
        {
          id: 's1',
          start: 0,
          end: 4.4,
          text: '大家见过的 Agent 的落地到底是什么样的？',
        },
        {
          id: 's2',
          start: 4.5,
          end: 8.9,
          text: '上周末我坐高铁去南京拜访了大学室友。',
        },
      ],
    })
    const report = auditTimelineNarrative(project)
    expect(report.issues.filter((i) => i.severity === 'error')).toHaveLength(0)
  })
})
