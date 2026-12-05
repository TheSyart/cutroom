import { createHash } from 'node:crypto'
import { nativeImage } from 'electron'

export function analyzePngPixels(png: Buffer): {
  pixelHash: string
  nonEmptyPixels: number
} {
  const img = nativeImage.createFromBuffer(png)
  const bitmap = img.toBitmap()
  // Sample every 16th pixel for fast, deterministic non-empty detection & hash
  const hash = createHash('sha1')
  let nonEmptyPixels = 0
  for (let i = 0; i < bitmap.length; i += 64) {
    const a = bitmap[i + 3] ?? 0
    if (a > 6) nonEmptyPixels++
    hash.update(bitmap.subarray(i, Math.min(bitmap.length, i + 4)))
  }
  return {
    pixelHash: hash.digest('hex').slice(0, 16),
    nonEmptyPixels,
  }
}
export function subjectPixelsChanged(before: Buffer, after: Buffer): boolean {
  let visibleChanges = 0
  const length = Math.min(before.length, after.length)
  for (let i = 0; i < length; i += 4) {
    if (
      Math.max(
        Math.abs(before[i]! - after[i]!),
        Math.abs(before[i + 1]! - after[i + 1]!),
        Math.abs(before[i + 2]! - after[i + 2]!),
        Math.abs(before[i + 3]! - after[i + 3]!),
      ) >= 24 &&
      ++visibleChanges >= 8
    )
      return true
  }
  return false
}
