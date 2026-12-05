import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { EditingWorkspace } from './editingStore'
import type { PreviewSlots, PreviewLayerEntry } from './useDualVideoSlots'
import type { PreviewTransport } from './usePreviewTransport'

export interface PreviewPlayer {
  clockTime(): number | null
  applyDrift(master: boolean, playhead: number, calibrated: boolean): void
  warmStandby(remaining: number): void
  alignForCut(): void
  ensurePlaying(): void
  realign(playhead: number): void
}

export function usePreviewClock(
  workspace: EditingWorkspace,
  playback: PreviewTransport,
  timeline: PreviewSlots,
  prepareAhead: () => void,
) {
  const {
    transport,
    masterAudio,
    sourceAsset,
    offlineSourceIds,
    reportPlayhead,
    seekPlayhead,
  } = playback
  const {
    offlinePreviewAsset,
    selections,
    selectLayers,
    slots,
    total,
    hasContent,
  } = timeline
  const failure = ref('')
  let motionFailed = false
  watch(offlinePreviewAsset, (asset, previous) => {
    if (!asset && previous) failure.value = ''
  })
  const readySlots = new Map<string, string>()
  const slotErrors = new Map<string, { key: string; message: string }>()
  const checkedLinks = new Set<string>()
  watch(
    () => workspace.state.sessionId,
    () => checkedLinks.clear(),
  )
  const players = new Map<string, PreviewPlayer>()
  function setPlayer(key: string, player: unknown) {
    if (player) players.set(key, player as PreviewPlayer)
    else {
      players.delete(key)
      readySlots.delete(key)
      slotErrors.delete(key)
    }
  }
  function slotReady(
    layer: PreviewLayerEntry,
    ready: boolean,
    active: boolean,
  ) {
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
        transport.playing &&
        heldBoundary === null &&
        !firstUnready(selections.value)
      ) {
        buffering.value = false
        void nextTick(() => {
          if (!transport.playing || buffering.value) return
          for (const { active: current } of selections.value)
            if (current) players.get(current.slot)?.ensurePlaying()
        })
      }
    } else readySlots.delete(layer.slot)
  }
  function slotError(layer: PreviewLayerEntry, error: string, active: boolean) {
    slotErrors.set(layer.slot, { key: layer.key, message: error })
    if (!active) return
    onLayerError(error)
    if (!layer.asset.linkedSource || checkedLinks.has(layer.asset.id)) return
    checkedLinks.add(layer.asset.id)
    void workspace
      .refreshFromDisk(workspace.state.sessionId)
      .catch(() => undefined)
  }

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
    if (
      typeof document !== 'undefined' &&
      document.visibilityState === 'visible'
    )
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
  ): PreviewLayerEntry | undefined {
    return layers
      .map(({ active }) => active)
      .find((layer) => layer && readySlots.get(layer.slot) !== layer.key)
  }
  function errorFor(layer: PreviewLayerEntry): string | undefined {
    if (offlineSourceIds.value.has(layer.asset.id))
      return `原片离线 · ${layer.asset.displayName}`
    const error = slotErrors.get(layer.slot)
    return error?.key === layer.key ? error.message : undefined
  }

  const MAX_FRAME_ELAPSED_SEC = 0.1

  function onFrame(now: number): void {
    frameId = null
    if (!transport.playing) return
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
            reportPlayhead(heldBoundary)
          onLayerError(error)
          return
        }
        frameId = requestAnimationFrame(onFrame)
        return
      }
      reportPlayhead(heldBoundary)
      heldBoundary = null
      buffering.value = false
      previousFrame = null
      void nextTick(() => {
        if (!transport.playing) return
        for (const { active } of selectLayers(transport.playhead))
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
        if (!transport.playing || buffering.value) return
        for (const { active } of selections.value)
          if (active) players.get(active.slot)?.ensurePlaying()
      })
    }
    const current = transport.playhead
    prepareAhead()
    const moving = selections.value.flatMap(({ active }) =>
      active && active.asset.kind !== 'image' ? [active] : [],
    )
    const master =
      moving.find(
        (layer) => !layer.clip.muted && layer.track.kind === 'audio',
      ) ??
      moving.find((layer) => layer.track.index === 0) ??
      moving[0]
    const decodedTime = master
      ? (players.get(master.slot)?.clockTime() ?? null)
      : null
    if (master && decodedTime === null)
      players.get(master.slot)?.ensurePlaying()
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
    if (playback.loopRange && candidate >= playback.loopRange.end - 0.0001) {
      seekPlayhead(playback.loopRange.start)
      return
    }
    const auditionEnd = transport.auditionEnd
    if (auditionEnd !== null && candidate >= auditionEnd) {
      masterAudio.stopAt(auditionEnd)
      reportPlayhead(auditionEnd)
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
        reportPlayhead(total.value)
        transport.playing = false
        return
      }
      const advancing =
        calibratedClock === null ? boundary : Math.min(candidate, total.value)
      const incoming = selectLayers(advancing)
      for (const { active } of incoming)
        if (active) players.get(active.slot)?.alignForCut()
      const missing = firstUnready(incoming)
      if (missing && calibratedClock === null) {
        const error = errorFor(missing)
        if (error) {
          if (offlineSourceIds.value.has(missing.asset.id))
            reportPlayhead(advancing)
          onLayerError(error)
          return
        }
        heldBoundary = boundary
        buffering.value = true
        previousFrame = null
        reportPlayhead(Math.max(current, boundary - 0.00001))
      } else {
        reportPlayhead(advancing)
        void nextTick(() => {
          if (!transport.playing) return
          for (const { active } of incoming)
            if (active) players.get(active.slot)?.ensurePlaying()
        })
      }
    } else {
      reportPlayhead(candidate)
      for (const layer of moving)
        players
          .get(layer.slot)
          ?.applyDrift(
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
    const playing = transport.playing
    workspace.takeMotionControl()
    if (playing) {
      transport.playing = false
      cancelFrame()
      heldBoundary = null
      buffering.value = false
      return
    }
    if (!hasContent.value) return
    if (transport.playhead >= total.value - 0.001) seekPlayhead(0)
    transport.playing = true
  }

  function onLayerError(message: string): void {
    transport.playing = false
    cancelFrame()
    failure.value = message
    buffering.value = false
    heldBoundary = null
  }

  function onMotionError(message: string) {
    motionFailed = true
    if (transport.playing) failure.value = message
    else onLayerError(message)
  }
  function retryPreview(): void {
    motionFailed = false
    failure.value = ''
    slotErrors.clear()
    readySlots.clear()
    retryRevision.value += 1
    seekPlayhead(transport.playhead)
  }

  watch(
    () => transport.playing,
    (playing) => {
      if (playing) {
        startFrame()
      } else {
        cancelFrame()
        heldBoundary = null
        buffering.value = false
      }
    },
  )
  watch(
    () => transport.seekRevision,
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
      if (transport.playing) startFrame()
    },
  )
  onMounted(() => {
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', onVisibilityChange)
  })
  onBeforeUnmount(() => {
    clearTimeout(bufferNotice)
    if (typeof document !== 'undefined')
      document.removeEventListener('visibilitychange', onVisibilityChange)
    transport.playing = false
    cancelFrame()
  })

  return {
    buffering,
    showBuffering,
    failure,
    retryRevision,
    setPlayer,
    slotReady,
    slotError,
    togglePlayback,
    onMotionError,
    retryPreview,
  }
}
