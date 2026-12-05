import { EmperorError } from '../errors'
import { sourceFileFingerprint } from './workspace-inputs'
import type { ReferencePlan } from './reference-plan'
import type { VideoProject } from './types'

export async function requireReferenceVideo(
  root: string,
  project: VideoProject,
  plan: ReferencePlan,
) {
  const asset = project.assets.find(
    (a) => a.kind === 'video' && a.path === plan.referencePath,
  )
  if (!asset || !(await sourceFileFingerprint(root, asset)))
    throw new EmperorError(
      '参考片必须是本工程中可读取的视频素材。请从 referenceVideos 选择本机已导入的素材。',
      'edit_reference_invalid',
    )
  if (asset.duration !== null && plan.timeRange.end > asset.duration + 0.000001)
    throw new EmperorError('参考时段超出素材时长。', 'edit_reference_invalid')
  if (
    plan.targetScope.clipIds?.some(
      (id) => !project.clips.some((c) => c.id === id),
    )
  )
    throw new EmperorError(
      '参考计划含有不存在的目标片段。',
      'edit_reference_invalid',
    )
}
