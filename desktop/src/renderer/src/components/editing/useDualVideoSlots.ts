import { computed } from 'vue'
import {
  MOTION_FPS,
  type VideoAsset,
  type VideoClip,
  type VideoTrack,
} from '@emperor/core/editing'
import type { EditingWorkspace } from './editingStore'
import type { PreviewTransport } from './usePreviewTransport'

export type PreviewLayerEntry = {
  key: string
  slot: string
  clip: VideoClip
  start: number
  end: number
  asset: VideoAsset
  track: VideoTrack
}

export type PreviewSlots = ReturnType<typeof useDualVideoSlots>

export function useDualVideoSlots(
  workspace: EditingWorkspace,
  playback: PreviewTransport,
) {
  const project = workspace.displayProject
  const { transport, sourceAsset, offlineSourceIds } = playback
  const layout = workspace.layout
  const total = computed(() => layout.value.totalDuration)
  const assetsById = computed(
    () => new Map(project.value?.assets.map((asset) => [asset.id, asset])),
  )
  const tracks = computed(() =>
    layout.value.tracks.map(({ track, clips }) => {
      const layers: PreviewLayerEntry[] = []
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
    if (transport.playhead < total.value) return transport.playhead
    const lastFrame = Math.max(
      0,
      Math.ceil(total.value * MOTION_FPS - 1e-8) - 1,
    )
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
  const hasContent = computed(() =>
    Boolean(
      project.value?.clips.length ||
      project.value?.subtitles.length ||
      workspace.motionScenes.value.length,
    ),
  )

  return {
    total,
    selectLayers,
    displayTime,
    selections,
    slots,
    playableSlots,
    offlinePreviewAsset,
    hasContent,
  }
}
