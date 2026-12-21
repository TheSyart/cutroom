// Frame positions at Cutroom's native 30 fps. Legacy samples use three equal beats.
const timings = new Map<string, readonly [number, number, number, number]>([
  ['MF1', [0, 150, 480, 900]],
  ['MF2', [0, 15, 31, 60]],
  ['EV1', [0, 114, 196, 270]],
  ['EV2', [0, 65, 274, 360]],
])
export function recipeTiming(id: string) {
  const [first, middle, last, durationFrames] = timings.get(id) ?? [
    0, 60, 120, 180,
  ]
  return { durationFrames, beats: [first, middle, last] }
}
