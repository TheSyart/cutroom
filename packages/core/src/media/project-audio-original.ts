import { realpath } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { z } from 'zod'
import type { VideoProject } from '../editing/types'
import { isPathWithin } from '../util/paths'
import type { GeneratedResourceLibrary } from './resource-library'

const sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const receiptSchema = z.object({
  receiptId: z.string().min(1),
  path: z.string().min(1),
  sha256,
  provider: z.string().min(1),
  model: z.string().optional(),
  scene: z.string().optional(),
  action: z.string().optional(),
  cloud: z.object({
    ok: z.literal(true),
    rawPath: z.string().min(1),
    rawSha256: sha256,
    provider: z.string().optional(),
    model: z.string().optional(),
    sha256: sha256.optional(),
    time: z.string().optional(),
    prompt: z.string().optional(),
  }),
})

/**
 * Maps a production receipt for an edited sound to its generator output.
 * The asset digest identifies the edit. importOriginal verifies the separate
 * raw digest against the bytes it actually commits to the shared library.
 */
export async function resolveProjectAudioOriginal(input: {
  projectRoot: string
  project: Pick<VideoProject, 'projectId' | 'name' | 'assets' | 'structure'>
  assetId: string
  receipt: unknown
  name: string
  purpose: string
}): Promise<Parameters<GeneratedResourceLibrary['importOriginal']>[0]> {
  const { project, assetId } = input
  const asset = project.assets.find((item) => item.id === assetId)
  const origin = asset?.origin
  const receipt = receiptSchema.parse(input.receipt)
  const raw = receipt.cloud
  if (
    asset?.kind !== 'audio' ||
    origin?.kind !== 'generated' ||
    origin.receiptId !== receipt.receiptId ||
    origin.provider !== receipt.provider ||
    origin.sha256 !== receipt.sha256 ||
    asset.path !== receipt.path ||
    (raw.provider && raw.provider !== receipt.provider) ||
    (raw.sha256 && raw.sha256 !== raw.rawSha256) ||
    new Set([origin.model, receipt.model, raw.model].filter(Boolean)).size > 1
  ) {
    throw new Error('工程音效与生成回执不匹配。')
  }
  const root = await realpath(input.projectRoot)
  const path = resolve(root, raw.rawPath)
  if (isAbsolute(raw.rawPath) || !isPathWithin(path, root)) {
    throw new Error('音效原文件必须位于来源工程内。')
  }
  const originalPath = await realpath(path)
  if (!isPathWithin(originalPath, root)) {
    throw new Error('音效原文件必须位于来源工程内。')
  }
  const scene = project.structure?.chapters
    .flatMap((chapter) => chapter.scenes)
    .find((item) => item.id === receipt.scene)
  return {
    kind: 'audio',
    originalPath,
    expectedSha256: raw.rawSha256,
    name: input.name,
    purpose: input.purpose,
    source: {
      projectId: project.projectId,
      projectName: project.name,
      assetId,
      sceneId: receipt.scene,
      sceneName: scene?.title,
      usage: receipt.action,
      provider: receipt.provider,
      model: raw.model ?? receipt.model ?? origin.model,
      generatedAt: raw.time,
      prompt: raw.prompt,
      receiptId: receipt.receiptId,
    },
  }
}
