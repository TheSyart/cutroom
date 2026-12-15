import type { ShotDirection } from './shot-direction'

type Beat = NonNullable<NonNullable<ShotDirection['blocking']>['beats']>[number]
type Mark = Beat['marks'][number]
const depth = { front: 0, middle: 1, back: 2 }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function edges(m: Mark) {
  return [m.x, m.x + m.width, m.y, m.y + m.height] as const
}

// With linear screen marks, the overlap changes formula only when two
// edges meet. On each interval the area minus half the target's area
// is quadratic. Test its endpoints and interior maximum, even for a fast
// crossing between widely spaced beats. This is a plan, not a render.
function crossing(a: Mark, b: Mark, c: Mark, d: Mark) {
  const u = edges(a),
    v = edges(b),
    p = edges(c),
    q = edges(d)
  const times = [0, 1]
  for (const i of [0, 1, 2, 3])
    for (const j of i < 2 ? [0, 1] : [2, 3]) {
      const left = u[i]! - p[j]!,
        right = v[i]! - q[j]!
      if (left * right < 0) times.push(left / (left - right))
    }
  times.sort((x, y) => x - y)
  function margin(t: number) {
    function span(i: number) {
      const left = Math.max(mix(u[i]!, v[i]!, t), mix(p[i]!, q[i]!, t))
      const right = Math.min(
        mix(u[i + 1]!, v[i + 1]!, t),
        mix(p[i + 1]!, q[i + 1]!, t),
      )
      return Math.max(0, right - left)
    }
    return (
      span(0) * span(2) -
      0.5 * mix(a.width, b.width, t) * mix(a.height, b.height, t)
    )
  }
  if (margin(0) >= 0 || margin(1) >= 0) return
  let peak = -Infinity,
    when = 0
  const test = (t: number) => {
    const value = margin(t)
    if (value > peak) {
      peak = value
      when = t
    }
    return value
  }
  for (let i = 1; i < times.length; i++) {
    const x = times[i - 1]!,
      y = times[i]!
    if (x === y) continue
    const l = test(x),
      r = test(y),
      m = test((x + y) / 2)
    const quadratic = 2 * (l + r - 2 * m)
    if (quadratic < 0) {
      const vertex = (l - r + quadratic) / (2 * quadratic)
      if (vertex > 0 && vertex < 1) test(mix(x, y, vertex))
    }
  }
  if (peak >= 0) return when
}

export function plannedOverlap(start: Beat, end: Beat) {
  if (start.focus !== end.focus || start.occlusionReason || end.occlusionReason)
    return
  const a = start.marks.find((m) => m.subjectId === start.focus)!
  const last = new Map(end.marks.map((m) => [m.subjectId, m]))
  const b = last.get(a.subjectId)!
  for (const c of start.marks) {
    const d = last.get(c.subjectId)
    if (
      !d ||
      depth[c.depth] >= depth[a.depth] ||
      depth[d.depth] >= depth[b.depth]
    )
      continue
    const t = crossing(a, b, c, d)
    if (t !== undefined)
      return {
        at: mix(start.at, end.at, t),
        subject: c.subjectId,
        focus: a.subjectId,
      }
  }
}
