import { portableDigest } from '../editing/project-layout'
import { createHash } from 'node:crypto'
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import type { GeneratedImageMetadata } from '../editing/types'
import { EmperorError } from '../errors'
import { writeJsonAtomic } from '../store/atomic-json'
import { withPersistenceLock } from '../store/persistence/io'
import type {
  GeneratedResourceLibrary,
  ResourceOriginal,
} from './resource-library'

import {
  reviewStatus,
  verifyReview,
  type ResourceReview,
} from './resource-review'
const digest = (bytes: Buffer | string) =>
  createHash('sha256').update(bytes).digest('hex')
const idSchema = z.string().regex(/^[a-f0-9]{64}$/)
type Candidate = Omit<ResourceOriginal, 'originalPath'> & {
  id: string
  file: string
  review?: ResourceReview
  collected?: boolean
  imageGeneration?: GeneratedImageMetadata
}
type Labels = { name?: string; purpose?: string }
export interface CandidateOutput {
  cleanup?: () => Promise<void>
  bytes: Buffer
  imageGeneration?: GeneratedImageMetadata
  extension: string
  provider: string
  model?: string
  receiptId?: string
  generatedAt?: string
}
type SubmittedTask = {
  provider: 'aliyun_wan' | 'volcengine_seedance'
  taskId: string
  model?: string
}
type Producer = (
  previous: SubmittedTask | null,
  submitted: (task: SubmittedTask) => Promise<void>,
) => Promise<CandidateOutput>

async function optionalJson<T>(path: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as T
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

export class ResourceCandidates {
  private readonly pending = new Map<
    string,
    Promise<{ candidateId: string; resourceId: string }>
  >()
  constructor(
    private readonly stateRoot: string,
    private readonly library: GeneratedResourceLibrary,
  ) {}
  private directory(projectId: string) {
    return join(this.stateRoot, 'resource-candidates', digest(projectId))
  }
  private manifest(projectId: string, candidateId: string) {
    return join(
      this.directory(projectId),
      idSchema.parse(candidateId),
      'candidate.json',
    )
  }
  private async candidate(projectId: string, id: string) {
    const path = this.manifest(projectId, id)
    const record = await optionalJson<Candidate>(path)
    if (
      !record ||
      record.id !== id ||
      record.source.projectId !== projectId ||
      !/^original\.[a-z0-9]+$/.test(record.file)
    )
      throw new EmperorError(
        '找不到本工程的生成候选。',
        'resource_candidate_missing',
      )
    return record
  }
  async list(projectId: string) {
    const entries = await readdir(this.directory(projectId)).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return []
        throw error
      },
    )
    const collected = new Map(
      this.library
        .search({ availability: 'all' })
        .map((resource) => [resource.id, resource.review] as const),
    )
    const records = await Promise.all(
      entries
        .filter((id) => idSchema.safeParse(id).success)
        .map(async (id) => {
          if (!(await optionalJson(this.manifest(projectId, id)))) return []
          const candidate = await this.candidate(projectId, id)
          const { expectedSha256, name, purpose, kind, source } = candidate
          if (candidate.collected && !collected.has(expectedSha256)) return []
          return [
            {
              candidateId: id,
              resourceId: expectedSha256,
              name,
              purpose,
              kind,
              source,
              collected: collected.has(expectedSha256),
              reviewStatus: reviewStatus(
                collected.has(expectedSha256)
                  ? collected.get(expectedSha256)
                  : candidate.review,
              ),
            },
          ]
        }),
    )
    return records.flat()
  }
  async imageMetadata(projectId: string, candidateId: string) {
    return (await this.candidate(projectId, candidateId)).imageGeneration
  }
  async originalPath(projectId: string, candidateId: string) {
    const candidate = await this.candidate(projectId, candidateId)
    if (candidate.collected)
      return this.library.originalPath(candidate.expectedSha256)
    const directory = await realpath(this.directory(projectId))
    const path = join(directory, candidateId, candidate.file)
    if ((await realpath(path)) !== path || !(await lstat(path)).isFile())
      throw new EmperorError(
        '候选原件缺失或已更换。',
        'resource_original_unavailable',
      )
    return path
  }
  async review(
    projectId: string,
    candidateId: string,
    review: ResourceReview,
    labels: Labels = {},
  ) {
    const manifest = this.manifest(projectId, candidateId)
    return withPersistenceLock(manifest, async () => {
      const candidate = await this.candidate(projectId, candidateId)
      verifyReview(review, candidate.expectedSha256)
      if (candidate.collected) {
        if (
          (await portableDigest(
            await this.originalPath(projectId, candidateId),
          )) !== review.sha256
        )
          throw new EmperorError(
            '库内原件已变化。',
            'resource_original_mismatch',
          )
        return this.library.recordReview(candidate.expectedSha256, review)
      }
      if (reviewStatus(review) !== 'passed') {
        await writeJsonAtomic(manifest, { ...candidate, review })
        return { candidateId, reviewStatus: reviewStatus(review) }
      }
      return this.archive(
        projectId,
        candidateId,
        { ...candidate, review },
        labels,
      )
    })
  }
  async collect(projectId: string, candidateId: string, labels: Labels = {}) {
    const manifest = this.manifest(projectId, candidateId)
    return withPersistenceLock(manifest, async () => {
      const candidate = await this.candidate(projectId, candidateId)
      if (candidate.collected) return this.library.get(candidate.expectedSha256)
      if (
        (candidate.review ||
          ['cutroom-native', 'Freesound'].includes(
            candidate.source.provider ?? '',
          )) &&
        reviewStatus(candidate.review) !== 'passed'
      )
        throw new EmperorError(
          '该候选尚未通过可复用性复核。',
          'resource_review_required',
        )
      return this.archive(projectId, candidateId, candidate, labels)
    })
  }
  private async archive(
    projectId: string,
    candidateId: string,
    candidate: Candidate,
    labels: Labels,
  ) {
    const manifest = this.manifest(projectId, candidateId)
    const originalPath = await this.originalPath(projectId, candidateId)
    if (candidate.source.provider === 'cutroom-native')
      throw new EmperorError(
        '中性试样只能通过原生包审核发布。',
        'resource_review_required',
      )
    const resource = await this.library.importOriginal({
      name: labels.name ?? candidate.name,
      purpose: labels.purpose ?? candidate.purpose,
      kind: candidate.kind,
      source: candidate.source,
      expectedSha256: candidate.expectedSha256,
      originalPath,
    })
    const saved = candidate.review
      ? this.library.recordReview(resource.id, candidate.review)
      : resource
    await writeJsonAtomic(manifest, { ...candidate, collected: true })
    await rm(originalPath, { force: true })
    return saved
  }
  async generate(
    request: Omit<ResourceOriginal, 'expectedSha256' | 'originalPath'>,
    variant: string,
    produce: Producer,
    signal?: AbortSignal,
  ) {
    const projectId = request.source.projectId
    const candidateId = digest(
      JSON.stringify([request.kind, request.source.prompt, variant]),
    )
    const path = this.manifest(projectId, candidateId)
    const pending = this.pending.get(path)
    if (pending) return pending
    const generation = withPersistenceLock(
      path,
      async () => {
        signal?.throwIfAborted()
        const dir = dirname(path)
        const taskPath = join(dir, 'submission.json')
        const existing = await optionalJson<Candidate>(path)
        if (existing) {
          if (!existing.collected)
            return { candidateId, resourceId: existing.expectedSha256 }
          try {
            this.library.get(existing.expectedSha256)
            return { candidateId, resourceId: existing.expectedSha256 }
          } catch (error) {
            if (!(
              error instanceof EmperorError &&
              error.code === 'resource_not_found'
            ))
              throw error
            // The user permanently deleted this adopted output. Start a fresh provider
            // job rather than reclaiming an old task or reviving its removed digest.
            await rm(taskPath, { force: true })
            await rm(path, { force: true })
          }
        }
        const generated = await produce(
          await optionalJson<SubmittedTask>(taskPath),
          (task) => writeJsonAtomic(taskPath, task),
        )
        const ext = generated.extension.toLowerCase()
        if (!/^\.[a-z0-9]{1,12}$/.test(ext) || !generated.bytes.length)
          throw new EmperorError(
            '生成器未返回有效原件。',
            'resource_original_invalid',
          )
        const file = 'original' + ext
        await mkdir(dir, { recursive: true, mode: 0o700 })
        await writeFile(join(dir, file + '.part'), generated.bytes, {
          mode: 0o600,
          flush: true,
        })
        await rename(join(dir, file + '.part'), join(dir, file))
        const expectedSha256 = digest(generated.bytes)
        const record: Candidate = {
          ...request,
          id: candidateId,
          file,
          ...(generated.imageGeneration && {
            imageGeneration: generated.imageGeneration,
          }),
          expectedSha256,
          source: {
            ...request.source,
            assetId: candidateId,
            provider: generated.provider,
            model: generated.model,
            receiptId: generated.receiptId,
            generatedAt: generated.generatedAt ?? new Date().toISOString(),
          },
        }
        await writeJsonAtomic(path, record)
        await generated.cleanup?.().catch(() => undefined)
        await rm(taskPath, { force: true }).catch(() => undefined)
        return { candidateId, resourceId: expectedSha256 }
      },
      { timeoutMs: 3000, staleMs: 35 * 60_000, retryMs: 150 },
    )
    this.pending.set(path, generation)
    try {
      return await generation
    } finally {
      this.pending.delete(path)
    }
  }
}
