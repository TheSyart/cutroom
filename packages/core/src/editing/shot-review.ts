import { plannedOverlap } from './shot-overlap'
import type { ShotDirection } from './shot-direction'
import type { CameraClip } from './camera-schema'
import { evaluateCameraClip } from './camera'
type Scene = { id: string; start: number; end: number; shot?: ShotDirection }

export function shotReviewHints(
  scenes: Scene[],
  cameras?: readonly CameraClip[],
) {
  const hints: {
    sceneId: string
    start: number
    end: number
    issue: string
    suggestion: string
  }[] = []
  const ordered = [...scenes].sort((a, b) => a.start - b.start)
  for (const [i, scene] of ordered.entries()) {
    const shot = scene.shot
    if (!shot) continue
    const add = (issue: string, suggestion: string) =>
      hints.push({
        sceneId: scene.id,
        start: scene.start,
        end: scene.end,
        issue,
        suggestion,
      })
    const b = shot.blocking
    const next = ordered[i + 1]?.shot?.blocking
    const beats = b?.beats
    if (b?.transferTo && next?.beats && next.beats[0]!.focus !== b.transferTo)
      add(
        '视线交接待复核',
        '下一镜开场焦点与计划交接的主体不同。复看切点前后的动作和视线。',
      )
    if (beats) {
      const camera = cameras?.find((c) => c.id === b.cameraId)
      if (cameras && b.cameraId && !camera)
        add('调度镜头已丢失', '绑定现有镜头或更新场面计划。')
      const depth = { front: 0, middle: 1, back: 2 }
      for (const [index, point] of beats.entries()) {
        const prior = beats[index - 1]
        const risk = prior && plannedOverlap(prior, point)
        if (risk) {
          const time = scene.start + (scene.end - scene.start) * risk.at
          add(
            '两次调度之间可能遮挡焦点',
            time.toFixed(3) +
              ' 秒附近，按计划位置直线推算，' +
              risk.subject +
              ' 可能挡住 ' +
              risk.focus +
              ' 至少一半。连看前后动作，检查接触点和结果是否可见。必要时调整前景路径或错开运镜。',
          )
        }
        const at = scene.start + (scene.end - scene.start) * point.at
        const label = at.toFixed(2) + ' 秒'
        const target = point.marks.find((m) => m.subjectId === point.focus)!
        for (const m of point.marks) {
          if (depth[m.depth] >= depth[target.depth] || point.occlusionReason)
            continue
          const dx = Math.max(
            0,
            Math.min(m.x + m.width, target.x + target.width) -
              Math.max(m.x, target.x),
          )
          const dy = Math.max(
            0,
            Math.min(m.y + m.height, target.y + target.height) -
              Math.max(m.y, target.y),
          )
          if (dx * dy >= target.width * target.height * 0.5) {
            add(
              '前景可能挡住焦点',
              label +
                '，' +
                m.subjectId +
                ' 与 ' +
                target.subjectId +
                ' 大幅重叠，回看遮挡是否服务揭示。',
            )
            break
          }
        }
        if (!camera) continue
        const pose = evaluateCameraClip(
          camera,
          point.at === 1 ? Math.max(scene.start, at - 1e-6) : at,
        )
        if (!pose) {
          add('调度与镜头时间不一致', label + ' 不在绑定镜头内。')
          continue
        }
        // Detect likely loss under a centered front-facing zoom. A projected
        // or tilted plane needs render review, not axis-aligned estimates.
        if (
          camera.target.kind !== 'main' ||
          pose.tiltX ||
          pose.tiltY ||
          pose.rotation ||
          pose.crop
        )
          continue
        const half = 0.5 / pose.zoom
        const center = (v: number) => Math.max(half, Math.min(1 - half, v))
        const x = center(pose.focusX),
          y = center(pose.focusY)
        if (
          target.x >= x + half ||
          target.x + target.width <= x - half ||
          target.y >= y + half ||
          target.y + target.height <= y - half
        )
          add(
            '计划焦点可能出画',
            label + '，核对 ' + target.subjectId + ' 的位置与镜头实际取景。',
          )
      }
    }
    if (
      shot.alternatives &&
      new Set(shot.alternatives.map((a) => a.staging.trim().replace(/\s/g, '')))
        .size === 1
    )
      add('候选调度相同', '试拍另一种空间关系或揭晓方式，再依据动态结果择优。')
    if (
      b?.proofAt !== undefined &&
      b.revealAt !== undefined &&
      b.revealAt < b.proofAt
    )
      add(
        '结论早于视觉证据',
        '复核是否需要先让动作完成，给观众时间推断，再揭晓答案。',
      )
    if (
      b &&
      [b.proofAt, b.revealAt].some(
        (t) => t !== undefined && (t < scene.start || t >= scene.end),
      )
    )
      add(
        '关键时段在镜头外',
        '核对工程时间与局部片段的起点，确认实际成片覆盖关键动作。',
      )
    if (shot.evidence.kind === 'unverified')
      add('待核实', shot.evidence.missing)
    if (shot.question && !shot.visibleAnswer)
      add('缺少可见答案', '回看片段，补出操作后的结果并留出辨认时间。')
    if (shot.form === 'card' && ordered[i - 1]?.shot?.form === 'card')
      add('连续说明卡', '回看两镜的重复信息，尝试用实际操作或结果替换后一张。')
    if (shot.form === 'hold' && !shot.holdReason)
      add(
        '停顿目的待核对',
        '确认是否用于阅读或情绪停顿，空等时缩短到下一个动作。',
      )
    if (shot.target && shot.gestureTarget && shot.gestureTarget !== shot.target)
      add(
        '手势落点不符',
        '回看手势指向「' +
          shot.gestureTarget +
          '」的时刻，校准到「' +
          shot.target +
          '」。',
      )
  }
  return hints
}
