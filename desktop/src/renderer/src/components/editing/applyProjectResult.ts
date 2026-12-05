import type { ComputedRef } from 'vue'
import { timelineLayout, type VideoProjectResult } from '@emperor/core/editing'
import type { MotionWork } from './editingStateTypes'
import {
  initialPosition,
  setMotionSelection,
  type EditingState,
} from './projectState'
import { timelineTargetDetail } from './timelineReference'

export interface ApplyProjectResultContext {
  state: EditingState
  livePosition: ReturnType<typeof initialPosition>
  activeMotion: ComputedRef<MotionWork | null>
  resetMotion: () => void
  applyMotionIntensity: (value: 'none' | 'low' | 'medium' | 'high') => void
  clearPendingFocus: () => void
  closeOfflineRelink: () => void
  openOfflineRelink: () => void
  closeSourcePreview: () => void
  settleDelivery: () => void
}

export function createApplyProjectResult(ctx: ApplyProjectResultContext) {
  return function applyResult(
    result: VideoProjectResult,
    opening = false,
  ): void {
    if (opening) {
      ctx.closeOfflineRelink()
      ctx.resetMotion()
      ctx.state.metadataErrors = {}
      ctx.livePosition.canvasSelected = false
      ctx.livePosition.selectedEffect = null
    }
    ctx.state.missingAssetIds = result.missingAssetIds ?? []
    ctx.state.project = result.project
    if (result.motionIntensity !== undefined)
      ctx.applyMotionIntensity(result.motionIntensity)
    ctx.state.sessionId = result.sessionId
    ctx.state.projectPath = result.projectPath
    ctx.state.canUndo = result.canUndo
    ctx.state.canRedo = result.canRedo
    if (result.selectedMotionSceneId !== undefined) {
      setMotionSelection(
        ctx.livePosition,
        result.project.motionScenes?.find(
          (scene) => scene.id === result.selectedMotionSceneId,
        ),
      )
    }
    if (
      !result.project.motionScenes?.some(
        (s) => s.id === ctx.livePosition.selectedMotionSceneId,
      ) &&
      ctx.activeMotion.value?.scene?.id !==
        ctx.livePosition.selectedMotionSceneId
    ) {
      setMotionSelection(ctx.livePosition)
    }
    if (
      ctx.livePosition.selectedEffect &&
      !timelineTargetDetail(
        result.project,
        result.project.motionScenes ?? [],
        ctx.livePosition.selectedEffect,
      )
    )
      ctx.livePosition.selectedEffect = null
    if (result.selectedSubtitleId || result.selectedClipId) {
      ctx.livePosition.selectedEffect = null
      ctx.livePosition.canvasSelected = false
      setMotionSelection(ctx.livePosition)
    }
    if (result.selectedSubtitleId !== undefined) {
      ctx.livePosition.selectedSubtitleId = result.selectedSubtitleId
      if (result.selectedSubtitleId !== null) {
        ctx.livePosition.selectedClipId = null
        ctx.livePosition.activeTab = 'subtitle'
      } else if (ctx.livePosition.activeTab === 'subtitle') {
        ctx.livePosition.activeTab = result.project.clips.length
          ? 'clip'
          : 'canvas'
      }
    }
    if (result.selectedClipId !== undefined) {
      ctx.livePosition.selectedClipId = result.selectedClipId
      if (result.selectedClipId !== null) {
        ctx.livePosition.selectedSubtitleId = null
        if (ctx.livePosition.activeTab === 'subtitle')
          ctx.livePosition.activeTab = 'clip'
      }
    } else if (
      opening ||
      (!ctx.livePosition.canvasSelected &&
        result.selectedMotionSceneId === undefined &&
        !ctx.livePosition.selectedMotionSceneId &&
        !ctx.livePosition.selectedSubtitleId &&
        !result.project.clips.some(
          (clip) => clip.id === ctx.livePosition.selectedClipId,
        ))
    ) {
      ctx.livePosition.selectedClipId = result.project.clips[0]?.id ?? null
    }
    if (
      ctx.livePosition.selectedSubtitleId !== null &&
      !result.project.subtitles.some(
        (cue) => cue.id === ctx.livePosition.selectedSubtitleId,
      )
    ) {
      ctx.livePosition.selectedSubtitleId = null
      if (ctx.livePosition.activeTab === 'subtitle')
        ctx.livePosition.activeTab = 'canvas'
    }
    if (
      !ctx.livePosition.canvasSelected &&
      !result.project.tracks.some(
        (track) => track.id === ctx.livePosition.selectedTrackId,
      )
    )
      ctx.livePosition.selectedTrackId =
        result.project.tracks.find((track) => track.index === 0)?.id ??
        result.project.tracks[0]?.id ??
        null
    if (ctx.livePosition.selectedMotionSceneId) {
      ctx.livePosition.selectedClipId = null
      ctx.livePosition.selectedSubtitleId = null
    }
    if (opening) {
      ctx.clearPendingFocus()
      ctx.livePosition.selectedSubtitleId = null
      ctx.livePosition.selectedAssetId = null
      ctx.closeSourcePreview()
      ctx.livePosition.activeTab = result.project.clips.length
        ? 'clip'
        : 'canvas'
      ctx.livePosition.playhead = 0
      ctx.state.seekRevision += 1
      ctx.state.playing = false
    }
    if (
      !result.project.assets.some(
        (asset) => asset.id === ctx.livePosition.selectedAssetId,
      )
    )
      ctx.livePosition.selectedAssetId = null
    if (
      ctx.state.previewSourceAssetId &&
      !result.project.assets.some(
        (asset) => asset.id === ctx.state.previewSourceAssetId,
      )
    )
      ctx.closeSourcePreview()
    ctx.livePosition.playhead = Math.min(
      ctx.livePosition.playhead,
      timelineLayout(result.project).totalDuration,
    )
    ctx.settleDelivery()
    if (opening) ctx.openOfflineRelink()
  }
}
