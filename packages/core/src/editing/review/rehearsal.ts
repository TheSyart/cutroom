import { z } from 'zod'

// A cue to try a different composition, never a vote on creative merit.
// Measure contours and the distribution of movement separately. Two edits
// can tell a different story while drawing on the same spatial layout.
export const width = 64,
  height = 36,
  cells = 8 * 6,
  bands = 8
const profile = z
  .array(z.number().int().nonnegative().max(255))
  .length(cells * bands)
const fraction = z.number().min(0).max(1)
const count = z.number().int().nonnegative().max(24000)
const motionBand = z.strictObject({
  firstFrame: count,
  startSeconds: z.number().nonnegative().optional(),
  peakSeconds: z.number().nonnegative().optional(),
  frames: count,
  activeFrames: count,
  meanChanged: fraction,
  peakChanged: fraction,
  bounds: z
    .strictObject({
      x: fraction,
      y: fraction,
      width: fraction,
      height: fraction,
    })
    .optional(),
})
export const rehearsalSchema = z.strictObject({
  edges: profile,
  changes: profile,
  motion: z.array(motionBand).length(bands).optional(),
})
export type Trace = z.infer<typeof rehearsalSchema>
type Pilot = {
  versionId: string
  pilotId?: string
  directionVersion?: number
  locator?: { start: number; length: number }
  rehearsal?: Trace
}

function overlap(a: number[], b: number[]) {
  let common = 0,
    l = 0,
    r = 0
  for (const [i, x] of a.entries()) {
    common += Math.sqrt(x * b[i]!)
    l += x
    r += b[i]!
  }
  return l && r ? common / Math.sqrt(l * r) : 0
}

export function rehearsalHints(versions: Pilot[]) {
  const pilots = versions
    .filter((v) => v.pilotId && v.locator && v.rehearsal)
    .slice(-6)
  const pairs = pilots.flatMap((a, i) =>
    pilots.slice(i + 1).flatMap((b) => {
      if (
        a.pilotId === b.pilotId ||
        a.directionVersion !== b.directionVersion ||
        a.locator!.start !== b.locator!.start ||
        a.locator!.length !== b.locator!.length
      )
        return []
      const layout = overlap(a.rehearsal!.edges, b.rehearsal!.edges)
      const movement = overlap(a.rehearsal!.changes, b.rehearsal!.changes)
      if (!layout) return []
      return [
        {
          versions: [a.versionId, b.versionId],
          span: [a.directionVersion, a.locator!.start, a.locator!.length].join(
            '/',
          ),
          layout,
          movement,
        },
      ]
    }),
  )
  return pairs.flatMap(({ versions, span, layout, movement }) => {
    const alternatives = pairs.filter((p) => p.span === span)
    if (layout < 0.9) {
      // With three or more takes, direct the editor to the closest pair,
      // even if none is close enough for a near-duplicate warning.
      if (
        alternatives.length < 3 ||
        alternatives.some((p) => p.layout > layout) ||
        alternatives.filter((p) => p.layout === layout).length !== 1
      )
        return []
      return [
        {
          versions,
          observation: '同一时段的试拍中，这两版的画面轮廓分布最接近。',
          suggestion:
            '对照其他拍法连看，确认它们各自在什么时刻改变了观众的理解。',
        },
      ]
    }
    return [
      {
        versions,
        observation:
          movement >= 0.9
            ? '画面轮廓与运动区域都接近。对看是否只改了配色、文字或表层动效。'
            : '画面轮廓分布接近。对看动作是否真正改变了观众发现结果的方式。',
        suggestion:
          '若叙事效果也相同，换观察位置、前后景关系或揭示顺序再试拍。刻意复现时保留并说明理由。',
      },
    ]
  })
}

// Frame indices, not seconds. In particular, a variable rate input need not
// spend the same amount of time on each eighth of its decoded frames.
export function motionReview(versions: Pilot[]) {
  const last = versions.filter((v) => v.pilotId && v.locator).at(-1)
  if (!last?.locator || !last.rehearsal?.motion) return undefined
  const motion = last.rehearsal.motion
  return {
    versionId: last.versionId,
    locator: { start: last.locator.start, length: last.locator.length },
    bands: motion.filter((b) => b.frames),
    guide:
      '按解码帧分八段，首帧编号 0。startSeconds 是段起点，peakSeconds 是首次变化峰值，两者均按样片首帧起算，未核实时间戳时省略。64×36 灰度图相邻帧亮度差超过 12 且至少 3 个像素变化才记为活动帧。meanChanged 和 peakChanged 表示变化面积占画面的均值与峰值，bounds 是横纵各去掉两端约 5% 变化点后的归一化范围。对照连播检查关键动作能否辨认，区分主体、运镜、光线与切镜。静止可有意为之，不能据此打分。',
  }
}
