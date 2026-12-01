import { describe, expect, it } from 'vitest'
import {
  CANVAS_ASPECT_PRESETS,
  resolveCanvasSize,
  resolveSceneAuthoredCanvas,
} from './canvas-size'

describe('resolveSceneAuthoredCanvas', () => {
  const portrait9x16Objects = [
    { bounds: { x: 72, y: 150, width: 936, height: 220 } },
    { bounds: { x: 72, y: 430, width: 936, height: 1060 } },
    { bounds: { x: 72, y: 1560, width: 936, height: 120 } },
  ]

  it('keeps identity when authored bounds already fit the target canvas', () => {
    const fit = resolveSceneAuthoredCanvas(
      portrait9x16Objects,
      CANVAS_ASPECT_PRESETS['9:16'],
    )
    expect(fit).toEqual({
      authoredWidth: 1080,
      authoredHeight: 1920,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    })
  })

  it('infers 9:16 authored canvas and contain-centers inside 4:3 without clipping y>1080', () => {
    const fit = resolveSceneAuthoredCanvas(
      portrait9x16Objects,
      CANVAS_ASPECT_PRESETS['4:3'],
    )
    expect(fit.authoredWidth).toBe(1080)
    expect(fit.authoredHeight).toBe(1920)
    expect(fit.scale).toBeCloseTo(1080 / 1920, 6)
    expect(fit.offsetX).toBeCloseTo((1440 - 1080 * fit.scale) / 2, 2)
    expect(fit.offsetY).toBe(0)
  })

  it('infers 9:16 authored canvas and contain-centers inside 16:9', () => {
    const fit = resolveSceneAuthoredCanvas(
      portrait9x16Objects,
      CANVAS_ASPECT_PRESETS['16:9'],
    )
    expect(fit.authoredWidth).toBe(1080)
    expect(fit.authoredHeight).toBe(1920)
    expect(fit.scale).toBeCloseTo(1080 / 1920, 6)
    expect(fit.offsetX).toBeCloseTo((1920 - 1080 * fit.scale) / 2, 2)
    expect(fit.offsetY).toBe(0)
  })

  it('infers 16:9 authored canvas and letterboxes cleanly inside 9:16', () => {
    const landscape16x9Objects = [
      { bounds: { x: 120, y: 120, width: 1680, height: 840 } },
    ]
    const fit = resolveSceneAuthoredCanvas(
      landscape16x9Objects,
      CANVAS_ASPECT_PRESETS['9:16'],
    )
    expect(fit.authoredWidth).toBe(1920)
    expect(fit.authoredHeight).toBe(1080)
    expect(fit.scale).toBeCloseTo(1080 / 1920, 6)
    expect(fit.offsetX).toBe(0)
    expect(fit.offsetY).toBeCloseTo((1920 - 1080 * fit.scale) / 2, 2)
  })

  it('resolves preset dimensions cleanly', () => {
    expect(resolveCanvasSize({ aspectRatio: '4:3' })).toMatchObject({
      aspectRatio: '4:3',
      width: 1440,
      height: 1080,
      backdrop: 'solid',
    })
  })
})
