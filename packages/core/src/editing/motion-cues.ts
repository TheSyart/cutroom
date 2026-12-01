import { MOTION_FPS } from './motion-constants'
import type { MotionCue, MotionScene } from './motion-schema'
import { clipTimelineDuration } from './timeline-layout'
import type { VideoClip, VideoProject } from './types'

const EPS = 1e-6

function resolveSourceTimelineTime(
  clips: readonly VideoClip[],
  assetId: string,
  sourceTime: number,
): number | null {
  const matching = clips
    .filter((clip) => clip.assetId === assetId)
    .sort((a, b) => a.timelineStart - b.timelineStart)
  if (!matching.length) return null

  for (const clip of matching) {
    if (
      sourceTime >= clip.sourceIn - EPS &&
      sourceTime <= clip.sourceOut + EPS
    ) {
      const clamped = Math.max(
        clip.sourceIn,
        Math.min(clip.sourceOut, sourceTime),
      )
      return clip.timelineStart + (clamped - clip.sourceIn) / clip.speed
    }
  }

  // Fallback: snap to nearest retained clip boundary within 0.35s if edge was trimmed.
  let bestDist = Infinity
  let bestTime: number | null = null
  for (const clip of matching) {
    const dIn = Math.abs(sourceTime - clip.sourceIn)
    if (dIn < bestDist && dIn <= 0.35) {
      bestDist = dIn
      bestTime = clip.timelineStart
    }
    const dOut = Math.abs(sourceTime - clip.sourceOut)
    if (dOut < bestDist && dOut <= 0.35) {
      bestDist = dOut
      bestTime = clip.timelineStart + clipTimelineDuration(clip)
    }
  }
  return bestTime
}

function updateCueLocalTime(
  project: VideoProject,
  scene: MotionScene,
  cue: MotionCue,
): void {
  let timelineSec: number | null = null
  if (cue.subtitleId) {
    const sub = project.subtitles.find((item) => item.id === cue.subtitleId)
    if (sub) timelineSec = sub.start
  }
  if (
    timelineSec === null &&
    cue.assetId &&
    cue.sourceTime !== undefined
  ) {
    timelineSec = resolveSourceTimelineTime(
      project.clips,
      cue.assetId,
      cue.sourceTime,
    )
  }
  if (timelineSec === null) return

  const rate = scene.playback?.rate ?? 1
  const sceneStartSec = scene.startFrame / MOTION_FPS
  const sourceInSec = scene.sourceInFrame / MOTION_FPS
  const nextLocal = Math.max(
    0,
    (timelineSec - sceneStartSec) * rate + sourceInSec,
  )
  cue.localTime = Math.round(nextLocal * 1000) / 1000
}

/**
 * Recompute intra-scene cue timestamps from their underlying subtitleId or
 * (assetId, sourceTime) anchors after timeline clips/subtitles shift.
 */
export function retimeMotionSceneCues(project: VideoProject): void {
  for (const scene of project.motionScenes ?? []) {
    if (scene.anchor?.status === 'lost') continue
    if (scene.cues?.length) {
      scene.cues = scene.cues.map((cue) => {
        const copy = { ...cue }
        updateCueLocalTime(project, scene, copy)
        return copy
      })
    }
    scene.objects = scene.objects.map((obj) => {
      if (!obj.cues?.length) return obj
      return {
        ...obj,
        cues: obj.cues.map((cue) => {
          const copy = { ...cue }
          updateCueLocalTime(project, scene, copy)
          return copy
        }),
      }
    })
  }
}
