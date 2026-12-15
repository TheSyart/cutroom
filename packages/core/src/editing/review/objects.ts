import { visitAssetUses } from '../structure-facts'
import { readOriginalProof } from '../../media/resource-proof'
import { pilotSource } from './objects-source'
import { fail, type Context, type Task } from './task-schema'
import {
  assetHash,
  inventory,
  gaps,
  requireCurrentObject,
} from './object-registry'
export {
  registerObjectsSchema,
  objectRecordSchema,
  registerObjects,
  requireCurrentObject,
} from './object-registry'
export async function checkObjects(
  ctx: Context,
  task: Task,
  clipIds?: readonly string[],
  sceneIds?: readonly string[],
) {
  const { checkUsedAssets, requireObjectReview } = await import('./asset-check')
  const p = ctx.project,
    used = new Set<string>(),
    scenes = new Set<string>()
  const scope = (id: string) => !sceneIds || sceneIds.includes(id)
  const unresolved = visitAssetUses(p, (u) => {
    if (
      u.kind === 'clip'
        ? !clipIds || clipIds.includes(u.clipId)
        : scope(u.motionSceneId)
    )
      used.add(u.assetId)
  })
  for (const s of p.motionScenes ?? [])
    if (s.anchor?.status !== 'lost' && scope(s.id)) scenes.add(s.id)
  for (const clip of p.clips)
    if (
      (!clipIds || clipIds.includes(clip.id)) &&
      p.production?.pilots.some(
        (x) => x.clipId === clip.id || clip.assetId === 'take-' + x.sha256,
      )
    )
      scenes.add(clip.id)
  for (const u of unresolved)
    if (scope(u.motionSceneId))
      fail(
        '动态引用未解析：' + u.motionSceneId + '/' + u.objectId,
        'resource_review_required',
      )
  for (const id of scenes) {
    const inv = await inventory(ctx, id)
    const records = (task.objects ?? []).filter((o) => o.sceneId === id)
    const issues = gaps(id, inv, records)
    if (issues.length) fail(issues.join('；'), 'resource_review_required')
    for (const o of records) {
      await requireCurrentObject(ctx, o, inv)
      await requireObjectReview(ctx, task, o)
    }
  }
  for (const asset of p.assets) {
    if (
      !used.has(asset.id) ||
      !(
        asset.origin?.kind === 'generated' ||
        asset.generation ||
        asset.libraryResourceId ||
        task.assetChecks?.some((c) => c.assetId === asset.id)
      )
    )
      continue
    const sha = await assetHash(ctx, asset.id)
    const pilot = p.production?.pilots.find(
      (x) => 'take-' + x.sha256 === asset.id,
    )
    const dependency = pilot
      ? (await pilotSource(ctx, pilot.id)).dependency
      : sha
    if (
      asset.libraryResourceId &&
      asset.linkedSource &&
      !task.assetChecks?.some((c) => c.self.sha256 === sha)
    ) {
      const proof = await readOriginalProof(asset.linkedSource.path, sha).catch(
        () => undefined,
      )
      if (proof) continue
    }
    checkUsedAssets(
      task,
      new Map([[asset.displayName + ' (' + asset.id + ')', sha]]),
      dependency,
    )
  }
}
