import { MOTION_FPS } from './motion-constants'
import type { PictureBoundary } from './picture-boundaries'

/** Stretch each shot's actual edge frames across the same bounded interval.
 * Keeping PTS outside the overlap preserves runtime, narration and caption timing. */
export function appendPictureDissolves(
  filters: string[],
  picture: string,
  boundaries: PictureBoundary[],
  fps: number,
) {
  for (const [index, boundary] of boundaries.entries()) {
    if (boundary.transition.kind !== 'dissolve') continue
    const sample = (frame: number) =>
      Math.ceil((frame * fps) / MOTION_FPS - 1e-7)
    const start = sample(boundary.transition.startFrame)
    const cut = sample(boundary.frame)
    const end = sample(boundary.transition.endFrame)
    if (end - start < 2 || cut <= start || cut >= end) continue
    const prefix = `dissolve${index}`
    const inside = (field: string, from: number, to: number) =>
      `between(${field},${from},${to - 1})`
    const branch = (
      from: number,
      to: number,
      skipFrom: number,
      skipTo: number,
    ) =>
      [
        `select='not(${inside('n', skipFrom, skipTo)})'`,
        `setpts='if(${inside('PTS', from, to)},${start}+(PTS-${from})*${end - start}/${to - from},PTS)'`,
        `fps=${fps}:round=near`,
      ].join(',')
    const weight = `clip((T*${fps}-${start})/${end - start - 1},0,1)`
    filters.push(
      `${picture}format=yuv420p,settb=1/${fps},setpts=N,split[${prefix}a][${prefix}b]`,
      `[${prefix}a]${branch(start, cut, cut, end)}[${prefix}left]`,
      `[${prefix}b]${branch(cut, end, start, cut)}[${prefix}right]`,
      `[${prefix}left][${prefix}right]blend=all_expr='A+(B-A)*${weight}':enable='${inside('n', start, end)}'[${prefix}]`,
    )
    picture = `[${prefix}]`
  }
  return picture
}
