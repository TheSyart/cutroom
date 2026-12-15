import { randomUUID } from 'node:crypto'
import { EmperorError } from '../../errors'
import { projectOperation } from '../mcp-operation'
import type { MotionScene } from '../motion-schema'
import type { VideoProject } from '../types'
import { hash } from './recipe'
import { enabled } from './jobs'
export const ownerKey = (session: string, project: VideoProject) =>
  hash(
    JSON.stringify([
      session,
      projectOperation.getStore()?.externalScope ?? '',
      project.projectId,
      project.revision,
    ]),
  )
type Instance = {
  scene: MotionScene
  owner: string
  runId?: string
  generation?: number
  expires: number
  valid: () => boolean
}
const instances = new Map<string, Instance>()
export function issueInstance(
  owner: string,
  scene: MotionScene,
  valid: () => boolean,
  runId?: string,
  generation?: number,
) {
  const instanceId = randomUUID()
  if (instances.size >= 100) instances.delete(instances.keys().next().value!)
  instances.set(instanceId, {
    owner,
    scene,
    valid,
    runId,
    generation,
    expires: Date.now() + 900000,
  })
  return {
    instanceId,
    begin: {
      sceneId: scene.id,
      name: scene.name,
      story: scene.story,
      mode: scene.mode,
      startFrame: scene.startFrame,
      durationFrames: scene.durationFrames,
      expectedVersion: 0,
      assets: scene.assets,
      cues: scene.cues,
      style: scene.style,
      defs: scene.defs,
      background: scene.background,
      designBrief: scene.designBrief,
    },
    objectIds: scene.objects.map((o) => o.id),
  }
}
// Resolve under MotionAuthoring's existing session lock, then use its normal
// inspection, approval, draft generation and atomic upsert/undo path.
export function resolveInstance(
  id: string,
  session: string,
  target: { project: VideoProject; runId?: string; generation?: number },
  candidate: MotionScene,
) {
  const i = instances.get(id)
  if (
    !enabled('audition') ||
    !i ||
    Date.now() > i.expires ||
    i.owner !== ownerKey(session, target.project) ||
    target.runId !== i.runId ||
    target.generation !== i.generation ||
    !i.valid()
  )
    throw new EmperorError('实例已失效。', 'stale_revision')
  const s = i.scene
  if (
    s.id !== candidate.id ||
    s.startFrame !== candidate.startFrame ||
    s.durationFrames !== candidate.durationFrames ||
    candidate.sourceInFrame ||
    s.mode !== candidate.mode ||
    s.style !== candidate.style ||
    s.defs !== candidate.defs ||
    s.background !== candidate.background ||
    JSON.stringify(s.cues ?? []) !== JSON.stringify(candidate.cues ?? []) ||
    JSON.stringify(s.assets ?? []) !== JSON.stringify(candidate.assets ?? [])
  )
    throw new EmperorError(
      '请使用准备结果中的 begin 参数。',
      'missing_dependency',
    )
  return structuredClone(s.objects)
}
