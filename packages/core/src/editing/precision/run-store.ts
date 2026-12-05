import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { writeJsonAtomic } from '../../store/atomic-json'
import {
  filmPointerSchema,
  runSchema,
  type Run,
  type Saved,
  type FilmPointer,
  type EditRunOptions,
} from './run-record'
import { folder, safeDirectory, readRegular, fail } from './run-files'
import { runningStates } from './state-machine'

export class PrecisionRunStore {
  private readonly activeDrafts = new Set<string>()
  private signingKey?: Promise<Buffer>
  constructor(
    private readonly options: Pick<
      EditRunOptions,
      'projects' | 'stateRoot' | 'emitDraft'
    >,
  ) {}
  isActive(sessionId: string) {
    return this.activeDrafts.has(sessionId)
  }
  key(): Promise<Buffer> {
    this.signingKey ??= this.loadKey().catch((error) => {
      this.signingKey = undefined
      throw error
    })
    return this.signingKey
  }

  private async loadKey(): Promise<Buffer> {
    const path = join(this.options.stateRoot, 'precision-run.key')
    await mkdir(this.options.stateRoot, { recursive: true })
    try {
      await writeFile(path, randomBytes(32).toString('hex'), {
        flag: 'wx',
        mode: 0o600,
      })
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code !== 'EEXIST') throw cause
    }
    const value = await readRegular(path)
    if (!value || !/^[0-9a-f]{64}$/.test(value))
      fail('无法验证已保存的剪辑授权。', 'edit_run_key_invalid')
    return Buffer.from(value, 'hex')
  }

  async load(sessionId: string, selectedId?: string): Promise<Saved | null> {
    const current = await this.options.projects.inspect(sessionId)
    const root = current.projectPath
    if (!(await safeDirectory(root, folder, false))) return null
    const pointer =
      selectedId === undefined
        ? await readRegular(join(root, folder, 'latest.json'))
        : JSON.stringify(selectedId)
    if (pointer === null) return null
    let runId: string
    try {
      runId = z.string().uuid().parse(JSON.parse(pointer))
    } catch {
      fail('剪辑任务索引无效。', 'edit_run_invalid')
    }
    if (!(await safeDirectory(root, `${folder}/${runId}`, false)))
      fail('找不到剪辑任务版本。', 'edit_run_missing')
    const file = await readRegular(join(root, folder, runId, 'run.json'))
    if (!file) fail('找不到剪辑任务记录。', 'edit_run_missing')
    let record: { body: string; signature: string }
    try {
      record = z
        .object({
          body: z.string(),
          signature: z.string().regex(/^[0-9a-f]{64}$/),
        })
        .parse(JSON.parse(file))
    } catch {
      fail('剪辑任务记录损坏，无法恢复。', 'edit_run_invalid')
    }
    const signature = createHmac('sha256', await this.key())
      .update(record.body)
      .digest()
    if (!timingSafeEqual(signature, Buffer.from(record.signature, 'hex')))
      fail('剪辑任务记录无法验证。', 'edit_run_invalid')
    let run: Run
    try {
      run = runSchema.parse(JSON.parse(record.body))
    } catch {
      fail('剪辑任务记录损坏，无法恢复。', 'edit_run_invalid')
    }
    if (
      run.runId !== runId ||
      run.sessionId !== sessionId ||
      run.base.projectId !== current.project.projectId
    )
      fail('剪辑任务与当前工程不匹配。', 'draft_project_mismatch')
    // A verified exact-file relink keeps the asset ID and bytes while changing
    // its location. Use the current binding in signed snapshots as well.
    const liveAssets = new Map(
      current.project.assets.map((asset) => [asset.id, asset]),
    )
    for (const snapshot of [run.base, run.draft, run.pendingCommit]) {
      for (const asset of snapshot?.assets ?? []) {
        if (!asset.linkedSource) continue
        const live = liveAssets.get(asset.id)
        if (
          live?.path === asset.path &&
          live.linkedSource?.sha256 === asset.linkedSource.sha256
        )
          asset.linkedSource = live.linkedSource
      }
    }
    if (!selectedId) this.trackDraft(run)
    return { run, root, current }
  }

  async create(root: string, run: Run): Promise<void> {
    await safeDirectory(root, `${folder}/${run.runId}`, true)
    await this.save(root, run, false)
    await writeJsonAtomic(join(root, folder, 'latest.json'), run.runId, {
      mode: 0o600,
    })
  }

  notifyDraft(run: Run): void {
    this.trackDraft(run)
    this.options.emitDraft?.(run.sessionId, run.runId, run.generation)
  }

  private trackDraft(run: Run): void {
    if (runningStates.has(run.state)) this.activeDrafts.add(run.sessionId)
    else this.activeDrafts.delete(run.sessionId)
  }

  async save(
    root: string,
    run: Run,
    notify = true,
    signal?: AbortSignal,
  ): Promise<void> {
    const body = JSON.stringify(run)
    const signature = createHmac('sha256', await this.key())
      .update(body)
      .digest('hex')
    await writeJsonAtomic(
      join(root, folder, run.runId, 'run.json'),
      { body, signature },
      { mode: 0o600, signal },
    )
    if (notify) this.notifyDraft(run)
  }

  async filmPointer(root: string): Promise<FilmPointer | undefined> {
    const file = await readRegular(join(root, folder, 'film.json'))
    if (!file) return undefined
    return filmPointerSchema.parse(JSON.parse(file) ?? undefined)
  }

  async saveFilmPointer(root: string, film: FilmPointer | undefined) {
    const path = join(root, folder, 'film.json')
    if (film) await writeJsonAtomic(path, film, { mode: 0o600 })
    else
      await unlink(path).catch((cause: NodeJS.ErrnoException) => {
        if (cause.code !== 'ENOENT') throw cause
      })
  }
}
