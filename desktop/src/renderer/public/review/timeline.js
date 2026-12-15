// All seeks are relative to the rendered MP4. The UI displays project time.
export function origin(v) {
  return (
    v.locator?.start ??
    (v.reviewRange ? v.reviewRange.startFrame / v.reviewRange.fps : 0)
  )
}
export function time(seconds, precise = false) {
  const n = Math.floor(seconds * 100 + 1e-6)
  return (
    [Math.floor(n / 6000), Math.floor(n / 100) % 60]
      .map((a) => String(a).padStart(2, '0'))
      .join(':') + (precise ? '.' + String(n % 100).padStart(2, '0') : '')
  )
}
export function clock(v, t) {
  return time(origin(v) + t, true)
}

const epsilon = 1e-6
function unique(matches) {
  const first = matches[0]
  return matches.every(
    (m) =>
      Math.abs(m.at - first.at) < epsilon &&
      Math.abs(m.rate - first.rate) < epsilon,
  )
    ? first
    : undefined
}

// Return no match outside the shared interval or on conflicting clocks. Never
// guess a repeated clip by ordinal, filename, percentage or nearest timestamp.
export function align(from, to, t) {
  const a = from.locator,
    b = to.locator
  if (a && b) {
    const cue = a.events.filter((e) => Math.abs(e.at - t) < epsilon)
    const hits = cue.flatMap((e) =>
      b.events
        .filter((c) => c.key === e.key)
        .map((c) => ({ at: c.at, rate: 1, label: '共同事件 · ' + e.label })),
    )
    if (hits.length) return unique(hits)
    if (a.base === b.base) {
      const at = a.start + t - b.start
      if (t < a.length && at >= -epsilon && at < b.length - epsilon)
        return { at: Math.max(0, at), rate: 1, label: '按原片时间对齐' }
      return
    }
  }
  const matches = []
  if (a && b)
    for (const scene of a.motion) {
      if (t < scene.start || t >= scene.end) continue
      const local = scene.offset + (t - scene.start) * scene.rate
      for (const target of b.motion) {
        if (target.id !== scene.id) continue
        const at = target.start + (local - target.offset) / target.rate
        if (at >= target.start - epsilon && at < target.end - epsilon)
          matches.push({
            at: Math.max(target.start, at),
            rate: scene.rate / target.rate,
            label: '按动效时间对齐',
          })
      }
    }
  for (const clip of from.anchors) {
    const source = clip.sourceIn + (t - clip.timelineStart) * clip.speed
    if (source < clip.sourceIn - epsilon || source >= clip.sourceOut - epsilon)
      continue
    const siblings = clip.shot
      ? to.anchors.filter((c) => c.shot === clip.shot)
      : []
    const same = to.anchors.filter((c) => c.fingerprint === clip.fingerprint)
    let dest =
      siblings.length === 1
        ? siblings[0]
        : same.find(
            (c) => c.clipId === clip.clipId && !from.pilotId && !to.pilotId,
          )
    if (
      !dest &&
      !clip.repeated &&
      same.length === 1 &&
      !same[0].repeated &&
      !from.pilotId &&
      !to.pilotId &&
      same[0].trackId === clip.trackId &&
      from.anchors.filter((c) => c.fingerprint === clip.fingerprint).length ===
        1
    )
      dest = same[0]
    if (
      !dest ||
      source < dest.sourceIn - epsilon ||
      source >= dest.sourceOut - epsilon
    )
      continue
    const at =
      dest.timelineStart + Math.max(0, source - dest.sourceIn) / dest.speed
    if (at < to.duration)
      matches.push({
        at,
        rate: clip.speed / dest.speed,
        label: '按同一镜头对齐',
      })
  }
  return unique(matches)
}

export function editionInfo(v, i) {
  const stage = {
    rough: '粗剪',
    fine: '精剪',
    revision: '返修',
    requested: '进度',
    final: '最终候选',
  }[v.stage]
  const name = v.pilotId
    ? '试拍 ' + (i + 1)
    : v.reviewRange
      ? '区间 ' + (i + 1)
      : v.qc?.length
        ? '待修复 ' + (i + 1)
        : 'V' + (v.round ?? i + 1) + ' ' + stage
  const title = v.pilotId
    ? (v.chapters[0]?.title ?? '试拍')
    : v.reviewRange
      ? clock(v, 0) + ' – ' + clock(v, v.duration)
      : '全片 · ' + time(v.duration, true)
  return { ...v, name, title, file: v.versionId + '.mp4' }
}
