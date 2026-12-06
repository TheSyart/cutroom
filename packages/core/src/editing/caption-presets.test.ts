import { describe, expect, it } from 'vitest'
import { applyVideoProjectCommand } from './commands'
import {
  CAPTION_STYLE_PRESETS,
  matchCaptionPresetId,
  resolveCaptionPresetStyle,
} from './caption-presets'
import type { VideoProject } from './types'

const baseProject: VideoProject = {
  schemaVersion: 2,
  projectId: 'p1',
  name: 'Preset Test',
  revision: 0,
  createdAt: '2026-12-06T00:00:00Z',
  updatedAt: '2026-12-06T00:00:00Z',
  assets: [],
  clips: [],
  tracks: [{ id: 'main', index: 0, kind: 'video', name: '主画面' }],
  canvas: { fit: 'contain', background: '#000000' },
  subtitles: [],
}

describe('caption style presets', () => {
  it('round-trips every named preset through matchCaptionPresetId', () => {
    for (const preset of CAPTION_STYLE_PRESETS) {
      expect(matchCaptionPresetId(resolveCaptionPresetStyle(preset.id))).toBe(
        preset.id,
      )
    }
  })

  it('applies preset through setCaptionStyle command and allows partial override', () => {
    const applied = applyVideoProjectCommand(baseProject, {
      type: 'setCaptionStyle',
      preset: 'dark_card',
    })
    expect(matchCaptionPresetId(applied.project.captionStyle)).toBe('dark_card')
    expect(applied.project.captionStyle?.backgroundOpacity).toBe(0.78)

    const overridden = applyVideoProjectCommand(applied.project, {
      type: 'setCaptionStyle',
      preset: 'cinema_bilingual',
      style: { fontSize: 50 },
    })
    expect(overridden.project.captionStyle?.fontSize).toBe(50)
    expect(overridden.project.captionStyle?.backgroundOpacity).toBe(0.45)
  })
})
