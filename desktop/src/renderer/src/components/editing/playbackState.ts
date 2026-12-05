import { computed, ref } from 'vue'
import {
  MOTION_FPS,
  type PreviewQuality,
  timelineLayout,
} from '@emperor/core/editing'
import type {
  EditingWorkspaceDependencies,
  MotionWork,
} from './editingStateTypes'
import { type EditingProjectState } from './projectState'

export function createPlaybackState(
  {
    state,
    displayProject,
    displayMissingAssetIds,
  }: Pick<
    EditingProjectState,
    'state' | 'displayProject' | 'displayMissingAssetIds'
  >,
  dependencies: Pick<EditingWorkspaceDependencies, 'core'>,
  getVisibleMotionWork: () => MotionWork | null,
  takeMotionControl: () => void,
) {
  const previewQuality = ref<PreviewQuality>('auto')

  function applyPreviewQuality(quality: PreviewQuality): void {
    qualityRequest++
    previewQuality.value = quality
  }

  async function setPreviewQuality(quality?: PreviewQuality): Promise<void> {
    const sessionId = state.sessionId
    if (!sessionId) return
    const request = ++qualityRequest
    const saved = await dependencies.core('videoProject.previewQuality', {
      sessionId,
      ...(quality !== undefined ? { quality } : {}),
    })
    if (request === qualityRequest && state.sessionId === sessionId)
      previewQuality.value = saved
  }

  const previewSourceAsset = computed(() => {
    const id = state.previewSourceAssetId
    if (!id) return null
    if (displayMissingAssetIds.value.includes(id)) return null
    return displayProject.value?.assets.find((asset) => asset.id === id) ?? null
  })

  const layout = computed(() => {
    if (!displayProject.value)
      return { tracks: [], clips: [], subtitles: [], totalDuration: 0 }
    const layout = timelineLayout(displayProject.value)
    // Include working scenes before their individual objects have been committed.
    const stage = getVisibleMotionWork()?.scene
    if (stage && stage.anchor?.status !== 'lost')
      layout.totalDuration = Math.max(
        layout.totalDuration,
        (stage.startFrame + stage.durationFrames) / MOTION_FPS,
      )
    return layout
  })

  function stopAudition(): void {
    if (state.auditionEnd !== null) state.playing = false
    state.auditionEnd = null
  }

  function auditionRange(start: number, end: number): void {
    closeSourcePreview()
    takeMotionControl()
    const safeStart = Math.max(0, start)
    const safeEnd = Math.max(safeStart + 0.05, end)
    seekPlayhead(safeStart)
    state.auditionEnd = safeEnd
    state.playing = true
  }

  function openSubtitleModal(): void {
    state.subtitleRevealRequest++
    state.subtitleModalOpen = true
  }

  function closeSubtitleModal(): void {
    stopAudition()
    state.subtitleModalOpen = false
  }

  function openSourcePreview(assetId: string, autoPlay = true): void {
    const asset = displayProject.value?.assets.find(
      (item) => item.id === assetId,
    )
    if (!asset || displayMissingAssetIds.value.includes(assetId)) return
    state.playing = false
    state.selectedAssetId = assetId
    state.previewSourceAssetId = assetId
    state.sourcePlayhead = 0
    state.sourcePlaying = autoPlay && asset.kind !== 'image'
  }

  function closeSourcePreview(): void {
    if (!state.previewSourceAssetId && !state.sourcePlaying) return
    state.previewSourceAssetId = null
    state.sourcePlaying = false
    state.sourcePlayhead = 0
  }

  function setPlayhead(value: number): void {
    closeSourcePreview()
    takeMotionControl()
    seekPlayhead(value)
  }

  function seekPlayhead(value: number): void {
    const total = layout.value.totalDuration
    state.playhead = Math.max(0, Math.min(value, total))
    state.seekRevision += 1
  }

  function reportPlayhead(value: number): void {
    const total = layout.value.totalDuration
    state.playhead = Math.max(0, Math.min(value, total))
  }

  let qualityRequest = 0
  return {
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
  }
}
