import type { CameraClip, CameraState, CameraWindow } from './camera-schema'

type Knot = {
  at: number
  state: CameraState
  passage?: 'through' | 'stop' | 'cut'
}
const none = { left: 0, right: 0, top: 0, bottom: 0 }

// Time-weighted monotone Hermite interpolation. Both adjacent segments use
// the same derivative in source phase units, even after a trim or split.
export function continuousCamera(
  clip: CameraClip,
  phase: number,
  base: CameraWindow,
): CameraState {
  const points: Knot[] = [
    { at: 0, state: clip.from },
    ...(clip.via ?? []),
    { at: 1, state: clip.to },
  ]
  let i = 0
  while (i < points.length - 2 && points[i + 1]!.at <= phase) i++
  const a = points[i]!,
    b = points[i + 1]!
  const h = b.at - a.at
  const t =
    b.passage === 'cut' && phase < b.at
      ? 0
      : Math.min(1, Math.max(0, (phase - a.at) / h))
  function slope(k: number, get: (s: CameraState) => number) {
    const pt = points[k]!,
      l = points[k - 1],
      r = points[k + 1]
    if (pt.passage === 'stop' || pt.passage === 'cut' || r?.passage === 'cut')
      return 0
    const u = get(pt.state)
    if (!l)
      return clip.easing === 'linear' || clip.easing === 'ease-out'
        ? (get(r!.state) - u) / (r!.at - pt.at)
        : 0
    if (!r)
      return clip.easing === 'linear' || clip.easing === 'ease-in'
        ? (u - get(l.state)) / (pt.at - l.at)
        : 0
    const dl = pt.at - l.at,
      dr = r.at - pt.at
    const left = (u - get(l.state)) / dl,
      right = (get(r.state) - u) / dr
    if (left * right <= 0) return 0
    return (3 * (dl + dr)) / ((2 * dr + dl) / left + (dr + 2 * dl) / right)
  }
  function curve(get: (s: CameraState) => number) {
    const x = get(a.state),
      y = get(b.state)
    if (x === y || t === 0) return x
    if (t === 1) return y
    const v =
      x +
      (y - x) * t * t * (3 - 2 * t) +
      h * t * (1 - t) * ((1 - t) * slope(i, get) - t * slope(i + 1, get))
    return Math.min(Math.max(x, y), Math.max(Math.min(x, y), v))
  }
  const state: CameraState = {
    zoom: curve((s) => s.zoom),
    focusX: curve((s) => s.focusX),
    focusY: curve((s) => s.focusY),
    tiltX: curve((s) => s.tiltX),
    tiltY: curve((s) => s.tiltY),
    rotation: curve((s) => s.rotation),
    perspective: curve((s) => s.perspective ?? 2),
  }
  // Use normalized free space so the spline cannot move a window out of frame.
  if (points.some((p) => p.state.window)) {
    const w = (s: CameraState) => s.window ?? base
    const width = curve((s) => w(s).width),
      height = curve((s) => w(s).height)
    const fraction = (v: number, size: number) =>
      size >= 1 ? 0 : Math.min(1, v / (1 - size))
    const x = curve((s) => fraction(w(s).x, w(s).width)) * (1 - width)
    const y = curve((s) => fraction(w(s).y, w(s).height)) * (1 - height)
    state.window = { x, y, width, height }
  }
  if (points.some((p) => p.state.crop)) {
    const edge = (key: keyof typeof none) => curve((s) => (s.crop ?? none)[key])
    const left = edge('left'),
      top = edge('top')
    state.crop = {
      left,
      top,
      right: Math.min(edge('right'), 0.85 - left),
      bottom: Math.min(edge('bottom'), 0.85 - top),
    }
  }
  return state
}
