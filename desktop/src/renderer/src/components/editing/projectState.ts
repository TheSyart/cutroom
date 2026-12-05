import type { MotionIntensity } from '@emperor/core/api'
import { computed, reactive } from 'vue'
import {
  type MotionScene,
  type TimelineSnapshot,
  type VideoProjectResult,
} from '@emperor/core/editing'
import type {
  WorkspaceStorage,
  InspectorTab,
  ProjectView,
  EditRunDraft,
  MotionWork,
  EffectTarget,
  ImportJobState,
} from './editingStateTypes'
import { readRecentProjects } from './recentProjectState'

export function initialPosition() {
  return {
    canvasSelected: false,
    selectedEffect: null as EffectTarget | null,
    selectedMotionSceneId: null as string | null,
    selectedMotionObjectId: null as string | null,
    selectedMotionMarkerFrame: null as number | null,
    selectedMotionVersion: null as number | null,
    selectedClipId: null as string | null,
    selectedSubtitleId: null as string | null,
    selectedTrackId: null as string | null,
    selectedAssetId: null as string | null,
    activeTab: 'canvas' as InspectorTab,
    playhead: 0,
  }
}

export function setMotionSelection(
  position: ReturnType<typeof initialPosition>,
  scene?: MotionScene,
  objectId?: string,
  markerFrame?: number,
): void {
  if (scene) {
    position.canvasSelected = false
    position.selectedEffect = null
  }
  position.selectedMotionSceneId = scene?.id ?? null
  position.selectedMotionObjectId = objectId ?? null
  position.selectedMotionMarkerFrame = markerFrame ?? null
  position.selectedMotionVersion = scene?.version ?? null
}
export function createProjectState(storage: WorkspaceStorage | undefined) {
  const livePosition = reactive(initialPosition())

  const draftPosition = reactive(initialPosition())

  function position() {
    return state.view === 'draft' ? draftPosition : livePosition
  }

  const state = reactive({
    readOnlySnapshot: null as VideoProjectResult | null,
    project: null as VideoProjectResult['project'] | null,
    draft: null as EditRunDraft | null,
    view: 'live' as ProjectView,
    sessionId: '',
    projectPath: '',
    missingAssetIds: [] as string[],
    offlineRelink: null as { assetIds: string[]; selectedId: string } | null,
    motionIntensity: 'none' as MotionIntensity,
    motionEnabled: false,
    motionSettingsBusy: false,
    motionWork: null as MotionWork | null,
    motionFollow: true,
    motionCue: null as {
      sceneId: string
      objectId: string
      seq: number
    } | null,
    auditionEnd: null as number | null,
    subtitleModalOpen: false,
    subtitleRevealRequest: 0,
    get selectedEffect() {
      return position().selectedEffect
    },
    get selectedMotionSceneId(): string | null {
      return position().selectedMotionSceneId
    },
    get selectedMotionObjectId(): string | null {
      return position().selectedMotionObjectId
    },
    get selectedMotionMarkerFrame(): number | null {
      return position().selectedMotionMarkerFrame
    },
    metadataErrors: {} as Record<string, string>,
    importJob: null as ImportJobState | null,
    get selectedClipId(): string | null {
      return position().selectedClipId
    },
    set selectedClipId(value: string | null) {
      position().selectedClipId = value
    },
    get selectedSubtitleId(): string | null {
      return position().selectedSubtitleId
    },
    set selectedSubtitleId(value: string | null) {
      position().selectedSubtitleId = value
    },
    get selectedTrackId(): string | null {
      return position().selectedTrackId
    },
    set selectedTrackId(value: string | null) {
      position().selectedTrackId = value
    },
    get selectedAssetId(): string | null {
      return position().selectedAssetId
    },
    set selectedAssetId(value: string | null) {
      position().selectedAssetId = value
    },
    get activeTab(): InspectorTab {
      return position().activeTab
    },
    set activeTab(value: InspectorTab) {
      position().activeTab = value
    },
    get playhead(): number {
      return position().playhead
    },
    set playhead(value: number) {
      position().playhead = value
    },
    referenceFocus: null as TimelineSnapshot | null,
    seekRevision: 0,
    playing: false,
    previewSourceAssetId: null as string | null,
    sourcePlayhead: 0,
    sourcePlaying: false,
    loading: false,
    saving: false,
    error: '',
    canUndo: false,
    canRedo: false,
    recentProjects: readRecentProjects(storage),
  })

  const readOnly = computed(() => state.view === 'draft')

  const displayProject = computed(() =>
    readOnly.value ? (state.draft?.project ?? null) : state.project,
  )

  const displayMissingAssetIds = computed(() =>
    readOnly.value
      ? (state.draft?.missingAssetIds ?? [])
      : state.missingAssetIds,
  )

  const offlineLinkedAssets = computed(() => {
    const missing = new Set(state.missingAssetIds)
    return (state.project?.assets ?? []).filter(
      (asset) =>
        asset.kind === 'video' && asset.linkedSource && missing.has(asset.id),
    )
  })

  const deliveredRevisionLoaded = computed(
    () =>
      state.draft?.state !== 'conflict' &&
      state.draft?.revision !== undefined &&
      (state.project?.revision ?? -1) >= state.draft.revision,
  )
  return {
    livePosition,
    draftPosition,
    position,
    state,
    readOnly,
    displayProject,
    displayMissingAssetIds,
    offlineLinkedAssets,
    deliveredRevisionLoaded,
  }
}
export type EditingProjectState = ReturnType<typeof createProjectState>
export type EditingState = EditingProjectState['state']
