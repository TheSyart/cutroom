import { realpath } from 'node:fs/promises'
import { z } from 'zod'
import type { VideoProject } from '../editing/types'
import { EmperorError } from '../errors'
import { readLinkedVideoReceipt } from '../media-gen/video-receipts'
import type { ResourceOriginal, ResourceSource } from './resource-library'

const visualReceipt = z.object({
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  provider: z.string().trim().min(1),
  model: z.string().optional(),
  prompt: z.string().optional(),
  generatedAt: z.string().optional(),
  receiptId: z.string().optional(),
})
type ProjectOrigin = Pick<
  ResourceSource,
  'projectId' | 'projectName' | 'assetId' | 'sceneId' | 'sceneName' | 'usage'
>

export interface VisualOriginalEvidence {
  kind: 'image' | 'video'
  originalPath: string
  receipt: z.infer<typeof visualReceipt>
  source: ProjectOrigin
  name: string
  purpose: string
}

/** Adapt independently identified provider output. The checksum must come
 * from the bound generator output, not from hashing a project rendition.
 * Some project PNGs have been padded or re-encoded even when dimensions match.
 * The library verifies the receipt against the actual bytes it publishes. */
export async function resolveGeneratedVisualOriginal(
  input: VisualOriginalEvidence,
): Promise<ResourceOriginal> {
  const { sha256, ...generation } = visualReceipt.parse(input.receipt)
  return {
    kind: input.kind,
    originalPath: await realpath(input.originalPath),
    expectedSha256: sha256,
    name: input.name,
    purpose: input.purpose,
    source: { ...input.source, ...generation },
  }
}

/** Join a project's linked generator output to Cutroom's own video receipt. */
export async function resolveProjectVideoOriginal(input: {
  stateRoot: string
  project: Pick<VideoProject, 'projectId' | 'name' | 'assets' | 'structure'>
  assetId: string
  sceneId?: string
  usage?: string
  name: string
  purpose: string
}): Promise<ResourceOriginal> {
  const { project, assetId, sceneId } = input
  const asset = project.assets.find((item) => item.id === assetId)
  const origin = asset?.origin
  const linked = asset?.linkedSource
  const receipt = await readLinkedVideoReceipt(input.stateRoot, linked)
  if (
    asset?.kind !== 'video' ||
    !linked ||
    !receipt ||
    origin?.kind !== 'generated' ||
    origin.receiptId !== receipt.receiptId ||
    origin.provider !== receipt.provider ||
    origin.operation !== receipt.operation ||
    (origin.sha256 && origin.sha256 !== receipt.sha256) ||
    (origin.taskId && origin.taskId !== receipt.taskId) ||
    (origin.model && origin.model !== receipt.model)
  )
    throw new EmperorError(
      '工程视频与生成器原件回执不匹配。',
      'resource_original_mismatch',
    )

  const sceneName = project.structure?.chapters
    .flatMap((chapter) => chapter.scenes)
    .find((scene) => scene.id === sceneId)?.title
  return resolveGeneratedVisualOriginal({
    kind: 'video',
    originalPath: linked.path,
    name: input.name,
    purpose: input.purpose,
    source: {
      projectId: project.projectId,
      projectName: project.name,
      assetId,
      sceneId,
      sceneName,
      usage: input.usage,
    },
    receipt: { ...receipt, generatedAt: receipt.createdAt },
  })
}
