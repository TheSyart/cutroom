// Camera and moving subject are sampled in world space. A preview may seek in any order.
const rad = Math.PI / 180
const mix = (a, b, u) => a + (b - a) * u
export const target = [0, 1.76, 0]
export const radius = 0.89
export function track(distance) {
  const a = distance / 23
  return { x: 23 * (1 - Math.cos(a)), z: -23 * Math.sin(a), angle: -a }
}
export function pose(id, progress) {
  const t = Math.min(1, Math.max(0, progress))
  const u = t * t * (3 - 2 * t)
  const shot = (eye, at = target, fov = 35, car = null) => ({
    eye,
    at,
    fov,
    car,
  })
  const aligned = (d) => [0, target[1] + d * 0.106, d]

  switch (id) {
    case 'CAM01':
      return shot([3.6, 3.1, 8.4])
    case 'CAM02':
      return shot(aligned(mix(10.6, 4.55, u)))
    case 'CAM03':
      return shot(aligned(mix(4.55, 10.6, u)))
    case 'CAM04': {
      const pan = mix(-0.57, 0.57, u)
      return shot(
        [0, 2.25, 8.3],
        [Math.sin(pan) * 8, 1.8, 8.3 - Math.cos(pan) * 8],
        33,
      )
    }
    case 'CAM05':
      return shot([0, 1.55, 5.75], [0, mix(0.42, 2.07, u), 0], 30)
    case 'CAM06': {
      const x = mix(-3.45, 3.45, u)
      return shot([x, 2.39, 9], [x, 1.87, 0], 36)
    }
    case 'CAM07': {
      const y = mix(0.68, 3.15, u)
      return shot([1, y, 7.7], [1, y - 0.3, 0], 36)
    }
    case 'CAM08': {
      const a = mix(-64, 68, u) * rad
      return shot([
        7.1 * Math.sin(a),
        3.1 + 0.45 * Math.sin(Math.PI * u),
        7.1 * Math.cos(a),
      ])
    }
    case 'CAM09': {
      // Match the sphere's silhouette in the dolly preview, including the tilted axis.
      const tangent = (z) => Math.sqrt(z * z * (1 + 0.106 ** 2) - radius ** 2)
      const ratio = tangent(mix(10.6, 4.55, u)) / tangent(10.6)
      return shot(
        aligned(10.6),
        target,
        (2 * Math.atan(Math.tan(17.5 * rad) * ratio)) / rad,
      )
    }
    case 'CAM10':
    case 'CAM11': {
      const dist = mix(-10, 12, t),
        car = track(dist)
      const lead = id === 'CAM11',
        s = track(dist + (lead ? 6.4 : -6.8)),
        a = track(dist + (lead ? 0 : 0.85))
      const offset = lead ? -1.9 + 1.41 * u : 1.41 - 0.55 * u
      return shot(
        [
          s.x + offset * Math.cos(s.angle),
          lead ? 1.58 + 0.26 * u : 2.54 - 0.63 * u,
          s.z - offset * Math.sin(s.angle),
        ],
        [a.x, 0.85, a.z],
        37,
        car,
      )
    }
    case 'CAM12': {
      const x = mix(-4.35, 1.72, u)
      return shot([x, 2.1, 7.75], [x * 0.25, 1.72, 0], 32)
    }
    case 'CAM13': {
      const z = mix(11, -5.6, 0.5 * t + 0.5 * u)
      return shot(
        [
          0.32 * Math.sin(u * Math.PI * 2),
          2.2 - 0.5 * Math.sin(Math.PI * u),
          z,
        ],
        [0, 2, -12],
        56,
      )
    }
    case 'CAM14': {
      // Cubic easing bends the descent into level flight before the last gate.
      const z = 13.6 - 17.2 * t,
        height = 1.43 + 11.5 * (1 - t) ** 3
      return shot([0, height, z], [0, 1.47, z - mix(6, 10, u)], 55)
    }
    case 'CAM15': {
      const d = mix(12.3, 3.88, u)
      // Match projected sphere radii using the tangent from each camera position.
      const fov =
        (2 * Math.atan(radius / (0.433 * Math.sqrt(d * d - radius * radius)))) /
        rad
      return shot([0, target[1], d], target, fov)
    }
    default:
      throw Error('Unknown camera shot ' + id)
  }
}
