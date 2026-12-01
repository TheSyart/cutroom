import { describe, expect, it } from 'vitest'
import {
  CANVAS_ASPECT_PRESETS,
  CANVAS_ASPECT_RATIOS,
} from '@emperor/core/editing'
import { fitCanvasBox, splitTimecodeParts } from './monitorFit'

describe('fitCanvasBox', () => {
  const stages = [
    { name: 'normal', width: 820, height: 420 },
    { name: 'short wide', width: 960, height: 220 },
    { name: 'narrow', width: 320, height: 460 },
  ]

  it('fits every aspect ratio cleanly inside every stage without clipping or distortion', () => {
    for (const stage of stages) {
      for (const ratio of CANVAS_ASPECT_RATIOS) {
        const preset = CANVAS_ASPECT_PRESETS[ratio]
        const box = fitCanvasBox(
          stage.width,
          stage.height,
          preset.width,
          preset.height,
        )
        expect(box.width, `${stage.name} ${ratio}`).toBeGreaterThan(0)
        expect(box.height, `${stage.name} ${ratio}`).toBeGreaterThan(0)
        expect(box.width, `${stage.name} ${ratio}`).toBeLessThanOrEqual(
          stage.width,
        )
        expect(box.height, `${stage.name} ${ratio}`).toBeLessThanOrEqual(
          stage.height,
        )
        const targetRatio = preset.width / preset.height
        const actualRatio = box.width / box.height
        expect(Math.abs(actualRatio - targetRatio)).toBeLessThan(0.02)
      }
    }
  })

  it('returns zero box for invalid dimensions', () => {
    expect(fitCanvasBox(0, 400, 1920, 1080)).toEqual({ width: 0, height: 0 })
    expect(fitCanvasBox(800, 0, 1920, 1080)).toEqual({ width: 0, height: 0 })
  })
})

describe('splitTimecodeParts', () => {
  it('splits minutes/seconds from centiseconds cleanly', () => {
    expect(splitTimecodeParts(52.4)).toEqual({ main: '00:52', sub: '.40' })
    expect(splitTimecodeParts(372.17)).toEqual({ main: '06:12', sub: '.17' })
  })
})
