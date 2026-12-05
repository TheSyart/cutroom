import {
  motionSettingFields,
  resolveMotionIntensity,
} from '../motion-intensity'
import { basename } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import {
  defaultProjectSettings,
  isProjectStatsFresh,
  mergeProjectSettings,
  readProjectManifest,
  readProjectStamps,
  type ProjectBaseSettings,
  type ProjectBaseSettingsPatch,
  type ProjectManifest,
} from '../project-manifest'
import type { EditRunAction, EditRunMode, EditRunService } from '../edit-run'
import { type VideoProject } from '../types'
import { type ProjectManifestFile } from './manifest-format'
import { error } from './errors'

import type { ProjectStorePorts } from './ports'
import { projectOperation } from '../mcp-operation'

export class ProjectSettings {
  constructor(
    private readonly services: Pick<
      ProjectStorePorts,
      'files' | 'history' | 'manifests' | 'motion' | 'options' | 'repository'
    >,
  ) {}
  private readonly managedSessions = new Set<string>()

  async getProjectManifest(sessionId: string): Promise<ProjectManifest> {
    const root = await this.services.files.rootForSession(sessionId)
    return this.services.repository.serialized(root, async () => {
      const project = await this.services.repository.readBoundProject(
        root,
        sessionId,
      )
      const manifestFile = basename(
        this.services.repository.manifestPath(project),
      ) as ProjectManifestFile
      const existing = await readProjectManifest(root)
      const motionIntensity =
        this.services.motion.intensity(sessionId) ?? 'none'
      if (
        existing?.projectId === project.projectId &&
        existing.settings.motionIntensity === motionIntensity
      ) {
        const stamps = await readProjectStamps(root, manifestFile)
        if (isProjectStatsFresh(existing, stamps)) return existing
      }
      return this.services.manifests.syncProjectManifest(root, project, {
        manifestFile,
        motionIntensity,
      })
    })
  }

  async updateProjectSettings(
    input: {
      sessionId: string
      settings: ProjectBaseSettingsPatch
    },
    onChange?: (changed: boolean) => void,
  ): Promise<ProjectManifest> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const project = await this.services.repository.readBoundProject(
        root,
        input.sessionId,
      )
      const { previous, manifest } = await this.applySettingsPatch(
        root,
        input.sessionId,
        project,
        input.settings,
      )
      const changed = !isDeepStrictEqual(previous, manifest.settings)
      if (changed) {
        this.services.history.pushUndo(
          this.services.history.history(root, project),
          { settings: previous, expectedSettings: manifest.settings },
          project.revision,
        )
      }
      onChange?.(changed)
      return manifest
    })
  }

  async applySettingsPatch(
    root: string,
    sessionId: string,
    project: VideoProject,
    patch: ProjectBaseSettingsPatch,
    expected?: ProjectBaseSettings,
  ) {
    const metadata = await this.services.files.readWorkspaceMetadata(root)
    const existing = await readProjectManifest(root)
    const previous =
      existing?.projectId === project.projectId
        ? {
            ...existing.settings,
            ...motionSettingFields(
              resolveMotionIntensity(
                metadata,
                existing.settings.motionIntensity,
              ),
            ),
          }
        : defaultProjectSettings({
            motionIntensity: resolveMotionIntensity(metadata),
          })
    if (expected && !isDeepStrictEqual(expected, previous))
      error('工程设置已在其他位置更改，请先重新读取。', 'revision_conflict')
    const next = mergeProjectSettings(previous, patch)
    const updateMetadata =
      metadata && resolveMotionIntensity(metadata) !== next.motionIntensity
    if (updateMetadata) {
      await this.services.files.writeWorkspaceMetadata(root, {
        ...metadata,
        ...motionSettingFields(next.motionIntensity),
      })
    }
    const manifestFile = basename(
      this.services.repository.manifestPath(project),
    ) as ProjectManifestFile
    let manifest =
      existing?.projectId === project.projectId &&
      !updateMetadata &&
      isDeepStrictEqual(existing.settings, next) &&
      isProjectStatsFresh(existing, await readProjectStamps(root, manifestFile))
        ? existing
        : undefined
    if (!manifest) {
      try {
        manifest = await this.services.manifests.syncProjectManifest(
          root,
          project,
          {
            manifestFile,
            settingsOverride: next,
          },
        )
      } catch (cause) {
        if (updateMetadata)
          await this.services.files.writeWorkspaceMetadata(root, metadata)
        throw cause
      }
    }
    const explicitlyDisabled =
      patch.motionIntensity === 'none' ||
      (patch.motionIntensity === undefined && patch.motionEnabled === false)
    this.services.motion.rememberMotionSetting(
      sessionId,
      next.motionIntensity,
      expected
        ? previous.motionIntensity !== 'none' && next.motionIntensity === 'none'
        : explicitlyDisabled,
    )
    const operation = projectOperation.getStore()
    if (
      operation?.projectPath === root &&
      !isDeepStrictEqual(previous, manifest.settings)
    ) {
      operation.commits.push({
        revisionBefore: project.revision,
        revisionAfter: project.revision,
        summary: '更新工程设置',
        settings: { before: previous, after: manifest.settings },
        targets: [{ kind: 'projectSettings', id: project.projectId }],
      })
    }
    return { previous, manifest }
  }

  rememberPermission(sessionId: string, managed: boolean): void {
    if (managed) this.managedSessions.add(sessionId)
    else this.managedSessions.delete(sessionId)
  }

  isManaged(sessionId: string): boolean {
    return this.managedSessions.has(sessionId)
  }

  async editingPermission(input: {
    sessionId: string
    mode?: 'full' | 'managed'
  }): Promise<{ mode: 'full' | 'managed' }> {
    const root = await this.services.files.rootForSession(input.sessionId)
    return this.services.repository.serialized(root, async () => {
      const metadata = await this.services.files.readWorkspaceMetadata(root)
      if (!metadata || metadata.chatSessionId !== input.sessionId)
        error('当前会话未绑定这个剪辑工程。', 'workspace_session_required')
      const mode = input.mode ?? metadata.editingPermission ?? 'full'
      if (input.mode && mode !== (metadata.editingPermission ?? 'full')) {
        const runs = await this.services.options.editRuns?.()
        if (runs?.isRunning(input.sessionId))
          error('请先完成或停止当前剪辑任务，再切换权限。', 'edit_run_active')
        await this.services.files.writeWorkspaceMetadata(root, {
          ...metadata,
          editingPermission: mode,
        })
      }
      this.rememberPermission(input.sessionId, mode === 'managed')
      return { mode }
    })
  }

  async startEditRun(
    input: {
      sessionId: string
      brief: string
      mode?: EditRunMode
    },
    fromConversation = false,
  ) {
    const runs = await this.requireEditRuns()
    const status = await runs.create(
      input.sessionId,
      input.brief,
      input.mode,
      this.isManaged(input.sessionId),
    )
    this.services.motion.motion.end(input.sessionId, '已开始新的精剪任务。')
    runs.launch(input.sessionId, input.brief, fromConversation)
    return status
  }

  async editRunStatus(input: { sessionId: string }) {
    return (await this.requireEditRuns()).status(input.sessionId)
  }

  async editDraftSound(input: {
    sessionId: string
    runId: string
    generation: number
    command: import('../types').SoundClipCommand
    confirmedReviewId?: string
  }) {
    const runs = await this.requireEditRuns()
    const receipt = await runs.stageSound(
      input.sessionId,
      input.runId,
      input.generation,
      input.command,
      input.confirmedReviewId,
    )
    return { runId: input.runId, ...receipt }
  }

  async editRunDraft(input: { sessionId: string; runId?: string }) {
    return (await this.requireEditRuns()).draftSnapshot(
      input.sessionId,
      input.runId,
    )
  }

  async editRunAction(input: {
    sessionId: string
    action: EditRunAction
    runId?: string
    expectedRevision?: number
  }) {
    const status = await (
      await this.requireEditRuns()
    ).action(input.sessionId, input.action, input.runId, input.expectedRevision)
    this.services.motion.motion.end(input.sessionId, '精剪任务状态已变化。')
    return status
  }

  private async requireEditRuns(): Promise<EditRunService> {
    if (!this.services.options.editRuns)
      error('自主精剪服务不可用。', 'edit_run_unavailable')
    return this.services.options.editRuns()
  }
}
