// Flash-window method adapted from showheyohtaki/motion-explainer/check.mjs.
// Copyright (c) 2026 Shohei Ohtaki, MIT; see skills/motion-director/references/motion-explainer-LICENSE.txt.
// Count opposite brightness excursions in a sliding one-second window.
// Using extrema also catches a gradual ramp assembled from sub-threshold steps.
export function maxFlashPairs(levels: number[], fps: number) {
  const threshold = 25.5
  const turns: number[] = []
  let high = levels[0]
  let low = levels[0]
  let direction = 0
  let first = 0
  let maximum = 0
  for (let frame = 1; frame < levels.length; frame++) {
    const value = levels[frame]
    low = Math.min(low, value)
    high = Math.max(high, value)
    if (direction >= 0 && high - value >= threshold) direction = -1
    else if (direction <= 0 && value - low >= threshold) direction = 1
    else continue
    high = low = value
    turns.push(frame)
    while (frame - turns[first] >= fps) first++
    maximum = Math.max(maximum, Math.floor((turns.length - first) / 2))
  }
  return maximum
}

// Electron's native bitmap on the supported little-endian platforms uses BGRA.
// Average a 4×4 grid as well as the complete image so opposite corners cannot
// cancel a flashing badge or strip. Input is an opaque stage.
export interface PixelRegion {
  x: number
  y: number
  width: number
  height: number
}

export function regionBrightness(
  bitmap: Buffer,
  width: number,
  height: number,
  focus?: PixelRegion,
) {
  const sums = Array<number>(focus ? 17 : 16).fill(0)
  const counts = [...sums]
  let total = 0
  let sampleCount = 0
  for (let y = 0; y < height; y += 2) {
    const row = Math.floor((y * 4) / height) * 4
    for (let x = 0; x < width; x += 2) {
      const i = (y * width + x) * 4
      const luma =
        0.0722 * bitmap[i] + 0.7152 * bitmap[i + 1] + 0.2126 * bitmap[i + 2]
      const region = row + Math.floor((x * 4) / width)
      sums[region] += luma
      counts[region]++
      if (
        focus &&
        x >= focus.x &&
        y >= focus.y &&
        x < focus.x + focus.width &&
        y < focus.y + focus.height
      ) {
        sums[16] += luma
        counts[16]++
      }
      total += luma
      sampleCount++
    }
  }
  return [total / sampleCount, ...sums.map((sum, i) => sum / counts[i])]
}

export function meanPixelDifference(a: Buffer, b: Buffer) {
  let delta = 0
  for (let i = 0; i < a.length; i += 4) {
    delta +=
      Math.abs(a[i] - b[i]) +
      Math.abs(a[i + 1] - b[i + 1]) +
      Math.abs(a[i + 2] - b[i + 2])
  }
  return delta / (a.length * 0.75)
}
