import { timelineLayout, subtitleCueAt } from '../timeline-layout'
import { motionInspectionCaptions } from '../motion-authoring'
import { resolveCanvasSize } from '../canvas-size'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { createEditingStaging } from '../staging'
import {
  firstOutputFrame,
  MOTION_AUTHOR_FPS,
  type ExportFps,
} from '../timebase'
import { readProjectOutputFps } from '../project-manifest'
import { motionFrameAt } from '../motion-time'
import type { VideoProject, VideoProjectResult } from '../types'
import type { ProjectStorePorts } from './ports'

// Only static cuts can be rebased without moving animation keys. Keep the
// complete active cues (including relative word highlights) and seek video
// inputs to a short pre-roll so a late sample need not decode the whole film.
function sampleWindow(project: VideoProject, frame: number, fps: ExportFps) {
  if (
    project.motionScenes?.length ||
    project.cameraClips?.length ||
    project.annotations?.length ||
    project.pictureTransitions?.length
  )
    return { project, frame }
  const active = (start: number, end: number) =>
    firstOutputFrame(start, fps) <= frame && frame < firstOutputFrame(end, fps)
  const cues = project.subtitles.filter((c) => active(c.start, c.end))
  const offset = Math.max(
    0,
    Math.floor(Math.min(frame / fps - 0.5, ...cues.map((c) => c.start))),
  )
  const visual = new Map(
    project.assets.filter((a) => a.kind !== 'audio').map((a) => [a.id, a.kind]),
  )
  const clips = project.clips.filter(
    (c) =>
      visual.has(c.assetId) &&
      active(
        c.timelineStart,
        c.timelineStart + (c.sourceOut - c.sourceIn) / c.speed,
      ),
  )
  if (
    !clips.length ||
    clips.some((c) => c.speed !== 1 || visual.get(c.assetId) === 'image')
  )
    return { project, frame }
  return {
    frame: frame - offset * fps,
    project: {
      ...project,
      clips: clips.map((c) => ({
        ...c,
        timelineStart: Math.max(0, c.timelineStart - offset),
        sourceIn:
          c.sourceIn +
          Math.max(0, offset - firstOutputFrame(c.timelineStart, fps) / fps),
      })),
      subtitles: cues.map((c) => ({
        ...c,
        start: c.start - offset,
        end: c.end - offset,
      })),
    },
  }
}

async function renderInspectionFrame(
  services: Pick<ProjectStorePorts, 'options' | 'motion'>,
  snapshot: VideoProjectResult,
  frame: number,
  fps: ExportFps,
  ffmpegPath: string,
  signal?: AbortSignal,
) {
  const { renderVideoProject } = await import('../export')
  const sample = sampleWindow(snapshot.project, frame, fps)
  const staging = await createEditingStaging(snapshot.projectPath)
  try {
    const destination = join(staging.path, 'inspection.mp4')
    await renderVideoProject(
      { ...snapshot, project: sample.project },
      {
        destination,
        ffmpegPath,
        signal,
        fps,
        picturePreview: {
          frameFps: fps,
          startFrame: sample.frame,
          endFrame: sample.frame + 1,
          maxDimension: 1920,
        },
        brandOutro: false,
        recordWorkspaceOutput: false,
        preferHardwareEncoding: false,
        renderMotionFrame: services.options.renderMotionFrame,
        renderPipAssets: services.options.renderPipAssets,
        resolveMotionAssets: (scene, abort) =>
          services.motion.resolveMotionAssets(
            snapshot.sessionId,
            snapshot.project,
            scene,
            abort,
          ),
      },
    )
    const { stdout } = await promisify(execFile)(
      ffmpegPath,
      [
        '-nostdin',
        '-v',
        'error',
        '-i',
        destination,
        '-frames:v',
        '1',
        '-vf',
        'scale=960:960:force_original_aspect_ratio=decrease',
        '-q:v',
        '2',
        '-c:v',
        'mjpeg',
        '-f',
        'image2pipe',
        'pipe:1',
      ],
      {
        encoding: 'buffer',
        maxBuffer: 8 * 1024 * 1024,
        signal,
        timeout: 20000,
      },
    )
    if (!stdout.length) throw new Error('时间线未生成可检查的合成帧。')
    return stdout
  } finally {
    await staging.close()
  }
}

export async function inspectTimelineFrames(
  services: Pick<ProjectStorePorts, 'options' | 'motion'>,
  snapshot: VideoProjectResult,
  input: { times: number[]; signal?: AbortSignal },
) {
  const { project, projectPath: root } = snapshot
  const canvas = resolveCanvasSize(project.canvas)
  const layout = timelineLayout(project)
  const fps = await readProjectOutputFps(root, project.projectId)
  const totalFrames = firstOutputFrame(layout.totalDuration, fps)
  const ffmpegPath = (
    await services.options.analysis?.status?.().catch(() => null)
  )?.ffmpegPath
  const scenes = (project.motionScenes ?? [])
    .slice()
    .sort((a, b) => a.startFrame - b.startFrame)
  const frames: Array<{
    time: number
    bytes: Buffer
    mime: 'image/png' | 'image/jpeg'
    source: 'timeline_composited' | 'motion_only' | 'clip_source'
    sceneId?: string
    captionText?: string
  }> = []
  const skippedTimes: number[] = []
  const uniqueTimes = [...new Set(input.times)].sort((a, b) => a - b)

  for (const time of uniqueTimes) {
    input.signal?.throwIfAborted()
    if (!totalFrames || time < 0 || time > layout.totalDuration) {
      skippedTimes.push(time)
      continue
    }
    // Match an accurate seek in the exported MP4, including fractional frame requests.
    const timelineFrame = Math.max(
      0,
      Math.min(totalFrames - 1, firstOutputFrame(time, fps)),
    )
    const sampledTime = timelineFrame / fps
    const caption = scenes.some(
      (s) => s.hideProjectCaptions && motionFrameAt(s, sampledTime) !== null,
    )
      ? undefined
      : subtitleCueAt(project, sampledTime)
    const activeScene = scenes.find(
      (scene) => motionFrameAt(scene, sampledTime) !== null,
    )
    if (ffmpegPath && (!activeScene || services.options.renderMotionFrame)) {
      const bytes = await renderInspectionFrame(
        services,
        snapshot,
        timelineFrame,
        fps,
        ffmpegPath,
        input.signal,
      )
      frames.push({
        time,
        bytes,
        mime: 'image/jpeg',
        source: 'timeline_composited',
        ...(activeScene ? { sceneId: activeScene.id } : {}),
        ...(caption ? { captionText: caption.text } : {}),
      })
      continue
    }
    // Limited hosts can supply a scene or a source frame only. Never
    // report these as a composited timeline frame.
    const activeVisualClip = project.clips
      .filter((clip) => {
        const asset = project.assets.find((a) => a.id === clip.assetId)
        if (!asset || asset.kind === 'audio') return false
        const end =
          clip.timelineStart + (clip.sourceOut - clip.sourceIn) / clip.speed
        return sampledTime >= clip.timelineStart && sampledTime < end
      })
      .sort((a, b) => {
        const ta = project.tracks.find((t) => t.id === a.trackId)?.index ?? 0
        const tb = project.tracks.find((t) => t.id === b.trackId)?.index ?? 0
        return tb - ta
      })[0]

    if (activeScene && services.options.inspectMotionScene) {
      const localFrame = motionFrameAt(activeScene, sampledTime)!
      const { captionAt } = motionInspectionCaptions(project, activeScene, [])
      const inspected = await services.options.inspectMotionScene(activeScene, {
        canvas,
        frames: [localFrame],
        probes: [],
        captions: [captionAt(sampledTime * MOTION_AUTHOR_FPS)],
        signal: input.signal,
      })
      if (inspected.contactSheetJpeg?.length) {
        frames.push({
          time,
          bytes: Buffer.from(inspected.contactSheetJpeg),
          mime: 'image/jpeg',
          source: 'motion_only',
          sceneId: activeScene.id,
          ...(caption ? { captionText: caption.text } : {}),
        })
        continue
      }
    }

    if (activeVisualClip && services.options.analysis) {
      const clipAsset = project.assets.find(
        (a) => a.id === activeVisualClip.assetId,
      )
      if (clipAsset) {
        const sourceTime =
          clipAsset.kind === 'image'
            ? 0
            : Math.max(
                activeVisualClip.sourceIn,
                Math.min(
                  activeVisualClip.sourceOut,
                  activeVisualClip.sourceIn +
                    (sampledTime - activeVisualClip.timelineStart) *
                      activeVisualClip.speed,
                ),
              )
        const extracted = await services.options.analysis.frames(
          root,
          clipAsset,
          [sourceTime],
          input.signal,
        )
        if (extracted[0]) {
          frames.push({
            time,
            bytes: extracted[0].bytes,
            mime: 'image/jpeg',
            source: 'clip_source',
            ...(activeScene ? { sceneId: activeScene.id } : {}),
            ...(caption ? { captionText: caption.text } : {}),
          })
          continue
        }
      }
    }

    skippedTimes.push(time)
  }

  return { frames, skippedTimes }
}
