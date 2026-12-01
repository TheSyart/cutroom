import { describe, expect, it } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import {
  captionAss,
  captionLayout,
  resolveCaptionStyle,
  visibleCaptionCues,
} from './caption-layout'
import { queryTimeline } from './timeline-query'
import type { VideoProject } from './types'

const project: VideoProject = {
  schemaVersion: 2,
  projectId: 'p',
  name: '字幕样式',
  revision: 0,
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
  assets: [],
  clips: [],
  tracks: [{ id: 'main', index: 0, kind: 'video', name: '主画面' }],
  canvas: { fit: 'contain', background: '#000000' },
  subtitles: [
    { id: 'a', start: 0, end: 1, text: '第一句' },
    { id: 'b', start: 1, end: 2, text: '第二句' },
  ],
}
describe('per-cue style in project commands, readback and rendering', () => {
  it('merges cue overrides, inherits future global changes and resets to inheritance', () => {
    const bold = applyVideoProjectCommand(project, {
      type: 'updateSubtitle',
      subtitleId: 'a',
      style: { bold: true },
    }).project
    const left = applyVideoProjectCommand(bold, {
      type: 'updateSubtitle',
      subtitleId: 'a',
      style: { align: 'left' },
    }).project
    const global = applyVideoProjectCommand(left, {
      type: 'setCaptionStyle',
      style: { ...resolveCaptionStyle(), fontSize: 64 },
    }).project
    expect(
      queryTimeline(global, {}).subtitles.map((c) => [
        c.effectiveStyle.fontSize,
        c.effectiveStyle.align,
        c.effectiveStyle.bold,
      ]),
    ).toEqual([
      [64, 'left', true],
      [64, 'center', false],
    ])
    expect(global.subtitles[0]!.style).toEqual({ align: 'left', bold: true })
    const reset = applyVideoProjectCommand(global, {
      type: 'updateSubtitle',
      subtitleId: 'a',
      style: null,
    }).project
    expect(reset.subtitles[0]).not.toHaveProperty('style')
    expect(queryTimeline(reset, {}).subtitles[0]!.effectiveStyle.fontSize).toBe(
      64,
    )
    expect(project.subtitles[0]).not.toHaveProperty('style')
  })
  it('uses cue font, alignment and background consistently in actual ASS rows and hidden-range fragments', () => {
    const cue = {
      ...project.subtitles[0]!,
      style: {
        align: 'right' as const,
        fontFamily: 'Songti SC' as const,
        bold: true,
        backgroundOpacity: 1,
      },
    }
    const style = resolveCaptionStyle(undefined, cue.style),
      layout = captionLayout(cue.text, style)
    const fragment = visibleCaptionCues([cue], [{ start: 0.3, end: 0.6 }])
    expect(fragment).toHaveLength(2)
    expect(fragment[1]?.style).toEqual(cue.style)
    const ass = captionAss([cue, project.subtitles[1]!])
    expect(ass).toContain('Style: Caption1,Songti SC,54,')
    expect(ass).toContain(',0,0,1,3,0,3,')
    expect(ass).toContain(
      'Back1,,0,0,0,,{\\an7\\pos(' + layout.x + ',' + layout.y + ')',
    )
    expect(ass).toContain(
      'Caption1,,0,0,0,,{\\pos(' +
        (1920 - layout.safeX - layout.paddingX) +
        ',',
    )
    expect(ass).toContain('Caption,,0,0,0,,{\\pos(960,')
    const mask = captionAss([cue], undefined, true)
    expect(mask).toContain(
      'Caption1,,0,0,0,,{\\pos(' +
        (1920 - layout.safeX - layout.paddingX) +
        ',',
    )
  })
})
