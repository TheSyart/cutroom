import { projectOperation } from '../mcp-operation'
import {
  motionSettingFields,
  resolveMotionIntensity,
} from '../motion-intensity'
import { randomUUID } from 'node:crypto'
import { mkdir, rm } from 'node:fs/promises'
import { basename, isAbsolute, resolve } from 'node:path'
import { prepareProjectLayout } from '../project-layout'
import {
  readProjectManifest,
  sanitizeProjectFolderName,
  type ProjectBaseSettingsPatch,
} from '../project-manifest'
import {
  type VideoProject,
  type VideoProjectOpenInput,
  type VideoProjectResult,
} from '../types'
import {
  TIMELINE_FILE,
  type ProjectManifestFile,
  type WorkspaceMetadata,
} from './manifest-format'
import {
  type VideoProjectCreateInput,
  type VideoProjectRenameInput,
} from './contracts'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'

export class ProjectWorkspace {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      | 'files'
      | 'history'
      | 'manifests'
      | 'motion'
      | 'now'
      | 'options'
      | 'playback'
      | 'repository'
      | 'settings'
    >,
  ) {}
  /** Allocate a fresh project folder inside the default workspace (or parentDir) and initialize all base files. */
  async create(input?: VideoProjectCreateInput): Promise<VideoProjectResult> {
    let baseDir: string
    if (input?.parentDir !== undefined) {
      if (!isAbsolute(input.parentDir))
        error('项目父目录必须是绝对路径。', 'invalid_project_path')
      await mkdir(input.parentDir, { recursive: true })
      baseDir = await this.services.files.canonicalRoot(input.parentDir)
    } else {
      const configuredRoot =
        await this.services.files.resolveDefaultProjectsRoot()
      await mkdir(configuredRoot, { recursive: true })
      baseDir = await this.services.files.canonicalRoot(configuredRoot)
    }
    const now = this.services.now()
    const year = String(now.getFullYear())
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const explicitName = input?.name?.trim().slice(0, 200) || ''
    const baseDisplayName = explicitName || `未命名剪辑 ${month}-${day}`
    const folderSlug = explicitName
      ? `${year}${month}${day}-${sanitizeProjectFolderName(explicitName)}`
      : `${year}${month}${day}-未命名剪辑`

    let allocatedDir: string | null = null
    let displayName = baseDisplayName
    for (let attempt = 1; attempt <= 200; attempt += 1) {
      const folderName = attempt === 1 ? folderSlug : `${folderSlug}-${attempt}`
      const candidate = resolve(baseDir, folderName)
      try {
        await mkdir(candidate, { mode: 0o755 })
        allocatedDir = candidate
        if (!explicitName && attempt > 1) {
          displayName = `${baseDisplayName} (${attempt})`
        }
        break
      } catch (cause) {
        if ((cause as NodeJS.ErrnoException).code === 'EEXIST') continue
        throw cause
      }
    }
    if (!allocatedDir) {
      const fallback = resolve(
        baseDir,
        `${folderSlug}-${randomUUID().slice(0, 8)}`,
      )
      await mkdir(fallback, { mode: 0o755 })
      allocatedDir = fallback
    }
    const createdRoot = await this.services.files.canonicalRoot(allocatedDir)
    try {
      return await this.services.repository.serialized(createdRoot, () =>
        this.openAt(
          createdRoot,
          { projectPath: createdRoot, initialize: true },
          {
            initialName: displayName,
            initialSettings: input?.settings,
          },
        ),
      )
    } catch (cause) {
      await rm(createdRoot, { recursive: true, force: true }).catch(
        () => undefined,
      )
      throw cause
    }
  }

  /** Rename a project without moving its directory on disk. */
  async rename(input: VideoProjectRenameInput): Promise<{
    projectPath: string
    sessionId?: string
    name: string
    revision: number
  }> {
    const trimmed = input.name.trim()
    if (!trimmed || trimmed.length > 200)
      error('项目名称不能为空且不能超过 200 个字符。', 'invalid_project_name')
    const root = input.sessionId
      ? await this.services.files.rootForSession(input.sessionId)
      : input.projectPath
        ? await this.services.files.canonicalRoot(input.projectPath)
        : error('需要指定要重命名的项目。', 'invalid_project_path')
    return this.services.repository.serialized(root, async () => {
      this.services.repository.assertLayoutWritable(root)
      let current: VideoProject
      let boundSessionId: string | undefined
      let manifestFile: ProjectManifestFile
      if (input.sessionId) {
        current = await this.services.repository.readBoundProject(
          root,
          input.sessionId,
        )
        boundSessionId = input.sessionId
        manifestFile = basename(
          this.services.repository.manifestPath(current),
        ) as ProjectManifestFile
      } else {
        const metadata = await this.services.files.readWorkspaceMetadata(root)
        const found =
          metadata?.manifest ?? (await this.services.files.findManifest(root))
        if (!found)
          error('这个文件夹还没有剪辑工程。', 'project_not_initialized')
        manifestFile = found
        current = (await this.services.repository.loadProject(root, found))
          .project
        if (metadata?.chatSessionId) {
          try {
            if (
              (await this.services.files.rootForSession(
                metadata.chatSessionId,
              )) === root
            )
              boundSessionId = metadata.chatSessionId
          } catch {
            boundSessionId = undefined
          }
        }
      }
      if (input.expectedRevision !== undefined)
        this.services.repository.assertRevision(current, input.expectedRevision)
      if (current.name === trimmed) {
        await this.services.manifests.syncProjectManifest(root, current, {
          manifestFile,
        })
        if (boundSessionId) {
          try {
            this.services.options.renameSession?.(boundSessionId, trimmed)
          } catch {
            // Keep rename atomic even if session title sync fails.
          }
        }
        return {
          projectPath: root,
          ...(boundSessionId ? { sessionId: boundSessionId } : {}),
          name: trimmed,
          revision: current.revision,
        }
      }
      const next = structuredClone(current)
      next.name = trimmed
      const saved = await this.services.repository.saveNext(
        root,
        current,
        next,
        {
          source: 'user-ui',
          summary: '重命名工程',
        },
      )
      this.services.history.history(root, current).revision = saved.revision
      if (boundSessionId) {
        try {
          this.services.options.renameSession?.(boundSessionId, trimmed)
        } catch {
          // Keep rename atomic even if session title sync fails.
        }
      }
      return {
        projectPath: root,
        ...(boundSessionId ? { sessionId: boundSessionId } : {}),
        name: trimmed,
        revision: saved.revision,
      }
    })
  }

  async open(input: VideoProjectOpenInput): Promise<VideoProjectResult> {
    const root =
      'sessionId' in input
        ? await this.services.files.rootForSession(input.sessionId)
        : await this.services.files.canonicalRoot(input.projectPath)
    return this.services.repository.serialized(root, () =>
      this.openAt(root, input),
    )
  }

  private async openAt(
    root: string,
    input: VideoProjectOpenInput,
    options?: {
      initialName?: string
      initialSettings?: ProjectBaseSettingsPatch
    },
  ): Promise<VideoProjectResult> {
    let metadata: WorkspaceMetadata | null = null
    let metadataProblem: unknown
    let editRunRecovery: string | undefined
    let hadCurrentBinding = false
    try {
      metadata = await this.services.files.readWorkspaceMetadata(root)
      hadCurrentBinding = Boolean(metadata)
      metadata ??= await this.services.files.readWorkspaceMetadata(root, true)
    } catch (cause) {
      metadataProblem = cause
    }
    const existingManifest =
      metadata?.manifest ?? (await this.services.files.findManifest(root))
    if (!existingManifest && !input.initialize)
      error('这个文件夹还没有剪辑工程，请先初始化。', 'project_not_initialized')
    let sessionId = 'sessionId' in input ? input.sessionId : null
    const manifest = existingManifest ?? TIMELINE_FILE
    const loaded = existingManifest
      ? await this.services.repository.loadProject(root, manifest)
      : null
    if (loaded) {
      try {
        if (metadataProblem) throw metadataProblem
        editRunRecovery = await prepareProjectLayout(
          root,
          loaded.project.projectId,
          loaded.project.assets,
          this.services.options.stateRoot,
        )
        if (!hadCurrentBinding && metadata)
          hadCurrentBinding = Boolean(
            await this.services.files.readWorkspaceMetadata(root),
          )
        this.services.repository.noteLayoutRecovery(root)
      } catch (cause) {
        const reason = cause instanceof Error ? cause.message : String(cause)
        this.services.repository.noteLayoutRecovery(root, reason)
        return {
          ...this.services.history.result(
            root,
            metadata?.chatSessionId ?? '',
            loaded.project,
          ),
          readOnlyReason: reason,
          canUndo: false,
          canRedo: false,
        }
      }
    } else if (metadataProblem || metadata) {
      error('已有工程绑定缺少有效的时间线，请恢复后重试。', 'project_invalid')
    }
    if (sessionId !== null && metadata && metadata.chatSessionId !== sessionId)
      error('当前会话未绑定这个剪辑工程。', 'workspace_session_required')
    const project =
      loaded?.project ??
      (await this.services.repository.initialize(root, options?.initialName))
    if (metadata?.projectId === project.projectId && sessionId === null) {
      try {
        if (
          (await this.services.files.rootForSession(metadata.chatSessionId)) ===
          root
        )
          sessionId = metadata.chatSessionId
      } catch {
        // The old Build session is no longer available.
      }
    }
    if (
      'sessionId' in input &&
      metadata &&
      metadata.projectId !== project.projectId
    )
      error(
        '工程绑定已经改变，请从文件夹重新打开。',
        'workspace_session_required',
      )
    if (!sessionId) {
      sessionId = this.services.options.createBuildSession(
        root,
        project.name,
      ).id
      if ((await this.services.files.rootForSession(sessionId)) !== root)
        error('无法建立工作区会话。', 'workspace_session_required')
    }
    const current = loaded?.migrated
      ? await this.services.repository.persistMigration(root, project)
      : project
    const boundMetadata =
      metadata?.projectId === project.projectId ? metadata : null
    const previousManifest = await readProjectManifest(root)
    const storedIntensity = resolveMotionIntensity(
      boundMetadata,
      previousManifest?.projectId === project.projectId
        ? previousManifest.settings.motionIntensity
        : 'none',
    )
    const motionIntensity = resolveMotionIntensity(
      options?.initialSettings,
      storedIntensity,
    )
    if (
      !hadCurrentBinding ||
      !boundMetadata ||
      boundMetadata.chatSessionId !== sessionId ||
      boundMetadata.manifest !== manifest ||
      boundMetadata.motionIntensity !== motionIntensity ||
      boundMetadata.motionEnabled !== (motionIntensity !== 'none')
    )
      await this.services.files.writeWorkspaceMetadata(root, {
        ...(boundMetadata ?? {}),
        schemaVersion: 1,
        projectId: project.projectId,
        chatSessionId: sessionId,
        manifest,
        ...motionSettingFields(motionIntensity),
      })
    await this.services.manifests.syncProjectManifest(root, current, {
      manifestFile: manifest,
      touchOpenedAt: true,
      initialSettings: options?.initialSettings,
      motionIntensity,
    })
    this.services.settings.rememberPermission(
      sessionId,
      boundMetadata?.editingPermission === 'managed',
    )
    this.services.motion.rememberMotionSetting(sessionId, motionIntensity)
    this.services.motion.motion.reopen(sessionId)
    this.services.options.ensureSession?.(sessionId)
    this.services.playback.warmPlaybackProxies(root, current.assets)
    return {
      ...this.services.history.result(root, sessionId, current),
      ...(editRunRecovery ? { editRunRecovery } : {}),
    }
  }

  /** Read the bound project without writing metadata or touching history. */
  async inspect(sessionId: string): Promise<VideoProjectResult> {
    const root = await this.services.files.rootForSession(sessionId)
    return this.services.repository.serialized(root, async () => {
      const project = await this.services.repository.readBoundProject(
        root,
        sessionId,
      )
      const operation = projectOperation.getStore()
      if (operation?.projectPath === root)
        operation.observedRevision = project.revision
      return this.services.history.result(root, sessionId, project)
    })
  }

  /** Resolve the actual timeline rather than trusting the recent-project card. */
  async inspectDeletionTarget(root: string) {
    const metadata =
      (await this.services.files.readWorkspaceMetadata(root)) ??
      (await this.services.files.readWorkspaceMetadata(root, true))
    const manifest =
      metadata?.manifest ?? (await this.services.files.findManifest(root))
    if (!manifest) error('找不到有效的剪辑工程。', 'project_invalid')
    const { project } = await this.services.repository.loadProject(
      root,
      manifest,
    )
    if (metadata && project.projectId !== metadata.projectId)
      error('剪辑工程与工作区绑定不匹配。', 'project_invalid')
    return {
      projectId: project.projectId,
      name: project.name,
      revision: project.revision,
    }
  }
}
