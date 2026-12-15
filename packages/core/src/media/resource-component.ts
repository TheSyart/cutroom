import { proofSchema, verifyProof, type OriginalProof } from './resource-proof'
import { constants } from 'node:fs'
import {
  copyFile,
  rm,
  mkdir,
  readFile,
  readdir,
  realpath,
} from 'node:fs/promises'
import { join, relative } from 'node:path'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  blob,
  checkout,
  inScratchCopy,
  storeFile,
  verifyVersion,
  versionOf,
} from '../editing/production/files'
import { productionSchema } from '../editing/production/schema'
import { digest, fail, type Context } from '../editing/review/task-schema'
import { portableDigest } from '../editing/project-layout'
import { writeJsonAtomic } from '../store/atomic-json'
import {
  resourceReview,
  reviewStatus,
  verifyReview,
  type ResourceReview,
} from './resource-review'

const hash = z.string().regex(/^[0-9a-f]{64}$/)
const manifest = z.strictObject({
  componentId: hash,
  proof: proofSchema.optional(),
  name: z.string().min(1),
  projectId: z.string().min(1),
  projectName: z.string().min(1),
  pilotId: z.string().min(1),
  review: resourceReview,
  source: productionSchema.shape.sources.element,
  render: z.strictObject({
    start: z.number().nonnegative(),
    end: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
  }),
})
type Component = z.infer<typeof manifest>
const key = (c: Omit<Component, 'componentId'>) =>
  digest([
    c.source.engine,
    c.source.entry,
    c.source.fps,
    c.source.head,
    c.render,
    c.review.sha256,
  ])
const summary = (c: Component) => ({
  componentId: c.componentId,
  verified: !!c.proof,
  name: c.name,
  engine: c.source.engine,
  version: c.source.head,
  previewSha256: c.review.sha256,
})

export class ResourceComponents {
  constructor(private readonly root: string) {}
  private file(id: string) {
    return join(this.root, 'components', hash.parse(id) + '.json')
  }
  async collect(
    ctx: Context,
    pilotId: string,
    review: ResourceReview,
    signal?: AbortSignal,
    proof?: OriginalProof,
  ) {
    const p = ctx.project.production
    const pilot = p?.pilots.find((x) => x.id === pilotId)
    const source = p?.sources.find((x) => x.id === pilot?.sourceId)
    if (!source || !pilot || !['blender', 'remotion'].includes(source.engine))
      fail('只支持具备独立渲染器的 Blender 或 Remotion 试拍。')
    verifyReview(review, pilot.sha256)
    if (reviewStatus(review) !== 'passed') fail('该试拍尚未通过可复用性复核。')
    const version = versionOf(source, pilot.version)
    if (version.id !== digest([version.files, version.bindings]))
      fail('制作版本指纹不符。')
    const { start, end, width, height } = pilot
    const input = {
      name: pilot.concept,
      projectId: ctx.project.projectId,
      projectName: ctx.project.name,
      pilotId,
      review,
      source: { ...source, head: version.id, versions: [version] },
      render: { start, end, width, height },
    }
    const componentId = key(input)
    if (proof) verifyProof(proof, review.sha256, componentId)
    const record = manifest.parse({ ...input, componentId, proof })
    await mkdir(this.root, { recursive: true, mode: 0o700 })
    const root = await realpath(this.root)
    // The renderer receives only declared dependencies in a new library checkout.
    // Neither external JS nor an arbitrary executable supplied by the project runs.
    for (const file of version.files) {
      signal?.throwIfAborted()
      const path = blob(ctx.projectPath, file.sha256)
      if ((await portableDigest(path)) !== file.sha256)
        fail('制作原件缺失或已变化。')
      await storeFile(root, path, file.sha256)
    }
    await inScratchCopy(root, version, signal, async (directory) => {
      const output = randomUUID() + '.mp4'
      const render =
        source.engine === 'blender'
          ? (await import('../editing/production/blender')).renderBlender
          : (await import('../editing/production/remotion')).renderRemotion
      await render({
        ...record.render,
        directory,
        output,
        signal,
        entry: source.entry,
        fps: source.fps,
      })
      const preview = join(directory, output)
      if ((await portableDigest(preview)) !== review.sha256)
        fail(
          '独立渲染结果与已审试拍不同，请重新复核该版本。',
          'resource_review_stale',
        )
      await storeFile(root, preview, review.sha256, true)
    })
    await writeJsonAtomic(this.file(record.componentId), record)
    return summary(record)
  }
  async read(id: string) {
    const record = manifest.parse(
      JSON.parse(await readFile(this.file(id), 'utf8')),
    )
    if (record.proof) verifyProof(record.proof, record.review.sha256, id)
    const v = versionOf(record.source, record.source.head)
    if (
      key(record) !== id ||
      record.componentId !== id ||
      digest([v.files, v.bindings]) !== v.id ||
      reviewStatus(record.review) !== 'passed'
    )
      fail('组件审核版本无效。')
    const root = await realpath(this.root)
    await verifyVersion(root, v)
    if (
      (await portableDigest(blob(root, record.review.sha256, true))) !==
      record.review.sha256
    )
      fail('组件预览已变化。')
    return record
  }
  async search(query = '') {
    const files = await readdir(join(this.root, 'components')).catch(
      (e: NodeJS.ErrnoException) => {
        if (e.code === 'ENOENT') return []
        throw e
      },
    )
    const results = []
    for (const file of files.sort()) {
      if (!/^[0-9a-f]{64}\.json$/.test(file)) continue
      const c = await this.read(file.slice(0, -5)).catch(() => undefined)
      if (
        c &&
        [c.name, c.source.engine, c.projectName]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase())
      )
        results.push(summary(c))
    }
    return results
  }
  async use(
    target: string,
    id: string,
    signal?: AbortSignal,
    requireProof = false,
  ) {
    const c = await this.read(id)
    if (requireProof && !c.proof)
      fail('组件缺少双审凭据。', 'resource_review_required')
    const version = versionOf(c.source, c.source.head)
    const root = await realpath(this.root)
    for (const file of version.files) {
      signal?.throwIfAborted()
      await storeFile(target, blob(root, file.sha256), file.sha256)
    }
    if (c.proof)
      await writeJsonAtomic(proofPath(target, id), c.proof, { mode: 0o600 })
    const directory = await checkout(target, version, signal)
    const preview = join(directory, randomUUID() + '.mp4')
    try {
      await copyFile(
        blob(root, c.review.sha256, true),
        preview,
        constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
      )
      if ((await portableDigest(preview)) !== c.review.sha256)
        fail('组件预览复制失败。')
    } catch (error) {
      await rm(directory, { recursive: true, force: true })
      throw error
    }
    return {
      ...summary(c),
      preview: relative(target, preview),
      directory: relative(target, directory),
      entry: c.source.entry,
      bindings: version.bindings,
    }
  }
}

function proofPath(root: string, id: string) {
  return join(root, '.cutroom', 'production', hash.parse(id) + '.review.json')
}
export async function readComponentProof(
  root: string,
  id: string,
  sha256: string,
) {
  const file = proofPath(root, id)
  if ((await realpath(file)) !== file) fail('组件审核凭据位置异常。')
  return verifyProof(JSON.parse(await readFile(file, 'utf8')), sha256, id)
}
