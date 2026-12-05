import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { resolveCanvasSize } from '@emperor/core/editing'
import { aspectRatioOption, fitCanvasBox } from './monitorFit'
import type { EditingWorkspace } from './editingStore'

/**
 * Monitor sizing: measures `.monitor-stage`, fits the canvas box, and derives
 * the requested motion-render width. Kept separate from transport/clock so
 * resizing never re-registers playback machinery.
 */
export function useMonitorFit(workspace: EditingWorkspace) {
  const project = workspace.displayProject
  const previewQuality = computed(
    () => workspace.previewQuality?.value ?? 'auto',
  )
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

  onBeforeUnmount(() => {
    stageObserver?.disconnect()
    stageObserver = null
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

  return {
    canvasSize,
    currentRatioOption,
    stageRef,
    measureStage,
    fittedBox,
    monitorCanvasStyle,
    previewQuality,
    previewHeight,
    motionPreviewWidth,
    cacheScope,
  }
}
