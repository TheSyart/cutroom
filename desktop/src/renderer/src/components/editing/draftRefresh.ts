import type { ComputedRef, Ref } from 'vue'
import { timelineLayout } from '@emperor/core/editing'
import type {
  EditingWorkspaceDependencies,
  MotionWork,
  ProjectOrigin,
  ProjectView,
} from './editingStateTypes'
import {
  initialPosition,
  setMotionSelection,
  type EditingState,
} from './projectState'
import { timelineTargetDetail } from './timelineReference'

export interface DraftRefreshContext {
  state: EditingState
  readOnly: Ref<boolean>
  dependencies: EditingWorkspaceDependencies
  draftPosition: ReturnType<typeof initialPosition>
  livePosition: ReturnType<typeof initialPosition>
  preferredViews: Map<string, ProjectView>
  supersededRuns: Set<string>
  draftAvailable: ComputedRef<boolean>
  deliveredRevisionLoaded: Ref<boolean>
  activeMotion: ComputedRef<MotionWork | null>
  captureProject: () => ProjectOrigin
  isCurrent: (origin: ProjectOrigin) => boolean
  resetDraft: () => void
  switchView: (view: ProjectView) => void
  settleDelivery: () => void
  showLatestMotionStep: (follow: boolean) => void
  refreshFromDisk: (sessionId: string) => Promise<void>
}

export function createDraftRefresh(ctx: DraftRefreshContext) {
  let draftRequest = 0

  async function refreshDraft(
    sessionId = ctx.state.sessionId,
    hint?: { runId: string; generation: number },
  ): Promise<void> {
    const origin = ctx.captureProject()
    if (origin.sessionId !== sessionId || !ctx.isCurrent(origin)) return
    const request = ++draftRequest
    const next = await ctx.dependencies.core('videoProject.editRunDraft', {
      sessionId,
    })
    if (request !== draftRequest || !ctx.isCurrent(origin)) return
    const previous = ctx.state.draft
    if (!next) {
      ctx.resetDraft()
      return
    }
    if (
      next.project.projectId !== origin.projectId ||
      ctx.supersededRuns.has(next.runId)
    )
      return
    const previousGeneration =
      previous?.runId === next.runId ? previous.generation : -1
    if (next.generation < previousGeneration) return
    if (hint?.runId === next.runId && next.generation < hint.generation) return
    if (previousGeneration < 0) {
      if (previous) ctx.supersededRuns.add(previous.runId)
      Object.assign(ctx.draftPosition, ctx.livePosition)
    }
    ctx.state.draft = next
    if (previousGeneration !== next.generation) {
      const { assets, clips, subtitles, tracks } = next.project
      if (
        ctx.draftPosition.selectedEffect &&
        !timelineTargetDetail(
          next.project,
          next.project.motionScenes ?? [],
          ctx.draftPosition.selectedEffect,
        )
      )
        ctx.draftPosition.selectedEffect = null
      if (
        !next.project.motionScenes?.some(
          (s) => s.id === ctx.draftPosition.selectedMotionSceneId,
        ) &&
        ctx.activeMotion.value?.scene?.id !==
          ctx.draftPosition.selectedMotionSceneId
      ) {
        setMotionSelection(ctx.draftPosition)
      }
      if (
        !subtitles.some(
          (cue) => cue.id === ctx.draftPosition.selectedSubtitleId,
        )
      ) {
        ctx.draftPosition.selectedSubtitleId = null
        if (ctx.draftPosition.activeTab === 'subtitle')
          ctx.draftPosition.activeTab = 'canvas'
      }
      if (
        !ctx.draftPosition.canvasSelected &&
        !clips.some((clip) => clip.id === ctx.draftPosition.selectedClipId)
      ) {
        ctx.draftPosition.selectedClipId =
          ctx.draftPosition.selectedSubtitleId ||
          ctx.draftPosition.selectedMotionSceneId
            ? null
            : (clips[0]?.id ?? null)
      }
      if (
        !ctx.draftPosition.canvasSelected &&
        !tracks.some((track) => track.id === ctx.draftPosition.selectedTrackId)
      )
        ctx.draftPosition.selectedTrackId = tracks[0]?.id ?? null
      if (
        !assets.some((asset) => asset.id === ctx.draftPosition.selectedAssetId)
      )
        ctx.draftPosition.selectedAssetId = null
      const total = timelineLayout(next.project).totalDuration
      ctx.draftPosition.playhead = Math.min(ctx.draftPosition.playhead, total)
      if (ctx.readOnly.value) {
        if (ctx.draftPosition.playhead >= total) ctx.state.playing = false
        ctx.state.seekRevision += 1
      }
    }
    if (next.state === 'conflict') {
      if (previous?.state !== 'conflict' || previous.runId !== next.runId)
        ctx.switchView('live')
      if (
        next.currentProject &&
        next.currentProject.revision > (ctx.state.project?.revision ?? -1)
      )
        await ctx.refreshFromDisk(sessionId)
      return
    }
    ctx.settleDelivery()
    if (!ctx.draftAvailable.value) ctx.switchView('live')
    else if (previousGeneration <= 0) {
      // The first visible stage starts from the current position in the live project.
      ctx.draftPosition.playhead = Math.min(
        ctx.livePosition.playhead,
        timelineLayout(next.project).totalDuration,
      )
      const prefer = ctx.preferredViews.get(next.runId)
      if (
        prefer ||
        !(
          ctx.activeMotion.value?.target === 'draft' &&
          ctx.state.playing &&
          ctx.state.view === 'live'
        )
      ) {
        const wasLive = ctx.state.view === 'live'
        ctx.switchView(prefer ?? 'draft')
        if (wasLive && ctx.state.motionFollow) ctx.showLatestMotionStep(false)
      }
    }
    if (
      (next.state === 'delivered' || next.revision !== undefined) &&
      !ctx.deliveredRevisionLoaded.value
    )
      await ctx.refreshFromDisk(sessionId)
  }

  function resetRequest(): void {
    draftRequest += 1
  }

  return { refreshDraft, resetRequest }
}
