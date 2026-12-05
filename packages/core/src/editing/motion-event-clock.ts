// Each part has one start event. References are independent of hierarchy and camera.
export interface TimedMotionPart {
  id: string
  startFrame?: number
  dependsOn?: { partId: string; offsetFrames: number }
}

/** Keep resolved clocks across edits. A clock changes only if its own start,
 * dependency, or an upstream start changed. No recursive stack is required. */
export class MotionEventClock {
  private events = new Map<string, TimedMotionPart>()
  private starts = new Map<string, number>()

  resolve(parts: readonly TimedMotionPart[]) {
    const events = new Map(parts.map((p) => [p.id, p]))
    const children = new Map<string, string[]>()
    const dirty = new Set<string>()
    for (const p of parts) {
      const previous = this.events.get(p.id)
      if (
        !previous ||
        previous.startFrame !== p.startFrame ||
        previous.dependsOn?.partId !== p.dependsOn?.partId ||
        previous.dependsOn?.offsetFrames !== p.dependsOn?.offsetFrames
      )
        dirty.add(p.id)
      if (p.dependsOn) {
        const source = p.dependsOn.partId
        if (!events.has(source)) throw new Error('不存在的事件目标 ' + source)
        const list = children.get(source) ?? []
        list.push(p.id)
        children.set(source, list)
      }
    }
    for (const id of dirty)
      for (const child of children.get(id) ?? []) dirty.add(child)
    const starts = new Map(this.starts)
    for (const key of starts.keys())
      if (!events.has(key) || dirty.has(key)) starts.delete(key)
    for (const id of dirty) {
      const path: TimedMotionPart[] = []
      const visiting = new Set<string>()
      let current = events.get(id)
      while (current && !starts.has(current.id)) {
        if (visiting.has(current.id))
          throw new Error('循环事件依赖 ' + current.id)
        visiting.add(current.id)
        path.push(current)
        current = current.dependsOn
          ? events.get(current.dependsOn.partId)
          : undefined
      }
      for (const p of path.reverse())
        starts.set(
          p.id,
          p.dependsOn
            ? starts.get(p.dependsOn.partId)! + p.dependsOn.offsetFrames
            : (p.startFrame ?? 0),
        )
    }
    this.events = events
    this.starts = starts
    return starts
  }
}
export function motionEventStarts(parts: readonly TimedMotionPart[]) {
  return new MotionEventClock().resolve(parts)
}
