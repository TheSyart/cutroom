import { publishChecked } from '../review/tasks'
import { committedTargets, projectOperation } from '../mcp-operation'
import { randomUUID } from 'node:crypto'
import {
  copyFile,
  lstat,
  readFile,
  readlink,
  realpath,
  symlink,
  unlink,
} from 'node:fs/promises'
import { basename, dirname, resolve } from 'node:path'
import { writeJsonAtomic } from '../../store/atomic-json'
import { withPersistenceLock } from '../../store/persistence/io'
import { DEFAULT_MASTER_LOUDNESS } from '../types'
import { assertValidVideoProject } from '../commands'
import { prepareProjectLayout } from '../project-layout'
import { validLibraryAssetLink, resolveLinkedVideo } from '../linked-media'
import {
  videoProjectSchema,
  videoProjectSchemaV1,
  type VideoProject,
  type VideoProjectCommitDraftInput,
  type VideoProjectV1,
} from '../types'
import {
  TIMELINE_FILE,
  type ProjectManifestFile,
  WORKSPACE_DIRECTORY,
} from './manifest-format'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

const MIGRATIONS_DIRECTORY = `${WORKSPACE_DIRECTORY}/migrations`

function migrateVideoProjectV1(project: VideoProjectV1): VideoProject {
  const track = { id: 'main', kind: 'video' as const, name: '主画面', index: 0 }
  let start = 0
  const clips = project.clips.map((clip) => {
    const duration = (clip.sourceOut - clip.sourceIn) / clip.speed
    const migrated = { ...clip, trackId: 'main', timelineStart: start }
    start += duration
    return migrated
  })
  return {
    ...project,
    schemaVersion: 2,
    tracks: [track],
    clips,
    subtitles: [],
  }
}

export class ProjectRepository {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'manifests' | 'motion' | 'now' | 'options'
    >,
  ) {}
  private readonly blockedLayouts = new Map<string, string>()

  private readonly locks = new Map<string, Promise<void>>()

  private readonly missingAssets = new WeakMap<VideoProject, string[]>()

  private readonly manifestPaths = new WeakMap<VideoProject, string>()

  async initialize(root: string, initialName?: string): Promise<VideoProject> {
    const timestamp = this.services.now().toISOString()
    const project: VideoProject = {
      schemaVersion: 2,
      projectId: randomUUID(),
      masterLoudness: { ...DEFAULT_MASTER_LOUDNESS },
      name: initialName?.trim().slice(0, 200) || basename(root) || '未命名剪辑',
      revision: 0,
      lastMutation: {
        revision: 0,
        source: 'user-ui',
        summary: '创建工程',
        at: timestamp,
      },
      createdAt: timestamp,
      updatedAt: timestamp,
      assets: [],
      tracks: [{ id: 'main', kind: 'video', name: '主画面', index: 0 }],
      clips: [],
      subtitles: [],
      canvas: { fit: 'contain', background: '#000000' },
    }
    await this.validateProject(root, project)
    await prepareProjectLayout(
      root,
      project.projectId,
      project.assets,
      this.services.options.stateRoot,
    )
    await this.services.files.ensureDirectory(root, 'assets')
    await this.services.files.ensureDirectory(root, WORKSPACE_DIRECTORY)
    const timelinePath = resolve(root, TIMELINE_FILE)
    await withPersistenceLock(timelinePath, async () => {
      if (await this.services.files.isRegularFile(timelinePath))
        error('工程已在其他位置创建，请重新打开。', 'revision_conflict')
      await writeJsonAtomic(timelinePath, project)
    })
    this.manifestPaths.set(project, timelinePath)
    return project
  }

  missingAssetIds(project: VideoProject) {
    return this.missingAssets.get(project)
  }

  noteLayoutRecovery(root: string, reason?: string): void {
    if (reason === undefined) this.blockedLayouts.delete(root)
    else this.blockedLayouts.set(root, reason)
  }

  assertLayoutWritable(root: string): void {
    const reason = this.blockedLayouts.get(root)
    if (reason !== undefined) error(reason, 'project_migration_blocked')
  }

  async readBoundProject(
    root: string,
    sessionId: string,
  ): Promise<VideoProject> {
    this.assertLayoutWritable(root)
    const metadata = await this.services.files.readWorkspaceMetadata(root)
    if (metadata?.chatSessionId !== sessionId)
      error('当前会话未绑定这个剪辑工程。', 'workspace_session_required')
    const manifest =
      metadata.manifest ?? (await this.services.files.findManifest(root))
    if (!manifest) error('剪辑工程清单无法读取。', 'project_invalid')
    const loaded = await this.loadProject(root, manifest)
    if (metadata.projectId !== loaded.project.projectId)
      error(
        '工程绑定已经改变，请从文件夹重新打开。',
        'workspace_session_required',
      )
    const bound = projectOperation.getStore()?.externalBinding
    if (bound) {
      const directory = await lstat(root, { bigint: true })
      if (
        projectOperation.getStore()?.externalCurrent?.() === false ||
        bound.sessionId !== sessionId ||
        bound.path !== root ||
        bound.projectId !== loaded.project.projectId ||
        bound.identity !== String(directory.dev) + ':' + String(directory.ino)
      )
        error('外部 MCP 工程绑定已失效。', 'workspace_session_required')
    }
    this.services.motion.rememberMotionSetting(
      sessionId,
      Boolean(metadata?.motionEnabled),
    )
    return loaded.project
  }

  async persistMigration(
    root: string,
    project: VideoProject,
  ): Promise<VideoProject> {
    const migrations = resolve(root, MIGRATIONS_DIRECTORY)
    await this.services.files.ensureDirectory(root, MIGRATIONS_DIRECTORY)
    const stamp = this.services.now().toISOString().replace(/[:.]/g, '-')
    const path = this.manifestPath(project)
    await copyFile(
      path,
      resolve(migrations, `${basename(path, '.json')}-v1-${stamp}.json`),
    )
    return this.saveNext(root, project, project, {
      source: 'user-ui',
      summary: '打开并迁移旧版工程',
    })
  }

  async readManifestJson(path: string): Promise<unknown> {
    try {
      if (!(await lstat(path)).isFile() || (await realpath(path)) !== path)
        throw new Error('invalid manifest')
      return JSON.parse(await readFile(path, 'utf8')) as unknown
    } catch {
      error(
        `剪辑工程已损坏或无法读取，请恢复 ${basename(path)} 后重试。`,
        'project_invalid',
      )
    }
  }

  async loadProject(
    root: string,
    manifest: ProjectManifestFile,
    manifestOnly = false,
    allowReadOnlyPreview = false,
  ): Promise<{
    project: VideoProject
    migrated: boolean
    readOnlyReason?: string
  }> {
    const path = resolve(root, manifest)
    const raw = await this.readManifestJson(path)
    const version =
      raw && typeof raw === 'object' && 'schemaVersion' in raw
        ? (raw as { schemaVersion?: unknown }).schemaVersion
        : undefined
    // Never feed a forward-compatible projection to a writer. Only the
    // explicit folder-open path can show fields this build understands.
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const prod = 'production' in raw ? raw.production : undefined
      const prodVersion =
        prod && typeof prod === 'object' && 'schemaVersion' in prod
          ? prod.schemaVersion
          : undefined
      const futureProduction =
        typeof prodVersion === 'number' &&
        Number.isSafeInteger(prodVersion) &&
        prodVersion > 1
      const futureTimeline =
        typeof version === 'number' &&
        Number.isSafeInteger(version) &&
        version > 2
      if (futureTimeline || (version === 2 && futureProduction)) {
        const reason =
          '此工程由更新版本的 Cutroom 创建。当前只读显示可识别的内容，请升级后编辑。'
        if (!allowReadOnlyPreview) error(reason, 'project_invalid')
        const preview = videoProjectSchema.strip().safeParse({
          ...raw,
          schemaVersion: 2,
          ...(futureProduction ? { production: undefined } : {}),
        })
        if (!preview.success)
          error(
            '此工程使用了更新的格式，无法安全预览。请升级 Cutroom 后打开。',
            'project_invalid',
          )
        await this.validateProject(root, preview.data)
        return {
          project: preview.data,
          migrated: false,
          readOnlyReason: reason,
        }
      }
    }
    let project: VideoProject
    let migrated = false
    if (version === 1) {
      const parsed = videoProjectSchemaV1.safeParse(raw)
      if (!parsed.success)
        error(`剪辑工程格式无效，请恢复有效的 ${manifest}。`, 'project_invalid')
      project = migrateVideoProjectV1(parsed.data)
      migrated = true
    } else {
      const parsed = videoProjectSchema.safeParse(raw)
      if (!parsed.success)
        error(`剪辑工程格式无效，请恢复有效的 ${manifest}。`, 'project_invalid')
      project = parsed.data
    }
    if (manifestOnly) {
      assertValidVideoProject(project)
      return { project, migrated }
    }
    await this.validateProject(root, project)
    this.manifestPaths.set(project, path)
    if (project.assets.some((asset) => asset.libraryResourceId))
      this.services.options.resourceLibrary?.registerProject(path)
    return { project, migrated }
  }

  private async validateProject(
    root: string,
    project: VideoProject,
  ): Promise<void> {
    assertValidVideoProject(project)
    const missing: string[] = []
    for (const asset of project.assets) {
      if (!(await this.services.files.resolveAssetFile(root, asset)))
        missing.push(asset.id)
    }
    this.missingAssets.set(project, missing)
  }

  async saveNext(
    root: string,
    current: VideoProject,
    next: VideoProject,
    mutation: NonNullable<VideoProjectCommitDraftInput['mutation']> & {
      generatedAssetId?: string
      removedLibraryAssetId?: string
    },
    signal?: AbortSignal,
    commitId?: string,
    prepareLinks?: (
      recordRollback: (rollback: () => Promise<void>) => void,
    ) => Promise<void>,
    restoreReferences = false,
  ): Promise<VideoProject> {
    const saved = structuredClone(next)
    if (commitId) saved.precisionCommitId = commitId
    else delete saved.precisionCommitId
    saved.revision = current.revision + 1
    saved.updatedAt = this.services.now().toISOString()
    const activeOperation = projectOperation.getStore()
    const operation =
      activeOperation?.projectPath === root ? activeOperation : undefined
    saved.lastMutation = {
      ...(operation ? { operationId: operation.callId } : {}),
      ...mutation,
      revision: saved.revision,
      at: saved.updatedAt,
    }
    const libraryAssets = (project: VideoProject) =>
      new Map(
        project.assets.flatMap((asset) =>
          asset.libraryResourceId
            ? [[asset.libraryResourceId, asset] as const]
            : [],
        ),
      )
    const before = libraryAssets(current)
    const after = libraryAssets(saved)
    const added = [...after.values()].filter(
      (asset) => !before.has(asset.libraryResourceId!),
    )
    const removed = [...before.values()].filter(
      (asset) => !after.has(asset.libraryResourceId!),
    )
    const changed = added.length > 0 || removed.length > 0
    if (!prepareLinks && !changed) await this.validateProject(root, saved)
    signal?.throwIfAborted()
    const manifestPath = this.manifestPath(current)
    // Different Core instances can share a project directory. Recheck the durable revision inside the file lock.
    await withPersistenceLock(manifestPath, async () => {
      const disk = await this.readManifestJson(manifestPath)
      if (
        !disk ||
        typeof disk !== 'object' ||
        !('projectId' in disk) ||
        !('revision' in disk) ||
        disk.projectId !== current.projectId ||
        disk.revision !== current.revision
      )
        error('工程已在其他位置更新，请重新加载后再编辑。', 'revision_conflict')
      const publish = async () => {
        const rollback: Array<() => Promise<void>> = []
        try {
          for (const asset of added) {
            if (!validLibraryAssetLink(asset))
              error('资源库链接无效。', 'workspace_path_escape')
            const original = await realpath(
              await this.services.files
                .requireResourceLibrary()
                .originalPath(asset.libraryResourceId!),
            )
            if (original !== asset.linkedSource!.path)
              error('资源库原件与工程记录不符。', 'workspace_path_escape')
            await this.services.files.ensureDirectory(root, 'assets')
            const path = this.services.files.assetPath(root, asset.path)
            try {
              await symlink(original, path, 'file')
              rollback.push(() => unlink(path))
            } catch (cause) {
              if (
                (cause as NodeJS.ErrnoException).code !== 'EEXIST' ||
                (await readlink(path).catch(() => null)) !== original
              )
                throw cause
            }
            if (!(await resolveLinkedVideo(root, asset)))
              error('资源库原件内容已变化。', 'resource_original_mismatch')
          }
          if (prepareLinks) await prepareLinks((undo) => rollback.push(undo))
          if (prepareLinks || changed) await this.validateProject(root, saved)
          await publishChecked(
            {
              projectPath: root,
              project: current,
              sessionId: operation?.sessionId ?? '',
            },
            saved,
            () => writeJsonAtomic(manifestPath, saved, { signal }),
          )
        } catch (cause) {
          for (const undo of rollback.reverse())
            await undo().catch(() => undefined)
          throw cause
        }
        for (const asset of removed) {
          const path = this.services.files.assetPath(root, asset.path)
          if (
            validLibraryAssetLink(asset) &&
            (await realpath(dirname(path)).catch(() => null)) ===
              dirname(path) &&
            (await readlink(path).catch(() => null)) ===
              asset.linkedSource!.path
          )
            await unlink(path).catch(() => undefined)
        }
        operation?.commits.push({
          revisionBefore: current.revision,
          revisionAfter: saved.revision,
          summary: mutation.summary,
          targets: committedTargets(current, saved),
        })
      }
      if (changed)
        await this.services.files
          .requireResourceLibrary()
          .withProjectReferences(
            {
              projectId: saved.projectId,
              projectName: saved.name,
              projectPath: root,
              manifestPath,
              before: [...before.keys()],
              after: [...after.keys()],
              restore: restoreReferences,
            },
            publish,
          )
      else await publish()
    })
    this.manifestPaths.set(saved, manifestPath)
    try {
      await this.services.manifests.syncProjectManifest(root, saved, {
        manifestFile: basename(manifestPath) as ProjectManifestFile,
      })
    } catch {
      // Timeline write already succeeded; manifest stats will self-heal on next open/save.
    }
    return saved
  }

  manifestPath(project: VideoProject): string {
    const path = this.manifestPaths.get(project)
    if (!path) error('剪辑工程清单无法读取。', 'project_invalid')
    return path
  }

  assertRevision(project: VideoProject, expectedRevision: number): void {
    if (project.revision !== expectedRevision)
      error('工程已在其他位置更新，请重新加载后再编辑。', 'revision_conflict')
  }

  /** Run the desktop's final checks and deletion inside the timeline write lock. */
  withProjectDeletionLock<T>(
    root: string,
    action: () => Promise<T>,
  ): Promise<T> {
    return this.serialized(root, action)
  }

  async serialized<T>(root: string, action: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(root) ?? Promise.resolve()
    const run = previous.catch(() => undefined).then(action)
    const settled = run.then(
      () => undefined,
      () => undefined,
    )
    this.locks.set(root, settled)
    try {
      return await run
    } finally {
      if (this.locks.get(root) === settled) this.locks.delete(root)
    }
  }
}
