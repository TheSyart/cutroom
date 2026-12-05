import { computed, onBeforeUnmount, ref, watch, type ComputedRef } from 'vue'
import type { NodeBox } from './types'

interface CanvasOptions {
  target: ComputedRef<string | null>
  activityStarted: () => boolean
  nodeBox: (id: string) => NodeBox | undefined
  scheduleLayout: () => void
  emitActiveSlotRect: () => void
}

export function useFilmTreeCanvas({
  target,
  activityStarted,
  nodeBox,
  scheduleLayout,
  emitActiveSlotRect,
}: CanvasOptions) {
  const viewportRef = ref<HTMLElement | null>(null)
  const stageRef = ref<HTMLElement | null>(null)

  /* ── Mind-Map Infinite Pan & Ctrl/Meta + Wheel Cursor-Centered Zoom ── */
  const MIN_ZOOM = 0.45
  const MAX_ZOOM = 1.85
  const panX = ref(16)
  const panY = ref(12)
  const zoom = ref(1)
  const panning = ref(false)
  let cleanupPan: (() => void) | null = null

  const followAgent = ref(true)
  const followPausedByUser = ref(false)
  function revealElement(element: HTMLElement) {
    const stage = stageRef.value
    if (!stage) return
    const r = element.getBoundingClientRect(),
      base = stage.getBoundingClientRect(),
      z = zoom.value
    const box = {
      x: (r.left - base.left) / z,
      y: (r.top - base.top) / z,
      w: r.width / z,
      h: r.height / z,
    }
    revealBranch(box, box)
  }
  function zoomAroundPoint(
    nextZoom: number,
    clientX: number,
    clientY: number,
  ): void {
    const vp = viewportRef.value
    if (!vp) return
    const rect = vp.getBoundingClientRect()
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom))
    if (Math.abs(clamped - zoom.value) < 0.0005) return
    const px = clientX - rect.left
    const py = clientY - rect.top
    const worldX = (px - panX.value) / zoom.value
    const worldY = (py - panY.value) / zoom.value
    zoom.value = clamped
    panX.value = Math.round(px - worldX * clamped)
    panY.value = Math.round(py - worldY * clamped)
    scheduleLayout()
  }

  function revealBranch(parent: NodeBox, child: NodeBox) {
    const vp = viewportRef.value
    if (!vp) return
    const z = zoom.value,
      pad = 30,
      right = (child.x + child.w) * z,
      left = parent.x * z
    if (right + panX.value > vp.clientWidth - pad || right + panX.value < pad)
      panX.value = Math.round(vp.clientWidth - pad - right)
    if (right - left <= vp.clientWidth - 2 * pad && left + panX.value < pad)
      panX.value = Math.round(pad - left)
    const top = Math.min(parent.y, child.y) * z
    if (
      top + panY.value < pad ||
      (child.y + child.h) * z + panY.value > vp.clientHeight - pad
    )
      panY.value = Math.round(
        pad -
          (Math.max(parent.y, child.y) * z - top > vp.clientHeight - 2 * pad
            ? child.y * z
            : top),
      )
    scheduleLayout()
  }

  function fitCanvasView(): void {
    const vp = viewportRef.value
    const stage = stageRef.value
    if (!vp || !stage) return
    const rect = vp.getBoundingClientRect()
    if (rect.width <= 0) return
    const contentW = Math.max(stage.offsetWidth || 1120, stage.scrollWidth)
    const fit = Math.min(1, Math.max(MIN_ZOOM, (rect.width - 20) / contentW))
    zoom.value = Math.round(fit * 100) / 100
    panX.value = Math.max(
      10,
      Math.round((rect.width - contentW * zoom.value) / 2),
    )
    panY.value = 10
    scheduleLayout()
  }

  function zoomStep(delta: number): void {
    const vp = viewportRef.value
    if (!vp) return
    const r = vp.getBoundingClientRect()
    zoomAroundPoint(
      zoom.value + delta,
      r.left + r.width / 2,
      r.top + r.height / 2,
    )
  }

  function onCanvasPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.button !== 1) return
    const target = event.target as HTMLElement | null
    if (
      event.button === 0 &&
      target?.closest(
        'button, input, textarea, [data-interactive-card], .node-viewport, .canvas-zoom-hud',
      )
    ) {
      return
    }
    pauseFollowOnUserAction()
    event.preventDefault()
    const startX = event.clientX
    const startY = event.clientY
    const originX = panX.value
    const originY = panY.value
    panning.value = true

    const onMove = (ev: PointerEvent) => {
      panX.value = Math.round(originX + (ev.clientX - startX))
      panY.value = Math.round(originY + (ev.clientY - startY))
      emitActiveSlotRect()
    }
    const onUp = () => {
      panning.value = false
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      cleanupPan = null
      scheduleLayout()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    cleanupPan = onUp
  }

  function onCanvasWheel(event: WheelEvent): void {
    pauseFollowOnUserAction()
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * 0.0022)
      zoomAroundPoint(zoom.value * factor, event.clientX, event.clientY)
      return
    }
    event.preventDefault()
    panX.value = Math.round(panX.value - event.deltaX)
    panY.value = Math.round(panY.value - event.deltaY)
    emitActiveSlotRect()
  }

  /* Debounced Off-Screen Agent Follow */
  let followTimer: ReturnType<typeof setTimeout> | null = null
  watch(target, (nodeId) => {
    if (!nodeId || !followAgent.value || followPausedByUser.value) return
    if (!activityStarted()) return
    if (followTimer) clearTimeout(followTimer)
    followTimer = setTimeout(() => {
      followTimer = null
      const vp = viewportRef.value
      const box = nodeBox(nodeId)
      if (!vp || !box) return
      const rect = vp.getBoundingClientRect()
      const screenX = box.x * zoom.value + panX.value
      const screenY = box.y * zoom.value + panY.value
      const offscreen =
        screenX < 20 ||
        screenX + box.w * zoom.value > rect.width - 20 ||
        screenY < 20 ||
        screenY + box.h * zoom.value > rect.height - 20
      if (offscreen) {
        panX.value = Math.round(
          rect.width * 0.45 - (box.x + box.w / 2) * zoom.value,
        )
        panY.value = Math.round(
          rect.height * 0.38 - (box.y + box.h / 2) * zoom.value,
        )
        scheduleLayout()
      }
    }, 300)
  })
  function pauseFollowOnUserAction(): void {
    if (followAgent.value) followPausedByUser.value = true
  }

  function toggleFollow(): void {
    if (followPausedByUser.value) {
      followPausedByUser.value = false
      followAgent.value = true
      return
    }
    followAgent.value = !followAgent.value
  }
  const stageTransformStyle = computed(() => ({
    transform: `translate3d(${panX.value}px, ${panY.value}px, 0) scale(${zoom.value.toFixed(4)})`,
  }))

  const canvasBgStyle = computed(() => ({
    backgroundPosition: `${panX.value}px ${panY.value}px`,
  }))

  onBeforeUnmount(() => {
    if (followTimer) clearTimeout(followTimer)
    cleanupPan?.()
  })
  return {
    viewportRef,
    stageRef,
    zoom,
    panning,
    followAgent,
    followPausedByUser,
    pauseFollowOnUserAction,
    toggleFollow,
    revealElement,
    revealBranch,
    fitCanvasView,
    zoomStep,
    onCanvasPointerDown,
    onCanvasWheel,
    stageTransformStyle,
    canvasBgStyle,
  }
}
