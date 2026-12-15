import { shotReviewHints } from './shot-review'
import { describe, it, expect } from 'vitest'
import { CAMERA_IDENTITY } from './camera'
import { shotDirectionSchema } from './shot-direction'
const target = {
  subjectId: 'a',
  depth: 'back',
  x: 0.04,
  y: 0.1,
  width: 0.2,
  height: 0.2,
}
const blocker = { ...target, subjectId: 'b', depth: 'front' }
const point = { at: 0, focus: 'a', marks: [target, blocker], action: 'move' }
const shot = (focus = 'a', reason?: string) =>
  shotDirectionSchema.parse({
    evidence: { kind: 'illustration', label: 'illustration' },
    subject: 'a',
    action: 'move',
    blocking: {
      subjectId: 'a',
      focus: 'a',
      arrival: 'b',
      cameraId: 'c',
      transferTo: 'b',
      beats: [
        { ...point, focus, occlusionReason: reason },
        { ...point, at: 1, focus: 'b' },
      ],
    },
  })
describe('planned staging', () => {
  it('finds foreground collisions, lost subjects and mismatched handoffs', () => {
    const state = { ...CAMERA_IDENTITY, zoom: 4, focusX: 0.8 }
    const hints = shotReviewHints(
      [
        { id: '1', start: 0, end: 1, shot: shot() },
        { id: '2', start: 1, end: 2, shot: shot() },
      ],
      [
        {
          id: 'c',
          start: 0,
          end: 2,
          from: state,
          to: state,
          easing: 'linear',
          enter: 0,
          exit: 0,
          target: { kind: 'main' },
        },
      ],
    )
    expect(hints.map((h) => h.issue)).toEqual(
      expect.arrayContaining([
        '前景可能挡住焦点',
        '视线交接待复核',
        '计划焦点可能出画',
      ]),
    )
  })
  it('keeps intentional occlusion and valid transfers', () => {
    expect(
      shotReviewHints([
        { id: '1', start: 0, end: 1, shot: shot('a', 'reveal') },
        { id: '2', start: 1, end: 2, shot: shot('b') },
      ]),
    ).toEqual([])
  })
  it('rejects coincident beats and missing focus', () => {
    expect(() => shot('missing')).toThrow()
    const s = shot()
    s.blocking!.beats![1]!.at = 0
    expect(shotDirectionSchema.safeParse(s).success).toBe(false)
  })
})

describe('between-beat visibility', () => {
  function motion() {
    const s = shot()
    const beats = s.blocking!.beats!
    for (const [i, b] of beats.entries()) {
      b.focus = 'a'
      b.at = i ? 0.8 : 0.2
      b.marks[0]!.x = 0.327
      b.marks[0]!.width = 0.003
      b.marks[1]!.x = i ? 0.75 : 0.05
      b.marks[1]!.width = 0.003
    }
    return { id: 'moving', start: 10, end: 20, shot: s }
  }
  it('detects a brief crossing away from the midpoint and maps it to project time', () => {
    const h = shotReviewHints([motion()])
    expect(h).toHaveLength(1)
    expect(h[0]?.suggestion).toContain('14.374 秒')
  })
  it('does not infer depth changes, missing tracks, deliberate wipes or a new focal subject', () => {
    for (const mode of ['depth', 'missing', 'reason', 'focus', 'offset']) {
      const s = motion()
      const beat = s.shot.blocking!.beats![1]!
      if (mode === 'depth') beat.marks[1]!.depth = 'back'
      if (mode === 'missing') beat.marks.pop()
      if (mode === 'reason') beat.occlusionReason = 'wipe'
      if (mode === 'focus') beat.focus = 'b'
      if (mode === 'offset') beat.marks[1]!.y = 0.76
      expect(shotReviewHints([s])).toEqual([])
    }
  })
})
