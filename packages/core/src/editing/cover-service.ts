import { createHash, randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import {
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
} from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { EmperorError } from '../errors'
import { writeJsonAtomic } from '../store/atomic-json'
import { withPersistenceLock } from '../store/persistence/io'
import type {
  ImageGenerationContext,
  ImageGenerationService,
} from '../media/image-gen/service'
import { CANVAS_ASPECT_RATIOS, type CanvasAspectRatio } from './canvas-size'
import {
  composeCoverPrompt,
  coverBriefSchema,
  resolveCoverBrief,
  type CoverReference,
  type CoverBinding,
  type CoverBrief,
  type CoverRetry,
} from './cover-brief'
import { PROJECT_PRIVATE_DIR } from './project-layout'
import {
  readProjectManifest,
  sanitizeProjectFolderName,
} from './project-manifest'
import type { VideoProjectService } from './project-store'
import {
  coverReferenceSchema,
  type GeneratedImageMetadata,
  type VideoAsset,
  type VideoProjectResult,
} from './types'

const attemptSchema = z.object({
  id: z.string().uuid(),
  ratio: z.enum(CANVAS_ASPECT_RATIOS),
  version: z.number().int().positive(),
  createdAt: z.string().datetime(),
  prompt: z.string().min(1).max(16000),
  ownerPid: z.number().int().positive(),
  baseVariantId: z.string().uuid().optional(),
  references: z.array(coverReferenceSchema).max(8).optional(),
  failure: z.object({ code: z.string(), message: z.string() }).optional(),
})
const setSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
  brief: coverBriefSchema,
  variants: z.array(attemptSchema),
})
const indexSchema = z.object({
  schemaVersion: z.literal(1),
  projectId: z.string(),
  sets: z.array(setSchema),
})
type CoverIndex = z.infer<typeof indexSchema>
type StoredSet = z.infer<typeof setSchema>
type Attempt = z.infer<typeof attemptSchema>
type SetBinding = CoverBinding & { setId: string }
type Selection = SetBinding & { variantId: string }
export interface CoverVariant {
  id: string
  ratio: CanvasAspectRatio
  version: number
  createdAt: string
  prompt: string
  status: 'pending' | 'failed' | 'needs-repair' | 'ready'
  assetId?: string
  path?: string
  width?: number
  height?: number
  ratioMatch?: 'exact' | 'approximate' | 'mismatch'
  visualReview?: 'pending'
  baseVariantId?: string
  references?: CoverReference[]
  provider?: GeneratedImageMetadata['provider']
  metadata?: GeneratedImageMetadata
  error?: { code: string; message: string }
}
export interface CoverSet extends Omit<StoredSet, 'variants'> {
  variants: CoverVariant[]
}

export interface CoverGenerationContext extends ImageGenerationContext {
  onReserved?: (variantIds: readonly string[]) => void
}

// A persisted reservation survives an interrupted provider call. Within the same
// process use actual active attempts; another Core process owns its own reservations.
const active = new Set<string>()
function running(attempt: Attempt) {
  if (attempt.ownerPid === process.pid) return active.has(attempt.id)
  // A stale PID may have been reused after a restart or project transfer.
  if (Date.now() - Date.parse(attempt.createdAt) > 60 * 60_000) return false
  try {
    process.kill(attempt.ownerPid, 0)
    return true
  } catch (cause) {
    return (cause as NodeJS.ErrnoException).code === 'EPERM'
  }
}
function fail(message: string, code: string): never {
  throw new EmperorError(message, code)
}
function findSet<T extends { id: string }>(sets: T[], id: string): T {
  return (
    sets.find((set) => set.id === id) ??
    fail('未找到此工程的封面组。', 'cover_set_missing')
  )
}
function matchingRatio(
  ratio: CanvasAspectRatio,
  width: number,
  height: number,
) {
  const [w, h] = ratio.split(':').map(Number) as [number, number]
  if (width * h === height * w) return 'exact' as const
  return Math.abs((width * h) / (height * w) - 1) <= 0.001
    ? ('approximate' as const)
    : ('mismatch' as const)
}
function present(set: StoredSet, snapshot: VideoProjectResult): CoverSet {
  const assets = new Map<string, VideoAsset>()
  for (const asset of snapshot.project.assets) {
    if (asset.generation?.cover?.setId === set.id)
      assets.set(asset.generation.cover.variantId, asset)
  }
  return {
    ...set,
    variants: set.variants.map(
      ({ ownerPid, failure, ...attempt }): CoverVariant => {
        const asset = assets.get(attempt.id)
        if (asset && snapshot.missingAssetIds?.includes(asset.id))
          return {
            ...attempt,
            status: 'failed',
            error: { code: 'asset_missing', message: '这张封面原图已缺失。' },
          }
        if (asset?.generation?.outputSize) {
          const metadata = asset.generation
          const { width, height } = asset.generation.outputSize
          const ratioMatch = matchingRatio(attempt.ratio, width, height)
          return {
            ...attempt,
            status: ratioMatch === 'mismatch' ? 'needs-repair' : 'ready',
            ratioMatch,
            visualReview: 'pending',
            references: attempt.references ?? set.brief.references ?? [],
            assetId: asset.id,
            path: asset.path,
            width,
            height,
            provider: metadata.provider,
            metadata,
            ...(ratioMatch === 'mismatch'
              ? {
                  error: {
                    code: 'cover_ratio_mismatch',
                    message: `原图 ${width}×${height} 与 ${attempt.ratio} 不符，已保留原图，可单独返修。`,
                  },
                }
              : {}),
          }
        }
        if (!failure && running({ ...attempt, ownerPid }))
          return { ...attempt, status: 'pending' }
        return {
          ...attempt,
          status: 'failed',
          error: failure ?? {
            code: 'cover_interrupted',
            message: '上次生成已中断，可单独重试。',
          },
        }
      },
    ),
  }
}
async function checkedDirectory(parent: string, name: string, create = false) {
  const dir = join(parent, name)
  if (create)
    await mkdir(dir, { mode: 0o700 }).catch((cause: NodeJS.ErrnoException) => {
      if (cause.code !== 'EEXIST') throw cause
    })
  if (!(await lstat(dir)).isDirectory() || (await realpath(dir)) !== dir)
    fail('封面目录必须位于当前工程。', 'workspace_path_escape')
  return dir
}
async function indexFile(snapshot: VideoProjectResult) {
  return join(
    await checkedDirectory(snapshot.projectPath, PROJECT_PRIVATE_DIR),
    'covers.json',
  )
}
async function readIndex(path: string, projectId: string): Promise<CoverIndex> {
  try {
    if (!(await lstat(path)).isFile() || (await realpath(path)) !== path)
      fail('封面记录路径无效。', 'workspace_path_escape')
    const index = indexSchema.parse(JSON.parse(await readFile(path, 'utf8')))
    if (index.projectId !== projectId)
      fail('封面记录与当前工程不匹配。', 'revision_conflict')
    return index
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT')
      return { schemaVersion: 1, projectId, sets: [] }
    if (cause instanceof z.ZodError || cause instanceof SyntaxError)
      fail('封面记录格式损坏，原文件已保留。', 'cover_index_invalid')
    throw cause
  }
}
async function change<T>(
  snapshot: VideoProjectResult,
  edit: (index: CoverIndex) => T,
) {
  const file = await indexFile(snapshot)
  return withPersistenceLock(file, async () => {
    const index = await readIndex(file, snapshot.project.projectId)
    const result = edit(index)
    await writeJsonAtomic(file, index, { mode: 0o600 })
    return result
  })
}
function reserve(
  set: StoredSet,
  ratios: CanvasAspectRatio[],
  instruction?: string,
  bases?: Map<CanvasAspectRatio, CoverVariant>,
) {
  return ratios.map((ratio) => {
    const version =
      1 +
      Math.max(
        0,
        ...set.variants.filter((v) => v.ratio === ratio).map((v) => v.version),
      )
    const previous = bases?.get(ratio)
    const references = [...(set.brief.references ?? [])]
    if (
      previous?.assetId &&
      !references.some((r) => r.assetId === previous.assetId)
    ) {
      if (references.length >= 8)
        fail(
          '原简报的八张参考图已占满。保留这些角色需要另建封面组，选择至多七张参考图并将原版本作为编辑目标。',
          'cover_reference_limit',
        )
      references.push({
        assetId: previous.assetId,
        role: 'edit-target',
        note: `Revise version ${previous.version} for this ratio. Keep approved elements.`,
      })
    }
    const attempt = {
      ...(previous ? { baseVariantId: previous.id } : {}),
      references,
      id: randomUUID(),
      ratio,
      version,
      createdAt: new Date().toISOString(),
      ownerPid: process.pid,
      prompt: composeCoverPrompt(
        { ...set.brief, references },
        ratio,
        instruction,
      ),
    }
    set.variants.push(attempt)
    return attempt
  })
}

export class ProjectCoverService {
  constructor(
    private readonly projects: VideoProjectService,
    private readonly images: ImageGenerationService,
    private readonly onChanged?: (binding: CoverBinding) => void,
  ) {}
  private async snapshot(binding: CoverBinding) {
    const snapshot = await this.projects.inspect(binding.sessionId)
    if (snapshot.project.projectId !== binding.projectId)
      fail('工程已切换，请重新打开剪辑器的封面标签。', 'revision_conflict')
    return snapshot
  }
  async get(binding: CoverBinding) {
    const snapshot = await this.snapshot(binding)
    const [index, manifest] = await Promise.all([
      readIndex(await indexFile(snapshot), binding.projectId),
      readProjectManifest(snapshot.projectPath),
    ])
    return {
      projectId: binding.projectId,
      sets: index.sets.map((set) => present(set, snapshot)),
      mainAssetId:
        manifest?.cover?.mode === 'custom' ? manifest.cover.assetId : undefined,
    }
  }
  async generate(
    input: CoverBinding & CoverBrief,
    context: CoverGenerationContext = {},
  ) {
    const { sessionId, projectId, ...raw } = input
    const binding = { sessionId, projectId }
    const snapshot = await this.snapshot(binding)
    const manifest = await readProjectManifest(snapshot.projectPath)
    const brief = resolveCoverBrief(
      coverBriefSchema.parse(raw),
      snapshot.project,
      manifest?.cover?.assetId,
      manifest?.cover?.posterTime,
    )
    const set: StoredSet = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      brief,
      variants: [],
    }
    const attempts = reserve(set, brief.ratios!)
    return this.execute(snapshot, set, attempts, context, async () => {
      await change(snapshot, (index) => index.sets.unshift(set))
    })
  }
  async retry(input: CoverRetry, context: CoverGenerationContext = {}) {
    const snapshot = await this.snapshot(input)
    let reserved: Attempt[] = []
    try {
      const { set, attempts } = await change(snapshot, (index) => {
        const set = findSet(index.sets, input.setId)
        const current = present(set, snapshot)
        const latest = new Map(current.variants.map((v) => [v.ratio, v]))
        const bases = new Map(
          current.variants.filter((v) => v.assetId).map((v) => [v.ratio, v]),
        )
        let ratios = input.ratios
        if (input.baseVariantId) {
          const base = current.variants.find(
            (v) => v.id === input.baseVariantId,
          )
          if (!base)
            fail('此历史版本不属于所选封面组。', 'cover_variant_missing')
          if (ratios && (ratios.length !== 1 || ratios[0] !== base.ratio))
            fail('历史版本与所选画幅不匹配。', 'cover_base_ratio_mismatch')
          if (!base.assetId)
            fail(
              '所选历史版本没有可用原图。可选择其他版本，或按画幅重试。',
              'cover_base_missing',
            )
          ratios = [base.ratio]
          bases.set(base.ratio, base)
        }
        ratios ??= [...latest.values()]
          .filter((v) => v.status === 'failed' || v.status === 'needs-repair')
          .map((v) => v.ratio)
        if (!ratios.length) fail('没有需要重试的画幅。', 'cover_retry_empty')
        for (const ratio of ratios) {
          if (!latest.has(ratio))
            fail('该画幅不在原封面组中。', 'cover_ratio_missing')
          if (latest.get(ratio)?.status === 'pending')
            fail('该画幅正在生成。', 'cover_busy')
        }
        const attempts = reserve(set, ratios, input.instruction, bases)
        reserved = attempts
        for (const attempt of attempts) active.add(attempt.id)
        return { set, attempts }
      })
      return await this.execute(snapshot, set, attempts, context)
    } finally {
      for (const attempt of reserved) active.delete(attempt.id)
    }
  }
  async expand(
    input: CoverRetry & { ratios: CanvasAspectRatio[] },
    context: CoverGenerationContext = {},
  ) {
    const snapshot = await this.snapshot(input)
    let reserved: Attempt[] = []
    try {
      const { set, attempts } = await change(snapshot, (index) => {
        const set = findSet(index.sets, input.setId)
        const current = present(set, snapshot)
        const base = input.baseVariantId
          ? current.variants.find((v) => v.id === input.baseVariantId)
          : current.variants.find((v) => v.status === 'ready' && v.assetId)
        if (!base || !base.assetId) {
          fail(
            '缺少可用于扩比例的基础封面版本（请先生成至少一张可用封面或传入有效的 baseVariantId）。',
            'cover_base_missing',
          )
        }
        const uniqueRatios = [...new Set(input.ratios)]
        if (!uniqueRatios.length) {
          fail('请至少指定一个要扩展的目标画幅比例。', 'cover_retry_empty')
        }
        const existingBusy = new Set(
          current.variants
            .filter((v) => v.status === 'pending')
            .map((v) => v.ratio),
        )
        for (const ratio of uniqueRatios) {
          if (existingBusy.has(ratio)) fail('该画幅正在生成。', 'cover_busy')
        }
        // Preserve existing brief ratios and append newly requested ratios in the same set
        const nextBriefRatios = [
          ...new Set([...(set.brief.ratios ?? []), ...uniqueRatios]),
        ]
        set.brief = {
          ...set.brief,
          ratios: nextBriefRatios,
        }
        // Attach the approved base variant as subject reference for cross-ratio consistency
        const baseRefs = [...(set.brief.references ?? [])]
        if (
          !baseRefs.some((r) => r.assetId === base.assetId) &&
          baseRefs.length < 8
        ) {
          baseRefs.push({
            assetId: base.assetId,
            role: 'subject',
            note: `Recompose from the approved ${base.ratio} v${base.version} in this set. Preserve visual hierarchy, presenter, colors and exact copy.`,
          })
          set.brief = { ...set.brief, references: baseRefs }
        }
        const bases = new Map<CanvasAspectRatio, CoverVariant>()
        const attempts = reserve(set, uniqueRatios, input.instruction, bases)
        reserved = attempts
        for (const attempt of attempts) active.add(attempt.id)
        return { set, attempts }
      })
      return await this.execute(snapshot, set, attempts, context)
    } finally {
      for (const attempt of reserved) active.delete(attempt.id)
    }
  }
  private async execute(
    snapshot: VideoProjectResult,
    set: StoredSet,
    attempts: Attempt[],
    context: CoverGenerationContext,
    persist?: () => Promise<void>,
  ) {
    const binding = {
      sessionId: snapshot.sessionId,
      projectId: snapshot.project.projectId,
    }
    const origin = {
      projectId: binding.projectId,
      projectPath: snapshot.projectPath,
    }
    for (const attempt of attempts) active.add(attempt.id)
    let persisted = !persist
    try {
      await persist?.()
      persisted = true
      context.onReserved?.(attempts.map((attempt) => attempt.id))
      this.onChanged?.(binding)
      for (const attempt of attempts) {
        context.signal?.throwIfAborted()
        try {
          await this.images.generate(
            {
              sessionId: binding.sessionId,
              prompt: attempt.prompt,
              aspectRatio: attempt.ratio,
              provider: set.brief.provider,
              quality: set.brief.quality,
              referenceImages: (
                attempt.references ?? set.brief.references
              )?.map(({ assetId, time }) => ({ assetId, time })),
            },
            {
              ...context,
              mutationSource: context.mutationSource ?? 'user-ui',
              expectedProject: origin,
              cover: {
                setId: set.id,
                variantId: attempt.id,
                version: attempt.version,
                baseVariantId: attempt.baseVariantId,
                references: attempt.references ?? set.brief.references,
              },
            },
          )
        } catch (cause) {
          context.signal?.throwIfAborted()
          const code = (cause as { code?: string }).code
          if (
            code === 'revision_conflict' ||
            code === 'workspace_session_required' ||
            code === 'approval_rejected'
          )
            throw cause
          const failure =
            cause instanceof EmperorError
              ? { code: cause.code, message: cause.message }
              : {
                  code: 'cover_generation_failed',
                  message: '此画幅生成失败，可单独重试。',
                }
          await change(snapshot, (index) => {
            findSet(index.sets, set.id).variants.find(
              (v) => v.id === attempt.id,
            )!.failure = failure
          })
        }
        active.delete(attempt.id)
        this.onChanged?.(binding)
      }
      const result = await this.get(binding)
      return findSet(result.sets, set.id)
    } catch (cause) {
      // Other Core processes cannot inspect this process's active set. Persist
      // the interruption in the originating project so they can retry at once.
      const pending = new Set(
        attempts.filter((a) => active.has(a.id)).map((a) => a.id),
      )
      if (persisted && pending.size)
        await change(snapshot, (index) => {
          for (const a of findSet(index.sets, set.id).variants) {
            if (pending.has(a.id))
              a.failure = {
                code: 'cover_interrupted',
                message: '生成已中断，可单独重试。',
              }
          }
        })
      throw cause
    } finally {
      for (const attempt of attempts) active.delete(attempt.id)
      if (persisted) this.onChanged?.(binding)
    }
  }
  async setMain(input: Selection) {
    const state = await this.get(input)
    const variant = findSet(state.sets, input.setId).variants.find(
      (v) => v.id === input.variantId,
    )
    if (variant?.status !== 'ready' || !variant.assetId)
      fail('请选择已生成且画幅匹配的封面版本。', 'cover_not_ready')
    return this.projects.setGeneratedProjectCover({
      ...input,
      assetId: variant.assetId,
    })
  }
  async export(
    input: SetBinding & { variantId?: string; variantIds?: string[] },
  ) {
    const snapshot = await this.snapshot(input)
    const index = await readIndex(await indexFile(snapshot), input.projectId)
    const set = present(findSet(index.sets, input.setId), snapshot)
    const latest = new Map(set.variants.map((v) => [v.ratio, v]))
    const selected = input.variantId ? [input.variantId] : input.variantIds
    if (input.variantId && input.variantIds)
      fail('请选择单个版本或版本列表。', 'cover_selection_invalid')
    const variants = selected
      ? selected.map(
          (id) =>
            set.variants.find((v) => v.id === id) ??
            fail('此版本不属于当前封面组。', 'cover_variant_missing'),
        )
      : [...latest.values()]
    if (new Set(variants.map((v) => v.ratio)).size !== variants.length)
      fail('每个画幅请选择一个版本。', 'cover_selection_invalid')
    if (
      !variants.length ||
      variants.some(
        (v) => !v.path || (!input.variantId && v.status !== 'ready'),
      )
    )
      fail(
        '整套导出需要每个画幅均已就绪。也可选择已有原图单独导出。',
        'cover_not_ready',
      )
    const parent = await checkedDirectory(
      await checkedDirectory(snapshot.projectPath, 'exports', true),
      'covers',
      true,
    )
    const title = sanitizeProjectFolderName(set.brief.title)
    const directory = await mkdtemp(join(parent, title + '-'))
    try {
      const files: string[] = []
      for (const v of variants) {
        const source = join(snapshot.projectPath, v.path!)
        if (
          (await realpath(source)) !== source ||
          !(await lstat(source)).isFile()
        )
          fail('封面原图路径无效。', 'workspace_path_escape')
        const path = join(
          directory,
          `${title}-${v.ratio.replace(':', 'x')}-v${v.version}.png`,
        )
        await copyFile(source, path, constants.COPYFILE_EXCL)
        const expectedHash = v.metadata?.cover?.pngSha256
        if (
          expectedHash &&
          createHash('sha256')
            .update(await readFile(path))
            .digest('hex') !== expectedHash
        )
          fail(
            '封面原图已被替换，请恢复原 PNG 或重新生成。',
            'cover_original_changed',
          )
        files.push(path)
      }
      const provenancePath = join(directory, 'provenance.json')
      await writeJsonAtomic(provenancePath, {
        projectId: input.projectId,
        setId: set.id,
        brief: set.brief,
        variants: variants.map((v, i) => ({
          ...v,
          exportedFile: files[i]!.slice(directory.length + 1),
        })),
      })
      const current = await this.snapshot(input)
      if (current.projectPath !== snapshot.projectPath)
        fail('封面工程已切换。', 'revision_conflict')
      return { directory, files, provenancePath }
    } catch (cause) {
      await rm(directory, { recursive: true, force: true })
      throw cause
    }
  }

  /** U5: Remove superseded or failed draft variants while preserving main and latest active variants per ratio. */
  async cleanupDrafts(
    input: CoverBinding & { setId?: string; keepVariantIds?: string[] },
  ): Promise<{
    removedCount: number
    gallery: Awaited<ReturnType<ProjectCoverService['get']>>
  }> {
    const snapshot = await this.snapshot(input)
    const manifest = await readProjectManifest(snapshot.projectPath)
    const mainAssetId =
      manifest?.cover?.mode === 'custom' ? manifest.cover.assetId : undefined
    let removedCount = 0
    const keepExplicit = new Set(input.keepVariantIds ?? [])
    await change(snapshot, (index) => {
      const targetSets = input.setId
        ? [findSet(index.sets, input.setId)]
        : index.sets
      for (const set of targetSets) {
        const presented = present(set, snapshot)
        const statusById = new Map(
          presented.variants.map((v) => [v.id, v] as const),
        )
        const latestByRatio = new Map<CanvasAspectRatio, string>()
        for (const variant of presented.variants) {
          if (variant.status !== 'failed') {
            latestByRatio.set(variant.ratio, variant.id)
          }
        }
        const before = set.variants.length
        set.variants = set.variants.filter((v) => {
          const view = statusById.get(v.id)
          if (!view || view.status === 'pending') return true
          if (keepExplicit.has(v.id)) return true
          if (mainAssetId && view.assetId === mainAssetId) return true
          if (latestByRatio.get(v.ratio) === v.id) return true
          return false
        })
        removedCount += before - set.variants.length
      }
      index.sets = index.sets.filter((s) => s.variants.length > 0)
    })
    if (removedCount > 0) {
      this.onChanged?.({
        sessionId: snapshot.sessionId,
        projectId: snapshot.project.projectId,
      })
    }
    const gallery = await this.get(input)
    return { removedCount, gallery }
  }
}
