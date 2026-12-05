<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, toRaw, watch } from 'vue'
import type { MotionCanvasSize, MotionScene } from '@emperor/core/editing'
import {
  readyMotionFrame,
  renderMotionFrame,
  type MotionFrameOptions,
} from './motionFrame'

const props = defineProps<{
  scene: MotionScene
  frame: number
  width: number
  playing?: boolean
  canvas?: MotionCanvasSize
  layerFilter?: MotionFrameOptions['layerFilter']
  sessionId?: string
  draft?: boolean
  cacheScope?: string
  seq?: number
  workId?: string
  validatedFrame?: number
  seekRevision?: number
}>()
const emit = defineEmits<{
  ready: [ready: boolean, frame?: number]
  error: [message: string]
}>()
const source = shallowRef<{
  url: string
  seq?: number
  frame: number
  version: number
} | null>(null)
const loadedSeq = ref<number>()
const failed = ref('')
let ticket = 0
let pending = false
let activeTicket: number | undefined
let scheduled = 0
let microtaskQueued = false
let disposed = false
let firstFrame: number | undefined
let lastPublishedAt = -Infinity

function buildOptions(
  validatedWorkId?: string,
): MotionFrameOptions | undefined {
  return props.canvas || props.layerFilter || props.sessionId || validatedWorkId
    ? {
        ...(validatedWorkId ? { validatedWorkId } : {}),
        ...(props.canvas ? { canvas: props.canvas } : {}),
        ...(props.layerFilter ? { layerFilter: props.layerFilter } : {}),
        ...(props.sessionId ? { sessionId: props.sessionId } : {}),
        ...(props.draft ? { draft: true } : {}),
        ...(props.seq === undefined && props.cacheScope
          ? { cacheScope: props.cacheScope }
          : {}),
      }
    : undefined
}

// A decoder may lag playback. Finish one frame, then draw the newest request.
function schedule(): void {
  pending = true
  if (activeTicket !== undefined || scheduled || microtaskQueued || disposed)
    return
  if (props.playing || firstFrame !== undefined) {
    microtaskQueued = true
    queueMicrotask(() => {
      if (!disposed) void draw()
    })
  } else scheduled = requestAnimationFrame(draw)
}
async function draw(): Promise<void> {
  scheduled = 0
  microtaskQueued = false
  activeTicket = ticket
  pending = false
  const { scene, width, seq } = props
  // Start with the already validated bitmap even when the audition clock
  // has advanced a frame while the previous version finished rendering.
  const validatedWorkId =
    firstFrame !== undefined &&
    seq !== undefined &&
    (props.layerFilter ?? 'all') === 'all'
      ? props.workId
      : undefined
  const frame = firstFrame ?? props.frame
  firstFrame = undefined
  if (frame !== props.frame) pending = true
  const epoch = ticket
  try {
    const opts = buildOptions(validatedWorkId)
    const cached = opts?.cacheScope
      ? readyMotionFrame(scene, frame, width, opts)
      : undefined
    const url =
      cached ??
      (await (opts
        ? renderMotionFrame(toRaw(scene), frame, width, opts)
        : renderMotionFrame(toRaw(scene), frame, width)))
    if (disposed || epoch !== ticket) return
    if (!opts?.cacheScope || scene.assets?.length) {
      const img = new Image()
      img.src = url
      await img.decode()
    }
    if (disposed || epoch !== ticket) return
    // During playback prefer a newer queued frame over a stale bitmap.
    // Occasionally publish the newest completed frame during sustained load.
    const now = performance.now()
    if (
      props.playing &&
      seq === undefined &&
      source.value &&
      props.frame - frame > 3 &&
      now - lastPublishedAt < 133
    )
      return
    lastPublishedAt = now
    failed.value = ''
    // A repeated bitmap can represent a new (identical) version or frame.
    loadedSeq.value = source.value?.url === url ? seq : undefined
    source.value = { url, frame, seq, version: scene.version }
    emit('ready', true, frame)
  } catch (cause) {
    if (!disposed && epoch === ticket) {
      source.value = null
      failed.value = cause instanceof Error ? cause.message : String(cause)
      emit('ready', false)
      emit('error', failed.value)
    }
  } finally {
    if (activeTicket === epoch) activeTicket = undefined
    if (
      activeTicket === undefined &&
      pending &&
      !disposed &&
      !scheduled &&
      !microtaskQueued
    ) {
      // Immediately continue with the latest requested frame without burning an
      // extra 16.7ms rAF round-trip when playback is already ahead.
      microtaskQueued = true
      queueMicrotask(() => {
        if (!disposed && activeTicket === undefined && pending) void draw()
        else microtaskQueued = false
      })
    }
  }
}
function loaded(event: Event): void {
  const img = event.currentTarget as HTMLImageElement
  if (source.value && img.currentSrc === source.value.url)
    loadedSeq.value = source.value.seq
}
watch(
  () =>
    [
      props.scene,
      props.seq,
      props.seekRevision,
      props.width,
      props.canvas?.width,
      props.canvas?.height,
      props.layerFilter,
      props.validatedFrame,
      props.sessionId,
      props.cacheScope,
      props.workId,
    ] as const,
  (current, previous) => {
    firstFrame =
      props.seq !== undefined &&
      (current[1] !== previous?.[1] || current[10] !== previous?.[10])
        ? props.validatedFrame
        : undefined
    if (
      firstFrame !== undefined &&
      props.workId &&
      (props.layerFilter ?? 'all') === 'all'
    ) {
      // The host can serve this receipt immediately while the outgoing scene is still painting.
      activeTicket = undefined
      if (scheduled) cancelAnimationFrame(scheduled)
      scheduled = 0
    }
    // During incremental drawing keep the last visible brushwork while its revision is being validated.
    if (
      props.seq === undefined ||
      !previous ||
      current[0]?.id !== previous[0]?.id ||
      current[2] !== previous[2] ||
      current[3] !== previous[3] ||
      current[4] !== previous[4] ||
      current[5] !== previous[5] ||
      current[6] !== previous[6] ||
      current[8] !== previous[8] ||
      current[9] !== previous[9] ||
      current[10] !== previous[10]
    )
      source.value = null
    loadedSeq.value = undefined
    emit('ready', false)
    ticket++
    schedule()
  },
  { immediate: true, flush: 'pre' },
)
watch(
  () => props.seq,
  (seq, previous) => {
    if (seq === undefined && previous !== undefined) {
      source.value = null
      loadedSeq.value = undefined
    }
  },
  { flush: 'sync' },
)
watch(() => props.frame, schedule, { flush: 'sync' })
onBeforeUnmount(() => {
  disposed = true
  if (scheduled) cancelAnimationFrame(scheduled)
})
</script>

<template>
  <span class="motion-image" :title="failed || undefined">
    <img
      v-if="source"
      :src="source.url"
      alt=""
      draggable="false"
      :data-motion-frame="source.frame"
      :data-motion-version="source.version"
      :data-motion-seq="loadedSeq"
      @load="loaded"
    />
    <small v-else-if="failed" role="alert">动效帧生成失败</small>
  </span>
</template>

<style scoped>
.motion-image,
img {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
img {
  object-fit: contain;
}
small {
  color: rgb(var(--error));
}
</style>
