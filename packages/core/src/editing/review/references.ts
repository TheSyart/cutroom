import { safeWorkspaceFile } from '../workspace-inputs'
import { portableDigest } from '../project-layout'
import type { Context } from './task-schema'
import type { CreativeBrief } from './creative-schema'

export async function referenceFile(
  ctx: Context,
  ref: NonNullable<CreativeBrief['references']>[number],
) {
  const asset = ctx.project.assets.find(
    (a) => a.id === ref.assetId && a.kind === 'video',
  )
  if (!asset?.duration || !ref.sha256 || ref.viewed.end > asset.duration) return
  const path = await safeWorkspaceFile(ctx.projectPath, asset.path)
  if (path && (await portableDigest(path)) === ref.sha256) return path
}

// Discovery does not confer permission to transmit a file or credit for watching it.
export async function findReferences(ctx: Context, query = '', offset = 0) {
  const words = [
    ...new Set(
      query
        .normalize('NFKC')
        .toLowerCase()
        .split(/[\s、，,]+/u)
        .filter(Boolean),
    ),
  ]
  const matches = ctx.project.assets
    .filter(
      (a) => a.kind === 'video' && a.duration && !a.id.startsWith('take-'),
    )
    .map((asset) => {
      const name = asset.displayName.normalize('NFKC').toLowerCase()
      return { asset, matched: words.filter((w) => name.includes(w)) }
    })
    .sort(
      (a, b) =>
        b.matched.length - a.matched.length ||
        a.asset.id.localeCompare(b.asset.id),
    )
  const candidates = []
  for (const { asset, matched } of matches.slice(offset, offset + 8)) {
    const path = await safeWorkspaceFile(ctx.projectPath, asset.path)
    const sha256 = path && (await portableDigest(path))
    candidates.push({
      assetId: asset.id,
      name: asset.displayName,
      matched,
      duration: asset.duration,
      sha256,
      available: !!sha256,
      viewed: false,
    })
  }
  return {
    candidates,
    total: matches.length,
    nextOffset: offset + 8 < matches.length ? offset + 8 : undefined,
    guidance:
      '按素材名相关度列出工程内视频。请实际观看后记录区间、方法、适用边界。另见 artifacts role reference。',
  }
}
