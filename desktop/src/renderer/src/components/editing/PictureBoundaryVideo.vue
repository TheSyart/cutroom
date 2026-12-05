<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { MOTION_FPS, type PictureBoundary } from '@emperor/core/editing'
import { invokeCore } from '../../api/backend'
import { useEditingWorkspace } from './editingStore'

const props = defineProps<{
  boundary: PictureBoundary
  playhead?: number
  playing?: boolean
}>()
const workspace = useEditingWorkspace()
const element = ref<HTMLVideoElement | null>(null)
const container = ref<HTMLElement | null>(null)
const visible = ref(false)
const reduced = ref(false)
const refresh = ref(0)
const failure = ref('')
const receipt = ref<{
  url: string
  startFrame: number
  endFrame: number
} | null>(null)
let observer: IntersectionObserver | undefined
let query: MediaQueryList | undefined
let requestId = 0
const target = computed(() => {
  const sessionId = workspace.state.sessionId
  const project = workspace.displayProject.value
  const draft = workspace.state.view === 'draft' ? workspace.state.draft : null
  if (
    !visible.value ||
    !sessionId ||
    !project ||
    (workspace.state.view === 'draft' && !draft)
  )
    return null
  return {
    sessionId,
    revision: project.revision,
    boundaryId: props.boundary.id,
    cutFrame: props.boundary.frame,
    ...(draft && { runId: draft.runId, generation: draft.generation }),
  }
})
function sync() {
  const video = element.value
  if (!video || !receipt.value || video.readyState < 1) return
  const local =
    props.playhead !== undefined
      ? Math.min(
          (receipt.value.endFrame - receipt.value.startFrame - 1) / MOTION_FPS,
          Math.max(0, props.playhead - receipt.value.startFrame / MOTION_FPS),
        )
      : undefined
  const play = props.playhead === undefined ? !reduced.value : props.playing
  if (!play || !visible.value) video.pause()
  if (
    local !== undefined &&
    Math.abs(video.currentTime - local) > (play ? 0.086 : 0.012)
  )
    video.currentTime = local
  if (play && visible.value && video.paused) void video.play().catch(() => {})
}
watch(
  [target, refresh],
  async ([input]) => {
    const id = ++requestId
    receipt.value = null
    failure.value = ''
    if (!input) return
    try {
      const next = await invokeCore(
        'videoProject.pictureBoundaryPreview',
        input,
      )
      if (id !== requestId) return
      if (
        !next ||
        next.revision !== input.revision ||
        next.runId !== input.runId ||
        next.generation !== input.generation
      )
        throw new Error('画面修订已变化')
      receipt.value = next
      await nextTick()
      sync()
    } catch (error) {
      if (id === requestId)
        failure.value = error instanceof Error ? error.message : '预览失败'
    }
  },
  { immediate: true },
)
watch([() => props.playhead, () => props.playing, reduced, visible], sync)
function readMotionPreference() {
  reduced.value = query?.matches ?? false
}
onMounted(() => {
  query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  readMotionPreference()
  query?.addEventListener('change', readMotionPreference)
  if (
    props.playhead !== undefined ||
    !container.value ||
    !window.IntersectionObserver
  ) {
    visible.value = true
    return
  }
  observer = new IntersectionObserver(([entry]) => {
    visible.value = Boolean(entry?.isIntersecting)
  })
  observer.observe(container.value)
})
onBeforeUnmount(() => {
  requestId++
  observer?.disconnect()
  query?.removeEventListener('change', readMotionPreference)
})
</script>
<template>
  <span
    ref="container"
    class="boundary-video"
    :data-preview-start="receipt?.startFrame"
    :data-preview-end="receipt?.endFrame"
  >
    <video
      v-if="receipt && !failure"
      ref="element"
      :src="receipt.url"
      :loop="playhead === undefined"
      muted
      playsinline
      disablepictureinpicture
      preload="auto"
      aria-label="前镜、叠化和后镜的工程预览"
      @loadeddata="sync"
      @canplay="sync"
      @error="failure = '预览读取失败'"
    />
    <span
      v-else-if="failure"
      class="preview-message"
      role="status"
      :title="failure"
      @click.stop="refresh++"
      >重试预览</span
    >
    <span v-else class="preview-message" role="status">生成中</span>
  </span>
</template>
<style scoped>
.boundary-video {
  position: relative;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
  background: rgb(var(--editor-canvas));
  overflow: hidden;
}
.boundary-video video {
  min-width: 0;
  min-height: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.preview-message {
  font-size: var(--fs-xxs);
  color: rgb(var(--editor-muted));
}
</style>
