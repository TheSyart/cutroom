import type { ComputedRef, Ref } from 'vue'
import {
  timelineLayout,
  type MotionScene,
  type TimelineChip,
  type TimelineReferenceTarget,
  type TimelineSnapshot,
  type VideoProject,
} from '@emperor/core/editing'
import type { EffectTarget, MotionWork, ProjectView } from './editingStateTypes'
import {
  initialPosition,
  setMotionSelection,
  type EditingState,
} from './projectState'
import { timelineLabel, timelineTargetDetail } from './timelineReference'

export interface TimelineSelectionContext {
  state: EditingState
  readOnly: Ref<boolean>
  displayProject: ComputedRef<VideoProject | null>
  layout: ComputedRef<ReturnType<typeof timelineLayout>>
  motionScenes: ComputedRef<MotionScene[]>
  activeMotion: ComputedRef<MotionWork | null>
  draftAvailable: ComputedRef<boolean>
  position: () => ReturnType<typeof initialPosition>
  livePosition: ReturnType<typeof initialPosition>
  setPlayhead: (time: number) => void
  seekPlayhead: (time: number) => void
  closeSourcePreview: () => void
  selectView: (view: ProjectView) => void
  clearMotionSelection: () => void
  selectMotion: (
    scene: MotionScene,
    objectId?: string,
    markerFrame?: number,
  ) => void
  selectEffect: (target: EffectTarget) => void
  takeMotionControl: () => void
}

export function createTimelineSelection(ctx: TimelineSelectionContext) {
  let pendingFocus: { clipId?: string; time?: number } | null = null
  function seekDraftChange(): void {
    ctx.closeSourcePreview()
    const change = ctx.state.draft?.change
    if (!change || !ctx.draftAvailable.value) return
    ctx.selectView('draft')
    ctx.setPlayhead(change.time)
    ctx.state.playing = false
  }

  /** A tool asked the editor to show a clip or time; no project write. */
  function applyAgentFocus(input: { clipId?: string; time?: number }): void {
    if (ctx.activeMotion.value && !ctx.state.motionFollow) return
    ctx.closeSourcePreview()
    if (!ctx.state.project) {
      pendingFocus = input
      return
    }
    if (
      input.clipId !== undefined &&
      !ctx.state.project.clips.some((clip) => clip.id === input.clipId)
    ) {
      pendingFocus = input
      return
    }
    pendingFocus = null
    if (input.clipId !== undefined) {
      setMotionSelection(ctx.livePosition)
      ctx.livePosition.selectedEffect = null
      ctx.livePosition.canvasSelected = false
      ctx.livePosition.selectedClipId = input.clipId
      ctx.livePosition.selectedSubtitleId = null
      ctx.livePosition.activeTab = 'clip'
    }
    const liveLayout = timelineLayout(ctx.state.project)
    const time =
      input.time ??
      liveLayout.clips.find((clip) => clip.clipId === input.clipId)?.start
    if (time === undefined) return
    if (ctx.readOnly.value) {
      ctx.livePosition.playhead = Math.max(
        0,
        Math.min(time, liveLayout.totalDuration),
      )
    } else {
      ctx.seekPlayhead(time)
      if (input.time !== undefined) ctx.state.playing = false
    }
  }

  function selectCanvas(): void {
    ctx.closeSourcePreview()
    ctx.clearMotionSelection()
    ctx.position().canvasSelected = true
    ctx.state.selectedClipId = null
    ctx.state.selectedSubtitleId = null
    ctx.state.selectedTrackId = null
    ctx.state.activeTab = 'canvas'
  }

  function selectClip(clipId: string, seek = true): void {
    ctx.closeSourcePreview()
    const clip = ctx.displayProject.value?.clips.find(
      (item) => item.id === clipId,
    )
    if (!clip) return
    const kind = ctx.displayProject.value?.assets.find(
      (asset) => asset.id === clip.assetId,
    )?.kind
    ctx.clearMotionSelection()
    ctx.position().canvasSelected = false
    ctx.state.selectedClipId = clipId
    ctx.state.selectedSubtitleId = null
    if (kind === 'audio' && ctx.state.activeTab !== 'speed')
      ctx.state.activeTab = 'audio'
    else if (kind === 'image' || ctx.state.activeTab === 'subtitle')
      ctx.state.activeTab = 'canvas'
    if (seek) {
      const item = ctx.layout.value.clips.find((clip) => clip.clipId === clipId)
      if (item) ctx.setPlayhead(item.start)
    }
  }

  function selectSubtitle(subtitleId: string, seek = false): void {
    ctx.closeSourcePreview()
    const cue = ctx.displayProject.value?.subtitles.find(
      (item) => item.id === subtitleId,
    )
    if (!cue) return
    ctx.clearMotionSelection()
    ctx.position().canvasSelected = false
    ctx.state.selectedSubtitleId = subtitleId
    ctx.state.selectedClipId = null
    ctx.state.activeTab = 'subtitle'
    if (seek) ctx.setPlayhead(cue.start)
  }

  function selectTrack(trackId: string): void {
    ctx.closeSourcePreview()
    if (!ctx.displayProject.value?.tracks.some((track) => track.id === trackId))
      return
    ctx.clearMotionSelection()
    ctx.position().canvasSelected = false
    ctx.state.selectedTrackId = trackId
  }

  function selectAsset(assetId: string): void {
    if (!ctx.displayProject.value?.assets.some((asset) => asset.id === assetId))
      return
    ctx.clearMotionSelection()
    ctx.state.selectedAssetId = assetId
  }

  function timelineReference(
    target: TimelineReferenceTarget,
  ): TimelineChip | null {
    const project = ctx.displayProject.value
    if (!project || !ctx.state.sessionId) return null
    const detail = timelineTargetDetail(project, ctx.motionScenes.value, target)
    if (!detail) return null
    const { name, ...fields } = detail
    const draft = ctx.readOnly.value ? ctx.state.draft : null
    return {
      kind: 'timeline',
      id: crypto.randomUUID(),
      label: timelineLabel(name, detail.start, detail.end),
      timeline: {
        sessionId: ctx.state.sessionId,
        projectId: project.projectId,
        projectName: project.name,
        revision: project.revision,
        ...(draft
          ? { draft: { runId: draft.runId, generation: draft.generation } }
          : {}),
        target: { ...target },
        ...fields,
      },
    }
  }

  function resolveTimelineReference(snapshot: TimelineSnapshot) {
    if (
      snapshot.sessionId !== ctx.state.sessionId ||
      snapshot.projectId !== ctx.state.project?.projectId
    )
      return { reason: '此引用属于其他工程' } as const
    const project = snapshot.draft
      ? ctx.state.draft?.project
      : ctx.state.project
    if (
      snapshot.draft &&
      (!ctx.draftAvailable.value ||
        snapshot.draft.runId !== ctx.state.draft?.runId ||
        snapshot.draft.generation !== ctx.state.draft?.generation)
    )
      return { reason: '引用的草稿版本已失效' } as const
    if (!project) return { reason: '工程未打开' } as const
    const { target } = snapshot
    if (
      (target.kind === 'point' || target.kind === 'range') &&
      project.revision !== snapshot.revision
    )
      return { reason: '引用的时间线版本已更新' } as const
    const sameView = Boolean(snapshot.draft) === ctx.readOnly.value
    const detail = timelineTargetDetail(
      project,
      sameView ? ctx.motionScenes.value : (project.motionScenes ?? []),
      target,
    )
    if (
      !detail ||
      detail.sceneVersion !== snapshot.sceneVersion ||
      (target.kind === 'clip' && detail.assetId !== snapshot.assetId)
    )
      return { reason: '引用对象已失效' } as const
    return { reason: '', detail } as const
  }

  function referenceUnavailable(snapshot: TimelineSnapshot): string {
    return resolveTimelineReference(snapshot).reason
  }

  function revealTimelineReference(snapshot: TimelineSnapshot): void {
    const resolved = resolveTimelineReference(snapshot)
    if (!resolved.detail) return
    ctx.selectView(snapshot.draft ? 'draft' : 'live')
    ctx.takeMotionControl()
    const target = snapshot.target
    setMotionSelection(ctx.position())
    ctx.position().selectedEffect = null
    ctx.state.selectedClipId = null
    ctx.state.selectedSubtitleId = null
    ctx.state.selectedTrackId = null
    if (target.kind === 'clip') selectClip(target.id, false)
    if (target.kind === 'subtitle') selectSubtitle(target.id)
    if (target.kind === 'track') selectTrack(target.id)
    if (target.kind === 'camera' || target.kind === 'annotation')
      ctx.selectEffect(target)
    if (target.kind === 'motion') {
      const scene = ctx.motionScenes.value.find(
        (scene) => scene.id === target.id,
      )!
      ctx.selectMotion(scene, target.objectId, target.markerFrame)
    }
    ctx.state.playing = false
    ctx.seekPlayhead(resolved.detail.start)
    ctx.state.referenceFocus = {
      ...snapshot,
      start: resolved.detail.start,
      end: resolved.detail.end,
    }
  }

  function applyPendingFocus(): void {
    const focus = pendingFocus
    pendingFocus = null
    if (focus) applyAgentFocus(focus)
  }

  function clearPendingFocus(): void {
    pendingFocus = null
  }

  return {
    seekDraftChange,
    applyAgentFocus,
    applyPendingFocus,
    clearPendingFocus,
    selectCanvas,
    selectClip,
    selectSubtitle,
    selectTrack,
    selectAsset,
    timelineReference,
    resolveTimelineReference,
    referenceUnavailable,
    revealTimelineReference,
  }
}
