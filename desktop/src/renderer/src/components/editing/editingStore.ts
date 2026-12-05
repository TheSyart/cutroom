import { computed } from 'vue'
import { createProjectWrites, type Replay } from './projectWrites'
import type { CoreOperationArgs } from '@emperor/core/api'
import {
  timelineLayout,
  type SoundClipCommand,
  type VideoProjectCommand,
  type VideoProjectOpenInput,
  type VideoProjectResult,
} from '@emperor/core/editing'
import { core } from '../../api/http'
import { useSession } from '../../composables/useSession'
import {
  deleteProject,
  selectDirectory,
  selectMediaFiles,
} from '../../api/backend'
import { confirm } from '../ui/confirm'
import type {
  EditingWorkspaceDependencies,
  ProjectOrigin,
  ProjectView,
  MotionWork,
} from './editingStateTypes'
import { initialPosition, createProjectState } from './projectState'
import { browserStorage, createRecentProjectState } from './recentProjectState'
import { createPlaybackState } from './playbackState'
import { createMotionState } from './motionState'
import { createApplyProjectResult } from './applyProjectResult'
import { createAssetIngest } from './assetIngest'
import { createDraftRefresh } from './draftRefresh'
import { createTimelineSelection } from './timelineSelection'
import { message, code } from './editingErrors'

export function createEditingWorkspace(
  dependencies: EditingWorkspaceDependencies,
) {
  let openGeneration = 0
  const projectState = createProjectState(dependencies.storage)
  const {
    livePosition,
    draftPosition,
    position,
    state,
    readOnly,
    displayProject,
    displayMissingAssetIds,
    offlineLinkedAssets,
    deliveredRevisionLoaded,
  } = projectState
  const {
    captureProject,
    isCurrent,
    accepts,
    enqueue,
    writeRevision,
    replayCommand,
  } = createProjectWrites(
    state,
    dependencies,
    () => openGeneration,
    applyResult,
  )
  const {
    recordRecent,
    persistRecentProjects,
    refreshRecentProjects,
    removeRecentProject,
    deleteRecentProject,
    openRecent,
  } = createRecentProjectState(state, dependencies, openProject)

  const preferredViews = new Map<string, ProjectView>()
  const supersededRuns = new Set<string>()
  const playback = createPlaybackState(
    projectState,
    dependencies,
    (): MotionWork | null => motion.visibleMotionWork.value,
    () => motion.takeMotionControl(),
  )
  const {
    previewQuality,
    applyPreviewQuality,
    setPreviewQuality,
    previewSourceAsset,
    layout,
    stopAudition,
    auditionRange,
    openSubtitleModal,
    closeSubtitleModal,
    openSourcePreview,
    closeSourcePreview,
    setPlayhead,
    seekPlayhead,
    reportPlayhead,
  } = playback
  function selectCanvas(): void {
    selection.selectCanvas()
  }

  const motion = createMotionState(projectState, dependencies, {
    preferredViews,
    supersededRuns,
    switchView,
    stopAudition,
    seekPlayhead,
    closeSourcePreview,
    selectCanvas,
    captureProject,
    isCurrent,
    refreshFromDisk,
    refreshDraft,
  })
  const {
    activeMotion,
    visibleMotionWork,
    canEditMotionScene,
    motionScenes,
    selectedMotionScene,
    takeMotionControl,
    resetMotion,
    interruptMotion,
    applyMotionWork,
    showLatestMotionStep,
    resumeMotionFollow,
    applyMotionIntensity,
    refreshMotion,
    setMotionIntensity,
    setMotionEnabled,
    clearMotionSelection,
    selectMotion,
    selectEffect,
    leaveMotionWorkspace,
  } = motion

  const draftAvailable = computed(() =>
    Boolean(
      state.draft &&
      (state.draft.state === 'conflict' ||
        state.draft.generation ||
        (activeMotion.value?.target === 'draft' &&
          activeMotion.value.runId === state.draft.runId)) &&
      !deliveredRevisionLoaded.value,
    ),
  )

  function switchView(view: ProjectView): void {
    if (state.view === view) return
    if (view === 'draft') ingest.closeOfflineRelink()
    stopAudition()
    state.referenceFocus = null
    state.playing = false
    state.view = view
    state.seekRevision += 1
  }

  function focusDraftGeneration(runId: string, generation: number): boolean {
    const current = state.draft
    if (
      !current ||
      current.runId !== runId ||
      current.generation !== generation ||
      deliveredRevisionLoaded.value
    )
      return false
    preferredViews.set(runId, 'draft')
    switchView('draft')
    return true
  }

  function selectView(view: ProjectView): void {
    if (
      (!draftAvailable.value && !(view === 'live' && state.view === 'draft')) ||
      !state.draft
    )
      return
    takeMotionControl()
    preferredViews.set(state.draft.runId, view)
    switchView(view)
  }

  function resetDraft(): void {
    draftRefresh.resetRequest()
    switchView('live')
    state.draft = null
    supersededRuns.clear()
    Object.assign(draftPosition, initialPosition())
  }

  function settleDelivery(): void {
    if (!deliveredRevisionLoaded.value || !readOnly.value) return
    livePosition.playhead = Math.min(
      draftPosition.playhead,
      state.project ? timelineLayout(state.project).totalDuration : 0,
    )
    switchView('live')
  }

  function applyResult(result: VideoProjectResult, opening = false): void {
    resultApplier(result, opening)
  }

  async function openProject(input: VideoProjectOpenInput): Promise<boolean> {
    const generation = ++openGeneration
    state.loading = true
    state.error = ''
    try {
      const leaving = motion.pendingDeparture
      if (leaving) await leaving
      if (generation !== openGeneration) return false
      const result = await dependencies.core('videoProject.open', input)
      if (
        generation === openGeneration &&
        state.sessionId &&
        state.sessionId !== result.sessionId
      )
        await leaveMotionWorkspace(state.sessionId)
      if (generation !== openGeneration) return false
      if (result.readOnlyReason) {
        closeProject()
        state.readOnlySnapshot = result
        state.loading = false
        return true
      }
      state.readOnlySnapshot = null
      resetDraft()
      applyResult(result, true)
      if (result.editRunRecovery) state.error = result.editRunRecovery
      recordRecent(result)
      await dependencies.refreshSessions?.().catch(() => undefined)
      return true
    } catch (cause) {
      if (generation === openGeneration) state.error = message(cause)
      throw cause
    } finally {
      if (generation === openGeneration) state.loading = false
    }
  }

  /** Create a fresh project directly inside the configured default workspace and open it immediately. */
  async function createProject(
    options?: CoreOperationArgs<'videoProject.create'>[0],
  ): Promise<boolean> {
    const generation = ++openGeneration
    state.loading = true
    state.error = ''
    try {
      const leaving = motion.pendingDeparture
      if (leaving) await leaving
      if (generation !== openGeneration) return false
      const result = options
        ? await dependencies.core('videoProject.create', options)
        : await dependencies.core('videoProject.create')
      if (
        generation === openGeneration &&
        state.sessionId &&
        state.sessionId !== result.sessionId
      )
        await leaveMotionWorkspace(state.sessionId)
      if (generation !== openGeneration) return false
      state.readOnlySnapshot = null
      resetDraft()
      applyResult(result, true)
      if (result.editRunRecovery) state.error = result.editRunRecovery
      recordRecent(result)
      await dependencies.refreshSessions?.().catch(() => undefined)
      return true
    } catch (cause) {
      if (generation === openGeneration) state.error = message(cause)
      return false
    } finally {
      if (generation === openGeneration) state.loading = false
    }
  }

  /** Rename the current or a recent project without moving its directory on disk. */
  async function renameProject(input: {
    sessionId?: string
    projectPath?: string
    name: string
  }): Promise<boolean> {
    const trimmed = input.name.trim()
    if (!trimmed) return false
    const targetSessionId =
      input.sessionId ??
      (!input.projectPath && state.sessionId ? state.sessionId : undefined)
    const targetProjectPath =
      input.projectPath ??
      (!targetSessionId && state.projectPath ? state.projectPath : undefined)
    if (!targetSessionId && !targetProjectPath) return false
    const isActiveProject = Boolean(
      state.project &&
      ((targetSessionId && state.sessionId === targetSessionId) ||
        (targetProjectPath && state.projectPath === targetProjectPath)),
    )
    const origin = captureProject()
    const run = async (): Promise<boolean> => {
      state.error = ''
      try {
        const renameAt = (expectedRevision: number) =>
          dependencies.core('videoProject.rename', {
            ...(targetSessionId ? { sessionId: targetSessionId } : {}),
            ...(targetProjectPath ? { projectPath: targetProjectPath } : {}),
            expectedRevision,
            name: trimmed,
          })
        let renamed
        if (isActiveProject) {
          renamed = await writeRevision(
            origin,
            renameAt,
            (base, latest) => base.name === latest.name,
          )
          if (
            isCurrent(origin) &&
            state.project &&
            renamed.revision >= state.project.revision
          ) {
            // This response contains only the name. Never attach its revision to an old project body.
            const fresh = await dependencies.core('videoProject.open', {
              sessionId: origin.sessionId,
            })
            if (accepts(origin, fresh)) applyResult(fresh)
          }
        } else {
          const path =
            targetProjectPath ??
            state.recentProjects.find((p) => p.sessionId === targetSessionId)
              ?.projectPath
          if (!path) throw new Error('请重新打开项目后重命名。')
          const summary = async () =>
            (
              await dependencies.core('videoProject.listSummaries', {
                projectPaths: [path],
              })
            )[0]
          const base = await summary()
          if (base?.revision === undefined)
            throw new Error('请重新打开项目后重命名。')
          try {
            renamed = await renameAt(base.revision)
          } catch (cause) {
            if ((cause as { code?: string })?.code !== 'revision_conflict')
              throw cause
            const latest = await summary()
            if (latest?.revision === undefined || latest.name !== base.name)
              throw cause
            renamed = await renameAt(latest.revision)
          }
        }
        let updatedRecent = false
        state.recentProjects = state.recentProjects.map((entry) => {
          if (
            entry.projectPath === renamed.projectPath ||
            (targetProjectPath && entry.projectPath === targetProjectPath) ||
            (renamed.sessionId && entry.sessionId === renamed.sessionId)
          ) {
            updatedRecent = true
            return { ...entry, name: renamed.name }
          }
          return entry
        })
        if (updatedRecent) {
          persistRecentProjects()
        }
        await dependencies.refreshSessions?.().catch(() => undefined)
        return true
      } catch (cause) {
        state.error = message(cause)
        return false
      }
    }
    return isActiveProject ? enqueue(run) : run()
  }

  /** Initial page: open only an existing project; never initialize by surprise. */
  async function openFolder(): Promise<boolean> {
    const path = (
      await dependencies.selectDirectory({ title: '打开剪辑文件夹' })
    )?.trim()
    if (!path) return false
    try {
      return await openProject({ projectPath: path })
    } catch (cause) {
      if (code(cause) === 'project_not_initialized') {
        state.error =
          '这个文件夹还没有剪辑工程。请选择包含 timeline.json 或 video-edit.json 的文件夹，也可以在这里新建项目。'
        return false
      }
      return false
    }
  }

  async function pickWorkspace(): Promise<boolean> {
    const path = (await dependencies.selectDirectory())?.trim()
    if (!path) return false
    try {
      return await openProject({ projectPath: path })
    } catch (cause) {
      if (code(cause) !== 'project_not_initialized') return false
    }
    const accepted = await dependencies.confirm({
      title: '在这个文件夹新建剪辑？',
      body: '将在此文件夹创建 timeline.json、素材目录和工程设置。',
      confirmLabel: '新建剪辑',
    })
    if (!accepted) return false
    try {
      return await openProject({ projectPath: path, initialize: true })
    } catch {
      return false
    }
  }

  function write(
    origin: ProjectOrigin,
    action: (revision: number) => Promise<VideoProjectResult>,
    exact = false,
    stillValid?: () => boolean,
    replay?: Replay,
    readOnlyOperation = false,
  ): Promise<void> {
    return enqueue(async () => {
      if (stillValid && !stillValid()) return
      if (
        exact &&
        (!isCurrent(origin) || state.project?.revision !== origin.revision)
      )
        throw new Error('项目已切换或时间线已更改，请重新执行此操作。')
      if (!isCurrent(origin)) return
      try {
        const result = readOnlyOperation
          ? await action(state.project!.revision)
          : await writeRevision(origin, action, replay)
        if (!accepts(origin, result)) return
        // A live result always updates the manifest. Do not replace a newer UI selection.
        applyResult(
          stillValid && !stillValid()
            ? {
                ...result,
                selectedClipId: undefined,
                selectedSubtitleId: undefined,
                selectedMotionSceneId: undefined,
              }
            : result,
        )
        selection.applyPendingFocus()
        state.error = ''
      } catch (cause) {
        if (isCurrent(origin)) state.error = message(cause)
        throw cause
      }
    })
  }

  const ingest = createAssetIngest({
    state,
    readOnly,
    dependencies,
    livePosition,
    offlineLinkedAssets,
    writes: { captureProject, isCurrent, accepts, enqueue, writeRevision },
    write,
    applyResult,
    recordRecent,
    pickWorkspace,
  })
  const {
    dismissImportJob,
    applyImportProgress,
    applyAnalysisProgress,
    importAssets,
    updateAssetMetadata,
    probeAssets,
    openOfflineRelink,
    closeOfflineRelink,
    reconnectOfflineVideos,
    relinkAsset,
    changeLibraryAsset,
    removeMissingAsset,
  } = ingest

  const selection = createTimelineSelection({
    state,
    readOnly,
    displayProject,
    layout,
    motionScenes,
    activeMotion,
    draftAvailable,
    position,
    livePosition,
    setPlayhead,
    seekPlayhead,
    closeSourcePreview,
    selectView,
    clearMotionSelection,
    selectMotion,
    selectEffect,
    takeMotionControl,
  })
  const {
    seekDraftChange,
    applyAgentFocus,
    selectClip,
    selectSubtitle,
    selectTrack,
    selectAsset,
    timelineReference,
    referenceUnavailable,
    revealTimelineReference,
  } = selection

  const draftRefresh = createDraftRefresh({
    state,
    readOnly,
    dependencies,
    draftPosition,
    livePosition,
    preferredViews,
    supersededRuns,
    draftAvailable,
    deliveredRevisionLoaded,
    activeMotion,
    captureProject,
    isCurrent,
    resetDraft,
    switchView,
    settleDelivery,
    showLatestMotionStep,
    refreshFromDisk,
  })
  function refreshDraft(
    sessionId = state.sessionId,
    hint?: { runId: string; generation: number },
  ): Promise<void> {
    return draftRefresh.refreshDraft(sessionId, hint)
  }

  const resultApplier = createApplyProjectResult({
    state,
    livePosition,
    activeMotion,
    resetMotion,
    applyMotionIntensity,
    clearPendingFocus: selection.clearPendingFocus,
    closeOfflineRelink: ingest.closeOfflineRelink,
    openOfflineRelink: ingest.openOfflineRelink,
    closeSourcePreview,
    settleDelivery,
  })

  // Only these acknowledged, contiguous revisions belong to this window's own
  // clip controls. A reset clicked before the preceding save returns may use
  // them. Revisions from the Agent, another window or undo use normal replay.
  let localClipWrites:
    { generation: number; first: number; last: number } | undefined

  function mutate(
    command: VideoProjectCommand,
    origin = captureProject(),
  ): Promise<void> {
    if (readOnly.value) return Promise.resolve()
    if (command.type === 'addClip') closeSourcePreview()
    const clipControl = command.type === 'updateClip' && Boolean(command.clipId)
    const replay = replayCommand(command)
    return write(
      origin,
      async (expectedRevision) => {
        const result = await dependencies.core('videoProject.mutate', {
          sessionId: origin.sessionId,
          expectedRevision,
          command,
        })
        if (
          clipControl &&
          isCurrent(origin) &&
          result.project.revision === expectedRevision + 1
        ) {
          const previous = localClipWrites
          const contiguous =
            previous?.generation === origin.generation &&
            previous.last === expectedRevision
          localClipWrites = {
            generation: origin.generation,
            first: contiguous ? previous.first : expectedRevision,
            last: result.project.revision,
          }
        }
        return result
      },
      false,
      undefined,
      (base, latest) => {
        if (
          clipControl &&
          localClipWrites?.generation === origin.generation &&
          localClipWrites.first <= base.revision &&
          localClipWrites.last === latest.revision
        )
          return true
        return replay(base, latest)
      },
    )
  }

  async function mutateSound(command: SoundClipCommand): Promise<void> {
    if (state.view !== 'draft') return mutate(command)
    const draft = state.draft
    if (!draft) return
    const sessionId = state.sessionId
    try {
      const input = {
        sessionId,
        runId: draft.runId,
        generation: draft.generation,
        command,
      }
      let saved = await dependencies.core('videoProject.editDraftSound', input)
      if (saved.review) {
        const approved = await dependencies.confirm({
          title: '确认修改这段人声？',
          body: [...saved.review.reasons, ...saved.review.passages].join('\n'),
          confirmLabel: '修改声音',
        })
        if (
          !approved ||
          state.sessionId !== sessionId ||
          state.view !== 'draft' ||
          state.draft?.runId !== draft.runId ||
          state.draft.generation !== draft.generation
        )
          return
        saved = await dependencies.core('videoProject.editDraftSound', {
          ...input,
          confirmedReviewId: saved.review.id,
        })
      }
      await refreshDraft(sessionId, saved)
    } catch (cause) {
      if (sessionId === state.sessionId) state.error = message(cause)
      await refreshDraft(sessionId)
    }
  }

  function mutateDerived(
    command: VideoProjectCommand,
    origin: ProjectOrigin,
    stillValid?: () => boolean,
  ): Promise<void> {
    if (readOnly.value) return Promise.resolve()
    return write(
      origin,
      (expectedRevision) =>
        dependencies.core('videoProject.mutate', {
          sessionId: origin.sessionId,
          expectedRevision,
          command,
        }),
      command.type === 'replaceSubtitles',
      () =>
        !readOnly.value &&
        (!('sceneId' in command) || canEditMotionScene(command.sceneId)) &&
        (!stillValid || stillValid()),
      command.type === 'replaceSubtitles'
        ? undefined
        : async (base, latest) =>
            !readOnly.value &&
            (!stillValid || stillValid()) &&
            (await replayCommand(command)(base, latest)),
    )
  }

  function restoreHistory(direction: 'undo' | 'redo'): Promise<void> {
    if (readOnly.value) return Promise.resolve()
    const origin = captureProject()
    return write(origin, (expectedRevision) =>
      dependencies.core(`videoProject.${direction}`, {
        sessionId: origin.sessionId,
        expectedRevision,
      }),
    )
  }

  function refreshFromDisk(sessionId = state.sessionId): Promise<void> {
    const origin = captureProject()
    if (origin.sessionId !== sessionId) return Promise.resolve()
    return write(
      origin,
      () => dependencies.core('videoProject.open', { sessionId }),
      false,
      undefined,
      undefined,
      true,
    )
  }

  function closeProject(): void {
    state.readOnlySnapshot = null
    ingest.closeOfflineRelink()
    ++openGeneration
    if (state.sessionId)
      void leaveMotionWorkspace(state.sessionId).catch((cause) => {
        if (!state.project) state.error = message(cause)
      })
    resetMotion()
    resetDraft()
    state.loading = false
    state.project = null
    state.sessionId = ''
    state.projectPath = ''
    state.selectedClipId = null
    state.selectedSubtitleId = null
    state.selectedTrackId = null
    state.selectedAssetId = null
    state.activeTab = 'canvas'
    state.playhead = 0
    state.seekRevision += 1
    state.playing = false
    closeSourcePreview()
    state.canUndo = false
    state.canRedo = false
    state.error = ''
    ingest.clearImportJobTimer()
    state.importJob = null
    selection.clearPendingFocus()
  }

  return {
    state,
    previewQuality,
    setPreviewQuality,
    applyPreviewQuality,
    displayProject,
    motionScenes,
    selectedMotionScene,
    canEditMotionScene,
    activeMotion,
    visibleMotionWork,
    refreshMotion,
    setMotionEnabled,
    setMotionIntensity,
    applyMotionWork,
    interruptMotion,
    selectMotion,
    selectEffect,
    takeMotionControl,
    resumeMotionFollow,
    stopAudition,
    displayMissingAssetIds,
    offlineLinkedAssets,
    openOfflineRelink,
    closeOfflineRelink,
    reconnectOfflineVideos,
    readOnly,
    draftAvailable,
    focusDraftGeneration,
    selectView,
    refreshDraft,
    seekDraftChange,
    openProject,
    layout,
    captureProject,
    isCurrent,
    mutateDerived,
    mutateSound,
    refreshRecentProjects,
    removeRecentProject,
    deleteRecentProject,
    openRecent,
    closeProject,
    createProject,
    renameProject,
    openFolder,
    pickWorkspace,
    refreshFromDisk,
    applyAgentFocus,
    importAssets,
    applyImportProgress,
    applyAnalysisProgress,
    dismissImportJob,
    updateAssetMetadata,
    probeAssets,
    relinkAsset,
    removeMissingAsset,
    changeLibraryAsset,
    mutate,
    undo: () => restoreHistory('undo'),
    redo: () => restoreHistory('redo'),
    selectClip,
    selectCanvas,
    selectSubtitle,
    selectTrack,
    selectAsset,
    previewSourceAsset,
    openSourcePreview,
    closeSourcePreview,
    setPlayhead,
    reportPlayhead,
    auditionRange,
    openSubtitleModal,
    closeSubtitleModal,
    timelineReference,
    referenceUnavailable,
    revealTimelineReference,
  }
}

export type EditingWorkspace = ReturnType<typeof createEditingWorkspace>

let shared: EditingWorkspace | undefined
export function useEditingWorkspace(): EditingWorkspace {
  shared ??= createEditingWorkspace({
    core,
    selectDirectory,
    selectMediaFiles,
    deleteProject,
    confirm,
    storage: browserStorage(),
    refreshSessions: () => useSession().load(),
  })
  return shared
}

export type { TimelineReferenceTarget } from '@emperor/core/editing'
export type {
  EditingCore,
  WorkspaceStorage,
  EditingWorkspaceDependencies,
  ProjectOrigin,
  InspectorTab,
  MotionWork,
  RecentVideoProject,
  ImportJobState,
} from './editingStateTypes'
