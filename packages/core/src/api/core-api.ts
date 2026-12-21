import { activeEntry, resolveModelAuthMode } from '../config/model-config'
import type { DirectorInput } from './director-input'
import type { DirectorResult } from './director'
import type { AgentExportDeps } from '../editing/export-job-tool'
import type { VideoProjectServiceOptions } from '../editing/project-store'
import type { ReviewServer } from '../editing/review/server'
import { SessionHandlers } from './session-handlers'
import { MediaHandlers } from './media-handlers'
import { SettingsHandlers } from './settings-handlers'
import { EditingHandlers } from './editing-handlers'
import { SessionAccess } from './session-access'
import { ProjectCoverService } from '../editing/cover-service'
import { ImageGenerationService } from '../media/image-gen/service'
import { ResourceCandidates } from '../media/resource-candidates'
import { CreatorMemory } from '../memory/creator'
import { GeneratedResourceLibrary } from '../media/resource-library'
import { ResourceLibraryScan } from '../media/resource-library-scan'
import { GptSubscriptionImageBackend } from '../media/image-gen/gpt-subscription-backend'
import { GeminiSubscriptionImageBackend } from '../media/image-gen/gemini-subscription-backend'
import type {
  ImageGenerationBackend,
  SubscriptionImageProvider,
} from '../media/image-gen/types'
import { timelineLayout } from '../editing/timeline'
import { join, relative, resolve } from 'node:path'
import type { AttachmentStore } from '../attachments/store'
import type { RuntimePaths } from '../runtime/paths'
import { HarnessHost } from '../harness/host/host'
import { type ViewScope } from '../harness/host/scope'
import { LOG_FILE } from '../session-log/store'
import { CoreMutationGuardError } from './mutation-guard'
import { ChatService, InvalidSessionError } from './chat-service'
import { CoreConfigService } from './services/config-service'
import { CoreSessionDefaultsService } from './services/session-defaults-service'
import { CoreMemoryService } from './services/memory-service'
import { CoreModelService } from './services/model-service'
import { externalMcpProjects } from '../bridge/external-mcp-projects'
import { CliBridgeCoordinator } from '../bridge/cli-bridge-coordinator'
import { GrokSubscriptionImageBackend } from '../media/image-gen/grok-subscription-backend'
import { VideoGenService } from '../media-gen/video-gen-service'
import { AudioGenService } from '../media-gen/audio-gen-service'
import { MediaSuiteConfigService } from '../media-gen/media-suite-config'
import { SeedAudioService } from '../media-gen/seed-audio-service'
import { VoiceSuiteService } from '../media-gen/voice-suite-service'
import {
  AliyunImageBackend,
  VolcengineImageBackend,
} from '../media/image-gen/cloud-image-backends'
import { CoreSkillService } from './services/skill-service'
import { logger } from '../util/log'
import { CoreSessionApplicationService } from './services/session-application-service'
import {
  CoreCommandApplicationService,
  type CommandPlanSwitchOutcome,
} from './services/command-application-service'
import { mimeFor, WorkspaceFilesService } from '../workspace/files'
import { ExportJobService } from '../editing/export-jobs'
import { DouyinCliService } from '../douyin/service'
import { DouyinPlatform } from '../platforms/douyin'
import { PlatformRegistry } from '../platforms/registry'
import { VideoProjectService } from '../editing/project-store'
import { VideoAnalysisService } from '../editing/analysis/service'
import { WorkspaceOperationError } from '../workspace/common'
import { WorkspaceReferenceService } from '../workspace/references'
import {
  WorkspaceMediaGrants,
  workspaceMediaUrl,
} from '../workspace/media-grants'
import { PreviewConverter } from '../workspace/preview-convert'
import { CommandPlatform } from '../commands/platform'
import { SessionTransitionService } from '../commands/session-transition'
import type {
  CoreApiCreateOptions,
  VideoWorkspaceConfig,
} from './core-api-types'
export type {
  CoreApiCreateOptions,
  CoreRuntimeEventPayload,
  CoreRuntimeReplayPayload,
  CoreTaskRecord,
  VideoWorkspaceConfig,
} from './core-api-types'

type Dict = Record<string, unknown>

/** Desktop facade for Cutroom projects, conversations, settings and media. */
export class CoreApi {
  private readonly access: SessionAccess
  private readonly sessionHandlers: SessionHandlers
  private readonly mediaHandlers: MediaHandlers
  private readonly settingsHandlers: SettingsHandlers
  private readonly editingHandlers: EditingHandlers

  readonly root: string

  readonly paths: RuntimePaths

  readonly host: HarnessHost

  readonly attachmentStore: AttachmentStore

  readonly chatService: ChatService

  readonly cliBridge: CliBridgeCoordinator

  readonly configService: CoreConfigService

  readonly sessionDefaultsService: CoreSessionDefaultsService

  readonly memoryService: CoreMemoryService

  readonly modelService: CoreModelService

  readonly resourceCandidates: ResourceCandidates

  readonly resourceLibrary: GeneratedResourceLibrary

  readonly resourceScan: ResourceLibraryScan

  /** Media generation services shared by settings and editing tools. */
  readonly mediaSuiteConfig: MediaSuiteConfigService

  readonly seedAudioService: SeedAudioService

  readonly voiceSuiteService: VoiceSuiteService

  readonly videoGenService: VideoGenService

  readonly audioGenService: AudioGenService

  readonly skillService: CoreSkillService

  readonly workspaceFilesService: WorkspaceFilesService

  private readonly geminiImages?: GeminiSubscriptionImageBackend

  private readonly imageService: ImageGenerationService

  readonly videoCover: ProjectCoverService

  private reviewServer?: ReviewServer
  readonly creatorMemory: CreatorMemory
  private async creatorContext(
    sessionId: string,
    projectId: string,
    request: string,
    learn = false,
  ) {
    try {
      const snapshot = await this.videoProject.inspect(sessionId)
      if (snapshot.readOnlyReason || snapshot.project.projectId !== projectId)
        return
      const { listCases } = await import('../editing/reuse/cases')
      const { name, structure } = snapshot.project
      const context = {
        projectId,
        name: name + ' ' + (structure?.thesis ?? ''),
        request: request.slice(0, 8000),
      }
      let captured: ReturnType<typeof listCases> | undefined
      const examples = () =>
        (captured ??= listCases(
          this.resourceLibrary.reuseRoot,
          snapshot.project,
        ))
      if (learn) this.creatorMemory.observe(context, examples)
      return this.creatorMemory.context(context, examples)
    } catch {
      // Losing a derived preference can never prevent a project opening.
      return undefined
    }
  }
  readonly exportJobs = new ExportJobService(async (snap) => {
    const { delivered } = await import('../editing/reuse/jobs')
    // A queued export can finish after a subsequent edit or undo.
    // Learn only from that exact delivery, never the mutable usage ledger.
    const active = delivered(this.resourceLibrary.reuseRoot, snap.project)
    if (!active.length) return
    const { catalogEntries } = await import('../editing/reuse/index')
    const { projectId, name } = snap.project
    this.creatorMemory.learnUse(
      { projectId, name, request: snap.project.structure?.thesis ?? '' },
      catalogEntries.filter((e) =>
        active.some(
          (r) =>
            r.scope === 'builtin' &&
            r.kind === e.ref.kind &&
            r.id === e.ref.id &&
            r.version === e.ref.version,
        ),
      ),
    )
  })

  readonly douyin: DouyinCliService

  readonly platforms: PlatformRegistry

  readonly director: (input: DirectorInput) => Promise<DirectorResult>
  readonly videoProject: VideoProjectService

  readonly videoAnalysis: VideoAnalysisService

  readonly workspaceReferenceService: WorkspaceReferenceService

  private readonly mediaGrants = new WorkspaceMediaGrants()

  private readonly previewConverter: PreviewConverter

  private closePromise?: Promise<void>

  private prewarmTimer?: ReturnType<typeof setTimeout>

  readonly sessionApplicationService: CoreSessionApplicationService

  private readonly appVersion: string

  readonly commandApplicationService: CoreCommandApplicationService

  readonly sessionTransitionService: SessionTransitionService

  readonly commandPlatform: CommandPlatform

  private readonly renderMotionFrame?: CoreApiCreateOptions['renderMotionFrame']

  private readonly renderPipAssets?: CoreApiCreateOptions['renderPipAssets']

  private constructor(
    root: string,
    host: HarnessHost,
    opts: CoreApiCreateOptions,
  ) {
    this.renderMotionFrame = opts.renderMotionFrame
    this.renderPipAssets = opts.renderPipAssets
    this.root = resolve(root)
    this.host = host
    this.access = new SessionAccess(host)
    const kept = host.kept
    this.paths = kept.paths
    this.creatorMemory = new CreatorMemory(this.paths.stateRoot)
    this.douyin = new DouyinCliService({
      managedRoot: join(this.paths.stateRoot, 'runtime', 'douyin-open-cli'),
    })
    this.platforms = new PlatformRegistry([new DouyinPlatform(this.douyin)])
    this.resourceLibrary = new GeneratedResourceLibrary(
      join(this.paths.stateRoot, 'resource-library'),
    )
    this.resourceCandidates = new ResourceCandidates(
      this.paths.stateRoot,
      this.resourceLibrary,
    )
    this.attachmentStore = host.attachments
    this.cliBridge = new CliBridgeCoordinator({
      skillsSourceDir: kept.skillLoaders.builtinDir,
      creatorContext: this.creatorContext.bind(this),
      externalProjects: externalMcpProjects(
        () => this.videoProject,
        () => this.projects.list().map((p) => p.project_path),
        () => this.videoAnalysis,
        () => {
          const entry = activeEntry(host.kept.modelConfig)
          return entry &&
            resolveModelAuthMode(entry) === 'external_cli' &&
            ((entry.cliBridge?.cli ?? entry.provider) === 'antigravity_cli' ||
              ((entry.cliBridge?.cli ?? entry.provider) === 'codex_cli' &&
                process.env.CUTROOM_HOST_CODEX_MODEL?.trim() ===
                  (entry.cliBridge?.slug || entry.modelId)))
            ? entry.cliBridge?.slug || entry.modelId
            : undefined
        },
        (binding, brief) =>
          this.creatorContext(binding.sessionId, binding.projectId, brief),
      ),
      onProjectActivated: (binding, options) => {
        try {
          this.activateSession(binding.sessionId)
        } catch {
          return
        }
        this.host.emitHost({
          event: 'video_project_activated',
          session_id: binding.sessionId,
          project_id: binding.projectId,
          project_path: binding.path,
          name: binding.name,
          source: 'external_mcp',
          focus: options?.focus === true,
        })
      },
      stateRoot: this.paths.stateRoot,
      host,
      hasActiveEditRun: (sessionId) =>
        this.editingHandlers.hasActiveEditRun(sessionId),
    })
    this.chatService = new ChatService(
      host,
      this.cliBridge,
      async (sessionId, brief) => {
        if (!this.videoProject.isManaged(sessionId)) return undefined
        // Delegated project permissions don't force a precision run when the
        // creator explicitly chose a regular timeline workflow.
        if (
          /(?:用|采用|走|按|选择)(?:普通剪辑|托管制作)/u.test(brief) &&
          !/自主精剪/u.test(brief)
        )
          return undefined
        const runs = await this.editingHandlers.videoEditRuns()
        const run = await runs.create(sessionId, brief, 'new', true)
        const { managedEditingInstructions } =
          await import('../editing/edit-run')
        return {
          instructions: managedEditingInstructions,
          settle: async (completed) => {
            if (!runs.isRunning(sessionId)) return
            if (completed) runs.launch(sessionId, brief, true)
            else await runs.action(sessionId, 'cancel', run.runId)
          },
        }
      },
    )
    this.configService = new CoreConfigService(
      this.paths.stateRoot,
      {},
      { templatesDir: kept.templatesDir },
    )
    this.sessionDefaultsService = new CoreSessionDefaultsService(this.root, {
      stateRoot: this.paths.stateRoot,
      host,
    })
    this.modelService = new CoreModelService(this.paths.stateRoot, {
      sealer: kept.secretSealer,
      refreshModelConfig: () => host.refreshModelConfig(),
      cliBridge: this.cliBridge,
    })
    this.mediaSuiteConfig = new MediaSuiteConfigService(
      this.paths.stateRoot,
      kept.secretSealer,
    )
    this.seedAudioService = new SeedAudioService(
      this.paths.stateRoot,
      this.mediaSuiteConfig,
    )
    this.videoGenService = new VideoGenService(
      this.paths.stateRoot,
      kept.secretSealer,
      fetch,
      this.mediaSuiteConfig,
    )
    this.audioGenService = new AudioGenService(
      this.paths.stateRoot,
      kept.secretSealer,
    )
    this.memoryService = new CoreMemoryService({
      stateRoot: this.paths.stateRoot,
      sharedMemory: kept.sharedMemory,
      projectStore: kept.projectStore,
      tokenTracker: kept.tokenTracker,
      sessionStore: kept.sessionStore,
      sessionLog: (sessionId) => host.sessionLog(sessionId),
      compactNow: async () => ({ compacted: false }),
      measureContext: () => null,
    })
    this.skillService = new CoreSkillService(this.paths.stateRoot, {
      runtimeRoot: this.paths.runtimeRoot,
      manager: kept.skillManager,
      installService: kept.skillInstallService,
      toolNames: (sessionId) =>
        host
          .toolSchemasFor(sessionId ? host.scopeFor(sessionId) : null)
          .map((schema) => ({
            name: schema.name,
            description: schema.description,
            parameters: schema.parameters,
          })),
      library: kept.skillLibrary,
      // `null` = chat (no project Skills); callers always name the session.
      projectRootFor: (sessionId) => host.projectRootForSession(sessionId),
    })
    this.appVersion = opts.appVersion ?? '0.0.0-dev'
    const resolveWorkspaceProject = (sessionId: string) => {
      const session = this.access.requireReadableSession(
        sessionId,
        'workspace',
      ) as {
        id: string
        mode?: string | null
        project_path?: string | null
        project_name?: string | null
        title?: string | null
      }
      if (session.mode !== 'build' || !session.project_path)
        throw new WorkspaceOperationError(
          'workspace_project_required',
          '当前会话没有绑定 Build 项目。',
        )
      return {
        sessionId: session.id,
        projectRoot: resolve(session.project_path),
        projectName:
          String(session.project_name ?? session.title ?? '').trim() ||
          session.project_path.split(/[\\/]/).pop() ||
          '项目',
      }
    }
    this.previewConverter = new PreviewConverter({
      cacheDir: join(this.paths.stateRoot, 'cache', 'previews'),
      ...(opts.previewTools ? { run: opts.previewTools } : {}),
      ...(opts.previewPlatform ? { platform: opts.previewPlatform } : {}),
    })
    this.workspaceFilesService = new WorkspaceFilesService({
      resolveProject: resolveWorkspaceProject,
    })
    this.workspaceReferenceService = new WorkspaceReferenceService({
      resolveProject: resolveWorkspaceProject,
      resolveFileRoot: (sessionId) =>
        this.host.sessionWorkspaceRoot(
          this.access.requireReadableLogSession(
            sessionId,
            'references.resolve',
          ),
        ),
      authorizeSession: (sessionId) => {
        this.access.requireReadableLogSession(sessionId, 'references.preview')
      },
      webFetchClient: opts.webFetchClient ?? null,
      resolveAttachment: (attachmentId) => {
        const attachment = this.attachmentStore.get(attachmentId)
        return attachment
          ? {
              root: this.attachmentStore.base,
              relativePath: relative(
                this.attachmentStore.base,
                resolve(this.attachmentStore.root, attachment.rel_path),
              ),
              label: attachment.name,
            }
          : null
      },
    })
    this.sessionApplicationService = new CoreSessionApplicationService({
      sessions: kept.sessionStore,
      resolveProject: (projectPath) =>
        kept.projectStore.resolve(projectPath) as unknown as Dict,
      unloadSession: (sessionId) => host.unloadSession(sessionId),
      forgetSessionTree: (sessionId, dir) =>
        host.forgetSessionTree(sessionId, join(dir, LOG_FILE)),
      stopSession: (sessionId) => {
        host.stop(sessionId)
      },
      activateSession: (sessionId) => this.activateSession(sessionId),
    })
    this.voiceSuiteService = new VoiceSuiteService(
      this.paths.stateRoot,
      this.mediaSuiteConfig,
      this.resourceLibrary,
      this.seedAudioService,
    )
    this.videoAnalysis = new VideoAnalysisService({
      stateRoot: this.paths.stateRoot,
      sealer: kept.secretSealer,
      mediaSuite: this.mediaSuiteConfig,
      voiceSuite: this.voiceSuiteService,
    })
    const grantPreview: NonNullable<
      VideoProjectServiceOptions['grantPreview']
    > = ({ sessionId, file, source, identity }) =>
      workspaceMediaUrl(
        this.mediaGrants.grant(
          {
            sessionId,
            absPath: file,
            filePath: source,
            streamable: true,
            mimeType: mimeFor(file, 'image/jpeg'),
            ...(identity ? { identity } : {}),
          },
          { sliding: true, ttlMs: 30 * 60_000 },
        ).token,
      )
    this.videoProject = new VideoProjectService({
      resourceLibrary: this.resourceLibrary,
      renderMotionFrame: this.renderMotionFrame,
      renderPipAssets: this.renderPipAssets,
      stateRoot: this.paths.stateRoot,
      defaultProjectsRoot: async () =>
        (await this.getVideoWorkspaceConfig()).effectiveDir,
      renameSession: (sessionId, title) => {
        kept.sessionStore.rename(sessionId, title)
      },
      grantPreview,
      validateMotionFrame: opts.validateMotionFrame,
      inspectMotionScene: opts.inspectMotionScene,
      getSession: (sessionId) => kept.sessionStore.get(sessionId),
      analysis: this.videoAnalysis,
      editRuns: () => this.editingHandlers.videoEditRuns(),
      currentTurn: (sessionId) => host.currentMotionTurn(sessionId),
      onMotionWork: (sessionId, work) =>
        host.emitHost({
          event: 'video_motion_work',
          session_id: sessionId,
          work,
        }),
      onReuseSnapshot: (snap) => {
        if (!snap.project.motionScenes?.length && !snap.project.revision) return
        void import('../editing/reuse/worker')
          .then(({ resume }) =>
            resume(snap, {
              service: this.videoProject,
              agentExport,
              resourceCandidates: this.resourceCandidates,
              resourceLibrary: this.resourceLibrary,
            }),
          )
          .catch(() => {
            /* Recovery resumes on the next writable snapshot. */
          })
      },
      onMotionCommit: ({ sessionId, project }) =>
        host.emitHost({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: project.revision,
          totalDuration: timelineLayout(project).totalDuration,
        }),
      onImportProgress: (event) =>
        host.emitHost({
          event: 'video_project_import_progress',
          session_id: event.sessionId,
          import_id: event.importId,
          phase: event.phase,
          completed: event.completed,
          total: event.total,
          current_file: event.currentFile,
          copied_bytes: event.copiedBytes,
          total_bytes: event.totalBytes,
        }),
      onSpeechSetupProgress: (event) =>
        host.emitHost({
          event: 'video_speech_setup_progress',
          stage: event.stage,
          percent: event.percent,
          message: event.message,
        }),
      onAnalysisProgress: (event) =>
        host.emitHost({
          event: 'video_project_analysis',
          session_id: event.sessionId,
          asset_id: event.assetId,
          stage: event.stage,
          progress: event.progress,
        }),
      createBuildSession: (projectPath, title) =>
        this.sessionApplicationService.create({
          title,
          mode: 'build',
          project_path: projectPath,
        }),
      // A workspace session may be opened before its first message: open its
      // runtime log now, or sessions.history sees no session log.
      ensureSession: (sessionId) => {
        host.configureEditingSession(sessionId)
      },
    })
    this.resourceScan = new ResourceLibraryScan(
      this.paths.stateRoot,
      this.resourceLibrary,
      this.videoProject,
      async () => [
        ...(await this.videoProject.discoverDefaultWorkspaceProjects(Infinity)),
        ...this.projects.list().map((project) => project.project_path),
      ],
    )
    const defaultImageBackends: Record<
      SubscriptionImageProvider,
      ImageGenerationBackend
    > = {
      gpt_subscription: new GptSubscriptionImageBackend(
        this.cliBridge.codexHost,
        this.cliBridge.getAdapter('codex_cli'),
      ),
      gemini_subscription: new GeminiSubscriptionImageBackend({
        adapter: this.cliBridge.getAdapter('antigravity_cli'),
      }),
      grok_subscription: new GrokSubscriptionImageBackend({
        adapter: this.cliBridge.getAdapter('grok_cli'),
      }),
      aliyun_image: new AliyunImageBackend(this.mediaSuiteConfig),
      volcengine_image: new VolcengineImageBackend(this.mediaSuiteConfig),
    }
    const imageBackends: Record<
      SubscriptionImageProvider,
      ImageGenerationBackend
    > = {
      ...defaultImageBackends,
      ...(opts.imageGenerationBackends ?? {}),
    }
    if (
      imageBackends.gemini_subscription instanceof
      GeminiSubscriptionImageBackend
    )
      this.geminiImages = imageBackends.gemini_subscription
    kept.imageGenerationConfig.configureProbe((provider) =>
      imageBackends[provider].getStatus(),
    )
    this.imageService = new ImageGenerationService({
      projects: this.videoProject,
      config: () => kept.imageGenerationConfig.describe(),
      backends: imageBackends,
      activeCloudImageProvider: () => {
        const active = this.mediaSuiteConfig.loadRaw().activeProvider
        return active === 'aliyun' ? 'aliyun_image' : 'volcengine_image'
      },
      onProjectChanged: (sessionId, project) =>
        host.emitHost({
          event: 'video_project_changed',
          session_id: sessionId,
          revision: project.revision,
          totalDuration: timelineLayout(project).totalDuration,
        }),
    })
    this.videoCover = new ProjectCoverService(
      this.videoProject,
      this.imageService,
      ({ sessionId, projectId }) =>
        host.emitHost({
          event: 'video_cover_changed',
          session_id: sessionId,
          project_id: projectId,
        }),
    )
    const agentExport: AgentExportDeps = {
      getReviewServer: async () => {
        const { ReviewServer } = await import('../editing/review/server')
        return (this.reviewServer ??= new ReviewServer((sessionId) =>
          this.videoProject.inspect(sessionId),
        ))
      },
      reviewSiteDirectory: opts.reviewSiteDirectory,
      jobs: this.exportJobs,
      renderer: {
        brandOutroDirectory: opts.brandOutroDirectory,
        renderMotionFrame: this.renderMotionFrame,
        renderPipAssets: this.renderPipAssets,
      },
      onExportJob: (sessionId, job) => {
        this.host.emitHost({
          event: 'video_export_job',
          session_id: sessionId,
          ...job,
        })
      },
    }
    this.director = async (input) => {
      this.access.requireReadableSession(
        input.sessionId,
        'videoProject.director',
      )
      const { runDirector } = await import('./director')
      return runDirector(input, {
        service: this.videoProject,
        runs: await this.editingHandlers.videoEditRuns(),
        grantPreview,
        agentExport,
        changed: (project) =>
          host.emitHost({
            event: 'video_project_changed',
            session_id: input.sessionId,
            revision: project.revision,
            totalDuration: timelineLayout(project).totalDuration,
          }),
      })
    }
    host.installVideoProjectTools(
      this.videoProject,
      this.imageService,
      this.videoCover,
      this.audioGenService,
      {
        resourceLibrary: this.resourceLibrary,
        resourceCandidates: this.resourceCandidates,
        resourceScan: this.resourceScan,
        videoGenerator: this.videoGenService,
        mediaSuite: this.mediaSuiteConfig,
        seedAudio: this.seedAudioService,
        voiceSuite: this.voiceSuiteService,
        douyin: this.douyin,
        platforms: this.platforms,
        agentExport,
        reviewRoutes: opts.reviewRoutes,
      },
    )
    this.sessionTransitionService = new SessionTransitionService({
      stateRoot: this.paths.stateRoot,
      sessions: kept.sessionStore,
      assertBoundary: (sessionId) => this.assertClearBoundary(sessionId),
      runSessionEnd: async (sessionId) => {
        host.stop(sessionId)
      },
      activate: (sessionId) => this.activateSession(sessionId),
      permissionPresetOf: (sessionId) => {
        const session = host.sessionLog(sessionId)
        if (session === undefined) return null
        const preset = host.presets.current(session.events)
        return host.presets.names.includes(preset) ? preset : null
      },
      applyPermissionPreset: (sessionId, preset) => {
        host.setPermissionPreset(sessionId, preset)
      },
    })
    this.commandApplicationService = new CoreCommandApplicationService({
      models: this.modelService,
      sessionTransitions: this.sessionTransitionService,
      getSession: (sessionId) => kept.sessionStore.get(sessionId),
      skillsForSession: (sessionId) =>
        this.skillService.list({ sessionId }).skills,
      // A draft's session will be Build on its project or Chat (FIX-14),
      // as `materializeSession` creates it.
      skillsForDraft: (draft) =>
        this.skillService.listForProject(
          host.projectRootFor({
            mode: draft.mode === 'build' ? 'build' : 'chat',
            project_path: draft.project?.project_path ?? null,
          }),
        ).skills,
      // Prompts held after a failed or stopped turn wait for the user; they
      // do not make the session busy.
      sessionBusy: (sessionId) =>
        this.cliBridge.isRunning(sessionId) || host.isBusy(sessionId),
      compact: async () => ({ compacted: false }),
      stop: (sessionId) =>
        this.cliBridge.stop(sessionId) || host.stop(sessionId),
      activateModel: async (entryId, sessionId) =>
        await this.model.activate({ entryId }, { sessionId }),
      setReasoningEffort: async (entryId, reasoningEffort, sessionId) =>
        await this.model.setReasoningEffort(
          { entryId, reasoningEffort },
          { sessionId },
        ),
      setPermissionPreset: (sessionId, preset) =>
        host.setPermissionPreset(sessionId, preset),
      presets: () => host.presets.options(),
      controlPayload: (sessionId) => host.controlPayload(sessionId),
      setPlanMode: () => 'unchanged' as CommandPlanSwitchOutcome,
      submitPrompt: async (input) =>
        await this.chat.submit({ ...input, attachments: input.attachmentIds }),
    })
    this.commandPlatform = new CommandPlatform({
      stateRoot: this.paths.stateRoot,
      listSkills: (sessionId) =>
        this.commandApplicationService.skillsForSession(sessionId),
      listDraftSkills: (draft) =>
        this.commandApplicationService.skillsForDraft(draft),
      sessionContext: async (sessionId) =>
        await this.commandApplicationService.sessionContext(sessionId),
      isBusy: (sessionId) =>
        this.commandApplicationService.sessionBusy(sessionId),
      executeBuiltin: async (context) =>
        await this.commandApplicationService.executeBuiltin(context),
      submitSkill: async (context) =>
        await this.commandApplicationService.submitSkill(context),
      queueAfterTurn: async ({ requestId, run }) => {
        void Promise.resolve()
          .then(run)
          .catch(() => undefined)
        return requestId
      },
      completeDynamic: async (descriptor, rawArgs, cursor, sessionId) =>
        await this.commandApplicationService.complete(
          descriptor.name,
          rawArgs,
          cursor,
          sessionId,
        ),
    })

    this.sessionHandlers = new SessionHandlers({
      host: this.host,
      cliBridge: this.cliBridge,
      chatService: this.chatService,
      sessionApplicationService: this.sessionApplicationService,
      sessionDefaultsService: this.sessionDefaultsService,
      videoProject: this.videoProject,
      commandPlatform: this.commandPlatform,
      memoryService: this.memoryService,
      skillService: this.skillService,
      access: this.access,
    })
    this.chat = this.sessionHandlers.chat
    this.commands = this.sessionHandlers.commands
    this.runtime = this.sessionHandlers.runtime
    this.sessions = this.sessionHandlers.sessions
    this.control = this.sessionHandlers.control
    this.projects = this.sessionHandlers.projects
    this.skills = this.sessionHandlers.skills
    this.memory = this.sessionHandlers.memory
    this.mediaHandlers = new MediaHandlers({
      host: this.host,
      videoProject: this.videoProject,
      imageService: this.imageService,
      resourceCandidates: this.resourceCandidates,
      resourceLibrary: this.resourceLibrary,
      videoGenService: this.videoGenService,
      audioGenService: this.audioGenService,
      mediaSuiteConfig: this.mediaSuiteConfig,
      seedAudioService: this.seedAudioService,
      voiceSuiteService: this.voiceSuiteService,
      attachmentStore: this.attachmentStore,
      mediaGrants: this.mediaGrants,
      workspaceFilesService: this.workspaceFilesService,
      workspaceReferenceService: this.workspaceReferenceService,
      previewConverter: this.previewConverter,
      access: this.access,
    })
    this.imageGeneration = this.mediaHandlers.imageGeneration
    this.mediaSuite = this.mediaHandlers.mediaSuite
    this.videoGen = this.mediaHandlers.videoGen
    this.audioGen = this.mediaHandlers.audioGen
    this.attachments = this.mediaHandlers.attachments
    this.references = this.mediaHandlers.references
    this.files = this.mediaHandlers.files
    this.settingsHandlers = new SettingsHandlers({
      host: this.host,
      configService: this.configService,
      modelService: this.modelService,
      paths: this.paths,
      root: this.root,
      appVersion: this.appVersion,
    })
    this.config = this.settingsHandlers.config
    this.model = this.settingsHandlers.model
    this.cutroomConfig = this.settingsHandlers.cutroomConfig
    this.storage = this.settingsHandlers.storage
    this.tools = this.settingsHandlers.tools
    this.editingHandlers = new EditingHandlers({
      host: this.host,
      paths: this.paths,
      cliBridge: this.cliBridge,
      chatService: this.chatService,
      videoProject: this.videoProject,
      videoAnalysis: this.videoAnalysis,
      exportJobs: this.exportJobs,
      renderMotionFrame: this.renderMotionFrame,
      renderPipAssets: this.renderPipAssets,
      listSessions: (opts) => this.sessions.list(opts),
    })
  }

  static async create(opts: CoreApiCreateOptions): Promise<CoreApi> {
    const root = resolve(opts.root)
    const host =
      opts.host ??
      (await HarnessHost.create({
        ...opts,
      }))
    let api: CoreApi | null = null
    try {
      api = new CoreApi(root, host, opts)
      await api.sessionTransitionService.recover()
      if (process.versions.electron) {
        const bridge = api.cliBridge
        const stateRoot = api.paths.stateRoot
        void bridge.mcpHost
          .ensureStarted()
          .then(() => bridge.refreshAuthorizedExternalPlugins(stateRoot))
          .catch((error) =>
            logger.warn('本地 MCP 服务未启动', { error: String(error) }),
          )
      }
      void api.resourceScan
        .ensure()
        .catch((error) =>
          logger.warn('旧工程资源扫描失败', { error: String(error) }),
        )
      // Warm subscription & CLI bridge status caches in the background after boot
      // so opening Settings › 套餐 renders immediately without cold probe latency.
      if (!process.env.VITEST) {
        const instance = api
        const timer = setTimeout(() => {
          void instance.model
            .getAccessOverview({ forceRefresh: false, mode: 'full' })
            .catch(() => undefined)
        }, 800)
        timer.unref?.()
        instance.prewarmTimer = timer
      }
      return api
    } catch (error) {
      if (api) await api.close().catch(() => {})
      else await host.close().catch(() => {})
      throw error
    }
  }

  readonly imageGeneration: MediaHandlers['imageGeneration']

  async caseMediaUrl(ref: import('../editing/reuse/contracts').Ref) {
    return this.mediaHandlers.caseMediaUrl(ref)
  }
  async libraryMediaUrl(resourceId: string): Promise<{ url: string }> {
    return this.mediaHandlers.libraryMediaUrl(resourceId)
  }

  saveLibraryVoice(input: Parameters<MediaHandlers['saveLibraryVoice']>[0]) {
    return this.mediaHandlers.saveLibraryVoice(input)
  }

  bindLibraryVoice(input: Parameters<MediaHandlers['bindLibraryVoice']>[0]) {
    return this.mediaHandlers.bindLibraryVoice(input)
  }

  cloneLibraryVoice(input: Parameters<MediaHandlers['cloneLibraryVoice']>[0]) {
    return this.mediaHandlers.cloneLibraryVoice(input)
  }

  auditionLibraryVoice(
    input: Parameters<MediaHandlers['auditionLibraryVoice']>[0],
  ) {
    return this.mediaHandlers.auditionLibraryVoice(input)
  }

  deleteUnusedResources(resourceIds: string[]) {
    return this.mediaHandlers.deleteUnusedResources(resourceIds)
  }

  importLibraryResourceToProject(
    input: Parameters<MediaHandlers['importLibraryResourceToProject']>[0],
  ) {
    return this.mediaHandlers.importLibraryResourceToProject(input)
  }

  async candidateMediaUrl(
    sessionId: string,
    candidateId: string,
  ): Promise<{ url: string }> {
    return this.mediaHandlers.candidateMediaUrl(sessionId, candidateId)
  }

  readonly mediaSuite: MediaHandlers['mediaSuite']
  readonly videoGen: MediaHandlers['videoGen']

  readonly audioGen: MediaHandlers['audioGen']

  async isEditingProjectBusy(projectPath: string): Promise<boolean> {
    return this.editingHandlers.isEditingProjectBusy(projectPath)
  }

  async getVideoWorkspaceConfig(): Promise<VideoWorkspaceConfig> {
    return this.editingHandlers.getVideoWorkspaceConfig()
  }

  async setVideoWorkspaceConfig(input: {
    defaultProjectsDir: string | null
  }): Promise<VideoWorkspaceConfig> {
    return this.editingHandlers.setVideoWorkspaceConfig(input)
  }

  flushAll(): void {
    this.host.sessions.flush(undefined, { sync: true })
  }

  forceStop(): void {
    for (const sessionId of this.host.busySessions()) this.host.stop(sessionId)
  }

  close(): Promise<void> {
    this.closePromise ??= (async () => {
      if (this.prewarmTimer) {
        clearTimeout(this.prewarmTimer)
        this.prewarmTimer = undefined
      }
      await this.resourceScan.settle().catch(() => {})
      await this.cliBridge.close().catch(() => {})
      await this.editingHandlers.dispose()
      this.reviewServer?.close()
      await this.videoProject.renderJobs.close()
      await this.exportJobs.close()
      this.flushAll()
      await this.host.close()
    })()
    return this.closePromise
  }

  async bootstrap(opts: { sessionId?: string | null } = {}) {
    const sessionId = String(opts.sessionId ?? '').trim()
    if (sessionId)
      this.activateSession(
        this.access.requireReadableSession(sessionId, 'bootstrap').id,
      )
    const kept = this.host.kept
    // The UI's starting state is the session it shows (KRN-01: besides
    // activateSession, the only reader of it).
    const focused = this.focusedSessionId
    const activeSessionId =
      focused !== null && kept.sessionStore.get(focused) ? focused : null
    const view: ViewScope = { sessionId: activeSessionId }
    const sessionDiagnostics = kept.sessionStore.diagnostics()
    const modelConfig = await this.model.getConfig()
    const currentModel = modelConfig.current
    const replay =
      activeSessionId && kept.sessionStore.get(activeSessionId)
        ? this.runtime.replay({ sessionId: activeSessionId })
        : { events: [], latestSeq: 0 }
    if (activeSessionId) this.cliBridge.bindActiveSession(activeSessionId)
    return {
      app: 'Cutroom',
      /** The session this bootstrap describes: the one the UI shows (null: none). */
      sessionId: activeSessionId,
      sessionIndexSource: sessionDiagnostics.sessionIndexSource,
      repairedSessions: sessionDiagnostics.repairedSessions,
      model: currentModel?.modelId ?? '',
      provider: currentModel?.provider ?? '',
      providerLabel: currentModel?.effectiveDisplayName ?? '',
      tools: this.skills.tools(view),
      ...(() => {
        const catalog = this.skills.list({ sessionId: activeSessionId })
        return { skills: catalog.skills, invalidSkills: catalog.invalid }
      })(),
      memory: this.memory.get(view),
      modelConfig,
      control: this.control.get(activeSessionId),
      context_used: kept.tokenTracker.lastInputTokensValue(),
      unarchivedHistory: this.memoryService.historyPayload(),
      runtime: {
        events: replay.events,
        latestSeq: replay.latestSeq,
        busy: this.host.isBusy(activeSessionId),
        active_tasks: this.sessionHandlers.activeTaskInfos(),
        stats: this.runtimeStats(activeSessionId),
      },
      projects: this.projects.list(),
    }
  }

  readonly chat: SessionHandlers['chat']

  readonly commands: SessionHandlers['commands']

  readonly runtime: SessionHandlers['runtime']

  readonly config: SettingsHandlers['config']

  readonly attachments: MediaHandlers['attachments']

  readonly model: SettingsHandlers['model']

  readonly cutroomConfig: SettingsHandlers['cutroomConfig']

  readonly control: SessionHandlers['control']

  readonly sessions: SessionHandlers['sessions']

  private focusedSessionId: string | null = null

  isSessionWatched(sessionId: string): boolean {
    return this.sessionHandlers.isSessionWatched(sessionId)
  }

  readonly references: MediaHandlers['references']

  readonly files: MediaHandlers['files']

  readonly memory: SessionHandlers['memory']

  readonly projects: SessionHandlers['projects']

  readonly skills: SessionHandlers['skills']

  readonly storage: SettingsHandlers['storage']

  readonly tools: SettingsHandlers['tools']

  private activateSession(sessionId: string) {
    const entry = this.host.kept.sessionStore.get(sessionId)
    if (entry === null)
      throw new InvalidSessionError(`unknown session ${sessionId}`, sessionId)
    this.focusedSessionId = sessionId
    this.cliBridge.bindActiveSession(sessionId)
    return entry
  }

  private runtimeStats(sessionId: string | null): Dict {
    const session =
      sessionId === null ? undefined : this.host.sessionLog(sessionId)
    return {
      events: session?.events.length ?? 0,
      latestSeq: session === undefined ? 0 : session.seq - 1,
      busy: this.host.isBusy(sessionId),
    }
  }

  private assertClearBoundary(sessionId: string): void {
    this.access.requireReadableSession(sessionId, 'commands.clear')
    if (this.host.pending.hasPending(sessionId))
      throw new CoreMutationGuardError(
        409,
        '请先处理当前的提问、权限或计划审批，再创建新上下文。',
      )
    if (this.host.queuedPrompts(sessionId).length)
      throw new CoreMutationGuardError(
        409,
        '请先处理当前会话中的排队消息，再创建新上下文。',
      )
  }
}
