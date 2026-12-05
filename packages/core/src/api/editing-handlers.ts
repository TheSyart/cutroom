import { activeEntry, resolveModelAuthMode } from '../config/model-config'
import { mkdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { EmperorError } from '../errors'
import type { RuntimePaths } from '../runtime/paths'
import type { HarnessHost } from '../harness/host/host'
import type { ChatService } from './chat-service'
import { loadLocalConfig, saveLocalConfig } from '../config/local-config'
import type { CliBridgeCoordinator } from '../bridge/cli-bridge-coordinator'
import type { CoreSessionApplicationService } from './services/session-application-service'
import type { ExportJobService } from '../editing/export-jobs'
import type { VideoProjectService } from '../editing/project-store'
import type { VideoAnalysisService } from '../editing/analysis/service'
import type { EditRunService } from '../editing/edit-run'
import type {
  CoreApiCreateOptions,
  VideoWorkspaceConfig,
} from './core-api-types'

interface EditingHandlersOptions {
  host: HarnessHost
  paths: RuntimePaths
  cliBridge: CliBridgeCoordinator
  chatService: ChatService
  videoProject: VideoProjectService
  videoAnalysis: VideoAnalysisService
  exportJobs: ExportJobService
  renderMotionFrame: CoreApiCreateOptions['renderMotionFrame']
  renderPipAssets: CoreApiCreateOptions['renderPipAssets']
  listSessions: CoreSessionApplicationService['list']
}
export class EditingHandlers {
  constructor(private readonly deps: EditingHandlersOptions) {}

  private videoEditRunService?: Promise<EditRunService>

  videoEditRuns(): Promise<EditRunService> {
    this.videoEditRunService ??= import('../editing/precision-runtime')
      .then(({ installPrecisionEditing }) =>
        installPrecisionEditing({
          host: this.deps.host,
          externalTurn: async (sessionId, content, signal, displayContent) => {
            const entry = activeEntry(this.deps.host.kept.modelConfig)
            if (!entry || resolveModelAuthMode(entry) !== 'external_cli')
              return undefined
            await this.deps.cliBridge.waitUntilIdle(sessionId, signal)
            const submitted = await this.deps.chatService.submit({
              sessionId,
              content,
              displayContent,
              uiHidden: !displayContent,
              source: 'video-precision-edit',
              signal,
            })
            return (
              submitted.result ?? {
                kind: 'aborted',
                by: 'system',
                turnId: submitted.turnId,
              }
            )
          },
          renderMotionFrame: this.deps.renderMotionFrame,
          renderPipAssets: this.deps.renderPipAssets,
          projects: this.deps.videoProject,
          analysis: this.deps.videoAnalysis,
          exportJobs: this.deps.exportJobs,
          stateRoot: this.deps.paths.stateRoot,
        }),
      )
      .catch((error: unknown) => {
        this.videoEditRunService = undefined
        throw error
      })
    return this.videoEditRunService
  }

  async isEditingProjectBusy(projectPath: string): Promise<boolean> {
    if (this.deps.exportJobs.busy(projectPath)) return true
    const sessions = this.deps
      .listSessions()
      .filter(
        (session) =>
          session.project_path && resolve(session.project_path) === projectPath,
      )
    const runs = await this.videoEditRunService
    return sessions.some(
      (session) =>
        this.deps.host.isBusy(session.id) ||
        this.deps.cliBridge.isRunning(session.id) ||
        runs?.isRunning(session.id),
    )
  }

  async getVideoWorkspaceConfig(): Promise<VideoWorkspaceConfig> {
    const defaultDir =
      this.deps.paths.stateRootSource === 'default'
        ? join(homedir(), '.cutroom', 'projects')
        : join(this.deps.paths.stateRoot, 'user-projects')
    const config = await loadLocalConfig(this.deps.paths.stateRoot)
    const configuredDir = config.editing.defaultProjectsDir
    if (configuredDir) {
      return {
        configuredDir,
        effectiveDir: configuredDir,
        defaultDir,
        source: 'config',
      }
    }
    const envRaw = process.env.CUTROOM_PROJECTS_DIR?.trim()
    if (envRaw && isAbsolute(envRaw)) {
      return {
        configuredDir: null,
        effectiveDir: resolve(envRaw),
        defaultDir,
        source: 'env',
      }
    }
    return {
      configuredDir: null,
      effectiveDir: defaultDir,
      defaultDir,
      source: 'default',
    }
  }

  async setVideoWorkspaceConfig(input: {
    defaultProjectsDir: string | null
  }): Promise<VideoWorkspaceConfig> {
    let nextDir: string | null = null
    if (input.defaultProjectsDir !== null) {
      const trimmed = input.defaultProjectsDir.trim()
      if (!trimmed || !isAbsolute(trimmed)) {
        throw new EmperorError(
          '默认工作区路径必须是绝对路径。',
          'invalid_project_path',
        )
      }
      nextDir = resolve(trimmed)
      const info = await stat(nextDir).catch(() => null)
      if (info && !info.isDirectory()) {
        throw new EmperorError(
          '所选路径不是有效文件夹。',
          'invalid_project_path',
        )
      }
      if (!info) {
        await mkdir(nextDir, { recursive: true })
      }
    }
    const config = await loadLocalConfig(this.deps.paths.stateRoot)
    await saveLocalConfig(this.deps.paths.stateRoot, {
      ...config,
      editing: { defaultProjectsDir: nextDir },
    })
    return this.getVideoWorkspaceConfig()
  }
  async hasActiveEditRun(sessionId: string): Promise<boolean> {
    if (!this.videoEditRunService) return false
    try {
      const runs = await this.videoEditRunService
      if (runs.isRunning(sessionId)) return true
      const status = await runs.status(sessionId)
      return Boolean(
        status && !['delivered', 'cancelled', 'paused'].includes(status.state),
      )
    } catch {
      return false
    }
  }
  async dispose() {
    await this.videoEditRunService?.then(
      (runs) => runs.dispose(),
      () => undefined,
    )
  }
}
