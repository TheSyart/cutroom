<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Unlink2,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import {
  subtitleCueAt,
  motionFrameAt,
  MOTION_FPS,
  cameraTime,
  clipWindowFrame,
  cameraMatrix3d,
  evaluateCameraClip,
  fittedPictureRect,
  presenterCameraFrame,
  type CameraState,
  zoomViewport,
  captionLayout,
  resolveCaptionStyle,
  resolveCanvasSize,
  resolveMotionPipFrame,
  normalizeMotionMode,
  type CanvasAspectRatio,
} from '@emperor/core/editing'
import type { VideoAsset, VideoClip, VideoTrack } from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import LinkButton from '../ui/LinkButton.vue'
import Popover from '../ui/Popover.vue'
import RangeInput from '../ui/RangeInput.vue'
import { formatTimecode } from './editingViewModel'
import {
  ASPECT_RATIO_OPTIONS,
  aspectRatioOption,
  fitCanvasBox,
  pipOutlineCss,
  splitTimecodeParts,
} from './monitorFit'
import MotionImage from './MotionImage.vue'
import { renderMotionFrame } from './motionFrame'
import { capturePreviewFrame } from './capturePreviewFrame'
import PreviewLayer from './PreviewLayer.vue'
import SourceMonitor from './SourceMonitor.vue'
import { useMasterPreviewAudio } from './useMasterPreviewAudio'
import { useEditingWorkspace } from './editingStore'
import {
  captureMonitorFrame,
  getWindowFullscreen,
  onWindowFullscreenChange,
  setWindowFullscreen,
} from '../../api/backend'

const props = defineProps<{
  compact?: boolean
}>()
const emit = defineEmits<{
  'open-cinema': []
}>()

const workspace = useEditingWorkspace()
const failure = ref('')
let motionFailed = false
const project = workspace.displayProject
const sourceAsset = computed(
  () => workspace.previewSourceAsset?.value ?? null,
)
const offlineSourceIds = computed(() => {
  const missing = new Set(workspace.displayMissingAssetIds.value)
  return new Set(
    project.value?.assets
      .filter(
        (asset) =>
          asset.kind === 'video' && asset.linkedSource && missing.has(asset.id),
      )
      .map((asset) => asset.id),
  )
})
const masterTarget = computed(() => {
  const current = project.value
  const sessionId = workspace.state.sessionId
  const draft = workspace.state.view === 'draft' ? workspace.state.draft : null
  if (
    !current?.masterLoudness ||
    !sessionId ||
    (workspace.state.view === 'draft' && !draft) ||
    current.clips.some((clip) => offlineSourceIds.value.has(clip.assetId))
  )
    return null
  return {
    sessionId,
    revision: current.revision,
    ...(draft ? { runId: draft.runId, generation: draft.generation } : {}),
  }
})
const monitorMuted = ref(false)
const masterAudio = useMasterPreviewAudio(masterTarget, workspace.state, monitorMuted)
const masterElement = masterAudio.audio
const previewQuality = computed(() => workspace.previewQuality?.value ?? 'auto')
const qualityOptions = [
  { value: 'auto', label: '自动' },
  { value: 540, label: '流畅 540p' },
  { value: 720, label: '标准 720p' },
  { value: 1080, label: '高清 1080p' },
] as const
const qualityAnchor = ref<HTMLElement | null>(null)
const qualityOpen = ref(false)
function selectPreviewQuality(mode: typeof qualityOptions[number]['value']): void {
  qualityOpen.value = false
  void Promise.resolve(workspace.setPreviewQuality(mode)).catch(() => undefined)
}

const layout = workspace.layout
const total = computed(() => layout.value.totalDuration)
const assetsById = computed(
  () => new Map(project.value?.assets.map((asset) => [asset.id, asset])),
)
type Layer = {
  key: string
  slot: string
  clip: VideoClip
  start: number
  end: number
  asset: VideoAsset
  track: VideoTrack
}
const tracks = computed(() =>
  layout.value.tracks.map(({ track, clips }) => {
    const layers: Layer[] = []
    let index = -1
    for (const entry of clips) {
      const clip = project.value?.clips[entry.index]
      const asset = clip && assetsById.value.get(clip.assetId)
      if (!clip || !asset) continue
      const previous = layers.at(-1)
      const continuous =
        previous &&
        previous.asset.id === asset.id &&
        previous.clip.speed === clip.speed &&
        Math.abs(previous.end - entry.start) < 0.00001 &&
        Math.abs(previous.clip.sourceOut - clip.sourceIn) < 0.00001
      const key = continuous
        ? previous.key
        : JSON.stringify([
            track.id,
            clip.id,
            entry.start,
            asset.path,
            clip.sourceIn,
            clip.speed,
          ])
      if (!continuous) index++
      const slot = JSON.stringify([track.id, index % 2])
      layers.push({ ...entry, key, slot, clip, asset, track })
    }
    return layers
  }),
)
function selectLayers(time: number) {
  return tracks.value.map((layers) => {
    let lo = 0
    let hi = layers.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (layers[mid]!.start <= time + 1e-7) lo = mid + 1
      else hi = mid
    }
    const candidate = layers[lo - 1]
    const active =
      candidate && time < candidate.end - 1e-7 ? candidate : undefined
    return { active, upcoming: layers[lo], layers, index: lo }
  })
}
// At the exclusive end, display the final output frame across every layer.
// A source clip may end between that frame's timestamp and the project end.
const displayTime = computed(() => {
  if (workspace.state.playhead < total.value) return workspace.state.playhead
  const lastFrame = Math.max(0, Math.ceil(total.value * MOTION_FPS - 1e-8) - 1)
  return lastFrame / MOTION_FPS
})
const selections = computed(() => selectLayers(displayTime.value))
// Keep a deterministic DOM slot order per track so Vue never moves <video>
// nodes via insertBefore() across cuts or odd/even seeks (which auto-pauses
// HTMLMediaElement in Chromium). Visual stacking uses zIndex + opacity.
const slots = computed(() =>
  selections.value
    .flatMap(({ active, layers, index }) => {
      let upcoming = index
      while (active && layers[upcoming]?.key === active.key) upcoming++
      const next = layers[upcoming]
      return [
        ...(active ? [{ ...active, active: true }] : []),
        ...(next ? [{ ...next, active: false }] : []),
      ]
    })
    .sort(
      (a, b) => a.track.index - b.track.index || a.slot.localeCompare(b.slot),
    ),
)
const playableSlots = computed(() =>
  slots.value.filter((layer) => !offlineSourceIds.value.has(layer.asset.id)),
)
const offlinePreviewAsset = computed(() => {
  if (sourceAsset.value)
    return offlineSourceIds.value.has(sourceAsset.value.id)
      ? sourceAsset.value
      : null
  return (
    slots.value.findLast(
      (layer) =>
        layer.active &&
        layer.track.kind === 'video' &&
        offlineSourceIds.value.has(layer.asset.id),
    )?.asset ?? null
  )
})
watch(offlinePreviewAsset, (asset, previous) => {
  if (!asset && previous) failure.value = ''
})
const readySlots = new Map<string, string>()
const slotErrors = new Map<string, { key: string; message: string }>()
const checkedLinks = new Set<string>()
watch(() => workspace.state.sessionId, () => checkedLinks.clear())
type Player = Pick<
  InstanceType<typeof PreviewLayer>,
  | 'clockTime'
  | 'applyDrift'
  | 'warmStandby'
  | 'alignForCut'
  | 'ensurePlaying'
  | 'realign'
>
const players = new Map<string, Player>()
function setPlayer(key: string, player: unknown) {
  if (player) players.set(key, player as Player)
  else {
    players.delete(key)
    readySlots.delete(key)
    slotErrors.delete(key)
  }
}
function slotReady(layer: Layer, ready: boolean, active: boolean) {
  if (ready) {
    readySlots.set(layer.slot, layer.key)
    slotErrors.delete(layer.slot)
    checkedLinks.delete(layer.asset.id)
    if (
      active &&
      !motionFailed &&
      selections.value.every(({ active }) => !active || !errorFor(active))
    )
      failure.value = ''
    if (
      workspace.state.playing &&
      heldBoundary === null &&
      !firstUnready(selections.value)
    ) {
      buffering.value = false
      void nextTick(() => {
        if (!workspace.state.playing || buffering.value) return
        for (const { active: current } of selections.value)
          if (current) players.get(current.slot)?.ensurePlaying()
      })
    }
  } else readySlots.delete(layer.slot)
}
function slotError(layer: Layer, error: string, active: boolean) {
  slotErrors.set(layer.slot, { key: layer.key, message: error })
  if (!active) return
  onLayerError(error)
  if (!layer.asset.linkedSource || checkedLinks.has(layer.asset.id)) return
  checkedLinks.add(layer.asset.id)
  void workspace
    .refreshFromDisk(workspace.state.sessionId)
    .catch(() => undefined)
}
const activeSubtitle = computed(() =>
  project.value ? subtitleCueAt(project.value, displayTime.value) : null,
)
const annotations = computed(() =>
  (project.value?.annotations ?? []).filter(
    (a) =>
      displayTime.value >= a.start && displayTime.value < a.end,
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
const canvasSize = computed(() => resolveCanvasSize(project.value?.canvas))
const currentRatioOption = computed(() =>
  aspectRatioOption(canvasSize.value.aspectRatio),
)

// Measure `.monitor-stage` via ResizeObserver and apply exact fitted integer
// pixel dimensions to `.monitor-canvas` (avoids CSS cyclic sizing conflicts
// with `container-type: inline-size` + dynamic `aspect-ratio`).
const stageRef = ref<HTMLElement | null>(null)
const stageInner = ref({ width: 0, height: 0 })
let stageObserver: ResizeObserver | null = null

function measureStage(): void {
  const el = stageRef.value
  if (!el) return
  const cs = getComputedStyle(el)
  const padX =
    (Number.parseFloat(cs.paddingLeft) || 0) +
    (Number.parseFloat(cs.paddingRight) || 0)
  const padY =
    (Number.parseFloat(cs.paddingTop) || 0) +
    (Number.parseFloat(cs.paddingBottom) || 0)
  const width = Math.max(0, el.clientWidth - padX)
  const height = Math.max(0, el.clientHeight - padY)
  if (width !== stageInner.value.width || height !== stageInner.value.height)
    stageInner.value = { width, height }
}

onMounted(() => {
  measureStage()
  if (typeof ResizeObserver !== 'undefined' && stageRef.value) {
    stageObserver = new ResizeObserver(measureStage)
    stageObserver.observe(stageRef.value)
  }
})

const fittedBox = computed(() =>
  fitCanvasBox(
    stageInner.value.width,
    stageInner.value.height,
    canvasSize.value.width,
    canvasSize.value.height,
  ),
)

const monitorCanvasStyle = computed(() => {
  const { width, height } = canvasSize.value
  if (fittedBox.value.width > 0 && fittedBox.value.height > 0) {
    return {
      background: project.value?.canvas.background,
      width: `${fittedBox.value.width}px`,
      height: `${fittedBox.value.height}px`,
    }
  }
  return {
    background: project.value?.canvas.background,
    aspectRatio: `${width} / ${height}`,
    width: `min(100cqw, calc(100cqh * ${width} / ${height}))`,
  }
})

const motions = computed(() => {
  const time = displayTime.value
  return workspace.motionScenes.value.flatMap((scene) => {
    const frame = motionFrameAt(scene, time)
    const work = workspace.visibleMotionWork.value
    const validatedFrame =
      workspace.state.motionFollow &&
      work?.scene?.id === scene.id &&
      work.frame !== undefined
        ? (motionFrameAt(scene, work.frame / MOTION_FPS) ?? undefined)
        : undefined
    return frame === null ? [] : [{ scene, frame, validatedFrame }]
  })
})
const caption = computed(() => {
  if (motions.value.some(({ scene }) => scene.hideProjectCaptions)) return null
  const cue = activeSubtitle.value
  if (!cue) return null
  const style = resolveCaptionStyle(project.value?.captionStyle, cue.style)
  const box = captionLayout(cue.text, style, canvasSize.value)
  const cqw = (pixels: number) =>
    `${(100 * pixels) / canvasSize.value.width}cqw`
  return {
    text: box.lines.join('\n'),
    style: {
      color: style.color,
      fontFamily: `"${style.fontFamily}", sans-serif`,
      fontWeight: style.bold ? 700 : 400,
      textAlign: style.align,
      justifyContent: { left: 'flex-start', center: 'center', right: 'flex-end' }[style.align],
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
function sourcePlaneStyle(crop: { x:number; y:number; width:number; height:number }) {
  const { width, height } = canvasSize.value
  return { inset: 'auto', overflow: 'hidden',
    left: `${-100*crop.x/crop.width}%`, top: `${-100*crop.y/crop.height}%`,
    width: `${100*width/crop.width}%`, height: `${100*height/crop.height}%` }
}
const pictureSpaceStyle = computed(() => {
  const frame = presenterFrame.value
  return frame ? { ...sourcePlaneStyle(frame.crop), background: project.value?.canvas.background } : undefined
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
function layerCamera(layer: Layer) {
  const camera = activeCamera(layer.clip.id)
  if (!camera) return undefined
  const canvas = canvasSize.value, view = cameraPictureSize.value
  if (!camera.from.window && !camera.to.window) {
    return { transform: displayedCameraStyle(evaluateCameraClip(camera, cameraSeconds.value), canvas, view) }
  }
  const picture = fittedPictureRect(canvas, layer.asset, project.value!.canvas.fit, layer.clip.transform)
  const {rect, state, crop} = clipWindowFrame(camera, cameraSeconds.value, canvas, picture)
  const width = rect.width/canvas.width, height = rect.height/canvas.height
  return {
    window: { inset:'auto', overflow:'hidden', left:`${100*rect.x/canvas.width}%`,
      top:`${100*rect.y/canvas.height}%`, width:`${width*100}%`, height:`${height*100}%` },
    transform: displayedCameraStyle(state, rect, {width:width*view.width,height:height*view.height}),
    source: sourcePlaneStyle(crop),
  }
}
function cameraBlur(layer: Layer) {
  if (!cameras.value.length || canvasSize.value.backdrop !== 'blur' || project.value?.canvas.fit === 'cover') return
  const camera = activeCamera(layer.clip.id)
  if (camera?.from.window || camera?.to.window) return
  const { width, height } = layer.asset
  if (!width || !height || Math.abs(width / height - canvasSize.value.width / canvasSize.value.height) <= 0.05) return
  return { ...cameraPictureSize.value, sigma: 24 * cameraPictureSize.value.width / canvasSize.value.width }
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
const hasContent = computed(() =>
  Boolean(
    project.value?.clips.length ||
    project.value?.subtitles.length ||
    workspace.motionScenes.value.length,
  ),
)

// Precision scrubber & studio timecode derived state
const progressPct = computed(() => {
  if (total.value <= 0) return 0
  return Math.max(
    0,
    Math.min(100, (workspace.state.playhead / total.value) * 100),
  )
})
const currentTimeParts = computed(() =>
  splitTimecodeParts(workspace.state.playhead),
)
const totalTimeParts = computed(() => splitTimecodeParts(total.value))
const motionMarkers = computed(() => {
  const duration = total.value
  if (duration <= 0) return []
  return workspace.motionScenes.value
    .map((scene) => {
      const startSec = scene.startFrame / MOTION_FPS
      const lenSec = scene.durationFrames / MOTION_FPS
      const left = Math.max(0, Math.min(100, (startSec / duration) * 100))
      const width = Math.max(
        0.6,
        Math.min(100 - left, (lenSec / duration) * 100),
      )
      return {
        id: scene.id,
        left: `${left.toFixed(2)}%`,
        width: `${width.toFixed(2)}%`,
      }
    })
    .filter((m) => Number.parseFloat(m.width) > 0)
})

const scrubberWrap = ref<HTMLElement | null>(null)
const scrubberDragging = ref(false)
const hoverPct = ref(0)
const hoverTime = ref(0)
let resumeAfterScrub = false

const tipPct = computed(() => {
  const pct = scrubberDragging.value ? progressPct.value : hoverPct.value
  return Math.max(5, Math.min(95, pct))
})
const tipLabel = computed(() =>
  formatTimecode(
    scrubberDragging.value ? workspace.state.playhead : hoverTime.value,
  ),
)

function detachScrubWindowListeners(): void {
  if (typeof window === 'undefined') return
  window.removeEventListener('pointerup', onScrubberEnd)
  window.removeEventListener('pointercancel', onScrubberEnd)
}

function onScrubberPointerMove(event: PointerEvent): void {
  const el = scrubberWrap.value
  if (!el || total.value <= 0) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0) return
  const frac = Math.max(
    0,
    Math.min(1, (event.clientX - rect.left) / rect.width),
  )
  hoverPct.value = frac * 100
  hoverTime.value = frac * total.value
}

function onScrubberPointerDown(): void {
  workspace.takeMotionControl()
  scrubberDragging.value = true
  clearHudTimer()
  hudHidden.value = false
  resumeAfterScrub = workspace.state.playing
  if (workspace.state.playing) workspace.state.playing = false
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerup', onScrubberEnd, { once: true })
    window.addEventListener('pointercancel', onScrubberEnd, { once: true })
  }
}

function onScrubberEnd(): void {
  detachScrubWindowListeners()
  if (!scrubberDragging.value && !resumeAfterScrub) return
  scrubberDragging.value = false
  if (resumeAfterScrub) {
    resumeAfterScrub = false
    if (workspace.state.playhead < total.value - 0.001)
      workspace.state.playing = true
  }
  scheduleHudHide()
}

// Aspect ratio popover
const ratioMenuOpen = ref(false)
const ratioAnchor = ref<HTMLElement | null>(null)

function selectAspectRatio(next: CanvasAspectRatio): void {
  ratioMenuOpen.value = false
  if (!project.value || workspace.readOnly.value) return
  if (canvasSize.value.aspectRatio === next) return
  void workspace
    .mutate({ type: 'updateCanvas', aspectRatio: next })
    .catch(() => undefined)
}

// Cinema fullscreen theater mode + native macOS fullscreen synchronization
const fullscreen = ref(false)
// Keep width stable across play/pause transitions so toggling Play inside a
// motion scene never busts PaintSurface.sceneKey and forces a cold reload.
const previewHeight = computed(() => {
  if (previewQuality.value !== 'auto') return previewQuality.value
  const width = fittedBox.value.width * (window.devicePixelRatio || 1)
  return width >= 1600 ? 1080 : width >= 1050 ? 720 : 540
})
const motionPreviewWidth = computed(() => {
  const visibleWidth = fittedBox.value.width * (window.devicePixelRatio || 1)
  const canvas = canvasSize.value
  const tierWidth = previewHeight.value * (canvas.width / canvas.height)
  return Math.max(
    128,
    Math.min(1920, tierWidth, Math.ceil((visibleWidth || 640) / 64) * 64),
  )
})
const cacheScope = computed(() =>
  JSON.stringify([
    project.value?.projectId,
    project.value?.revision,
    workspace.state.view,
    project.value?.assets,
  ]),
)
const hudHidden = ref(false)
const hudHover = ref(false)
let hudTimer: ReturnType<typeof setTimeout> | null = null
let enteredNativeFullscreen = false
let unsubscribeFullscreen: (() => void) | undefined

function clearHudTimer(): void {
  if (hudTimer !== null) {
    clearTimeout(hudTimer)
    hudTimer = null
  }
}

function scheduleHudHide(): void {
  clearHudTimer()
  if (
    !fullscreen.value ||
    !workspace.state.playing ||
    hudHover.value ||
    ratioMenuOpen.value ||
    qualityOpen.value ||
    scrubberDragging.value
  ) {
    hudHidden.value = false
    return
  }
  hudTimer = setTimeout(() => {
    hudTimer = null
    if (
      fullscreen.value &&
      workspace.state.playing &&
      !hudHover.value &&
      !ratioMenuOpen.value &&
      !qualityOpen.value &&
      !scrubberDragging.value
    )
      hudHidden.value = true
  }, 2500)
}

function wakeHud(): void {
  if (!fullscreen.value) return
  hudHidden.value = false
  scheduleHudHide()
}

function onHudPointerEnter(): void {
  hudHover.value = true
  clearHudTimer()
  hudHidden.value = false
}

function onHudPointerLeave(): void {
  hudHover.value = false
  scheduleHudHide()
}

function setFullscreen(next: boolean): void {
  if (fullscreen.value === next) return
  fullscreen.value = next
  if (next) {
    wakeHud()
    void getWindowFullscreen().then((alreadyNative) => {
      if (!fullscreen.value || alreadyNative) return
      enteredNativeFullscreen = true
      void setWindowFullscreen(true)
    })
  } else {
    clearHudTimer()
    hudHidden.value = false
    if (enteredNativeFullscreen) {
      enteredNativeFullscreen = false
      void setWindowFullscreen(false)
    }
  }
  void nextTick(() => {
    measureStage()
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(measureStage)
  })
}

function toggleFullscreen(): void {
  setFullscreen(!fullscreen.value)
}

function exitFullscreen(): void {
  setFullscreen(false)
}

function isFullscreen(): boolean {
  return fullscreen.value
}

watch(() => ratioMenuOpen.value || qualityOpen.value, (open) => {
  if (open) {
    clearHudTimer()
    hudHidden.value = false
  } else {
    scheduleHudHide()
  }
})

// One background producer walks the current and upcoming project frames in playback order.
// Only its single in-flight bitmap may survive a seek or a project switch.
let warmEpoch = 0,
  warmBusy = false,
  warmCursor = 0,
  warmTimer: ReturnType<typeof setTimeout> | undefined
let preparedCut: number | undefined
const WARM_LOOKAHEAD = 12
const WARM_CUT_LOOKAHEAD = 2 * MOTION_FPS
async function prepareProjectFrame(projectFrame: number, epoch: number) {
  const t = projectFrame / MOTION_FPS
  for (const scene of workspace.motionScenes.value) {
    const frame = motionFrameAt(scene, t)
    if (frame === null) continue
    const layers: Array<'all' | 'under-pip' | 'over-pip'> =
      normalizeMotionMode(scene.mode) === 'stage_pip'
        ? [
            'under-pip',
            ...(scene.objects.some((o) => o.layer === 'foreground')
              ? ['over-pip' as const]
              : []),
          ]
        : ['all']
    for (const layerFilter of layers) {
      if (epoch !== warmEpoch) return
      await renderMotionFrame(scene, frame, motionPreviewWidth.value, {
        canvas: canvasSize.value,
        sessionId: workspace.state.sessionId,
        draft: workspace.state.view === 'draft',
        cacheScope: cacheScope.value,
        layerFilter,
        prefetch: true,
      })
    }
  }
}
function prepareAhead() {
  if (
    warmBusy ||
    warmTimer !== undefined ||
    !workspace.motionScenes.value.length ||
    workspace.visibleMotionWork.value?.scene
  )
    return
  const here = Math.floor(workspace.state.playhead * MOTION_FPS)
  warmCursor = Math.max(here + 1, warmCursor)
  if (
    warmCursor >
    Math.min(here + WARM_LOOKAHEAD, Math.ceil(total.value * MOTION_FPS) - 1)
  )
    return
  warmTimer = setTimeout(async () => {
    warmTimer = undefined
    const epoch = warmEpoch
    warmBusy = true
    try {
      const cut = Math.min(
        ...workspace.motionScenes.value
          .filter((s) => !s.anchor?.status && s.startFrame > here)
          .map((s) => s.startFrame),
      )
      if (cut <= here + WARM_CUT_LOOKAHEAD && cut !== preparedCut) {
        preparedCut = cut
        for (let frame = cut; frame < cut + 3 && epoch === warmEpoch; frame++)
          if (frame >= Math.floor(workspace.state.playhead * MOTION_FPS))
            await prepareProjectFrame(frame, epoch)
      }
      for (let budget = 0; budget < 4 && epoch === warmEpoch; budget++) {
        const at = Math.floor(workspace.state.playhead * MOTION_FPS)
        warmCursor = Math.max(at + 1, warmCursor)
        if (
          warmCursor >
          Math.min(at + WARM_LOOKAHEAD, Math.ceil(total.value * MOTION_FPS) - 1)
        )
          break
        await prepareProjectFrame(warmCursor++, epoch)
      }
    } catch {
      /* Visible requests surface actionable errors and retry independently. */
    } finally {
      warmBusy = false
      if (epoch !== warmEpoch && !unmounted) prepareAhead()
    }
  }, 0)
}
let unmounted = false
watch(
  () => [
    project.value,
    workspace.state.sessionId,
    workspace.state.view,
    workspace.state.seekRevision,
    workspace.visibleMotionWork.value?.seq,
    motionPreviewWidth.value,
  ],
  () => {
    warmEpoch++
    warmCursor = 0
    preparedCut = undefined
    clearTimeout(warmTimer)
    warmTimer = undefined
    prepareAhead()
  },
  { immediate: true },
)
const buffering = ref(false)
const showBuffering = ref(false)
let bufferNotice: ReturnType<typeof setTimeout> | undefined
watch(buffering, (value) => {
  clearTimeout(bufferNotice)
  showBuffering.value = false
  if (value)
    bufferNotice = setTimeout(() => {
      showBuffering.value = buffering.value
    }, 350)
})
const retryRevision = ref(0)
let frameId: number | null = null
let previousFrame: number | null = null
let heldBoundary: number | null = null
let lastRealignAt = 0
let lastRealignTarget = ''

function onVisibilityChange(): void {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible')
    previousFrame = null
}

function cancelFrame(): void {
  if (frameId !== null) cancelAnimationFrame(frameId)
  frameId = null
  previousFrame = null
}
function startFrame(): void {
  cancelFrame()
  heldBoundary = null
  lastRealignAt = 0
  lastRealignTarget = ''
  buffering.value = false
  prepareAhead()
  frameId = requestAnimationFrame(onFrame)
}

function firstUnready(
  layers: ReturnType<typeof selectLayers>,
): Layer | undefined {
  return layers
    .map(({ active }) => active)
    .find((layer) => layer && readySlots.get(layer.slot) !== layer.key)
}
function errorFor(layer: Layer): string | undefined {
  if (offlineSourceIds.value.has(layer.asset.id))
    return `原片离线 · ${layer.asset.displayName}`
  const error = slotErrors.get(layer.slot)
  return error?.key === layer.key ? error.message : undefined
}

const MAX_FRAME_ELAPSED_SEC = 0.1

function onFrame(now: number): void {
  frameId = null
  if (!workspace.state.playing) return
  const elapsed =
    previousFrame === null
      ? 0
      : Math.min(
          MAX_FRAME_ELAPSED_SEC,
          Math.max(0, (now - previousFrame) / 1000),
        )
  previousFrame = now
  masterAudio.sync()
  const calibratedClock = masterAudio.clockTime()
  if (calibratedClock !== null) heldBoundary = null
  if (heldBoundary !== null) {
    const incoming = selectLayers(heldBoundary)
    const missing = firstUnready(incoming)
    if (missing) {
      const error = errorFor(missing)
      if (error) {
        if (offlineSourceIds.value.has(missing.asset.id))
          workspace.reportPlayhead(heldBoundary)
        onLayerError(error)
        return
      }
      frameId = requestAnimationFrame(onFrame)
      return
    }
    workspace.reportPlayhead(heldBoundary)
    heldBoundary = null
    buffering.value = false
    previousFrame = null
    void nextTick(() => {
      if (!workspace.state.playing) return
      for (const { active } of selectLayers(workspace.state.playhead))
        if (active) players.get(active.slot)?.ensurePlaying()
    })
    frameId = requestAnimationFrame(onFrame)
    return
  }
  const waiting = firstUnready(selections.value)
  if (waiting && calibratedClock === null) {
    const error = errorFor(waiting)
    if (error) {
      onLayerError(error)
      return
    }
    buffering.value = true
    previousFrame = null
    frameId = requestAnimationFrame(onFrame)
    return
  }
  if (buffering.value) {
    buffering.value = false
    previousFrame = null
    void nextTick(() => {
      if (!workspace.state.playing || buffering.value) return
      for (const { active } of selections.value)
        if (active) players.get(active.slot)?.ensurePlaying()
    })
  }
  const current = workspace.state.playhead
  prepareAhead()
  const moving = selections.value.flatMap(({ active }) =>
    active && active.asset.kind !== 'image' ? [active] : [],
  )
  const master =
    moving.find((layer) => !layer.clip.muted && layer.track.kind === 'audio') ??
    moving.find((layer) => layer.track.index === 0) ??
    moving[0]
  const decodedTime = master
    ? (players.get(master.slot)?.clockTime() ?? null)
    : null
  if (master && decodedTime === null) players.get(master.slot)?.ensurePlaying()
  let candidate: number
  if (calibratedClock !== null) {
    candidate = Math.max(current, calibratedClock)
  } else if (master) {
    const maxJump = Math.max(0.4, elapsed * 4)
    const realignTarget = `${master.slot}:${master.key}`
    const sinceRealign =
      lastRealignTarget === realignTarget ? now - lastRealignAt : Infinity
    if (decodedTime !== null && decodedTime - current > maxJump) {
      // Guard against an unaligned/stale <video> element jumping seconds or
      // minutes ahead in a single frame: realign master and hold steady.
      if (sinceRealign > 600) {
        lastRealignAt = now
        lastRealignTarget = realignTarget
        players.get(master.slot)?.realign(current)
      }
      candidate = current
    } else if (decodedTime !== null && current - decodedTime > 0.45) {
      if (sinceRealign > 1200) {
        lastRealignAt = now
        lastRealignTarget = realignTarget
        players.get(master.slot)?.realign(current)
      }
      candidate = current
    } else {
      candidate = Math.max(current, decodedTime ?? current)
    }
  } else {
    candidate = current + elapsed
  }
  const auditionEnd = workspace.state.auditionEnd
  if (auditionEnd !== null && candidate >= auditionEnd) {
    masterAudio.stopAt(auditionEnd)
    workspace.reportPlayhead(auditionEnd)
    workspace.stopAudition()
    return
  }
  for (const { active, upcoming } of selections.value)
    if (
      upcoming &&
      upcoming.key !== active?.key &&
      upcoming.start !== total.value
    )
      players.get(upcoming.slot)?.warmStandby(upcoming.start - candidate)
  const boundary = Math.min(
    total.value,
    ...selections.value.flatMap(({ active, upcoming }) =>
      [active?.end, upcoming?.start].filter(
        (time): time is number => time !== undefined && time > current + 1e-7,
      ),
    ),
  )
  if (candidate >= boundary - 0.0001) {
    if (boundary >= total.value - 0.0001) {
      masterAudio.stopAt(total.value)
      workspace.reportPlayhead(total.value)
      workspace.state.playing = false
      return
    }
    const advancing = calibratedClock === null ? boundary : Math.min(candidate, total.value)
    const incoming = selectLayers(advancing)
    for (const { active } of incoming)
      if (active) players.get(active.slot)?.alignForCut()
    const missing = firstUnready(incoming)
    if (missing && calibratedClock === null) {
      const error = errorFor(missing)
      if (error) {
        if (offlineSourceIds.value.has(missing.asset.id))
          workspace.reportPlayhead(advancing)
        onLayerError(error)
        return
      }
      heldBoundary = boundary
      buffering.value = true
      previousFrame = null
      workspace.reportPlayhead(Math.max(current, boundary - 0.00001))
    } else {
      workspace.reportPlayhead(advancing)
      void nextTick(() => {
        if (!workspace.state.playing) return
        for (const { active } of incoming)
          if (active) players.get(active.slot)?.ensurePlaying()
      })
    }
  } else {
    workspace.reportPlayhead(candidate)
    for (const layer of moving)
      players.get(layer.slot)?.applyDrift(
        calibratedClock === null && layer === master,
        candidate,
        calibratedClock !== null,
      )
  }
  frameId = requestAnimationFrame(onFrame)
}

function togglePlayback(): void {
  if (offlinePreviewAsset.value) return
  if (sourceAsset.value) {
    if (sourceAsset.value.kind !== 'image')
      workspace.state.sourcePlaying = !workspace.state.sourcePlaying
    return
  }
  motionFailed = false
  failure.value = ''
  const playing = workspace.state.playing
  workspace.takeMotionControl()
  if (playing) {
    workspace.state.playing = false
    cancelFrame()
    heldBoundary = null
    buffering.value = false
    return
  }
  if (!hasContent.value) return
  if (workspace.state.playhead >= total.value - 0.001) workspace.setPlayhead(0)
  workspace.state.playing = true
}

function onCanvasClick(event: MouseEvent): void {
  if (!hasContent.value) return
  const target = event.target as HTMLElement | null
  if (target?.closest('.media-error')) return
  togglePlayback()
}

function stepFrame(delta: number): void {
  workspace.state.playing = false
  workspace.setPlayhead(
    (Math.floor(workspace.state.playhead * MOTION_FPS + 1e-8) + delta) /
      MOTION_FPS,
  )
}

function jumpToEnd(): void {
  workspace.state.playing = false
  workspace.setPlayhead(total.value)
}

function seek(event: Event): void {
  workspace.setPlayhead(Number((event.target as HTMLInputElement).value))
}

function onLayerError(message: string): void {
  workspace.state.playing = false
  cancelFrame()
  failure.value = message
  buffering.value = false
  heldBoundary = null
}

function onMotionError(message: string) {
  motionFailed = true
  if (workspace.state.playing) failure.value = message
  else onLayerError(message)
}
function retryPreview(): void {
  motionFailed = false
  failure.value = ''
  slotErrors.clear()
  readySlots.clear()
  retryRevision.value += 1
  workspace.setPlayhead(workspace.state.playhead)
}

watch(
  () => workspace.state.playing,
  (playing) => {
    if (playing) {
      startFrame()
      scheduleHudHide()
    } else {
      cancelFrame()
      heldBoundary = null
      buffering.value = false
      clearHudTimer()
      hudHidden.value = false
    }
  },
)
watch(
  () => workspace.state.seekRevision,
  () => {
    failure.value = ''
    motionFailed = false
    heldBoundary = null
    lastRealignAt = 0
    lastRealignTarget = ''
    buffering.value = false
    for (const layer of slots.value) {
      if (layer.asset.kind !== 'image') readySlots.delete(layer.slot)
    }
    if (workspace.state.playing) startFrame()
  },
)
onMounted(() => {
  if (typeof document !== 'undefined')
    document.addEventListener('visibilitychange', onVisibilityChange)
  unsubscribeFullscreen = onWindowFullscreenChange((nativeFs) => {
    if (!nativeFs && fullscreen.value) {
      enteredNativeFullscreen = false
      setFullscreen(false)
    }
  })
})
onBeforeUnmount(() => {
  unmounted = true
  warmEpoch++
  clearTimeout(warmTimer)
  clearTimeout(bufferNotice)
  stageObserver?.disconnect()
  stageObserver = null
  detachScrubWindowListeners()
  clearHudTimer()
  if (typeof document !== 'undefined')
    document.removeEventListener('visibilitychange', onVisibilityChange)
  unsubscribeFullscreen?.()
  unsubscribeFullscreen = undefined
  if (enteredNativeFullscreen) {
    enteredNativeFullscreen = false
    void setWindowFullscreen(false)
  }
  workspace.state.playing = false
  cancelFrame()
})
const monitor = ref<HTMLElement | null>(null)
function captureFrame() {
  if (offlinePreviewAsset.value)
    throw new Error('请先重新链接原片，再截取当前画面。')
  if (!monitor.value || !hasContent.value)
    throw new Error('请先添加可预览的画面。')
  if (cameraStateAt() || presenterFrame.value || slots.value.some(l => l.active && (cameraStateAt(l.clip.id) || cameraBlur(l)))) {
    if (monitor.value.querySelector('.media-error, [data-preview-active="true"] .layer-status')) throw new Error('当前帧尚未就绪，请等待播放器显示画面。')
    return captureMonitorFrame(displayTime.value)
  }
  return capturePreviewFrame(monitor.value, workspace.state.playhead)
}
defineExpose({
  togglePlayback,
  toggleFullscreen,
  exitFullscreen,
  isFullscreen,
  stepFrame,
  jumpToEnd,
  captureFrame,
})
</script>

<template>
  <section
    class="program-monitor"
    aria-label="节目预览"
    :data-compact="props.compact || undefined"
    :data-fullscreen="fullscreen || undefined"
    :data-hud-hidden="(fullscreen && hudHidden) || undefined"
    @pointermove="wakeHud"
  >
    <audio
      v-if="masterAudio.receipt.value"
      :key="masterAudio.receipt.value.url"
      ref="masterElement"
      data-testid="master-preview-audio"
      :src="masterAudio.receipt.value.url"
      preload="auto"
      muted
      @loadeddata="masterAudio.sync"
      @canplay="masterAudio.sync"
      @seeked="masterAudio.sync"
      @error="masterAudio.onError"
    />
    <header v-if="!props.compact" class="monitor-heading">
      <div class="monitor-heading-left">
        <span
          class="tally-dot"
          :data-live="workspace.state.playing || undefined"
          aria-hidden="true"
        />
        <strong>播放器</strong>
        <span class="heading-sep" aria-hidden="true" />
        <span class="monitor-spec" data-testid="monitor-spec">
          {{ canvasSize.aspectRatio }} · {{ canvasSize.width }} ×
          {{ canvasSize.height }}
        </span>
      </div>
      <div class="monitor-heading-right">
        <template v-if="sourceAsset">
          <span class="monitor-mode" data-source="true"
            >素材预览 · {{ sourceAsset.displayName }}</span
          >
          <Button
            type="button"
            size="sm"
            variant="secondary"
            data-testid="exit-source-preview"
            @click="workspace.closeSourcePreview?.()"
            >返回时间线</Button
          >
        </template>
        <template v-else>
          <LinkButton
            v-if="workspace.activeMotion.value"
            type="button"
            class="follow"
            data-testid="motion-follow"
            :aria-pressed="workspace.state.motionFollow"
            @click="
              workspace.state.motionFollow
                ? workspace.takeMotionControl()
                : workspace.resumeMotionFollow()
            "
          >
            {{ workspace.state.motionFollow ? '正在跟随绘制' : '跟随绘制' }}
          </LinkButton>
          <span
            class="monitor-mode"
            :data-draft="workspace.readOnly.value || undefined"
            >{{ workspace.readOnly.value ? 'Agent 草稿' : '当前工程' }}</span
          >
        </template>
      </div>
    </header>
    <header
      v-if="fullscreen"
      class="fs-top-hud"
      data-testid="preview-fullscreen-hud"
      @pointerenter="onHudPointerEnter"
      @pointerleave="onHudPointerLeave"
    >
      <div class="fs-hud-left">
        <span
          class="tally-dot"
          :data-live="workspace.state.playing || undefined"
          aria-hidden="true"
        />
        <strong class="fs-hud-title">{{ project?.name || '播放器' }}</strong>
        <span class="fs-hud-sep" aria-hidden="true" />
        <span class="fs-hud-spec">
          {{ canvasSize.aspectRatio }} · {{ canvasSize.width }} ×
          {{ canvasSize.height }}
        </span>
        <span class="fs-hud-hint"
          >播放时静止 2.5s 自动隐退 · Space 播停 · F 切换全屏</span
        >
      </div>
      <div class="fs-hud-right">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          class="fs-exit-pill"
          data-testid="preview-fullscreen-exit"
          title="退出全屏 (Esc)"
          @click="exitFullscreen"
        >
          <Minimize2 :size="14" class="fs-exit-icon" />
          <span>退出全屏</span>
          <span class="fs-kbd">Esc</span>
        </Button>
      </div>
    </header>
    <SourceMonitor
      v-if="sourceAsset && !offlinePreviewAsset"
      :asset="sourceAsset"
      :session-id="workspace.state.sessionId"
      :muted="monitorMuted"
      @toggle-mute="monitorMuted = !monitorMuted"
    />
    <div
      v-show="!sourceAsset || offlinePreviewAsset"
      ref="stageRef"
      class="monitor-stage"
    >
      <div
        ref="monitor"
        class="monitor-canvas"
        :data-playable="hasContent || undefined"
        :style="monitorCanvasStyle"
        @click="onCanvasClick"
      >
        <div class="monitor-viewport">
          <div
            v-if="showBlurBackdrop"
            class="backdrop-blur"
            data-testid="canvas-blur-backdrop"
            aria-hidden="true"
          />
          <div
            v-if="underPipMotions.length"
            class="motion-stack motion-under-pip"
            :key="'under-' + workspace.state.view"
          >
            <MotionImage
              v-for="{ scene, frame, validatedFrame } in underPipMotions"
              :key="scene.id"
              data-testid="motion-preview"
              :data-scene-id="scene.id"
              :scene="scene"
              :frame="frame"
              :validated-frame="validatedFrame"
              :width="motionPreviewWidth"
              :cache-scope="cacheScope"
              :draft="workspace.state.view === 'draft'"
              @error="onMotionError"
              :playing="workspace.state.playing"
              :canvas="canvasSize"
              layer-filter="under-pip"
              :session-id="workspace.state.sessionId"
              :seek-revision="workspace.state.seekRevision"
              :seq="
                workspace.visibleMotionWork.value?.scene?.id === scene.id
                  ? workspace.visibleMotionWork.value?.seq
                  : undefined
              "
            />
          </div>
          <div
            class="picture-stack"
            :data-motion-pip="Boolean(activePip) || undefined"
            :style="pictureStackStyle"
          >
            <div class="camera-plane" :style="presenterStyle">
              <div class="camera-plane" :style="pictureSpaceStyle">
                <div class="camera-plane" :style="mainCameraStyle">
                  <PreviewLayer
                    v-for="layer in playableSlots"
                    :key="layer.slot"
                    :ref="(player) => setPlayer(layer.slot, player)"
                    :edit-key="layer.key"
                    :clip="layer.clip"
                    :asset="layer.asset"
                    :session-id="workspace.state.sessionId"
                    :fit="project?.canvas.fit ?? 'contain'"
                    :start="layer.start"
                    :end="layer.end"
                    :playhead="displayTime"
                    :playing="workspace.state.playing && !buffering"
                    :playback-in-progress="workspace.state.playing"
                    :active="layer.active"
                    :audio-only="layer.track.kind === 'audio'"
                    :mute-audio="monitorMuted || masterAudio.active.value"
                    :preview-height="previewHeight"
                    :seek-revision="workspace.state.seekRevision"
                    :retry-revision="retryRevision"
                    :z-index="layer.track.index * 2 + (layer.active ? 2 : 1)"
                    :camera="layerCamera(layer)"
                    :camera-blur="cameraBlur(layer)"
                    :pip-crop="presenterFrame ? null : pipCrop"
                    @ready="slotReady(layer, $event, layer.active)"
                    @error="slotError(layer, $event, layer.active)"
                  />
                </div>
              </div>
            </div>
          </div>
          <div class="motion-stack" :key="workspace.state.view">
            <div
              v-if="activeStageBackdrop"
              class="motion-stage-backdrop"
              data-testid="motion-stage-backdrop"
              :style="{ background: activeStageBackdrop }"
              aria-hidden="true"
            />
            <MotionImage
              v-for="{
                scene,
                frame,
                validatedFrame,
                layerFilter,
              } in overMotions"
              :key="scene.id + '-' + layerFilter"
              data-testid="motion-preview"
              :data-scene-id="scene.id"
              :scene="scene"
              :frame="frame"
              :validated-frame="validatedFrame"
              :work-id="workspace.visibleMotionWork.value?.id"
              :width="motionPreviewWidth"
              :cache-scope="cacheScope"
              :draft="workspace.state.view === 'draft'"
              @error="onMotionError"
              :playing="workspace.state.playing"
              :canvas="canvasSize"
              :layer-filter="layerFilter"
              :session-id="workspace.state.sessionId"
              :seek-revision="workspace.state.seekRevision"
              :seq="
                workspace.visibleMotionWork.value?.scene?.id === scene.id
                  ? workspace.visibleMotionWork.value?.seq
                  : undefined
              "
            />
            <div
              v-if="highlight"
              class="motion-highlight"
              data-testid="motion-highlight"
              :data-object-id="highlight.id"
              :style="highlight.style"
            />
          </div>
          <div
            v-for="a in annotations.filter((a) => a.kind === 'box')"
            :key="a.id"
            class="annotation-box"
            :style="{
              left: a.x * 100 + '%',
              top: a.y * 100 + '%',
              width: a.width * 100 + '%',
              height: a.height * 100 + '%',
              borderColor: a.color,
            }"
          />
          <div
            v-if="caption"
            :style="caption.style"
            class="subtitle-overlay"
            role="status"
          >
            <span :style="caption.box">{{ caption.text }}</span>
          </div>
          <div v-if="!hasContent" class="monitor-empty">
            <Clapperboard :size="20" stroke-width="1.4" />
            <strong>{{
              workspace.readOnly.value
                ? '草稿时间线为空'
                : '从素材开始你的第一剪'
            }}</strong>
            <span v-if="!workspace.readOnly.value"
              >导入视频、音频或图片，再添加到时间线</span
            >
          </div>
          <div
            v-if="!offlinePreviewAsset && (failure || showBuffering)"
            class="media-error"
            :role="failure ? 'alert' : 'status'"
          >
            <span>{{ failure || '正在缓冲预览' }}</span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              class="media-retry"
              @click="retryPreview"
            >
              重试加载
            </Button>
          </div>
          <div
            v-if="offlinePreviewAsset"
            class="offline-media"
            data-testid="preview-offline-original"
          >
            <div class="offline-media-copy" role="status">
              <Unlink2 :size="26" aria-hidden="true" />
              <strong>原片离线</strong>
              <span :title="offlinePreviewAsset.displayName">{{
                offlinePreviewAsset.displayName
              }}</span>
            </div>
            <Button
              v-if="!workspace.readOnly.value"
              type="button"
              size="sm"
              variant="secondary"
              data-testid="preview-relink-original"
              @click.stop="workspace.openOfflineRelink(offlinePreviewAsset.id)"
            >
              重新链接原片
            </Button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="props.compact && !sourceAsset"
      class="compact-overlay-hud"
      data-testid="preview-compact-hud"
    >
      <div class="compact-hud-actions">
        <IconButton
          size="sm"
          :label="workspace.state.playing ? '暂停' : '播放'"
          @click.stop="togglePlayback"
        >
          <Pause v-if="workspace.state.playing" :size="12" />
          <Play v-else :size="12" />
        </IconButton>
        <IconButton
          size="sm"
          :label="monitorMuted ? '取消静音' : '静音'"
          @click.stop="monitorMuted = !monitorMuted"
        >
          <VolumeX v-if="monitorMuted" :size="12" />
          <Volume2 v-else :size="12" />
        </IconButton>
        <IconButton
          size="sm"
          label="放大到影院大屏"
          @click.stop="emit('open-cinema')"
        >
          <Maximize2 :size="12" />
        </IconButton>
      </div>
      <div class="compact-progress-track" aria-hidden="true">
        <div
          class="compact-progress-fill"
          :style="{ width: `${progressPct.toFixed(2)}%` }"
        />
      </div>
    </div>

    <div
      v-show="!sourceAsset && !props.compact"
      class="transport-deck"
      @pointerenter="onHudPointerEnter"
      @pointerleave="onHudPointerLeave"
    >
      <div
        ref="scrubberWrap"
        class="scrubber-wrap"
        :data-dragging="scrubberDragging || undefined"
        :data-disabled="!hasContent || undefined"
        :style="{
          '--progress-pct': `${progressPct.toFixed(3)}%`,
          '--hover-pct': `${hoverPct.toFixed(2)}%`,
          '--tip-pct': `${tipPct.toFixed(2)}%`,
        }"
        @pointermove="onScrubberPointerMove"
      >
        <div v-if="hasContent" class="scrubber-tooltip" aria-hidden="true">
          {{ tipLabel }}
        </div>
        <div class="scrubber-rail" aria-hidden="true">
          <div class="scrubber-hover-fill" />
          <span
            v-for="marker in motionMarkers"
            :key="marker.id"
            class="scrubber-marker"
            :style="{ left: marker.left, width: marker.width }"
          />
          <div class="scrubber-progress" />
        </div>
        <div v-if="hasContent" class="scrubber-thumb" aria-hidden="true" />
        <RangeInput
          tone="editor"
          class="playback-scrubber"
          aria-label="播放位置"
          min="0"
          :max="Math.max(0.01, total)"
          step="0.01"
          :value="workspace.state.playhead"
          :disabled="!hasContent"
          @pointerdown="onScrubberPointerDown"
          @pointerup="onScrubberEnd"
          @pointercancel="onScrubberEnd"
          @change="onScrubberEnd"
          @input="seek"
        />
      </div>

      <div class="transport-row">
        <div class="transport-left">
          <div class="timecode-capsule" aria-label="当前播放时间与总时长">
            <span class="tc-cur">
              <span>{{ currentTimeParts.main }}</span
              ><span class="tc-sub">{{ currentTimeParts.sub }}</span>
            </span>
            <span class="tc-slash" aria-hidden="true">/</span>
            <span class="tc-total">
              <span>{{ totalTimeParts.main }}</span
              ><span class="tc-sub">{{ totalTimeParts.sub }}</span>
            </span>
          </div>
        </div>

        <div class="transport-center" role="group" aria-label="播放控制">
          <IconButton
            class="transport-step"
            label="回到开头"
            shortcut="Home"
            size="sm"
            :disabled="!hasContent"
            @click="workspace.setPlayhead(0)"
          >
            <SkipBack :size="14" />
          </IconButton>
          <IconButton
            class="transport-step"
            label="上一帧"
            shortcut="←"
            size="sm"
            data-testid="motion-step-back"
            :disabled="!hasContent"
            @click="stepFrame(-1)"
          >
            <ChevronLeft :size="16" />
          </IconButton>
          <Button
            type="button"
            class="play-button"
            :data-playing="workspace.state.playing || undefined"
            :aria-label="workspace.state.playing ? '暂停' : '播放'"
            :title="workspace.state.playing ? '暂停 (Space)' : '播放 (Space)'"
            :disabled="!hasContent"
            @click="togglePlayback"
          >
            <Pause
              v-if="workspace.state.playing"
              :size="16"
              fill="currentColor"
            />
            <Play v-else class="play-glyph" :size="16" fill="currentColor" />
          </Button>
          <IconButton
            class="transport-step"
            label="下一帧"
            shortcut="→"
            size="sm"
            data-testid="motion-step-forward"
            :disabled="!hasContent"
            @click="stepFrame(1)"
          >
            <ChevronRight :size="16" />
          </IconButton>
          <IconButton
            class="transport-step"
            label="跳到末尾"
            shortcut="End"
            size="sm"
            :disabled="!hasContent"
            @click="jumpToEnd"
          >
            <SkipForward :size="14" />
          </IconButton>
        </div>

        <div class="transport-right">
          <span ref="qualityAnchor" class="ratio-anchor">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              class="ratio-trigger"
              data-testid="preview-quality"
              aria-label="预览清晰度"
              aria-haspopup="dialog"
              :aria-expanded="qualityOpen"
              @click="qualityOpen = !qualityOpen"
            >
              <span>{{ qualityOptions.find((option) => option.value === previewQuality)?.label }}</span>
              <ChevronDown class="ratio-chevron" :size="12" :data-open="qualityOpen || undefined" />
            </Button>
          </span>
          <Popover
            v-model:open="qualityOpen"
            :anchor="qualityAnchor"
            label="选择预览清晰度"
            :width="172"
            placement="top"
            align="end"
            :padded="false"
          >
            <div class="ratio-menu">
              <span class="ratio-menu-title">预览清晰度</span>
              <Button
                v-for="option in qualityOptions"
                :key="option.value"
                type="button"
                variant="ghost"
                class="ratio-option"
                :data-quality-option="option.value"
                :data-active="previewQuality === option.value || undefined"
                :aria-pressed="previewQuality === option.value"
                @click="selectPreviewQuality(option.value)"
              >
                <span class="ratio-opt-main">{{ option.label }}</span>
                <Check v-if="previewQuality === option.value" class="ratio-opt-check" :size="14" />
              </Button>
            </div>
          </Popover>
          <IconButton
            class="monitor-mute"
            data-testid="preview-monitor-mute"
            :label="monitorMuted ? '开启监听' : '静音监听'"
            :aria-pressed="monitorMuted"
            size="sm"
            @click="monitorMuted = !monitorMuted"
          >
            <VolumeX v-if="monitorMuted" :size="16" />
            <Volume2 v-else :size="16" />
          </IconButton>
          <span ref="ratioAnchor" class="ratio-anchor">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              class="ratio-trigger"
              data-testid="canvas-aspect-ratio"
              :aria-expanded="ratioMenuOpen"
              aria-haspopup="dialog"
              :disabled="!project || workspace.readOnly.value"
              :title="`当前画布比例 ${canvasSize.aspectRatio}（${canvasSize.width}×${canvasSize.height}），点击切换`"
              @click="ratioMenuOpen = !ratioMenuOpen"
            >
              <span class="ratio-glyph-box" aria-hidden="true">
                <span
                  class="ratio-glyph"
                  :style="{
                    width: `${currentRatioOption.glyphWidth}px`,
                    height: `${currentRatioOption.glyphHeight}px`,
                  }"
                />
              </span>
              <span class="ratio-code">{{ canvasSize.aspectRatio }}</span>
              <ChevronDown
                class="ratio-chevron"
                :data-open="ratioMenuOpen || undefined"
                :size="12"
              />
            </Button>
          </span>
          <Popover
            v-model:open="ratioMenuOpen"
            :anchor="ratioAnchor"
            label="画布比例"
            :width="224"
            placement="top"
            align="end"
            :padded="false"
          >
            <div class="ratio-menu">
              <span class="ratio-menu-title">画布比例</span>
              <Button
                v-for="opt in ASPECT_RATIO_OPTIONS"
                :key="opt.value"
                type="button"
                variant="ghost"
                class="ratio-option"
                :data-ratio-option="opt.value"
                :data-active="canvasSize.aspectRatio === opt.value || undefined"
                @click="selectAspectRatio(opt.value)"
              >
                <span class="ratio-glyph-box" aria-hidden="true">
                  <span
                    class="ratio-glyph"
                    :style="{
                      width: `${opt.glyphWidth}px`,
                      height: `${opt.glyphHeight}px`,
                    }"
                  />
                </span>
                <span class="ratio-opt-main">
                  <span class="ratio-opt-label">
                    <span class="ratio-opt-code">{{ opt.value }}</span>
                    <span>{{ opt.label }}</span>
                  </span>
                  <span class="ratio-opt-dim">{{ opt.dimensions }}</span>
                </span>
                <Check
                  v-if="canvasSize.aspectRatio === opt.value"
                  class="ratio-opt-check"
                  :size="14"
                />
              </Button>
            </div>
          </Popover>
          <IconButton
            class="fs-toggle"
            data-testid="preview-fullscreen-toggle"
            :label="fullscreen ? '退出全屏' : '全屏播放'"
            :shortcut="fullscreen ? 'Esc' : 'F'"
            :aria-pressed="fullscreen"
            size="sm"
            @click="toggleFullscreen"
          >
            <Minimize2 v-if="fullscreen" :size="14" />
            <Maximize2 v-else :size="14" />
          </IconButton>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.program-monitor {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  background: rgb(var(--editor-canvas));
}
.monitor-heading {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  height: var(--editor-pane-header-h);
  padding-inline: var(--space-3-5);
  border-bottom: 0.5px solid rgb(var(--editor-line));
  background: rgb(var(--editor-panel-raised));
  color: rgb(var(--editor-text));
  font: var(--font-xxs);
}
.monitor-heading-left,
.monitor-heading-right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.tally-dot {
  flex: none;
  width: var(--dot-sm);
  height: var(--dot-sm);
  border-radius: var(--r-full);
  background: rgb(var(--text-4));
  transition:
    background-color var(--motion-base) var(--ease-standard),
    box-shadow var(--motion-base) var(--ease-standard);
}
.tally-dot[data-live] {
  background: rgb(var(--editor-accent));
  box-shadow: 0 0 0 3px rgb(var(--editor-accent) / 0.22);
}
.monitor-heading strong {
  font-weight: var(--weight-semibold);
}
.heading-sep {
  flex: none;
  width: 1px;
  height: var(--space-3);
  background: var(--stroke-2);
}
.monitor-spec {
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.monitor-mode {
  padding: var(--space-0-5) var(--space-2);
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-full);
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
}
.monitor-mode[data-draft],
.monitor-mode[data-source] {
  border-color: rgb(var(--editor-accent) / 0.35);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}
.monitor-stage {
  display: grid;
  flex: 1;
  container-type: size;
  place-items: center;
  min-height: 0;
  padding: var(--space-3-5) var(--space-4);
  background: radial-gradient(
    ellipse 72% 72% at 50% 48%,
    rgb(var(--monitor-stage-inner)) 0%,
    rgb(var(--monitor-stage-outer)) 100%
  );
  overflow: hidden;
}
.monitor-canvas {
  position: relative;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: var(--r-sm);
  background: rgb(var(--media-overlay-bg));
  box-shadow: var(--monitor-canvas-edge);
}
.monitor-canvas[data-playable] {
  cursor: pointer;
}
.monitor-viewport {
  position: absolute;
  inset: 0;
  container-type: inline-size;
  overflow: hidden;
}
.picture-stack {
  z-index: var(--z-base);
  position: absolute;
  inset: 0;
}
.camera-plane {
  position: absolute;
  inset: 0;
}
.backdrop-blur {
  position: absolute;
  inset: 0;
  z-index: var(--z-base);
  background: radial-gradient(
    circle at 50% 42%,
    rgb(var(--editor-panel-raised) / 0.55),
    rgb(var(--media-overlay-bg)) 78%
  );
  pointer-events: none;
}
.motion-stack {
  position: absolute;
  inset: 0;
  z-index: var(--z-base);
  pointer-events: none;
}
.motion-stage-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.motion-under-pip {
  z-index: var(--z-base);
}
.motion-stack > .motion-image {
  position: absolute;
  inset: 0;
}
.motion-highlight {
  position: absolute;
  box-sizing: border-box;
  border: 1px dashed rgb(var(--editor-accent));
}
.follow {
  border: 0;
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-text));
  font: inherit;
  cursor: pointer;
}
.annotation-box {
  z-index: var(--z-raised);
  position: absolute;
  border: 0.26cqw solid;
  box-sizing: border-box;
}
.subtitle-overlay {
  position: absolute;
  right: 8%;
  bottom: 7%;
  left: 8%;
  z-index: var(--z-overlay);
  display: flex;
  justify-content: center;
  color: rgb(var(--media-overlay-fg));
  font-size: clamp(14px, 2.1vw, 26px);
  font-weight: var(--weight-regular);
  line-height: 1.16;
  paint-order: stroke fill;
  text-align: center;
  white-space: pre;
  pointer-events: none;
}
.subtitle-overlay span {
  display: block;
  max-width: 100%;
}
.monitor-empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2-5);
  background: radial-gradient(
    circle at 50% 40%,
    rgb(var(--editor-panel-raised)),
    rgb(var(--editor-canvas)) 70%
  );
  color: rgb(var(--editor-muted));
}
.monitor-empty strong {
  margin-top: var(--space-1-5);
  color: rgb(var(--editor-text));
  font-size: var(--fs-s);
  font-weight: var(--weight-medium);
}
.monitor-empty span {
  font-size: var(--fs-xxxs);
}
.media-error {
  position: absolute;
  top: var(--space-2-5);
  right: var(--space-3);
  left: var(--space-3);
  z-index: var(--z-overlay);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 0.5px solid rgb(var(--error) / 0.35);
  border-radius: var(--r-sm);
  background: rgb(var(--error-soft) / 0.96);
  color: rgb(var(--error));
  font-size: var(--fs-xxxs);
  cursor: default;
}
.media-retry {
  flex: none;
}
.offline-media {
  position: absolute;
  inset: 0;
  z-index: var(--z-overlay);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  background: rgb(var(--error-soft));
  color: rgb(var(--editor-text));
  box-shadow: inset 0 0 0 1px rgb(var(--error) / 0.3);
  text-align: center;
  cursor: default;
}
.offline-media-copy {
  display: grid;
  justify-items: center;
  gap: var(--space-1);
  max-width: 100%;
  min-width: 0;
}
.offline-media-copy svg {
  color: rgb(var(--error));
}
.offline-media-copy strong {
  font-size: clamp(var(--fs-xs), 4cqw, var(--fs-hero));
}
.offline-media-copy span {
  max-width: 100%;
  overflow: hidden;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ─── Two-Tier Studio Transport Deck ─── */
.transport-deck {
  position: relative;
  z-index: var(--z-raised);
  display: flex;
  flex: none;
  flex-direction: column;
  padding: var(--space-2) var(--space-4) var(--space-2-5);
  border-top: 0.5px solid rgb(var(--editor-line));
  background: rgb(var(--editor-panel));
  user-select: none;
}
.scrubber-wrap {
  position: relative;
  display: flex;
  align-items: center;
  height: var(--control-xs);
  cursor: pointer;
  touch-action: none;
}
.scrubber-wrap[data-disabled] {
  opacity: 0.45;
  cursor: default;
}
.scrubber-rail {
  position: relative;
  width: 100%;
  height: var(--space-1);
  border-radius: var(--r-full);
  background: var(--monitor-scrubber-track);
  transition: transform var(--motion-fast) var(--ease-standard);
}
.scrubber-wrap:not([data-disabled]):hover .scrubber-rail,
.scrubber-wrap[data-dragging] .scrubber-rail {
  transform: scaleY(1.45);
}
.scrubber-hover-fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--hover-pct, 0%);
  border-radius: var(--r-full);
  background: var(--monitor-scrubber-hover);
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--motion-fast) var(--ease-standard);
}
.scrubber-wrap:not([data-disabled]):hover .scrubber-hover-fill {
  opacity: 1;
}
.scrubber-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent) / 0.36);
  pointer-events: none;
}
.scrubber-progress {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--progress-pct, 0%);
  border-radius: var(--r-full);
  background: linear-gradient(
    90deg,
    rgb(var(--editor-accent) / 0.78) 0%,
    rgb(var(--editor-accent)) 100%
  );
  pointer-events: none;
}
.scrubber-thumb {
  position: absolute;
  top: 50%;
  left: var(--progress-pct, 0%);
  width: var(--space-3);
  height: var(--space-3);
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent));
  box-shadow: var(--monitor-thumb-shadow);
  transform: translate(-50%, -50%) scale(0.9);
  pointer-events: none;
  transition:
    transform var(--motion-fast) var(--ease-standard),
    background-color var(--motion-fast) var(--ease-standard),
    box-shadow var(--motion-fast) var(--ease-standard);
}
.scrubber-wrap:not([data-disabled]):hover .scrubber-thumb,
.scrubber-wrap[data-dragging] .scrubber-thumb {
  background: rgb(var(--monitor-accent-hover));
  box-shadow: var(--monitor-thumb-shadow-active);
  transform: translate(-50%, -50%) scale(1.18);
}
.scrubber-tooltip {
  position: absolute;
  bottom: calc(100% + var(--space-1-5));
  left: var(--tip-pct, 0%);
  z-index: var(--z-popover);
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-xs);
  background: rgb(var(--tooltip-bg));
  color: rgb(var(--tooltip-fg));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  box-shadow: var(--elev-1);
  transform: translateX(-50%) translateY(3px);
  transition:
    opacity var(--motion-fast) var(--ease-standard),
    transform var(--motion-fast) var(--ease-standard);
}
.scrubber-wrap:not([data-disabled]):hover .scrubber-tooltip,
.scrubber-wrap[data-dragging] .scrubber-tooltip {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}
.playback-scrubber {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
}

.transport-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-1-5);
  min-height: var(--icon-button-lg);
}
.transport-left {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  min-width: 0;
}
.timecode-capsule {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-1-5);
  padding: var(--space-1) var(--space-2-5);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-sunken));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  line-height: var(--leading-tight);
}
.tc-cur {
  display: inline-flex;
  align-items: baseline;
  color: rgb(var(--editor-text));
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
}
.tc-sub {
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
}
.tc-slash {
  color: rgb(var(--text-4));
  font-size: var(--fs-xxxs);
}
.tc-total {
  display: inline-flex;
  align-items: baseline;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}
.tc-total .tc-sub {
  color: rgb(var(--text-4));
}

.transport-center {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
}
.transport-step {
  color: rgb(var(--editor-muted));
}
.play-button {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--icon-button-lg);
  height: var(--icon-button-lg);
  margin-inline: var(--space-1);
  padding: 0;
  border: 0;
  border-radius: var(--r-full);
  background: linear-gradient(
    180deg,
    rgb(var(--monitor-accent-hover)) 0%,
    rgb(var(--editor-accent)) 100%
  );
  color: rgb(var(--text-on-accent));
  box-shadow: var(--monitor-play-shadow);
  cursor: pointer;
  transition:
    transform var(--motion-fast) var(--ease-standard),
    box-shadow var(--motion-fast) var(--ease-standard),
    filter var(--motion-fast) var(--ease-standard);
}
.play-button:hover:not(:disabled) {
  background: linear-gradient(
    180deg,
    rgb(var(--monitor-accent-hover)) 0%,
    rgb(var(--editor-accent)) 100%
  );
  color: rgb(var(--text-on-accent));
  box-shadow: var(--monitor-play-shadow-hover);
  filter: brightness(1.05);
  transform: scale(1.04);
}
.play-button:active:not(:disabled) {
  transform: scale(0.94);
}
.play-glyph {
  transform: translateX(1px);
}

.transport-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-1-5);
  min-width: 0;
}
.monitor-mute,
.fs-toggle {
  flex: none;
  width: var(--control-sm);
  height: var(--control-sm);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  color: rgb(var(--editor-muted));
}
.fs-toggle:hover:not(:disabled) {
  background: rgb(var(--surface-selected));
  box-shadow: inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.55);
  color: rgb(var(--editor-text));
}

/* ─── Compact In-Node Tree Viewport Mode (Zero-Remount) ─── */
.program-monitor[data-compact] {
  padding: 0;
  gap: 0;
  border-radius: var(--r-md) var(--r-md) 0 0;
  overflow: hidden;
  background: rgb(var(--editor-stage));
}
.program-monitor[data-compact] .monitor-stage {
  padding: 0;
  border-radius: 0;
}
.compact-overlay-hud {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: var(--z-sticky);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-1-5) var(--space-2) 0;
  background: linear-gradient(180deg, transparent, rgb(0 0 0 / 0.72));
}
.compact-hud-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-1);
}
.compact-progress-track {
  width: 100%;
  height: 3px;
  background: rgb(255 255 255 / 0.2);
}
.compact-progress-fill {
  height: 100%;
  background: rgb(var(--editor-accent));
}

/* ─── Cinema Fullscreen Theater Mode (Zero-Remount Fixed Overlay) ─── */
.program-monitor[data-fullscreen] {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  background: radial-gradient(
    ellipse 78% 72% at 50% 48%,
    rgb(var(--monitor-fs-backdrop-inner)) 0%,
    rgb(var(--monitor-fs-backdrop-outer)) 100%
  );
  color: rgb(var(--monitor-fs-text));
}
.program-monitor[data-fullscreen] .monitor-heading {
  display: none;
}
.fs-top-hud {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: var(--z-raised);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5) var(--space-7);
  background: var(--monitor-fs-top-scrim);
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-base) var(--ease-standard),
    transform var(--motion-base) var(--ease-standard);
}
.program-monitor[data-fullscreen][data-hud-hidden] .fs-top-hud {
  opacity: 0;
  transform: translateY(-10px);
  pointer-events: none;
}
.fs-hud-left,
.fs-hud-right {
  display: flex;
  align-items: center;
  gap: var(--space-2-5);
  min-width: 0;
}
.fs-hud-title {
  color: rgb(var(--monitor-fs-text));
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fs-hud-sep {
  flex: none;
  width: 1px;
  height: var(--space-3);
  background: var(--monitor-fs-stroke);
}
.fs-hud-spec {
  color: rgb(var(--monitor-fs-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.fs-hud-hint {
  padding: var(--space-0-5) var(--space-2);
  border: 0.5px solid var(--monitor-fs-stroke);
  border-radius: var(--r-full);
  background: rgb(var(--monitor-fs-panel-raised) / 0.65);
  color: rgb(var(--monitor-fs-muted));
  font-size: var(--fs-xxxs);
  white-space: nowrap;
}
.fs-exit-pill {
  gap: var(--space-1-5);
  height: var(--control-md);
  padding-inline: var(--space-3);
  border-radius: var(--r-full);
  background: var(--monitor-fs-pill-bg);
  box-shadow: var(--monitor-fs-pill-shadow);
  color: rgb(var(--monitor-fs-text));
  backdrop-filter: blur(var(--backdrop-blur));
}
.fs-exit-pill:hover:not(:disabled) {
  background: var(--monitor-fs-pill-hover);
  box-shadow: var(--monitor-fs-pill-shadow-hover);
  color: rgb(var(--monitor-fs-text));
}
.fs-exit-icon {
  color: rgb(var(--monitor-fs-accent));
}
.fs-kbd {
  padding: 0 var(--space-1);
  border-radius: var(--r-xs);
  background: rgb(var(--monitor-fs-selected) / 0.85);
  color: rgb(var(--monitor-fs-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
.program-monitor[data-fullscreen] .monitor-stage {
  padding: var(--space-6) var(--space-8);
  background: transparent;
}
.program-monitor[data-fullscreen][data-hud-hidden] .monitor-stage,
.program-monitor[data-fullscreen][data-hud-hidden] .monitor-canvas {
  cursor: none;
}
.program-monitor[data-fullscreen] .monitor-canvas {
  box-shadow: var(--monitor-fs-canvas-edge);
}
.program-monitor[data-fullscreen] .transport-deck {
  --editor-panel: var(--monitor-fs-panel);
  --editor-panel-raised: var(--monitor-fs-panel-raised);
  --editor-text: var(--monitor-fs-text);
  --editor-muted: var(--monitor-fs-muted);
  --text-3: var(--monitor-fs-text-3);
  --text-4: var(--monitor-fs-text-4);
  --surface-sunken: var(--monitor-fs-sunken);
  --surface-selected: var(--monitor-fs-selected);
  --stroke-2: var(--monitor-fs-stroke);
  --editor-accent: var(--monitor-fs-accent);
  --monitor-accent-hover: var(--monitor-fs-accent-hover);
  --editor-accent-soft: var(--monitor-fs-accent-soft);
  --text-on-accent: var(--monitor-fs-on-accent);
  --monitor-scrubber-track: var(--monitor-fs-scrubber-track);
  --monitor-scrubber-hover: var(--monitor-fs-scrubber-hover);
  --monitor-thumb-shadow: var(--monitor-fs-thumb-shadow);
  --monitor-thumb-shadow-active: var(--monitor-fs-thumb-shadow-active);
  position: absolute;
  bottom: var(--space-5);
  left: 50%;
  z-index: var(--z-raised);
  width: min(820px, calc(100vw - var(--space-8)));
  padding: var(--space-2-5) var(--space-4) var(--space-3);
  border: 0.5px solid var(--monitor-fs-stroke);
  border-radius: var(--r-lg);
  background: var(--monitor-fs-dock-bg);
  box-shadow: var(--monitor-fs-dock-shadow);
  backdrop-filter: blur(var(--backdrop-blur)) saturate(140%);
  opacity: 1;
  transform: translate(-50%, 0);
  transition:
    opacity var(--motion-base) var(--ease-standard),
    transform var(--motion-base) var(--ease-standard);
}
.program-monitor[data-fullscreen][data-hud-hidden] .transport-deck {
  opacity: 0;
  transform: translate(-50%, 14px);
  pointer-events: none;
}
.ratio-anchor {
  display: inline-flex;
}
.ratio-trigger {
  gap: var(--space-1-5);
  height: var(--control-sm);
  padding-inline: var(--space-2-5);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  color: rgb(var(--editor-text));
}
.ratio-trigger:hover:not(:disabled),
.ratio-trigger[aria-expanded='true'] {
  background: rgb(var(--surface-selected));
  box-shadow: inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.55);
}
.ratio-glyph-box {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--icon-md);
  height: var(--icon-md);
}
.ratio-glyph {
  display: block;
  border: 1.5px solid rgb(var(--editor-accent));
  border-radius: 2px;
  background: rgb(var(--editor-accent) / 0.12);
}
.ratio-code {
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
}
.ratio-chevron {
  color: rgb(var(--text-3));
  transition: transform var(--motion-fast) var(--ease-standard);
}
.ratio-chevron[data-open] {
  transform: rotate(180deg);
}

.ratio-menu {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  padding: var(--space-1);
}
.ratio-menu-title {
  padding: var(--space-1) var(--space-2);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}
.ratio-option {
  justify-content: flex-start;
  width: 100%;
  height: auto;
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-sm);
  color: rgb(var(--editor-text));
  text-align: left;
}
.ratio-option[data-active] {
  background: rgb(var(--editor-accent-soft));
}
.ratio-opt-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: var(--leading-tight);
}
.ratio-opt-label {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-1-5);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}
.ratio-opt-code {
  font-family: var(--font-mono);
  font-weight: var(--weight-semibold);
}
.ratio-opt-dim {
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
.ratio-opt-check {
  margin-left: auto;
  color: rgb(var(--editor-accent));
}
</style>
