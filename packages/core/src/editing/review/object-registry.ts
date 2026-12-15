import { realpath } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { resolveLinkedVideo } from '../linked-media'
import { z } from 'zod'
import { motionAssetKeys } from '../motion-asset-uses'
import { portableDigest } from '../project-layout'
import { reviewStandard } from '../../media/resource-proof'
import {
  pilotInventory,
  pilotSource,
  scriptReferences,
  verifyViews,
} from './objects-source'
import { digest, fail, type Context } from './task-schema'

export { registerObjectsSchema, objectRecordSchema } from './objects-schema'
import { registerObjectsSchema, objectRecordSchema } from './objects-schema'
type Declaration = z.infer<typeof registerObjectsSchema>['objects'][number]
type RecordItem = z.infer<typeof objectRecordSchema>
type Inventory = {
  roots: string[]
  dynamic: string[]
  parts: Map<string, string[]>
  content: Map<string, string>
  source?: string
}
// Only follow project links already registered with the media importer.
export async function reviewAssetPath(ctx: Context, id: string) {
  const asset = ctx.project.assets.find((a) => a.id === id)
  if (!asset) fail('找不到依赖素材：' + id, 'resource_review_stale')
  if (asset.linkedSource) {
    const path = await resolveLinkedVideo(ctx.projectPath, asset)
    if (!path || path !== asset.linkedSource.path)
      fail('素材链接已变化。', 'resource_review_stale')
    return path
  }
  const path = resolve(ctx.projectPath, asset.path)
  if (
    asset.libraryResourceId ||
    !path.startsWith(ctx.projectPath + sep) ||
    (await realpath(path).catch(() => null)) !== path
  )
    fail('素材路径无效。', 'resource_review_stale')
  return path
}
export async function assetHash(ctx: Context, id: string) {
  const path = await reviewAssetPath(ctx, id)
  const asset = ctx.project.assets.find((a) => a.id === id)!
  const sha = await portableDigest(path)
  if (!sha || (asset.linkedSource && asset.linkedSource.sha256 !== sha))
    fail('原件缺失或摘要变化：' + asset.displayName, 'resource_review_stale')
  return sha
}
export async function inventory(
  ctx: Context,
  sceneId: string,
): Promise<Inventory> {
  const p = ctx.project
  const scene = p.motionScenes?.find(
    (s) => s.id === sceneId && s.anchor?.status !== 'lost',
  )
  const parts = new Map<string, string[]>(),
    content = new Map<string, string>()
  const roots: string[] = [],
    dynamic: string[] = []
  if (!scene) {
    const clip = p.clips.find((c) => c.id === sceneId)
    const pilot = p.production?.pilots.find(
      (x) => x.clipId === sceneId || clip?.assetId === 'take-' + x.sha256,
    )
    if (!pilot || !clip || clip.assetId !== 'take-' + pilot.sha256)
      fail(
        '登记目标不是当前动效或已采用的试拍：' + sceneId,
        'resource_review_stale',
      )
    const refs = await pilotInventory(ctx, pilot.id)
    return { ...refs, source: refs.dependency }
  }
  const texture = async (key: string) => {
    const ref = scene.assets?.find((x) => x.key === key)
    if (!ref) fail('动效引用未解析：' + key, 'resource_review_required')
    return [key, ref.sourceTime, await assetHash(ctx, ref.assetId)]
  }
  const nodes = scene.scene3d?.parts ?? []
  for (const parent of nodes.filter((x) => !x.parentId)) {
    const tree = [parent]
    for (const item of tree)
      tree.push(...nodes.filter((n) => n.parentId === item.id))
    roots.push(parent.id)
    parts.set(
      parent.id,
      tree.slice(1).map((x) => x.id),
    )
    const model = await Promise.all(
      tree.map(async (node) => {
        const {
          position,
          rotation,
          scale,
          visible,
          keyframes: _keyframes,
          startFrame: _startFrame,
          dependsOn: _dependsOn,
          ...shape
        } = node
        const key = shape.material?.textureAssetKey
        return [
          shape,
          node === parent ? null : [position, rotation, scale, visible],
          key ? await texture(key) : null,
        ]
      }),
    )
    content.set(parent.id, digest(model))
  }
  for (const object of scene.objects) {
    const refs = scriptReferences(object.draw + '\n' + object.html)
    dynamic.push(...refs.dynamic)
    const { keys, unresolved } = motionAssetKeys(object)
    if (unresolved) dynamic.push(object.id + ':' + unresolved)
    const dependencies = await Promise.all([...keys].map(texture))
    if (
      !refs.roots.length &&
      !/\b(?:THREE|WebGL2?RenderingContext|webgl2?|BABYLON|Object3D|Mesh|GLTFLoader)\b/i.test(
        object.draw + '\n' + object.html,
      )
    )
      continue
    for (const ref of refs.roots.length ? refs.roots : [object.id]) {
      roots.push(ref)
      content.set(
        ref,
        digest([
          object.html,
          object.draw,
          scene.defs,
          scene.style,
          dependencies,
        ]),
      )
      if (!refs.roots.length)
        parts.set(
          ref,
          (object.parts ?? []).map((p) => p.id),
        )
    }
  }
  return { roots, dynamic, parts, content }
}
async function bind(
  ctx: Context,
  item: Declaration,
  inv: Inventory,
): Promise<RecordItem> {
  const {
    pilot,
    source,
    dependency: viewDigest,
  } = await pilotSource(ctx, item.viewPilotId)
  const frames = Object.values(item.views).map((t) =>
    Math.floor(t * source.fps),
  )
  if (
    new Set(frames).size !== 3 ||
    Object.values(item.views).some((t) => t >= pilot.duration)
  )
    fail(
      '正面、侧面、背面须对应单体试拍内三个不同的实际帧。',
      'resource_review_required',
    )
  const sourceDigest = inv.content.get(item.reference) ?? inv.source
  if (!sourceDigest)
    fail('对象引用未解析：' + item.reference, 'resource_review_required')
  const dependency = digest([
    sourceDigest,
    item.reference,
    item.role,
    item.parts ?? [],
    viewDigest,
    item.views,
  ])
  return {
    ...item,
    sourceDigest,
    viewDigest,
    dependency,
    standard: reviewStandard,
    sha256: pilot.sha256,
  }
}
export function gaps(sceneId: string, inv: Inventory, items: Declaration[]) {
  const missing = inv.roots.filter(
    (root) => !items.some((x) => x.reference === root),
  )
  const issues = [
    ...missing.map((x) => '漏登记 ' + x),
    ...inv.dynamic.map((x) => '动态引用未解析 ' + x),
  ]
  if (inv.source && !inv.roots.length)
    issues.push(
      '制作源无法判定对象归属，请补充 object/instance 绑定或可识别的对象名',
    )
  const claimed = new Set<string>()
  for (const x of items) {
    if (!inv.roots.includes(x.reference)) issues.push('未知引用 ' + x.reference)
    for (const key of [x.reference, ...(x.parts ?? [])]) {
      if (claimed.has(key)) issues.push('归属重复 ' + key)
      claimed.add(key)
    }
    for (const part of inv.parts.get(x.reference) ?? [])
      if (!x.parts?.includes(part)) issues.push('未登记零件 ' + part)
    if (x.parts?.some((k) => inv.roots.includes(k)))
      issues.push('独立根不能归入零件或装饰组 ' + x.id)
  }
  if (
    items.length &&
    items.every((x) => x.role === 'decoration') &&
    items.length > 1
  )
    issues.push('需单独登记主体')
  return issues.map((x) => sceneId + '：' + x)
}
export async function registerObjects(
  ctx: Context,
  input: z.infer<typeof registerObjectsSchema>,
) {
  const { update, own } = await import('./tasks')
  const { expectedRevision, preview, objects } =
    registerObjectsSchema.parse(input)
  if (expectedRevision !== ctx.project.revision)
    fail('工程已变化，请重新读取。', 'revision_conflict')
  return update(ctx, async (db) => {
    const task = own(ctx, db)
    const scenes = new Set(objects.map((o) => o.sceneId))
    const keep = (task.objects ?? []).filter((x) => !scenes.has(x.sceneId))
    const records: RecordItem[] = []
    const issues: string[] = []
    for (const sceneId of scenes) {
      const inv = await inventory(ctx, sceneId)
      const group = objects.filter((o) => o.sceneId === sceneId)
      issues.push(...gaps(sceneId, inv, group))
      for (const o of group) {
        const item = await bind(ctx, o, inv)
        await verifyViews(
          ctx,
          o.viewPilotId,
          o.reference,
          Object.values(o.views),
        )
        records.push(item)
      }
    }
    const combined = [...keep, ...records]
    if (new Set(combined.map((o) => o.id)).size !== combined.length)
      fail('完整对象 ID 重复。')
    for (const o of records)
      if (
        combined.some(
          (x) =>
            x.id !== o.id &&
            x.sha256 === o.sha256 &&
            x.dependency !== o.dependency,
        )
      )
        fail('不同主体不能共用同一份单体试拍。', 'resource_review_required')
    if (!preview) task.objects = combined
    return {
      preview: !!preview,
      objects: records,
      issues,
      revision: expectedRevision,
    }
  })
}

export async function requireCurrentObject(
  ctx: Context,
  o: RecordItem,
  inv?: Inventory,
) {
  const current = await bind(ctx, o, inv ?? (await inventory(ctx, o.sceneId)))
  if (
    o.standard !== reviewStandard ||
    current.dependency !== o.dependency ||
    current.sha256 !== o.sha256 ||
    current.viewDigest !== o.viewDigest ||
    current.sourceDigest !== o.sourceDigest
  )
    fail('对象或依赖变化，请重新登记：' + o.id, 'resource_review_stale')
}
