import {
  MOTION_FPS,
  motionTimelineFrame,
  motionVisualParts,
  timelineLayout,
  timelineClipsAt,
  listCameraClips,
  resolveFilmStructureTree,
  findResolvedChapter,
  findResolvedScene,
  type VideoProject,
  type MotionScene,
  type TimelineReferenceTarget,
  type TimelineSnapshot,
} from '@emperor/core/editing'
import { cameraLabel } from './cameraLabel'
import { formatTimecode, sourceTimeAt } from './editingViewModel'

type Detail = Pick<
  TimelineSnapshot,
  | 'start'
  | 'end'
  | 'assetId'
  | 'trackId'
  | 'sourceIn'
  | 'sourceOut'
  | 'excerpt'
  | 'sceneVersion'
> & { name: string }

export function timelineTargetDetail(
  project: VideoProject,
  scenes: readonly MotionScene[],
  target: TimelineReferenceTarget,
): Detail | null {
  const layout = timelineLayout(project)
  const bounds = (items: readonly { start: number; end: number }[]) => ({
    start: items[0]?.start ?? 0,
    end: items.reduce((max, item) => Math.max(max, item.end), 0),
  })
  switch (target.kind) {
    case 'clip': {
      const item = layout.clips.find((item) => item.clipId === target.id)
      if (!item) return null
      const clip = project.clips[item.index]!
      const asset = project.assets.find((asset) => asset.id === clip.assetId)
      return {
        name: asset?.displayName ?? clip.assetId,
        start: item.start,
        end: item.end,
        trackId: clip.trackId,
        assetId: clip.assetId,
        sourceIn: clip.sourceIn,
        sourceOut: clip.sourceOut,
      }
    }
    case 'subtitle': {
      const cue = project.subtitles.find((cue) => cue.id === target.id)
      return cue
        ? {
            name: '字幕',
            start: cue.start,
            end: cue.end,
            excerpt: cue.text.slice(0, 240),
          }
        : null
    }
    case 'camera': {
      const camera = listCameraClips(project).find(
        (item) => item.id === target.id,
      )
      return camera
        ? {
            name: cameraLabel(project, camera),
            start: camera.start,
            end: camera.end,
          }
        : null
    }
    case 'annotation': {
      const box = project.annotations?.find(
        (item) => item.id === target.id && item.kind === 'box',
      )
      return box ? { name: '画面框选', start: box.start, end: box.end } : null
    }
    case 'motion': {
      const scene = scenes.find((item) => item.id === target.id)
      if (!scene || (target.objectId && scene.anchor?.status === 'lost'))
        return null
      const spatial = target.scene3dElement
      if (spatial) {
        if (
          !scene.scene3d ||
          scene.anchor?.status === 'lost' ||
          target.objectId ||
          target.partId ||
          target.markerFrame !== undefined
        )
          return null
        const name =
          spatial.kind === 'camera'
            ? '场景相机'
            : scene.scene3d.parts.find((p) => p.id === spatial.id)?.name
        return name
          ? {
              name,
              sceneVersion: scene.version,
              start: scene.startFrame / MOTION_FPS,
              end: (scene.startFrame + scene.durationFrames) / MOTION_FPS,
            }
          : null
      }
      const object = scene.objects.find((item) => item.id === target.objectId)
      if (target.objectId !== undefined && !object) return null
      const part =
        target.partId && object
          ? motionVisualParts(object, scene).find(
              (item) => item.id === target.partId,
            )
          : undefined
      if (target.partId && !part) return null
      const marker = object?.markers.find(
        (item) => item.frame === target.markerFrame,
      )
      if (target.markerFrame !== undefined && !marker) return null
      const at = marker
        ? motionTimelineFrame(scene, marker.frame)
        : scene.startFrame
      if (at === null) return null
      return {
        name: marker?.label ?? part?.name ?? object?.name ?? scene.name,
        sceneVersion: scene.version,
        start: at / MOTION_FPS,
        end: marker
          ? at / MOTION_FPS
          : (scene.startFrame + scene.durationFrames) / MOTION_FPS,
      }
    }
    case 'track': {
      const row = layout.tracks.find((row) => row.track.id === target.id)
      return row
        ? { name: row.track.name, trackId: row.track.id, ...bounds(row.clips) }
        : null
    }
    case 'subtitle-track':
      return { name: '字幕轨道', ...bounds(layout.subtitles) }
    case 'chapter': {
      const tree = resolveFilmStructureTree(project)
      const ch = findResolvedChapter(tree, target.id)
      return ch
        ? {
            name: `章节 ${ch.code} · ${ch.title}`,
            start: ch.start,
            end: ch.end,
            ...(ch.summary ? { excerpt: ch.summary.slice(0, 240) } : {}),
          }
        : null
    }
    case 'scene': {
      const tree = resolveFilmStructureTree(project)
      const sc = findResolvedScene(tree, target.id)
      return sc
        ? {
            name: `场景 ${sc.code} · ${sc.title.replace(/^\d{1,3}[.、·\s]+(?=\S)/u, '') || sc.title}`,
            start: sc.start,
            end: sc.end,
            ...(sc.thumbnailAssetId ? { assetId: sc.thumbnailAssetId } : {}),
            ...(sc.summary ? { excerpt: sc.summary.slice(0, 240) } : {}),
          }
        : null
    }
    case 'cover': {
      const asset = project.assets.find(
        (a) => a.id === target.id || a.generation?.cover?.setId === target.id,
      )
      return {
        name: asset?.generation?.aspectRatio
          ? `封面 · ${asset.generation.aspectRatio}`
          : '封面方案',
        start: 0,
        end: 0,
        ...(asset ? { assetId: asset.id } : {}),
      }
    }
    case 'point':
    case 'range': {
      const start = target.kind === 'point' ? target.time : target.start
      const end = target.kind === 'point' ? target.time : target.end
      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end < start ||
        end > layout.totalDuration
      )
        return null
      const hits = timelineClipsAt(project, start)
      const hit = hits.filter((item) => item.track.kind !== 'audio').at(-1)
      return {
        name: target.kind === 'point' ? '位置' : '选区',
        start,
        end,
        ...(hit
          ? {
              assetId: hit.clip.assetId,
              sourceIn: sourceTimeAt(hit.clip, hit.localTime),
            }
          : {}),
      }
    }
  }
}

export function timelineLabel(
  title: string,
  start: number,
  end: number,
): string {
  const time = formatTimecode(start)
  const range = start === end ? time : time + '–' + formatTimecode(end)
  const name = title.replace(/\s+/g, ' ').trim().slice(0, 32)
  return name + ' · ' + range
}
