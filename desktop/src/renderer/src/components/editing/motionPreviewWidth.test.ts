import { expect, it } from 'vitest'
import { motionRenderWidth } from './monitorFit'

it.each([
  [540, 9 / 16, 304],
  [720, 9 / 16, 405],
  [1080, 9 / 16, 608],
  [1080, 16 / 9, 1920],
  [540, 1, 540],
  [1080, 4 / 3, 1440],
  [540, 3 / 4, 405],
])('uses valid IPC width for %i at %f', (height, ratio, expected) => {
  expect(motionRenderWidth(height, ratio, 2500)).toBe(expected)
  expect(motionRenderWidth(height, ratio, 301)).toBe(Math.min(320, expected))
})
