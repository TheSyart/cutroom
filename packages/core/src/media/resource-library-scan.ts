import { readFile, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { z } from 'zod'
import type { VideoProjectService } from '../editing/project-store'
import { portableDigest } from '../editing/project-layout'
import { resolveFilmStructureTreeWithFacts } from '../editing/structure-facts'
import type { VideoAsset, VideoProject } from '../editing/types'
import { EmperorError } from '../errors'
import { writeJsonAtomic } from '../store/atomic-json'
import { withPersistenceLock } from '../store/persistence/io'
import { isPathWithin } from '../util/paths'
import { LegacyImageOriginals } from './legacy-image-original'
import {
  projectResourcePlacements,
  type ResourcePlacement,
} from './resource-placements'
import { resolveProjectAudioOriginal } from './project-audio-original'
import {
  resolveGeneratedVisualOriginal,
  resolveProjectVideoOriginal,
} from './project-visual-original'
import type {
  GeneratedResourceLibrary,
  ResourceOriginal,
  ResourceSource,
} from './resource-library'

import {
  reviewStatus,
  verifyReview,
  type LogoInfo,
  type ResourceReview,
} from './resource-review'
const VOICEOVER_OPERATIONS = new Set([
  'synthesizeSpeech',
  'generateVoiceover',
  'seedAudio:reference_to_audio',
  'seedAudio:dubbing_video',
])
const VOICEOVER_PROVIDERS = new Set([
  'aliyun-qwen-tts',
  'aliyun_dashscope_tts',
  'volcengine_doubao_tts',
  'qwen-local-tts',
  'macos-say',
])

export function isProjectOnlyVoiceoverAsset(asset: VideoAsset): boolean {
  if (asset.kind !== 'audio') return false
  const origin = asset.origin
  if (!origin || origin.kind !== 'generated') return false
  if (origin.operation && VOICEOVER_OPERATIONS.has(origin.operation)) {
    return true
  }
  if (origin.provider && VOICEOVER_PROVIDERS.has(origin.provider)) {
    return true
  }
  return false
}

const scannedAsset = z.object({
  assetId: z.string(),
  name: z.string(),
  status: z.enum([
    'collected',
    'unused',
    'unverified',
    'imported',
    'reference',
  ]),
  resourceId: z.string().optional(),
  originalSha256: z.string().optional(),
  reason: z.string().optional(),
})
const scannedProject = z.object({
  projectPath: z.string(),
  projectId: z.string().optional(),
  name: z.string().optional(),
  assets: z.array(scannedAsset),
  error: z.string().optional(),
})
const scanReport = z.object({
  version: z.literal(1),
  complete: z.boolean(),
  projects: z.array(scannedProject),
})
export type ResourceScanReport = z.infer<typeof scanReport>
type Entry = z.infer<typeof scannedAsset>
type ProjectReport = z.infer<typeof scannedProject>
type ProjectSource = Pick<
  ResourceSource,
  'projectId' | 'projectName' | 'assetId' | 'sceneId' | 'sceneName' | 'usage'
>
type ReadProject = Pick<VideoProjectService, 'readForResourceScan'>
const legacySound = z
  .object({
    receiptId: z.string(),
    name: z.string().optional(),
    design: z.string().optional(),
    purpose: z.string().optional(),
  })
  .passthrough()
type SoundReceipt = z.infer<typeof legacySound>
const reason = (err: unknown) =>
  err instanceof Error ? err.message : String(err)
async function projectFile(root: string, path: string) {
  const canonical = await realpath(resolve(root, path))
  if (!isPathWithin(canonical, root))
    throw new Error('工程文件超出来源工程目录。')
  return canonical
}
async function soundReceipts(root: string) {
  try {
    const path = await projectFile(root, 'production/音效素材回执.json')
    const records: unknown = JSON.parse(await readFile(path, 'utf8'))
    if (!Array.isArray(records)) throw new Error('音效制作回执格式无效。')
    return records.flatMap((item) => {
      const record = legacySound.safeParse(item)
      return record.success ? [record.data] : []
    })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw e
  }
}

export class ResourceLibraryScan {
  private readonly file: string
  private pending?: Promise<ResourceScanReport>
  private retrying?: Promise<ResourceScanReport>
  constructor(
    private readonly stateRoot: string,
    private readonly library: GeneratedResourceLibrary,
    private readonly reader: ReadProject,
    private readonly discover: () => Promise<string[]>,
    private readonly imageArchive = join(
      process.env.CODEX_HOME || join(homedir(), '.codex'),
      'generated_images',
    ),
  ) {
    this.file = join(stateRoot, 'resource-library', 'initial-scan.v1.json')
  }
  private async load(): Promise<ResourceScanReport> {
    try {
      return scanReport.parse(JSON.parse(await readFile(this.file, 'utf8')))
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
      return { version: 1, complete: false, projects: [] }
    }
  }
  ensure() {
    if (this.retrying) return this.retrying
    this.pending ??= this.run(false).finally(() => {
      this.pending = undefined
    })
    return this.pending
  }
  retry() {
    this.retrying ??= Promise.resolve(this.pending)
      .then(() => this.run(true))
      .finally(() => {
        this.retrying = undefined
      })
    return this.retrying
  }
  async settle() {
    await (this.retrying ?? this.pending)
  }
  async placements(resourceId: string): Promise<ResourcePlacement[]> {
    const resource = this.library.get(resourceId)
    const sourceProjects = new Set(
      resource.sources.map((source) => source.projectId),
    )
    const known = new Set(this.library.indexedProjectPaths(resourceId))
    const report = await this.load()
    const scanned = new Set(report.projects.map((p) => p.projectPath))
    for (const p of report.projects)
      if (p.projectId && sourceProjects.has(p.projectId))
        known.add(p.projectPath)
    // Include authorized newly discovered projects/copies since the last scan.
    // Known unrelated projects already have reference and provenance indexes.
    const paths = new Set(known)
    for (const path of await this.discover())
      if (!scanned.has(path)) paths.add(path)
    const rows: ResourcePlacement[] = []
    for (const path of [...paths].sort()) {
      try {
        const snapshot = await this.reader.readForResourceScan(path, {
          manifestOnly: true,
        })
        if (!snapshot) continue
        const placements = projectResourcePlacements(
          snapshot.project,
          path,
          resource,
        )
        for (const row of placements) rows.push(row)
      } catch (e) {
        // A removed project or unrelated non-Cutroom workspace contributes no rows.
        if (
          e instanceof EmperorError &&
          (e.code === 'workspace_not_found' ||
            (!known.has(path) && e.code === 'project_invalid'))
        )
          continue
        throw e
      }
    }
    return rows
  }
  private checkpoint(mutate: (report: ResourceScanReport) => void) {
    return withPersistenceLock(this.file, async () => {
      const report = await this.load()
      mutate(report)
      await writeJsonAtomic(this.file, report)
      return report
    })
  }
  private async original(
    root: string,
    project: VideoProject,
    asset: VideoAsset,
    source: ProjectSource,
    receipts: () => Promise<SoundReceipt[]>,
    images: LegacyImageOriginals,
    labels: { name?: string; purpose?: string } = {},
  ): Promise<ResourceOriginal> {
    const origin = asset.origin
    const name = labels.name || asset.displayName
    if (asset.kind === 'video') {
      return resolveProjectVideoOriginal({
        stateRoot: this.stateRoot,
        project,
        assetId: asset.id,
        sceneId: source.sceneId,
        usage: source.usage,
        name,
        purpose: labels.purpose || '可作为镜头素材，按新工程需要截取片段。',
      })
    }
    if (asset.kind === 'image' && asset.generation) {
      const g = asset.generation
      const raw = await images.resolve(root, asset)
      return resolveGeneratedVisualOriginal({
        kind: 'image',
        originalPath: raw.path,
        receipt: {
          sha256: raw.hash,
          provider: g.provider,
          prompt: g.prompt,
          generatedAt: g.createdAt,
          receiptId: g.chatCall?.callId,
        },
        source,
        name,
        purpose:
          labels.purpose ||
          (/background|backdrop|底图|背景/i.test(g.prompt)
            ? '可用作场景背景，叠加字幕、图形或动效。'
            : '可作为场景配图或动效中的视觉部件。'),
      })
    }
    if (asset.kind !== 'audio' || origin?.kind !== 'generated')
      throw new Error('缺少可核实的 AI 生成回执。')
    if (
      origin.operation === 'generateSound' ||
      origin.operation === 'synthesizeSpeech'
    ) {
      if (!origin.sha256) throw new Error('生成记录缺少原文件校验值。')
      return {
        kind: 'audio',
        originalPath: await projectFile(root, asset.path),
        expectedSha256: origin.sha256,
        name,
        purpose:
          labels.purpose ||
          (origin.operation === 'synthesizeSpeech'
            ? '可作为人声素材，按句截取或与画面对齐。'
            : '可作为局部音效，与动作或镜头切换对齐。'),
        source: {
          ...source,
          provider: origin.provider,
          model: origin.model,
          receiptId: origin.receiptId,
        },
      }
    }
    const matches = (await receipts()).filter(
      (r) => r.receiptId === origin.receiptId,
    )
    if (matches.length !== 1) throw new Error('未找到唯一匹配的生成原件回执。')
    if (
      (await portableDigest(await projectFile(root, asset.path))) !==
      origin.sha256
    )
      throw new Error('已采用音效的文件校验值与制作回执不符。')
    const receipt = matches[0]!
    // Old sound designs often append a cue-specific sync instruction to the timbre.
    const timbre = receipt.design
      ?.split(/[，。；]|(?:依次)?对齐|配合|随|标出/u)[0]
      ?.trim()
    return resolveProjectAudioOriginal({
      projectRoot: root,
      project,
      assetId: asset.id,
      receipt,
      name: labels.name || receipt.name || name,
      purpose:
        labels.purpose ||
        receipt.purpose ||
        (timbre
          ? `${timbre}，可用于提示动作或强调画面变化。`
          : '可作为局部音效，与动作或镜头切换对齐。'),
    })
  }
  private async run(retry: boolean) {
    const saved = await this.load()
    const needsFingerprint = (a: Entry) =>
      a.status === 'unused' && !a.originalSha256
    if (
      saved.complete &&
      !retry &&
      !saved.projects.some((p) => p.assets.some(needsFingerprint))
    )
      return saved
    const approved = new Set(
      this.library
        .search({ availability: 'all' })
        .filter((x) => reviewStatus(x.review) === 'passed')
        .map((x) => x.id),
    )
    if (saved.complete)
      await this.checkpoint((report) => {
        report.complete = false
      })
    const previous = new Map(saved.projects.map((p) => [p.projectPath, p]))
    const images = new LegacyImageOriginals(this.imageArchive)
    const roots = new Set<string>()
    for (const path of await this.discover())
      roots.add(await realpath(path).catch(() => resolve(path)))
    for (const root of roots) {
      const old = previous.get(root)
      if (
        old &&
        !retry &&
        !old.error &&
        !old.assets.some(
          (a) => a.status === 'unverified' || needsFingerprint(a),
        )
      )
        continue
      const current: ProjectReport = { projectPath: root, assets: [] }
      try {
        const snapshot = await this.reader.readForResourceScan(root)
        if (!snapshot) continue
        const { project } = snapshot
        current.projectId = project.projectId
        current.name = project.name
        const data = resolveFilmStructureTreeWithFacts(project)
        const prior = new Map(
          saved.projects
            .filter((p) => p.projectId === project.projectId)
            .flatMap((p) => p.assets)
            .filter((x) => x.status === 'collected')
            .map((x) => [x.assetId, x]),
        )
        let receipts: Promise<SoundReceipt[]> | undefined
        for (const a of project.assets) {
          // A completed migration is never a reason to resurrect a subsequently deleted resource.
          const entry: Entry = {
            assetId: a.id,
            name: a.displayName,
            status: 'imported',
          }
          current.assets.push(entry)
          if (a.libraryResourceId) {
            entry.status = 'reference'
            entry.reason = '跨工程引用'
            continue
          }
          const done = prior.get(a.id)
          if (done) {
            Object.assign(entry, done)
            continue
          }
          if (a.origin?.kind !== 'generated' && !a.generation) {
            entry.reason = '没有 AI 生成记录'
            continue
          }
          if (isProjectOnlyVoiceoverAsset(a)) {
            entry.reason = '文字转音频/口播配音仅保留在当前工程，不入全局资源库'
            continue
          }
          const uses = data.facts.uses.filter((u) => u.assetId === a.id)
          const scenes = new Set(
            data.facts.sceneEntries
              .filter((se) => uses.some((u) => u.id === se.useId))
              .map((se) => se.sceneId),
          )
          try {
            for (const sceneId of scenes.size ? scenes : [undefined]) {
              const scene = data.chapters
                .flatMap((c) => c.scenes)
                .find((s) => s.id === sceneId)
              const source = {
                projectId: project.projectId,
                projectName: project.name,
                assetId: a.id,
                sceneId,
                sceneName: scene?.title,
                usage: scene?.summary || scene?.title,
              }
              const input = await this.original(
                root,
                project,
                a,
                source,
                () => (receipts ??= soundReceipts(root)),
                images,
              )
              entry.originalSha256 = input.expectedSha256
              if (!uses.length && !approved.has(input.expectedSha256)) {
                if (
                  (await portableDigest(await realpath(input.originalPath))) !==
                  input.expectedSha256
                )
                  throw new Error('待复核原件与生成记录不符。')
                entry.status = 'unused'
                entry.reason = '原件已核验，尚缺可复用性复核。'
                break
              }
              const record = await this.library.importOriginal(input)
              entry.resourceId = record.id
              // Historical production receipts carry their own actual scene and action.
              if (input.source.sceneId !== sceneId) break
            }
            if (entry.resourceId) entry.status = 'collected'
          } catch (e) {
            entry.status = 'unverified'
            entry.reason = reason(e)
          }
        }
      } catch (e) {
        current.error = reason(e)
        current.assets = old?.assets ?? current.assets
      }
      await this.checkpoint((report) => {
        const index = report.projects.findIndex((p) => p.projectPath === root)
        const existing = report.projects[index]
        // Concurrent manual collections must survive an in-flight discovery.
        if (existing?.projectId === current.projectId && existing) {
          const collected = new Map(
            existing.assets
              .filter((a) => a.status === 'collected')
              .map((a) => [a.assetId, a]),
          )
          current.assets = current.assets.map((a) =>
            a.status === 'unused' ? (collected.get(a.assetId) ?? a) : a,
          )
        }
        if (index === -1) report.projects.push(current)
        else report.projects[index] = current
      })
    }
    return this.checkpoint((report) => {
      report.complete = true
    })
  }

  async collect(input: {
    projectPath: string
    assetId: string
    name?: string
    purpose?: string
    logo?: LogoInfo
    review?: ResourceReview
  }) {
    const root = await realpath(input.projectPath)
    const report = await this.ensure()
    const row = report.projects.find((p) => p.projectPath === root)
    if (
      !input.logo &&
      !input.review &&
      !row?.assets.some(
        (a) =>
          a.assetId === input.assetId &&
          ['collected', 'unused'].includes(a.status),
      )
    )
      throw new Error('所选素材不是扫描记录中的可收藏候选。')
    const snapshot = await this.reader.readForResourceScan(root)
    const project = snapshot?.project,
      asset = project?.assets.find((a) => a.id === input.assetId)
    if (
      !asset ||
      !project ||
      (row && row.projectId !== project.projectId) ||
      asset.libraryResourceId ||
      isProjectOnlyVoiceoverAsset(asset)
    )
      throw new Error('工程或素材已发生变化，请刷新扫描。')
    const source = {
      projectId: project.projectId,
      projectName: project.name,
      assetId: asset.id,
    }
    if (
      input.logo &&
      (asset.kind !== 'image' ||
        asset.generation ||
        asset.origin?.kind === 'generated')
    )
      throw new Error('请使用已导入的 Logo 图片原件。')
    const original: ResourceOriginal = input.logo
      ? await (async () => {
          const originalPath = await projectFile(root, asset.path)
          const expectedSha256 = await portableDigest(originalPath)
          if (
            !expectedSha256 ||
            (asset.linkedSource && asset.linkedSource.sha256 !== expectedSha256)
          )
            throw new Error('Logo 原件已变化。')
          return {
            originalPath,
            expectedSha256,
            kind: 'image' as const,
            name: input.name ?? asset.displayName,
            purpose: input.purpose ?? '品牌 Logo',
            source: { ...source, subtype: 'logo', logo: input.logo },
          }
        })()
      : await this.original(
          root,
          project,
          asset,
          source,
          () => soundReceipts(root),
          new LegacyImageOriginals(this.imageArchive),
          input,
        )
    if (input.review) verifyReview(input.review, original.expectedSha256)
    const stored = await this.library.importOriginal(original)
    const record = input.review
      ? this.library.recordReview(stored.id, input.review)
      : stored
    await this.checkpoint((current) => {
      const entry = current.projects
        .find(
          (p) => p.projectPath === root && p.projectId === project.projectId,
        )
        ?.assets.find((a) => a.assetId === asset.id)
      if (entry) {
        entry.status = 'collected'
        entry.resourceId = record.id
        entry.reason = input.review ? '已记录素材复核' : '手动收藏'
      }
    })
    return record
  }
}
