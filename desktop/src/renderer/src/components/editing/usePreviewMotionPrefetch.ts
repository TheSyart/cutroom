import { onBeforeUnmount, watch, type ComputedRef } from 'vue'
import {
  MOTION_FPS,
  motionFrameAt,
  normalizeMotionMode,
  type resolveCanvasSize,
} from '@emperor/core/editing'
import type { EditingWorkspace } from './editingStore'
import type { PreviewTransport } from './usePreviewTransport'
import { renderMotionFrame } from './motionFrame'

export function usePreviewMotionPrefetch(
  workspace: EditingWorkspace,
  transport: PreviewTransport['transport'],
  total: ComputedRef<number>,
  renderTarget: {
    motionPreviewWidth: ComputedRef<number>
    canvasSize: ComputedRef<ReturnType<typeof resolveCanvasSize>>
    cacheScope: ComputedRef<string>
  },
) {
  const project = workspace.displayProject
  const { motionPreviewWidth, canvasSize, cacheScope } = renderTarget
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
    const here = Math.floor(transport.playhead * MOTION_FPS)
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
            if (frame >= Math.floor(transport.playhead * MOTION_FPS))
              await prepareProjectFrame(frame, epoch)
        }
        for (let budget = 0; budget < 4 && epoch === warmEpoch; budget++) {
          const at = Math.floor(transport.playhead * MOTION_FPS)
          warmCursor = Math.max(at + 1, warmCursor)
          if (
            warmCursor >
            Math.min(
              at + WARM_LOOKAHEAD,
              Math.ceil(total.value * MOTION_FPS) - 1,
            )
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
      transport.seekRevision,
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
  onBeforeUnmount(() => {
    unmounted = true
    warmEpoch++
    clearTimeout(warmTimer)
  })

  return prepareAhead
}
