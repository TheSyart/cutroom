import { applyVideoProjectCommand } from './commands'
import type { VideoProject, VideoProjectCommand } from './types'

type Change = [path: string[], previous: unknown, next: unknown]

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

// Compare entities by ID so a concurrent insertion doesn't shift every array index.
function changes(
  before: unknown,
  after: unknown,
  path: string[],
  out: Change[],
) {
  if (before === after) return
  if (Array.isArray(before) && Array.isArray(after)) {
    if (
      [...before, ...after].every(
        (item: unknown) => record(item) && typeof item.id === 'string',
      )
    ) {
      const byId = (items: { id: string }[]) =>
        Object.fromEntries(items.map((item) => [item.id, item]))
      changes(byId(before), byId(after), path, out)
      return
    }
    if (JSON.stringify(before) === JSON.stringify(after)) return
  } else if (record(before) && record(after)) {
    for (const key of [
      ...new Set([...Object.keys(before), ...Object.keys(after)]),
    ].sort())
      changes(before[key], after[key], [...path, key], out)
    return
  }
  out.push([path, before, after])
}

/** Re-run the actual command on both revisions and require identical writes, including old values. */
export function canReplayCommand(
  base: VideoProject,
  latest: VideoProject,
  command: VideoProjectCommand,
  fps?: number,
): boolean {
  if (base.projectId !== latest.projectId) return false
  const prefix = globalThis.crypto.randomUUID()
  const effect = (project: VideoProject) => {
    let index = 0
    const next = applyVideoProjectCommand(
      project,
      command,
      () => prefix + '-' + ++index,
      fps,
    ).project
    const result: Change[] = []
    // Old projects omit these empty collections; both representations have the same semantics.
    const normalized = (p: VideoProject) => ({
      ...p,
      annotations: p.annotations ?? [],
      cameraClips: p.cameraClips ?? [],
      motionScenes: p.motionScenes ?? [],
      pictureTransitions: p.pictureTransitions ?? [],
    })
    changes(normalized(project), normalized(next), [], result)
    return JSON.stringify(result)
  }
  try {
    return effect(base) === effect(latest)
  } catch {
    return false
  }
}
