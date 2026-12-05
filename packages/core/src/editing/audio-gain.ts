import type { VideoClip, VideoProject } from './types'

type Range = { start: number; end: number }

export function duckingRanges(
  project: VideoProject,
  target: VideoClip,
  hasAudio: (assetId: string) => boolean,
): Range[] {
  const duck = target.ducking
  if (!duck || target.muted || !target.volume) return []
  const end =
    target.timelineStart + (target.sourceOut - target.sourceIn) / target.speed
  const triggers = project.clips
    .flatMap((clip) => {
      if (
        clip.id === target.id ||
        clip.muted ||
        !clip.volume ||
        !hasAudio(clip.assetId)
      )
        return []
      const role = clip.audioUsage?.role
      if (
        (role !== 'narration' && role !== 'dialogue') ||
        !duck.roles.includes(role)
      )
        return []
      const start = clip.timelineStart
      const end = start + (clip.sourceOut - clip.sourceIn) / clip.speed
      return [{ start, end }]
    })
    .filter(
      (range) =>
        range.end + duck.release > target.timelineStart &&
        range.start - duck.attack < end,
    )
    .sort((left, right) => left.start - right.start)
  const merged: Range[] = []
  for (const next of triggers) {
    const last = merged.at(-1)
    if (last && next.start <= last.end) last.end = Math.max(last.end, next.end)
    else merged.push(next)
  }
  return merged
}

const number = (value: number) => String(Math.round(value * 1e9) / 1e9)

function piecewise(
  rows: readonly { until: number; gain: string }[],
  fallback: string,
): string {
  if (!rows.length) return fallback
  const pivot = Math.floor(rows.length / 2)
  const row = rows[pivot]!
  return `if(lt(t,${number(row.until)}),${piecewise(rows.slice(0, pivot), row.gain)},${piecewise(rows.slice(pivot + 1), fallback)})`
}

export function gainFilter(clip: VideoClip, ranges: readonly Range[]): string {
  if (!clip.gainKeyframes?.length && !ranges.length)
    return `volume=${clip.volume}`
  const factors = [number(clip.volume)]
  const points = clip.gainKeyframes ?? []
  if (points.length) {
    const toLocal = (source: number) => (source - clip.sourceIn) / clip.speed
    const active = [
      { until: toLocal(points[0]!.sourceTime), gain: number(points[0]!.gain) },
    ]
    for (let i = 1; i < points.length; i++) {
      const left = points[i - 1]!
      const right = points[i]!
      const from = toLocal(left.sourceTime)
      const to = toLocal(right.sourceTime)
      const value =
        left.gain === right.gain
          ? number(left.gain)
          : `lerp(${number(left.gain)},${number(right.gain)},(t-(${number(from)}))/(${to - from}))`
      active.push({ until: to, gain: value })
    }
    factors.push(piecewise(active, number(points.at(-1)!.gain)))
  }
  const duck = clip.ducking
  if (duck && ranges.length) {
    const windowGain = (range: Range) => {
      const start = range.start - clip.timelineStart
      const end = range.end - clip.timelineStart
      const down = duck.attack
        ? `lerp(${number(duck.gain)},1,clip((${number(start)}-t)/${number(duck.attack)},0,1))`
        : '1'
      const up = duck.release
        ? `lerp(${number(duck.gain)},1,clip((t-(${number(end)}))/${number(duck.release)},0,1))`
        : '1'
      return `if(lt(t,${number(start)}),${down},if(lt(t,${number(end)}),${number(duck.gain)},${up}))`
    }
    const crossover =
      duck.attack + duck.release
        ? duck.release / (duck.attack + duck.release)
        : 0.5
    const windows = ranges.slice(0, -1).map((range, index) => ({
      until:
        range.end +
        (ranges[index + 1]!.start - range.end) * crossover -
        clip.timelineStart,
      gain: windowGain(range),
    }))
    factors.push(piecewise(windows, windowGain(ranges.at(-1)!)))
  }
  return `asetnsamples=n=128:p=0,volume=eval=frame:volume='if(isnan(t),${number(clip.volume)},${factors.join('*')})'`
}
