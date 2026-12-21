import { pose, target } from './paths.mjs'

// The preview and diagram use the same eased path. A side elevation shows vertical moves.
export function diagram(id, count = 75) {
  const side = [
    'CAM02',
    'CAM03',
    'CAM05',
    'CAM07',
    'CAM09',
    'CAM13',
    'CAM14',
    'CAM15',
  ].includes(id)
  const project = side ? ([, y, z]) => [-z, -y] : ([x, , z]) => [x, z]
  const samples = Array.from({ length: count }, (_, i) => {
    const { eye, at, fov, car } = pose(id, i / (count - 1))
    const [x, y] = project(eye),
      [a, b] = project(at)
    const subject = car
      ? [car.x, car.z]
      : ['CAM13', 'CAM14'].includes(id)
        ? null
        : project(target)
    return { x, y, angle: Math.atan2(b - y, a - x), fov, subject }
  })
  const points = samples.flatMap((s) => [
    [s.x, s.y],
    ...(s.subject ? [s.subject] : []),
  ])
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys)
  const factor = Math.min(114 / (maxX - minX || 1), 68 / (maxY - minY || 1))
  const round = (n) => Math.round(n * 10) / 10
  const X = (v) => round(80 + (v - (maxX + minX) / 2) * factor),
    Y = (v) => round(53 + (v - (maxY + minY) / 2) * factor)
  const frames = samples.map((s) => [
    X(s.x),
    Y(s.y),
    round((s.angle * 180) / Math.PI),
    round(s.fov),
    ...(s.subject ? [X(s.subject[0]), Y(s.subject[1])] : []),
  ])
  return {
    view: side ? '侧视' : '俯视',
    path: frames.map((f) => f.slice(0, 2).join(',')).join(' '),
    frames,
  }
}
