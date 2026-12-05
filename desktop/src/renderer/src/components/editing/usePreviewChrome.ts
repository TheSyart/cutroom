import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'
import { MOTION_FPS, type CanvasAspectRatio } from '@emperor/core/editing'
import type { EditingWorkspace } from './editingStore'
import { formatTimecode } from './editingViewModel'
import { splitTimecodeParts } from './monitorFit'
import { capturePreviewFrame } from './capturePreviewFrame'
import type { PreviewSlots } from './useDualVideoSlots'
import type { PreviewTransport } from './usePreviewTransport'
import type { usePreviewComposition } from './usePreviewComposition'
import {
  captureMonitorFrame,
  getWindowFullscreen,
  onWindowFullscreenChange,
  setWindowFullscreen,
} from '../../api/backend'

export interface PreviewChromeProps {
  compact?: boolean
  loopRange?: { start: number; end: number }
  still?: boolean
  paused?: boolean
}

export interface PreviewChromeOptions {
  canvasSize: ComputedRef<{
    aspectRatio: string
    width: number
    height: number
  }>
  project: ComputedRef<{ name: string } | null | undefined>
  qualityOpen: Ref<boolean>
  measureStage: () => void
}

type PreviewComposition = ReturnType<typeof usePreviewComposition>
/**
 * Transport-facing chrome: scrubber, studio HUD, fullscreen, card playback and
 * frame capture. The dual <video> slots themselves live in useDualVideoSlots and
 * their clock in usePreviewClock.
 */
export function usePreviewChrome(
  workspace: EditingWorkspace,
  playback: PreviewTransport,
  timeline: PreviewSlots,
  composition: PreviewComposition,
  props: PreviewChromeProps,
  options: PreviewChromeOptions,
) {
  const { transport } = playback
  const { total, displayTime, offlinePreviewAsset, hasContent, slots } =
    timeline
  const { cameraStateAt, presenterFrame, cameraBlur } = composition
  const { canvasSize, project, qualityOpen, measureStage } = options

  const progressPct = computed(() => {
    if (total.value <= 0) return 0
    return Math.max(0, Math.min(100, (transport.playhead / total.value) * 100))
  })
  const currentTimeParts = computed(() =>
    splitTimecodeParts(transport.playhead),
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
      scrubberDragging.value ? transport.playhead : hoverTime.value,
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
    resumeAfterScrub = transport.playing
    if (transport.playing) transport.playing = false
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
      if (transport.playhead < total.value - 0.001) transport.playing = true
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
      !transport.playing ||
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
        transport.playing &&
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

  watch(
    () => ratioMenuOpen.value || qualityOpen.value,
    (open) => {
      if (open) {
        clearHudTimer()
        hudHidden.value = false
      } else {
        scheduleHudHide()
      }
    },
  )

  watch(
    () => transport.playing,
    (playing) => {
      if (playing) scheduleHudHide()
      else {
        clearHudTimer()
        hudHidden.value = false
      }
    },
  )
  onMounted(() => {
    unsubscribeFullscreen = onWindowFullscreenChange((nativeFs) => {
      if (!nativeFs && fullscreen.value) {
        enteredNativeFullscreen = false
        setFullscreen(false)
      }
    })
  })
  onBeforeUnmount(() => {
    detachScrubWindowListeners()
    clearHudTimer()
    unsubscribeFullscreen?.()
    unsubscribeFullscreen = undefined
    if (enteredNativeFullscreen) {
      enteredNativeFullscreen = false
      void setWindowFullscreen(false)
    }
  })

  const monitor = ref<HTMLElement | null>(null)
  let cardVisibility: IntersectionObserver | undefined
  let reducedMotion: MediaQueryList | undefined
  const cardVisible = ref(false)
  function updateCardPlayback() {
    const range = props.loopRange
    if (!range) return
    transport.playing =
      cardVisible.value &&
      !props.paused &&
      !props.still &&
      !document.hidden &&
      !reducedMotion?.matches &&
      range.end > range.start + 1 / MOTION_FPS
  }
  watch(() => props.paused, updateCardPlayback)
  watch(
    () => [props.loopRange?.start, props.loopRange?.end, props.still],
    () => {
      if (!props.loopRange) return
      playback.seekPlayhead(props.loopRange.start)
      updateCardPlayback()
    },
  )
  onMounted(() => {
    if (!props.loopRange || !monitor.value) return
    reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    reducedMotion?.addEventListener('change', updateCardPlayback)
    document.addEventListener('visibilitychange', updateCardPlayback)
    if (typeof IntersectionObserver === 'undefined') cardVisible.value = true
    else {
      cardVisibility = new IntersectionObserver(([entry]) => {
        cardVisible.value = Boolean(entry?.isIntersecting)
        updateCardPlayback()
      })
      cardVisibility.observe(monitor.value)
    }
    updateCardPlayback()
  })
  onBeforeUnmount(() => {
    cardVisibility?.disconnect()
    reducedMotion?.removeEventListener('change', updateCardPlayback)
    document.removeEventListener('visibilitychange', updateCardPlayback)
  })

  function captureFrame() {
    if (offlinePreviewAsset.value)
      throw new Error('请先重新链接原片，再截取当前画面。')
    if (!monitor.value || !hasContent.value)
      throw new Error('请先添加可预览的画面。')
    if (
      cameraStateAt() ||
      presenterFrame.value ||
      slots.value.some(
        (l) => l.active && (cameraStateAt(l.clip.id) || cameraBlur(l)),
      )
    ) {
      if (
        monitor.value.querySelector(
          '.media-error, .monitor-dissolve[data-active="true"] .preview-message, [data-preview-active="true"] .layer-status',
        )
      )
        throw new Error('当前帧尚未就绪，请等待播放器显示画面。')
      return captureMonitorFrame(displayTime.value)
    }
    return capturePreviewFrame(monitor.value, transport.playhead)
  }

  return {
    progressPct,
    currentTimeParts,
    totalTimeParts,
    motionMarkers,
    scrubberWrap,
    scrubberDragging,
    hoverPct,
    tipPct,
    tipLabel,
    onScrubberPointerMove,
    onScrubberPointerDown,
    onScrubberEnd,
    ratioMenuOpen,
    ratioAnchor,
    selectAspectRatio,
    fullscreen,
    hudHidden,
    hudHover,
    onHudPointerEnter,
    onHudPointerLeave,
    wakeHud,
    toggleFullscreen,
    exitFullscreen,
    isFullscreen,
    monitor,
    captureFrame,
  }
}
