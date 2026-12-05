const EPSILON = 1e-6

/** Resolve the uppermost picture at each interval in compositor paint order. */
export function visiblePictureSpans<T extends { start: number; end: number }>(
  layers: readonly T[],
): T[] {
  const changes = new Map<number, { layer: number; entering: boolean }[]>()
  for (const [layer, span] of layers.entries()) {
    for (const [time, entering] of [
      [span.start, true],
      [span.end, false],
    ] as const) {
      const events = changes.get(time) ?? []
      events.push({ layer, entering })
      changes.set(time, events)
    }
  }
  const times = [...changes.keys()].sort((a, b) => a - b)
  const active = new Set<number>()
  const spans: T[] = []
  let previousTop = -1
  for (let i = 0; i + 1 < times.length; i++) {
    const start = times[i]!
    const end = times[i + 1]!
    for (const { layer, entering } of changes.get(start)!) {
      if (entering) active.add(layer)
      else active.delete(layer)
    }
    if (!active.size || end - start <= EPSILON) continue
    const top = Math.max(...active)
    const last = spans.at(-1)
    if (last && top === previousTop && Math.abs(last.end - start) <= EPSILON)
      last.end = end
    else spans.push({ ...layers[top]!, start, end })
    previousTop = top
  }
  return spans
}
