export { withPilotReference } from './production/context'
export { MotionEventClock } from './motion-event-clock'
export { createPartSampler } from './motion-part-animation'
export { createScene3dSampler } from './motion-3d-sample'
export type { PreviewQuality } from './preview-quality'
export { DEFAULT_MASTER_LOUDNESS } from './loudness-reference'
export type {
  TimelineChip,
  TimelineSnapshot,
  TimelineReferenceTarget,
} from './timeline-reference'
export type * from './types'
export {
  clipContainsAnchor,
  localEnd as motionSourceEnd,
  motionFrameAt,
  motionObjectTimelineRange,
  motionTimelineFrame,
  sampledMotionFrame,
  sliceMotionScene,
} from './motion-time'
export { MOTION_FPS } from './motion-constants'
export { planMotionInspection } from './motion-inspection'
import type { VideoProject, VideoProjectCommand } from './types'

export * from './timeline-layout'
export * from './analysis/captions'

export * from './camera'
export * from './camera-render'
// The initial exported stroke color is project data, independent of editor theme.
export const defaultAnnotationColor = '#ffcb46'

export * from './canvas-size'
export * from './export-presets'
export * from './motion-pip'
export * from './motion-parts'
export * from './caption-layout'
export * from './caption-presets'
export * from './srt'
export * from './structure-tree'
export type { ActionSound } from './audio-action'
/** The structure canvas loads the author-code parser only when it needs media uses. */
export const loadFilmFactResolver = () =>
  import('./structure-facts').then((module) => module.resolveStructureFacts)
export * from './agent-activity'
export type {
  EditingProcessNode,
  EditingProcessTree,
  ProcessBoardScene,
} from './process-tree'

/** Load the command interpreter only when a UI write needs to rebase. */
export async function canReplayTimelineCommand(
  base: VideoProject,
  latest: VideoProject,
  command: VideoProjectCommand,
  fps?: number,
): Promise<boolean> {
  return (await import('./command-replay')).canReplayCommand(
    base,
    latest,
    command,
    fps,
  )
}

export type { FilmStructureFacts, FilmAssetUse } from './structure-facts'

export * from './picture-boundaries'
export type {
  EditorialTree,
  EditorialTreeNode,
  EditorialTreeSection,
  EditorialTreeTarget,
} from './editorial-tree'
export const loadEditorialTreeResolver = () =>
  import('./editorial-tree').then((module) => module.resolveEditorialTree)
