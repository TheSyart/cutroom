import type { MotionIntensity } from '@emperor/core/api'
import { computed, toRaw } from 'vue'
import {
  MOTION_FPS,
  motionTimelineFrame,
  type MotionScene,
  timelineLayout,
} from '@emperor/core/editing'
import { timelineTargetDetail } from './timelineReference'
import type {
  EditingWorkspaceDependencies,
  ProjectOrigin,
  ProjectView,
  MotionWork,
  EffectTarget,
} from './editingStateTypes'
import {
  type EditingProjectState,
  initialPosition,
  setMotionSelection,
} from './projectState'
import { message } from './editingErrors'

interface MotionContext {
  preferredViews: Map<string, ProjectView>
  supersededRuns: Set<string>
  switchView(view: ProjectView): void
  stopAudition(): void
  seekPlayhead(value: number): void
  closeSourcePreview(): void
  selectCanvas(): void
  captureProject(): ProjectOrigin
  isCurrent(origin: ProjectOrigin): boolean
  refreshFromDisk(sessionId?: string): Promise<void>
  refreshDraft(): Promise<void>
}
export function createMotionState(
  {
    state,
    readOnly,
    displayProject,
    position,
    livePosition,
    draftPosition,
  }: Pick<
    EditingProjectState,
    | 'state'
    | 'readOnly'
    | 'displayProject'
    | 'position'
    | 'livePosition'
    | 'draftPosition'
  >,
  dependencies: Pick<EditingWorkspaceDependencies, 'core'>,
  {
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
  }: MotionContext,
) {
  let leavingWorkspace: Promise<void> | null = null

  let cueTimer: ReturnType<typeof setTimeout> | undefined

  let priorMotionPosition: ReturnType<typeof initialPosition> | null = null

  let motionSettingsRequest = 0

  const retiredMotionIds = new Set<string>()

  const departedMotionIds = new Map<string, string>()

  function restoreCancelledPosition(work: MotionWork): void {
    if (work.target === 'draft' && state.draft?.runId !== work.runId) return
    const position = work.target === 'draft' ? draftPosition : livePosition
    const project =
      work.target === 'draft' ? state.draft?.project : state.project
    if (!project) return
    if (state.motionFollow && priorMotionPosition)
      Object.assign(position, priorMotionPosition)
    if (
      !project.motionScenes?.some(
        (scene) => scene.id === position.selectedMotionSceneId,
      )
    ) {
      setMotionSelection(position)
    }
    position.playhead = Math.min(
      position.playhead,
      timelineLayout(project).totalDuration,
    )
    if (state.view === work.target) state.seekRevision++
    priorMotionPosition = null
  }

  function clearCue(): void {
    if (cueTimer !== undefined) clearTimeout(cueTimer)
    cueTimer = undefined
    state.motionCue = null
  }

  const activeMotion = computed(() => {
    const work = state.motionWork
    if (!work || !['preparing', 'drawing'].includes(work.status)) return null
    if (
      work.target === 'draft' &&
      state.draft &&
      (work.runId !== state.draft.runId ||
        (work.generation !== undefined &&
          work.generation !== state.draft.generation) ||
        ['delivered', 'cancelled', 'blocked', 'paused'].includes(
          state.draft.state,
        ))
    )
      return null
    return work
  })

  const visibleMotionWork = computed(() => {
    const work = activeMotion.value
    if (!work || work.target !== state.view) return null
    if (work.target === 'draft' && work.runId !== state.draft?.runId)
      return null
    return work
  })

  function canEditMotionScene(id: string): boolean {
    const work = visibleMotionWork.value
    return !readOnly.value && (work?.sceneId ?? work?.scene?.id) !== id
  }

  const motionScenes = computed<MotionScene[]>(() => {
    const scenes = displayProject.value?.motionScenes ?? []
    const stage = visibleMotionWork.value?.scene
    if (!stage) return scenes
    return scenes.some((scene) => scene.id === stage.id)
      ? scenes.map((scene) => (scene.id === stage.id ? stage : scene))
      : [...scenes, stage]
  })

  const selectedMotionScene = computed(() =>
    motionScenes.value.find(
      (scene) => scene.id === state.selectedMotionSceneId,
    ),
  )

  function takeMotionControl(): void {
    state.referenceFocus = null
    priorMotionPosition = null
    if (activeMotion.value) state.motionFollow = false
    clearCue()
    stopAudition()
  }

  function resetMotion(): void {
    state.referenceFocus = null
    priorMotionPosition = null
    motionSettingsRequest++
    clearCue()
    stopAudition()
    state.motionWork = null
    state.motionFollow = true
    state.motionIntensity = 'none'
    state.motionEnabled = false
    state.motionSettingsBusy = false
    retiredMotionIds.clear()
    setMotionSelection(livePosition)
  }

  function interruptMotion(): void {
    const work = activeMotion.value
    if (!work) return
    retiredMotionIds.add(work.id)
    clearCue()
    stopAudition()
    state.motionWork = {
      ...work,
      scene: null,
      status: 'cancelled',
      message: '动效绘制已停止',
    }
    restoreCancelledPosition(work)
  }

  function applyMotionWork(work: MotionWork, follow = true): void {
    const recoveredCommit =
      work?.status === 'committed' &&
      state.motionWork?.id === work.id &&
      state.motionWork.status === 'cancelled'
    if (
      !work ||
      state.loading ||
      !state.project ||
      (retiredMotionIds.has(work.id) && !recoveredCommit) ||
      (departedMotionIds.get(state.sessionId) === work.id &&
        (work.status === 'preparing' || work.status === 'drawing')) ||
      (state.motionWork && work.seq <= state.motionWork.seq) ||
      (work.target === 'draft' && work.runId && supersededRuns.has(work.runId))
    )
      return
    const previous = state.motionWork
    if (previous?.id !== work.id) {
      if (previous) retiredMotionIds.add(previous.id)
      stopAudition()
      priorMotionPosition = null
      state.motionFollow = !state.playing
    }
    state.motionWork = work
    if (work.status !== 'drawing' && work.status !== 'preparing') {
      clearCue()
      stopAudition()
      retiredMotionIds.add(work.id)
      if (work.status !== 'committed') restoreCancelledPosition(work)
      else if (recoveredCommit) {
        // The service may have atomically saved just before the user pressed Stop.
        const refresh =
          work.target === 'draft' ? refreshDraft() : refreshFromDisk()
        void refresh.catch(() => undefined)
      }
      priorMotionPosition = null
      return
    }
    if (
      work.target === 'draft' &&
      work.runId &&
      work.runId === state.draft?.runId &&
      !preferredViews.has(work.runId) &&
      !state.playing
    )
      switchView('draft')
    if (follow && state.motionFollow) showLatestMotionStep(true)
  }

  function showLatestMotionStep(audition: boolean): void {
    const work = visibleMotionWork.value
    if (
      work?.status !== 'drawing' ||
      !work.scene ||
      work.frame === undefined ||
      (state.playing && state.auditionEnd === null)
    )
      return
    stopAudition()
    clearCue()
    priorMotionPosition ??= { ...position() }
    const scene = work.scene
    const frame = Math.max(
      scene.startFrame,
      Math.min(scene.startFrame + scene.durationFrames - 1, work.frame),
    )
    const end = Math.min(
      scene.startFrame + scene.durationFrames,
      work.endFrame ?? frame + 1,
      frame + MOTION_FPS * 2,
    )
    setMotionSelection(position(), scene)
    state.selectedClipId = null
    state.selectedSubtitleId = null
    seekPlayhead(frame / MOTION_FPS)
    const object = scene.objects.find((o) => o.id === work.objectId)
    if (object) {
      state.motionCue = {
        sceneId: scene.id,
        objectId: object.id,
        seq: work.seq,
      }
      cueTimer = setTimeout(clearCue, 1250)
    }
    if (audition && object?.draw.trim() && end > frame + 1) {
      state.auditionEnd = (end - 1) / MOTION_FPS
      state.playing = true
    }
  }

  function resumeMotionFollow(): void {
    const work = activeMotion.value
    if (
      !state.playing &&
      work?.target === 'draft' &&
      work.runId &&
      work.runId === state.draft?.runId
    ) {
      preferredViews.set(work.runId, 'draft')
      switchView('draft')
    }
    state.motionFollow = true
    showLatestMotionStep(false)
  }

  function applyMotionIntensity(level: MotionIntensity) {
    state.motionIntensity = level
    state.motionEnabled = level !== 'none'
  }

  async function refreshMotion(): Promise<void> {
    const origin = captureProject()
    const request = ++motionSettingsRequest
    if (!isCurrent(origin)) return
    state.motionSettingsBusy = true
    const input = { sessionId: origin.sessionId }
    await Promise.all([
      dependencies
        .core('videoProject.motionSettings', input)
        .then((result) => {
          if (isCurrent(origin) && request === motionSettingsRequest)
            applyMotionIntensity(
              result.motionIntensity ?? (result.enabled ? 'medium' : 'none'),
            )
        })
        .finally(() => {
          if (isCurrent(origin) && request === motionSettingsRequest)
            state.motionSettingsBusy = false
        }),
      dependencies.core('videoProject.motionWork', input).then((work) => {
        if (work && isCurrent(origin)) applyMotionWork(work, false)
      }),
    ])
  }

  async function setMotionIntensity(
    motionIntensity: MotionIntensity,
  ): Promise<void> {
    const origin = captureProject()
    if (
      !isCurrent(origin) ||
      state.motionSettingsBusy ||
      motionIntensity === state.motionIntensity
    )
      return
    const request = ++motionSettingsRequest
    state.motionSettingsBusy = true
    try {
      const saved = await dependencies.core('videoProject.setMotionIntensity', {
        sessionId: origin.sessionId,
        motionIntensity,
      })
      if (!isCurrent(origin) || request !== motionSettingsRequest) return
      applyMotionIntensity(saved.motionIntensity)
      if (saved.motionIntensity === 'none') interruptMotion()
      // Project preferences and timeline changes share undo history, even at the same timeline revision.
      await refreshFromDisk(origin.sessionId)
    } catch (cause) {
      if (isCurrent(origin)) state.error = message(cause)
    } finally {
      if (isCurrent(origin) && request === motionSettingsRequest)
        state.motionSettingsBusy = false
    }
  }

  async function setMotionEnabled(enabled: boolean): Promise<void> {
    const origin = captureProject()
    if (!isCurrent(origin) || state.motionSettingsBusy) return
    const request = ++motionSettingsRequest
    state.motionSettingsBusy = true
    try {
      const settings = await dependencies.core(
        'videoProject.setMotionEnabled',
        {
          sessionId: origin.sessionId,
          enabled,
        },
      )
      if (isCurrent(origin) && request === motionSettingsRequest) {
        applyMotionIntensity(
          settings.enabled
            ? state.motionIntensity === 'none'
              ? 'medium'
              : state.motionIntensity
            : 'none',
        )
        if (!settings.enabled) interruptMotion()
      }
    } catch (cause) {
      if (isCurrent(origin)) state.error = message(cause)
    } finally {
      if (isCurrent(origin) && request === motionSettingsRequest)
        state.motionSettingsBusy = false
    }
  }

  function clearMotionSelection(): void {
    position().selectedEffect = null
    takeMotionControl()
    setMotionSelection(position())
  }

  function selectMotion(
    scene: MotionScene,
    objectId?: string,
    markerFrame?: number,
  ): void {
    closeSourcePreview()
    takeMotionControl()
    const current = motionScenes.value.find((item) => item.id === scene.id)
    const object = current?.objects.find((item) => item.id === objectId)
    if (
      !current ||
      toRaw(current) !== toRaw(scene) ||
      (objectId !== undefined && !object) ||
      (markerFrame !== undefined &&
        !object?.markers.some((marker) => marker.frame === markerFrame))
    )
      return
    setMotionSelection(position(), current, objectId, markerFrame)
    state.selectedClipId = null
    state.selectedSubtitleId = null
    state.activeTab = 'canvas'
    const frame =
      markerFrame === undefined ? null : motionTimelineFrame(scene, markerFrame)
    const at = Math.floor(state.playhead * MOTION_FPS + 1e-7)
    if (
      frame !== null ||
      at < scene.startFrame ||
      at >= scene.startFrame + scene.durationFrames
    )
      seekPlayhead((frame ?? scene.startFrame) / MOTION_FPS)
  }

  function selectEffect(target: EffectTarget) {
    const project = displayProject.value
    const segment =
      project && timelineTargetDetail(project, motionScenes.value, target)
    if (!segment) return
    selectCanvas()
    position().selectedEffect = target
    if (state.playhead < segment.start || state.playhead >= segment.end)
      seekPlayhead(segment.start)
  }

  function leaveMotionWorkspace(sessionId: string): Promise<void> {
    if (state.motionWork) departedMotionIds.set(sessionId, state.motionWork.id)
    interruptMotion()
    const leaving = Promise.resolve(
      dependencies.core('videoProject.leaveMotionWorkspace', { sessionId }),
    )
    leavingWorkspace = leaving
    void leaving
      .finally(() => {
        if (leavingWorkspace === leaving) leavingWorkspace = null
      })
      .catch(() => undefined)
    return leaving
  }
  return {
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
    get pendingDeparture() {
      return leavingWorkspace
    },
  }
}
