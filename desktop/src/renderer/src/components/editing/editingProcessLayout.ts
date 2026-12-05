import type {
  EditingProcessNode,
  EditingProcessTree,
  ProjectStructureScene,
  ProjectStructureChapter,
  ResolvedStructureScene,
  VideoProject,
} from '@emperor/core/editing'

export const boardPrefix = 'cutroom-board:'

/** Fill only scenes which the agent has not yet materialized in the project. */
export function pendingProcessChapter(
  project: VideoProject,
  process?: EditingProcessTree,
): ProjectStructureChapter | undefined {
  if (!process) return
  const chapters = project.structure?.chapters ?? []
  const actual = chapters.flatMap((ch) => ch.scenes)
  const plans = chapters.length && !process.planning ? [] : [...process.boards]
  for (const work of process.nodes) {
    if (
      work.scope !== 'scene' ||
      work.state === 'done' ||
      work.state === 'stopped' ||
      !work.sceneName ||
      work.start === undefined ||
      plans.some(
        (p) =>
          p.name === work.sceneName || Math.abs(p.start - work.start!) < 0.05,
      )
    )
      continue
    // An unplanned scene can still receive a process branch as soon as authoring starts.
    plans.push({
      name: work.sceneName,
      start: work.start,
      duration: work.duration ?? 0,
      intent: work.body,
    })
  }
  const missing: ProjectStructureScene[] = []
  plans.forEach((p, index) => {
    if (
      actual.some(
        (s) =>
          s.title === p.name ||
          (s.anchor.kind === 'timeline_range' &&
            Math.abs(s.anchor.start - p.start) < 0.05 &&
            Math.abs(s.anchor.end - p.start - p.duration) < 0.05),
      )
    )
      return
    missing.push({
      id: boardPrefix + index,
      code: String(index + 1).padStart(2, '0'),
      title: p.name,
      summary: p.intent,
      anchor: {
        kind: 'timeline_range',
        start: p.start,
        end: p.start + p.duration,
      },
    })
  })
  if (missing.length)
    return {
      id: boardPrefix + 'chapter',
      code: '分镜',
      title: '已批准分镜',
      scenes: missing,
    }
}

export function sceneForProcess(
  node: EditingProcessNode,
  scenes: ResolvedStructureScene[],
) {
  if (node.scope !== 'scene') return
  return (
    scenes.find((s) => s.id === node.sceneId) ??
    scenes.find((s) => s.motionNodes.some((m) => m.id === node.sceneId)) ??
    scenes.find(
      (s) =>
        s.title === node.sceneName &&
        (node.start === undefined || Math.abs(s.start - node.start) < 0.05),
    ) ??
    scenes.find(
      (s) =>
        node.start !== undefined && node.start >= s.start && node.start < s.end,
    )
  )
}
