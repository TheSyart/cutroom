import {
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
  type Ref,
} from 'vue'
import { invokeCore } from '../../api/backend'

export interface MasterPreviewTarget {
  sessionId: string
  revision: number
  runId?: string
  generation?: number
}

async function fetchMasterPreview({
  sessionId,
  revision,
  runId,
  generation,
}: MasterPreviewTarget) {
  const prepared = await invokeCore('videoProject.masterAudio', {
    sessionId,
    ...(runId ? { runId } : {}),
  })
  if (
    prepared?.revision !== revision ||
    prepared.runId !== runId ||
    prepared.generation !== generation
  )
    return null
  return prepared
}

const pendingMasters = new Map<string, ReturnType<typeof fetchMasterPreview>>()
export function requestMasterPreview(target: MasterPreviewTarget) {
  const key = JSON.stringify([
    target.sessionId,
    target.revision,
    target.runId,
    target.generation,
  ])
  const pending = pendingMasters.get(key)
  if (pending) return pending
  const response = fetchMasterPreview(target).finally(() =>
    pendingMasters.delete(key),
  )
  pendingMasters.set(key, response)
  return response
}

interface Transport {
  playing: boolean
  playhead: number
  seekRevision: number
}

export function useMasterPreviewAudio(
  target: Readonly<Ref<MasterPreviewTarget | null>>,
  transport: Transport,
  monitorMuted: Readonly<Ref<boolean>>,
) {
  const audio = ref<HTMLAudioElement | null>(null)
  const receipt = shallowRef<{ url: string; handle: string } | null>(null)
  const active = ref(false)
  let sequence = 0
  let starting: HTMLAudioElement | null = null
  let playAttempt = 0
  let retryAt = 0
  let refreshedGrant = false

  function disengage(): void {
    playAttempt++
    active.value = false
    if (audio.value) {
      audio.value.muted = true
      if (!audio.value.paused) audio.value.pause()
    }
  }

  function sync(): void {
    const element = audio.value
    if (!element || !receipt.value || element.readyState < 2 || active.value)
      return
    const time = Math.max(0, Math.min(transport.playhead, element.duration))
    if (!Number.isFinite(time) || element.seeking) return
    if (Math.abs(element.currentTime - time) > 0.04) {
      disengage()
      element.currentTime = time
      return
    }
    if (
      !transport.playing ||
      starting === element ||
      performance.now() < retryAt
    )
      return
    const attempt = ++playAttempt
    starting = element
    element.muted = true
    void element
      .play()
      .then(async () => {
        if (
          playAttempt !== attempt ||
          audio.value !== element ||
          !transport.playing
        )
          return
        // A prepared audio element can start after its source clock advanced.
        if (Math.abs(element.currentTime - transport.playhead) > 0.07) {
          disengage()
          element.currentTime = transport.playhead
          return
        }
        active.value = true
        // Apply the original layers' muted props before making the master audible.
        await nextTick()
        if (
          playAttempt === attempt &&
          audio.value === element &&
          active.value &&
          transport.playing
        )
          element.muted = monitorMuted.value
      })
      .catch(() => {
        if (audio.value === element && playAttempt === attempt) {
          retryAt = performance.now() + 250
          disengage()
        }
      })
      .finally(() => {
        if (starting === element) starting = null
      })
  }

  function obtainReceipt(value: MasterPreviewTarget, version: number): void {
    void requestMasterPreview(value)
      .then((prepared) => {
        if (sequence !== version || !prepared?.url || !prepared.handle) return
        receipt.value = { url: prepared.url, handle: prepared.handle }
      })
      .catch(() => undefined)
  }

  function onError(): void {
    disengage()
    receipt.value = null
    if (refreshedGrant || !target.value) return
    refreshedGrant = true
    obtainReceipt(target.value, ++sequence)
  }

  watch(
    target,
    (value, _old, onCleanup) => {
      const version = ++sequence
      retryAt = 0
      refreshedGrant = false
      disengage()
      receipt.value = null
      onCleanup(() => {
        sequence++
        disengage()
      })
      if (value) obtainReceipt(value, version)
    },
    { immediate: true, flush: 'sync' },
  )

  watch(
    monitorMuted,
    (muted) => {
      if (muted && audio.value) audio.value.muted = true
      else if (audio.value && active.value && transport.playing)
        audio.value.muted = false
    },
    { flush: 'post' },
  )

  watch(
    () => transport.playing,
    (playing) => {
      if (playing) sync()
      else disengage()
    },
    { flush: 'post' },
  )

  watch(
    () => transport.seekRevision,
    () => {
      disengage()
      sync()
    },
    { flush: 'post' },
  )

  const player = crypto.randomUUID()
  watch([active, receipt], ([playing, current], _old, onCleanup) => {
    const sessionId = target.value?.sessionId
    if (!playing || !current || !sessionId) return
    const heartbeat = (active: boolean) =>
      void invokeCore('videoProject.cachePlayback', {
        sessionId,
        handle: current.handle,
        player,
        active,
      }).catch(() => undefined)
    heartbeat(true)
    const timer = setInterval(() => heartbeat(true), 30_000)
    onCleanup(() => {
      clearInterval(timer)
      heartbeat(false)
    })
  })

  function clockTime(): number | null {
    const element = audio.value
    if (!active.value || !element || element.seeking) return null
    if (element.ended) return Infinity
    if (element.paused) {
      disengage()
      sync()
      return null
    }
    return element.currentTime
  }

  function stopAt(time: number): void {
    const element = audio.value
    disengage()
    if (element && Number.isFinite(element.duration))
      element.currentTime = Math.min(time, element.duration)
  }

  onBeforeUnmount(disengage)

  return { audio, receipt, active, sync, onError, clockTime, stopAt }
}
