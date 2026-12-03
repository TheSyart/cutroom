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
  motionFrameAt,
  motionObjectTimelineRange,
  motionTimelineFrame,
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
export * from './caption-layout'
export * from './structure-tree'
export * from './agent-activity'

/** Load the command interpreter only when a UI write needs to rebase. */
export async function canReplayTimelineCommand(
  base: VideoProject,
  latest: VideoProject,
  command: VideoProjectCommand,
): Promise<boolean> {
  return (await import('./command-replay')).canReplayCommand(
    base,
    latest,
    command,
  )
}
