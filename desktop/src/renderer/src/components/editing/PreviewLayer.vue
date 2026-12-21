<script setup lang="ts">
/** A prepared playback slot. The next slot stays hidden and muted until promoted. */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type CSSProperties,
} from 'vue'
import type {
  MotionPipCrop,
  MotionPipFocus,
  VideoAsset,
  VideoClip,
} from '@emperor/core/editing'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import { invokeCore } from '../../api/backend'
import CameraBlurBackdrop from './CameraBlurBackdrop.vue'
import { clipPlaybackGain, sourceTimeAt } from './editingViewModel'
import { useEditMediaSource } from './useEditMediaSource'
import type { PreviewPlayer } from './usePreviewClock'

const props = defineProps<{
  clip: VideoClip
  asset: VideoAsset
  editKey: string
  sessionId: string
  fit: 'contain' | 'cover'
  start: number
  end: number
  playhead: number
  playing: boolean
  playbackInProgress: boolean
  active: boolean
  audioOnly: boolean
  muteAudio?: boolean
  previewHeight?: 540 | 720 | 1080
  seekRevision: number
  retryRevision?: number
  zIndex: number
  camera?: {
    transform?: CSSProperties
    window?: CSSProperties
    source?: CSSProperties
  }
  cameraBlur?: { width: number; height: number; sigma: number }
  pipCrop?: {
    sourceCrop: Required<MotionPipCrop>
    focus: Required<MotionPipFocus>
  } | null
}>()
const emit = defineEmits<{
  error: [message: string]
  ready: [ready: boolean]
}>()
const element = ref<HTMLMediaElement | null>(null)
const still = ref<HTMLImageElement | null>(null)
const loading = ref(true)
const loadFailed = ref(false)
const source = useEditMediaSource(
  () => ({
    sessionId: props.sessionId,
    asset: props.asset,
    height: props.previewHeight,
  }),
  'playback',
  // Only preserve a source that already has a decoded frame.
  () => props.playbackInProgress && !loading.value,
)
const media = useMediaAddress(() =>
  editingMediaTarget(props.sessionId, source.path.value),
)
const player = crypto.randomUUID()
watch(
  () =>
    [
      props.sessionId,
      source.path.value,
      props.active && props.playing,
    ] as const,
  ([sessionId, path, playing], _previous, onCleanup) => {
    const target = editingMediaTarget(sessionId, path)
    if (!playing || target?.source !== 'cache') return
    const heartbeat = (active: boolean) => {
      void invokeCore('videoProject.cachePlayback', {
        sessionId,
        handle: target.handle,
        player,
        active,
      }).catch(() => undefined)
    }
    heartbeat(true)
    const timer = setInterval(() => heartbeat(true), 30_000)
    onCleanup(() => {
      clearInterval(timer)
      heartbeat(false)
    })
  },
  { immediate: true },
)
const localTime = computed(() =>
  props.active
    ? Math.max(
        0,
        Math.min(props.end - props.start, props.playhead - props.start),
      )
    : 0,
)
const targetTime = computed(() => sourceTimeAt(props.clip, localTime.value))
const transformStyle = computed(() => {
  if (props.pipCrop) {
    const { sourceCrop, focus } = props.pipCrop
    const usableW = Math.max(0.15, 1 - sourceCrop.left - sourceCrop.right)
    const usableH = Math.max(0.15, 1 - sourceCrop.top - sourceCrop.bottom)
    const cropScale = Math.max(1 / usableW, 1 / usableH) * focus.zoom
    const originX = (sourceCrop.left + usableW * focus.x) * 100
    const originY = (sourceCrop.top + usableH * focus.y) * 100
    return {
      objectFit: 'cover' as const,
      objectPosition: `${originX.toFixed(1)}% ${originY.toFixed(1)}%`,
      transformOrigin: `${originX.toFixed(1)}% ${originY.toFixed(1)}%`,
      transform: `scale(${cropScale.toFixed(4)})`,
    }
  }
  return {
    objectFit: props.fit,
    transform: `translate(${props.clip.transform.x}%, ${props.clip.transform.y}%) scale(${props.clip.transform.scale})`,
  }
})
const leadSeconds = 0.13
const startAllowance = 0.05
const firstFrameTimeoutMs = 15_000
let wanted: number | null = null
let seekTarget: number | null = null
let seekRetries = 0
let loadedImagePath = ''
let pendingPlay: Promise<void> | undefined
let initialized = false
let lastNudge = 0
let warming = false
let settleCheckTimer: ReturnType<typeof setTimeout> | null = null
let settleCheckAttempts = 0
let grantProbeInFlight = false
let lastGrantTouch = Date.now()

function clearSettleCheck(): void {
  if (settleCheckTimer !== null) {
    clearTimeout(settleCheckTimer)
    settleCheckTimer = null
  }
  settleCheckAttempts = 0
}

const MAX_SETTLE_CHECK_ATTEMPTS = 120
const SETTLE_CHECK_INTERVAL_MS = 120
const GRANT_STUCK_PROBE_ATTEMPT = 10
const GRANT_IDLE_CHECK_MS = 8 * 60_000

async function probeExpiredGrant(): Promise<void> {
  if (grantProbeInFlight || loadFailed.value) return
  const currentUrl = media.url.value
  if (
    !currentUrl.startsWith('app://workspace-media/') ||
    typeof fetch !== 'function'
  )
    return
  grantProbeInFlight = true
  try {
    const response = await fetch(currentUrl, { method: 'HEAD' })
    if (media.url.value !== currentUrl) return
    if (response.status === 404) {
      await media.failed()
    } else if (response.ok) {
      lastGrantTouch = Date.now()
    }
  } catch {
    // Ignore non-HTTP transport errors (e.g. unit test jsdom fetch); normal error/timeout paths handle genuine failures.
  } finally {
    grantProbeInFlight = false
  }
}

function scheduleSettleCheck(): void {
  if (
    settleCheckTimer !== null ||
    settleCheckAttempts >= MAX_SETTLE_CHECK_ATTEMPTS
  )
    return
  settleCheckAttempts += 1
  settleCheckTimer = setTimeout(() => {
    settleCheckTimer = null
    const mediaElement = element.value
    if (!mediaElement || !loading.value || loadFailed.value) {
      clearSettleCheck()
      return
    }
    if (mediaElement.readyState >= 2 && !mediaElement.seeking) {
      settlePosition()
      return
    }
    if (props.active && settleCheckAttempts === GRANT_STUCK_PROBE_ATTEMPT)
      void probeExpiredGrant()
    if (settleCheckAttempts < MAX_SETTLE_CHECK_ATTEMPTS) scheduleSettleCheck()
  }, SETTLE_CHECK_INTERVAL_MS)
}

function preheatTime(): number {
  return Math.max(0, props.clip.sourceIn - props.clip.speed * leadSeconds)
}

function clampToMedia(mediaElement: HTMLMediaElement, time: number): number {
  const safe = Math.max(0, time)
  if (Number.isFinite(mediaElement.duration) && mediaElement.duration > 0)
    return Math.min(safe, mediaElement.duration)
  return safe
}

function shouldPlay(): boolean {
  return props.active ? props.playing : warming && props.playing
}

function ready(value: boolean) {
  loading.value = !value
  if (value) {
    clearSettleCheck()
    loadFailed.value = false
    lastGrantTouch = Date.now()
  }
  emit('ready', value)
}

function failLoad(reason: string) {
  clearSettleCheck()
  ready(false)
  loadFailed.value = true
  emit('error', `无法加载素材「${props.asset.displayName}」：${reason}`)
}

function applyGain(mediaElement: HTMLMediaElement): void {
  mediaElement.volume = clipPlaybackGain(props.clip, localTime.value)
  mediaElement.muted =
    !props.active || props.clip.muted || Boolean(props.muteAudio)
}

watch(
  () => props.muteAudio,
  () => {
    if (element.value) applyGain(element.value)
  },
  { flush: 'sync' },
)

function settlePosition(): void {
  const mediaElement = element.value
  if (
    !mediaElement ||
    media.state.value !== 'ready' ||
    mediaElement.readyState < 1 ||
    mediaElement.seeking
  ) {
    if (
      mediaElement &&
      loading.value &&
      !loadFailed.value &&
      (wanted !== null || seekTarget !== null)
    )
      scheduleSettleCheck()
    return
  }
  if (wanted !== null) {
    const target = clampToMedia(mediaElement, wanted)
    wanted = null
    seekRetries = 0
    // Do not swallow the scrubber's 10 ms steps while paused. Keep the
    // playback tolerance for warm standby slots and continuous transport.
    const tolerance = props.active && !props.playing ? 0.0005 : 0.015
    if (Math.abs(mediaElement.currentTime - target) > tolerance) {
      seekTarget = target
      mediaElement.currentTime = target
      scheduleSettleCheck()
      return
    }
    seekTarget = null
  } else if (seekTarget !== null) {
    const expected = clampToMedia(mediaElement, seekTarget)
    if (Math.abs(mediaElement.currentTime - expected) > 0.15) {
      if (seekRetries < 2) {
        seekRetries += 1
        mediaElement.currentTime = expected
        scheduleSettleCheck()
        return
      }
    }
    seekTarget = null
  }
  if (mediaElement.readyState >= 2) {
    ready(true)
    media.loaded()
    void syncPlay()
  } else if (loading.value && !loadFailed.value) {
    // After a paused seek, Chromium may paint the frame (`readyState === 2`)
    // one tick after `seeked` without firing `canplay` (which requires >= 3).
    scheduleSettleCheck()
  }
}

function position(time = props.active ? targetTime.value : preheatTime()) {
  if (props.asset.kind === 'image') return
  const mediaElement = element.value
  if (mediaElement) mediaElement.pause()
  warming = false
  wanted = time
  seekTarget = null
  seekRetries = 0
  initialized = true
  ready(false)
  settlePosition()
}

function realign(playhead = props.playhead): void {
  if (props.asset.kind === 'image' || !props.active) return
  const local = Math.max(
    0,
    Math.min(props.end - props.start, playhead - props.start),
  )
  position(sourceTimeAt(props.clip, local))
}

async function syncPlay() {
  const mediaElement = element.value
  if (!mediaElement) return
  applyGain(mediaElement)
  if (!shouldPlay()) {
    if (!mediaElement.paused) mediaElement.pause()
    return
  }
  if (
    loading.value ||
    !mediaElement.paused ||
    mediaElement.ended ||
    pendingPlay
  )
    return
  mediaElement.playbackRate = props.clip.speed
  let interrupted = false
  try {
    pendingPlay = mediaElement.play()
    await pendingPlay
    if (!shouldPlay()) mediaElement.pause()
  } catch (error) {
    interrupted = (error as { name?: string }).name === 'AbortError'
    if (
      !interrupted &&
      element.value === mediaElement &&
      props.active &&
      props.playing
    )
      emit('error', error instanceof Error ? error.message : String(error))
  } finally {
    pendingPlay = undefined
    // A new playback request may have arrived while a paused promise settled.
    if (interrupted && element.value === mediaElement && shouldPlay())
      void syncPlay()
  }
}

function warmStandby(remaining: number): void {
  const elementNow = element.value
  if (
    props.active ||
    warming ||
    loading.value ||
    !elementNow ||
    !props.playbackInProgress
  )
    return
  const lead = (props.clip.sourceIn - elementNow.currentTime) / props.clip.speed
  if (remaining > Math.max(0.012, lead + startAllowance)) return
  warming = true
  void syncPlay()
}

function alignForCut(): void {
  const elementNow = element.value
  if (props.active || loading.value || !elementNow) return
  const distance =
    (elementNow.currentTime - props.clip.sourceIn) / props.clip.speed
  if (distance < -0.045 || distance > 0.065) position(props.clip.sourceIn)
}

function ensurePlaying(): void {
  const mediaElement = element.value
  if (
    !mediaElement ||
    !shouldPlay() ||
    loading.value ||
    !mediaElement.paused ||
    mediaElement.ended ||
    pendingPlay
  )
    return
  void syncPlay()
}

function clockTime(): number | null {
  const mediaElement = element.value
  if (
    !props.active ||
    !mediaElement ||
    wanted !== null ||
    seekTarget !== null ||
    loading.value ||
    mediaElement.seeking
  )
    return null
  if (mediaElement.ended) return props.end
  if (mediaElement.paused) return null
  return (
    props.start +
    (mediaElement.currentTime - props.clip.sourceIn) / props.clip.speed
  )
}

function applyDrift(
  master: boolean,
  currentPlayhead = props.playhead,
  calibrated = false,
): void {
  const mediaElement = element.value
  const clock = clockTime()
  if (!mediaElement || !props.playing || clock === null) return
  if (master) {
    if (mediaElement.playbackRate !== props.clip.speed)
      mediaElement.playbackRate = props.clip.speed
    return
  }
  const difference = currentPlayhead - clock
  const seekThreshold = calibrated ? 0.075 : 0.25
  const seekInterval = calibrated ? 225 : 500
  if (
    Math.abs(difference) > seekThreshold &&
    performance.now() - lastNudge > seekInterval
  ) {
    lastNudge = performance.now()
    realign(currentPlayhead)
  } else {
    const correction =
      Math.abs(difference) < (calibrated ? 0.012 : 0.018)
        ? 0
        : Math.max(-0.07, Math.min(0.07, difference * (calibrated ? 1.8 : 0.8)))
    mediaElement.playbackRate = Math.max(
      0.0625,
      props.clip.speed * (1 + correction),
    )
  }
}

function onLoaded() {
  if (!initialized) position()
  else settlePosition()
}

function onWaiting() {
  const mediaElement = element.value
  if (!mediaElement || loadFailed.value) return
  if (mediaElement.readyState >= 2) {
    if (loading.value && !mediaElement.seeking) settlePosition()
    return
  }
  if ((props.active && props.playing) || shouldPlay()) {
    ready(false)
    scheduleSettleCheck()
  }
}

function onStalled() {
  const mediaElement = element.value
  if (!mediaElement || loadFailed.value) return
  if (mediaElement.readyState >= 2) {
    if (loading.value && !mediaElement.seeking) settlePosition()
    return
  }
  if (props.active && props.playing) {
    ready(false)
    scheduleSettleCheck()
  }
}

async function onError() {
  const failedUrl = media.url.value
  if ((await media.failed()) || failedUrl !== media.url.value) return
  if (source.recover()) return
  failLoad(media.failure.value || '文件或编码不可用')
}

function onImageLoad() {
  loadedImagePath = props.asset.path
  ready(true)
}

watch(
  () => media.url.value,
  () => {
    clearSettleCheck()
    initialized = false
    wanted = null
    seekTarget = null
    seekRetries = 0
    loadedImagePath = ''
    loadFailed.value = false
    lastGrantTouch = Date.now()
    ready(false)
  },
)
watch(
  [
    () => props.active,
    loading,
    loadFailed,
    source.pending,
    source.path,
    media.url,
  ],
  ([active, waiting, failed, preparing, path], _, onCleanup) => {
    if (!active || !waiting || failed || preparing || !path) return
    const timer = setTimeout(() => {
      const mediaElement = element.value
      // Never report timeout when Chromium already has a decoded frame on screen.
      if (mediaElement && mediaElement.readyState >= 2) {
        ready(true)
        media.loaded()
        void syncPlay()
        return
      }
      void (async () => {
        if (await media.failed()) return
        if (source.recover()) return
        failLoad('读取预览超时，请检查素材后重试')
      })()
    }, firstFrameTimeoutMs)
    onCleanup(() => clearTimeout(timer))
  },
  { immediate: true },
)
watch(
  () => [props.seekRevision, props.editKey],
  () => {
    if (props.asset.kind === 'image') {
      if (
        props.editKey &&
        !loading.value &&
        loadedImagePath === props.asset.path &&
        media.state.value === 'ready'
      )
        ready(true)
      return
    }
    position()
  },
)
watch(
  () => props.retryRevision,
  (rev, prev) => {
    if (!rev || rev === prev) return
    clearSettleCheck()
    initialized = false
    wanted = null
    seekTarget = null
    seekRetries = 0
    loadedImagePath = ''
    loadFailed.value = false
    ready(false)
    source.reload()
    media.reload()
    if (props.asset.kind !== 'image' && element.value) {
      element.value.load()
      position()
    }
  },
)
watch(
  () => [
    props.active,
    props.playing,
    props.playbackInProgress,
    props.clip.id,
    props.clip.volume,
    props.clip.muted,
    props.muteAudio,
    props.clip.speed,
  ],
  () => {
    if (
      props.active &&
      props.playing &&
      Date.now() - lastGrantTouch >= GRANT_IDLE_CHECK_MS
    )
      void probeExpiredGrant()
    if (!props.active && !props.playbackInProgress && warming) position()
    else void syncPlay()
  },
)
watch(
  () => props.playhead,
  () => {
    if (
      element.value &&
      props.active &&
      (props.clip.fadeIn || props.clip.fadeOut)
    ) {
      applyGain(element.value)
    }
  },
)
watch(
  () => [media.state.value, source.failure.value],
  ([state, problem]) => {
    if (problem || state === 'missing' || state === 'failed') {
      ready(false)
      if (
        !problem &&
        source.path.value &&
        source.path.value !== props.asset.path &&
        source.recover()
      )
        return
      failLoad(problem || media.failure.value)
    }
  },
)
watch(
  () => props.active,
  (active) => {
    if (!active) return
    void nextTick(() => {
      // A prepared adjacent clip already sits at its in-point. A direct seek
      // or out-of-sync cut into a newly activated slot still needs positioning.
      if (!element.value || !initialized) return
      const tolerance = props.playing ? 0.12 : 0.06
      if (
        Math.abs(element.value.currentTime - targetTime.value) /
          props.clip.speed >
        tolerance
      )
        position()
    })
  },
)
onBeforeUnmount(() => {
  clearSettleCheck()
  element.value?.pause()
})
defineExpose({
  clockTime,
  applyDrift,
  warmStandby,
  alignForCut,
  ensurePlaying,
  realign,
} satisfies PreviewPlayer)
</script>

<template>
  <div
    class="preview-layer"
    :data-preview-active="active"
    :data-preview-proxy="
      Boolean(source.path.value && source.path.value !== asset.path)
    "
    :style="{ zIndex }"
  >
    <CameraBlurBackdrop
      v-if="cameraBlur && active && !audioOnly"
      :media="asset.kind === 'image' ? still : element"
      :playing="playing"
      :plate="cameraBlur"
    />
    <div class="clip-picture" :style="camera?.window">
      <div class="clip-picture" :style="camera?.transform">
        <div class="clip-picture" :style="camera?.source">
          <audio
            v-if="
              (audioOnly || asset.kind === 'audio') &&
              media.state.value === 'ready' &&
              media.url.value
            "
            ref="element"
            :src="media.url.value"
            preload="auto"
            @loadedmetadata="onLoaded"
            @loadeddata="onLoaded"
            @seeked="settlePosition"
            @canplay="settlePosition"
            @canplaythrough="settlePosition"
            @playing="settlePosition"
            @progress="loading ? settlePosition() : undefined"
            @timeupdate="loading ? settlePosition() : undefined"
            @waiting="onWaiting"
            @stalled="onStalled"
            @error="onError"
          />
          <video
            v-else-if="
              asset.kind === 'video' &&
              media.state.value === 'ready' &&
              media.url.value
            "
            ref="element"
            :src="media.url.value"
            crossorigin="anonymous"
            :style="transformStyle"
            preload="auto"
            playsinline
            @loadedmetadata="onLoaded"
            @loadeddata="onLoaded"
            @seeked="settlePosition"
            @canplay="settlePosition"
            @canplaythrough="settlePosition"
            @playing="settlePosition"
            @progress="loading ? settlePosition() : undefined"
            @timeupdate="loading ? settlePosition() : undefined"
            @waiting="onWaiting"
            @stalled="onStalled"
            @error="onError"
          />
          <img
            v-else-if="
              asset.kind === 'image' &&
              media.state.value === 'ready' &&
              media.url.value
            "
            :src="media.url.value"
            ref="still"
            :alt="asset.displayName"
            crossorigin="anonymous"
            :style="transformStyle"
            @load="onImageLoad"
            @error="onError"
          />
        </div>
      </div>
    </div>
    <span
      v-if="active && !loadFailed && (source.pending.value || loading)"
      class="layer-status"
      >{{
        source.pending.value
          ? '正在后台生成流畅预览（导出仍用原片）'
          : '正在加载'
      }}
      {{ asset.displayName }}</span
    >
  </div>
</template>

<style scoped>
.layer-status {
  position: absolute;
  top: var(--space-2-5);
  left: var(--space-2-5);
  max-width: calc(100% - var(--space-5));
  overflow: hidden;
  padding: var(--space-1) var(--space-2-5);
  border: 0.5px solid rgb(var(--media-overlay-fg) / 0.14);
  border-radius: var(--r-full);
  background: rgb(var(--media-overlay-bg) / 0.78);
  color: rgb(var(--media-overlay-fg));
  font-size: var(--fs-xxxs);
  text-overflow: ellipsis;
  white-space: nowrap;
  backdrop-filter: blur(var(--backdrop-blur));
}
.preview-layer {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.clip-picture {
  position: absolute;
  inset: 0;
}
.preview-layer[data-preview-active='false'] {
  opacity: 0;
}
.preview-layer video,
.preview-layer img {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: center;
}
</style>
