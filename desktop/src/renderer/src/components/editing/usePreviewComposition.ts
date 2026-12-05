import { computed, type ComputedRef } from 'vue'
import {
  subtitleCueAt,
  motionFrameAt,
  MOTION_FPS,
  resolvePictureBoundaries,
  cameraTime,
  clipWindowFrame,
  cameraMatrix3d,
  evaluateCameraClip,
  fittedPictureRect,
  presenterCameraFrame,
  type CameraState,
  zoomViewport,
  captionLayout,
  captionLineRuns,
  resolveCaptionStyle,
  type resolveCanvasSize,
  resolveMotionPipFrame,
  normalizeMotionMode,
} from '@emperor/core/editing'
import { pipOutlineCss, type FittedCanvasBox } from './monitorFit'
import type { EditingWorkspace } from './editingStore'
import type { PreviewSlots, PreviewLayerEntry } from './useDualVideoSlots'
import type { PreviewTransport } from './usePreviewTransport'

export function usePreviewComposition(
  workspace: EditingWorkspace,
  playback: PreviewTransport,
  timeline: PreviewSlots,
  fittedBox: ComputedRef<FittedCanvasBox>,
  canvasSize: ComputedRef<ReturnType<typeof resolveCanvasSize>>,
) {
  const project = workspace.displayProject
  const { slots, displayTime } = timeline
  const dissolves = computed(() =>
    project.value?.pictureTransitions?.length
      ? resolvePictureBoundaries(project.value).filter(
          (b) => b.transition.kind === 'dissolve',
        )
      : [],
  )
  const upcomingDissolve = computed(() => {
    const frame = Math.floor(displayTime.value * MOTION_FPS + 1e-7)
    return dissolves.value.find(
      (b) =>
        frame >= b.transition.startFrame - 2 * MOTION_FPS &&
        frame < b.transition.endFrame,
    )
  })
  const inDissolve = computed(
    () =>
      upcomingDissolve.value &&
      displayTime.value * MOTION_FPS + 1e-7 >=
        upcomingDissolve.value.transition.startFrame,
  )
  const activeSubtitle = computed(() =>
    project.value ? subtitleCueAt(project.value, displayTime.value) : null,
  )
  const annotations = computed(() =>
    (project.value?.annotations ?? []).filter(
      (a) => displayTime.value >= a.start && displayTime.value < a.end,
    ),
  )
  const zoomStyle = computed(() => {
    const zoom = annotations.value.find((a) => a.kind === 'zoom')
    if (!zoom) return {}
    const v = zoomViewport(zoom)
    return {
      transformOrigin: 'top left',
      transform: `scale(${1 / v.size}) translate(-${v.x * 100}%, -${v.y * 100}%)`,
    }
  })
  const motions = computed(() => {
    const time = displayTime.value
    return workspace.motionScenes.value.flatMap((scene) => {
      const frame = motionFrameAt(scene, time)
      const work = workspace.visibleMotionWork.value
      const validatedFrame =
        !playback.loopRange &&
        workspace.state.motionFollow &&
        work?.scene?.id === scene.id &&
        work.frame !== undefined
          ? (motionFrameAt(scene, work.frame / MOTION_FPS) ?? undefined)
          : undefined
      return frame === null ? [] : [{ scene, frame, validatedFrame }]
    })
  })
  const caption = computed(() => {
    if (motions.value.some(({ scene }) => scene.hideProjectCaptions))
      return null
    const cue = activeSubtitle.value
    if (!cue) return null
    const style = resolveCaptionStyle(project.value?.captionStyle, cue.style)
    const box = captionLayout(cue.text, style, canvasSize.value)
    const timeInCue = displayTime.value - cue.start
    const word = cue.highlight?.words.find(
      (part) => part.start <= timeInCue && timeInCue < part.end,
    )
    const cqw = (pixels: number) =>
      `${(100 * pixels) / canvasSize.value.width}cqw`
    return {
      text: box.lines.join('\n'),
      words: word
        ? captionLineRuns(cue.text, box.lines, word).flatMap((line, index) =>
            index ? [{ text: '\n', highlighted: false }, ...line] : line,
          )
        : null,
      wordColor: cue.highlight?.color,
      style: {
        color: style.color,
        fontFamily: `"${style.fontFamily}", sans-serif`,
        fontWeight: style.bold ? 700 : 400,
        textAlign: style.align,
        justifyContent: {
          left: 'flex-start',
          center: 'center',
          right: 'flex-end',
        }[style.align],
        fontSize: cqw(style.fontSize),
        top: style.position === 'top' ? cqw(box.safeY) : 'auto',
        bottom: style.position === 'bottom' ? cqw(box.safeY) : 'auto',
        WebkitTextStroke: `${cqw(style.outlineWidth)} ${style.outlineColor}`,
      },
      box:
        style.backgroundOpacity > 0
          ? {
              minWidth: cqw(box.width),
              paddingBlock: cqw(box.paddingY),
              paddingInline: cqw(box.paddingX),
              boxSizing: 'border-box' as const,
              backgroundColor: `color-mix(in srgb, ${style.backgroundColor} ${style.backgroundOpacity * 100}%, transparent)`,
            }
          : undefined,
    }
  })
  const underPipMotions = computed(() =>
    motions.value.filter(
      ({ scene }) => normalizeMotionMode(scene.mode) === 'stage_pip',
    ),
  )
  const overMotions = computed(() =>
    motions.value.flatMap(
      (
        entry,
      ): Array<
        (typeof motions.value)[number] & { layerFilter: 'all' | 'over-pip' }
      > => {
        const mode = normalizeMotionMode(entry.scene.mode)
        if (mode !== 'stage_pip') return [{ ...entry, layerFilter: 'all' }]
        if (entry.scene.objects.some((object) => object.layer === 'foreground'))
          return [{ ...entry, layerFilter: 'over-pip' }]
        return []
      },
    ),
  )
  // Match the export’s half-open interval, including intentional single-frame gaps.
  const activeStageBackdrop = computed<string | null>(() => {
    const stageEntry = overMotions.value.find(
      ({ scene }) => normalizeMotionMode(scene.mode) === 'stage',
    )
    if (stageEntry) {
      const s = stageEntry.scene
      return (
        s.background ??
        s.designBrief?.palette?.[0] ??
        project.value?.canvas.background ??
        'rgb(var(--media-overlay-bg))'
      )
    }
    return null
  })
  const activePip = computed(() => {
    const top = underPipMotions.value.at(-1)
    if (!top) return null
    return resolveMotionPipFrame(top.scene, top.frame, canvasSize.value)
  })
  const cameras = computed(() => project.value?.cameraClips ?? [])
  const cameraSeconds = computed(() => cameraTime(displayTime.value))
  const activeCamera = (clipId?: string) => {
    const time = cameraSeconds.value
    return cameras.value.find(
      (c) =>
        (clipId
          ? c.target.kind === 'clip' && c.target.clipId === clipId
          : c.target.kind === 'main') &&
        time >= c.start &&
        time < c.end,
    )
  }
  const cameraStateAt = (clipId?: string) => {
    const clip = activeCamera(clipId)
    return clip ? evaluateCameraClip(clip, cameraSeconds.value) : null
  }
  const presenterFrame = computed(() => {
    const entry = underPipMotions.value.at(-1)
    if (!entry) return null
    const scene = entry.scene
    if (
      !cameras.value.some(
        (c) =>
          c.start < (scene.startFrame + scene.durationFrames) / MOTION_FPS &&
          c.end > scene.startFrame / MOTION_FPS &&
          (c.target.kind !== 'presenter' || c.target.sceneId === scene.id),
      )
    )
      return null
    const canvas = canvasSize.value
    const picture = slots.value
      .filter(
        (l) => l.active && l.track.kind === 'video' && l.asset.kind !== 'audio',
      )
      .sort((a, b) => b.track.index - a.track.index)[0]
    const box = picture
      ? fittedPictureRect(
          canvas,
          picture.asset,
          project.value!.canvas.fit,
          picture.clip.transform,
        )
      : { x: 0, y: 0, ...canvas }
    return presenterCameraFrame(
      scene,
      cameras.value,
      displayTime.value,
      canvas,
      box,
    )
  })
  const viewSize = computed(() =>
    fittedBox.value.width > 0 ? fittedBox.value : canvasSize.value,
  )
  function sourcePlaneStyle(crop: {
    x: number
    y: number
    width: number
    height: number
  }) {
    const { width, height } = canvasSize.value
    return {
      inset: 'auto',
      overflow: 'hidden',
      left: `${(-100 * crop.x) / crop.width}%`,
      top: `${(-100 * crop.y) / crop.height}%`,
      width: `${(100 * width) / crop.width}%`,
      height: `${(100 * height) / crop.height}%`,
    }
  }
  const pictureSpaceStyle = computed(() => {
    const frame = presenterFrame.value
    return frame
      ? {
          ...sourcePlaneStyle(frame.crop),
          background: project.value?.canvas.background,
        }
      : undefined
  })
  const cameraPictureSize = computed(() => {
    const frame = presenterFrame.value
    const { width, height } = viewSize.value
    return frame
      ? {
          width: (width * frame.rect.width) / frame.crop.width,
          height: (height * frame.rect.height) / frame.crop.height,
        }
      : { width, height }
  })
  // The fitted picture can have a non-square CSS pixel scale when source and viewport
  // dimensions round. Conjugate the design-space homography by that display scale.
  function displayedCameraStyle(
    state: CameraState | null,
    design: { width: number; height: number },
    view: { width: number; height: number },
  ) {
    if (!state || !view.width || !view.height) return undefined
    const sx = view.width / design.width,
      sy = view.height / design.height
    const m = cameraMatrix3d(state, design.width, design.height)
    m[1]! *= sy / sx
    m[4]! *= sx / sy
    m[3]! /= sx
    m[7]! /= sy
    m[12]! *= sx
    m[13]! *= sy
    return {
      overflow: 'hidden',
      transformOrigin: '0 0',
      transform: `matrix3d(${m.join(',')})`,
    }
  }
  const mainCameraStyle = computed(() => {
    const main = displayedCameraStyle(
      cameraStateAt(),
      canvasSize.value,
      cameraPictureSize.value,
    )
    const legacy = presenterFrame.value && zoomStyle.value.transform
    if (!legacy) return main
    return {
      ...main,
      transformOrigin: '0 0',
      transform: [legacy, main?.transform].filter(Boolean).join(' '),
    }
  })
  function layerCamera(layer: PreviewLayerEntry) {
    const camera = activeCamera(layer.clip.id)
    if (!camera) return undefined
    const canvas = canvasSize.value,
      view = cameraPictureSize.value
    if (!camera.from.window && !camera.to.window) {
      return {
        transform: displayedCameraStyle(
          evaluateCameraClip(camera, cameraSeconds.value),
          canvas,
          view,
        ),
      }
    }
    const picture = fittedPictureRect(
      canvas,
      layer.asset,
      project.value!.canvas.fit,
      layer.clip.transform,
    )
    const { rect, state, crop } = clipWindowFrame(
      camera,
      cameraSeconds.value,
      canvas,
      picture,
    )
    const width = rect.width / canvas.width,
      height = rect.height / canvas.height
    return {
      window: {
        inset: 'auto',
        overflow: 'hidden',
        left: `${(100 * rect.x) / canvas.width}%`,
        top: `${(100 * rect.y) / canvas.height}%`,
        width: `${width * 100}%`,
        height: `${height * 100}%`,
      },
      transform: displayedCameraStyle(state, rect, {
        width: width * view.width,
        height: height * view.height,
      }),
      source: sourcePlaneStyle(crop),
    }
  }
  function cameraBlur(layer: PreviewLayerEntry) {
    if (
      !cameras.value.length ||
      canvasSize.value.backdrop !== 'blur' ||
      project.value?.canvas.fit === 'cover'
    )
      return
    const camera = activeCamera(layer.clip.id)
    if (camera?.from.window || camera?.to.window) return
    const { width, height } = layer.asset
    if (
      !width ||
      !height ||
      Math.abs(
        width / height - canvasSize.value.width / canvasSize.value.height,
      ) <= 0.05
    )
      return
    return {
      ...cameraPictureSize.value,
      sigma: (24 * cameraPictureSize.value.width) / canvasSize.value.width,
    }
  }
  const presenterStyle = computed(() => {
    const frame = presenterFrame.value
    if (!frame) return undefined
    return displayedCameraStyle(frame.state, frame.rect, {
      width: (viewSize.value.width * frame.rect.width) / canvasSize.value.width,
      height:
        (viewSize.value.height * frame.rect.height) / canvasSize.value.height,
    })
  })
  const pictureStackStyle = computed(() => {
    const pip = activePip.value
    if (!pip) return zoomStyle.value
    const { width: W, height: H } = canvasSize.value
    const frame = presenterFrame.value
    const r = frame ? { ...pip.rect, ...frame.rect } : pip.rect
    return {
      left: `${(r.x / W) * 100}%`,
      top: `${(r.y / H) * 100}%`,
      width: `${(r.width / W) * 100}%`,
      height: `${(r.height / H) * 100}%`,
      right: 'auto',
      bottom: 'auto',
      opacity: pip.opacity,
      borderRadius: frame
        ? `${(100 * pip.targetRect.radius) / pip.targetRect.width}% / ${(100 * pip.targetRect.radius) / pip.targetRect.height}%`
        : r.isCircle
          ? '999px'
          : `${(r.radius / W) * 100}cqw`,
      overflow: 'hidden',
      outline: pipOutlineCss(r.borderWidth, W, r.borderColor),
      boxShadow: r.shadow ? 'var(--elev-3)' : 'none',
    }
  })
  const pipCrop = computed(() =>
    activePip.value
      ? {
          sourceCrop: activePip.value.sourceCrop,
          focus: activePip.value.focus,
        }
      : null,
  )
  const showBlurBackdrop = computed(
    () =>
      !activePip.value &&
      !cameras.value.length &&
      canvasSize.value.backdrop === 'blur' &&
      project.value?.canvas.fit !== 'cover' &&
      slots.value.some((layer) => layer.active && layer.asset.kind !== 'audio'),
  )
  const highlight = computed(() => {
    const scene = motions.value.find(
      ({ scene }) => scene.id === workspace.state.selectedMotionSceneId,
    )?.scene
    const objectId =
      workspace.state.selectedMotionObjectId ??
      (workspace.state.motionCue?.sceneId === scene?.id
        ? workspace.state.motionCue?.objectId
        : undefined)
    const obj = scene?.objects.find((obj) => obj.id === objectId)
    if (!obj) return null
    const { x, y, width, height } = obj.bounds
    const { width: W, height: H } = canvasSize.value
    return {
      id: obj.id,
      style: {
        left: (x / W) * 100 + '%',
        top: (y / H) * 100 + '%',
        width: (width / W) * 100 + '%',
        height: (height / H) * 100 + '%',
      },
    }
  })

  return {
    upcomingDissolve,
    inDissolve,
    annotations,
    caption,
    underPipMotions,
    overMotions,
    activeStageBackdrop,
    activePip,
    presenterFrame,
    pictureSpaceStyle,
    mainCameraStyle,
    layerCamera,
    cameraBlur,
    presenterStyle,
    pictureStackStyle,
    pipCrop,
    showBlurBackdrop,
    highlight,
    cameraStateAt,
  }
}
