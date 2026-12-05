<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Maximize2 } from 'lucide-vue-next'
import type { VideoAsset, VideoClip } from '@emperor/core/editing'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import Modal from '../ui/Modal.vue'
import IconButton from '../ui/IconButton.vue'
import AssetThumbnail from './AssetThumbnail.vue'
import { useEditMediaSource } from './useEditMediaSource'
const p = defineProps<{
  clip: VideoClip
  asset: VideoAsset
  sessionId: string
}>()
const large = ref(false)
const host = ref<HTMLElement | null>(null)
const visible = ref(false)
const reduced = ref(false)
const canPlay = computed(
  () =>
    p.asset.kind === 'video' &&
    (visible.value || large.value) &&
    !reduced.value,
)
const source = useEditMediaSource(
  () =>
    canPlay.value
      ? { asset: p.asset, sessionId: p.sessionId, height: 540 }
      : null,
  'playback',
)
const media = useMediaAddress(() =>
  editingMediaTarget(p.sessionId, source.path.value),
)
let observer: IntersectionObserver | undefined
let query: MediaQueryList | undefined
function reduce() {
  reduced.value = Boolean(query?.matches)
}
onMounted(() => {
  query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  reduce()
  query?.addEventListener('change', reduce)
  if (host.value && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(([entry]) => {
      visible.value = Boolean(entry?.isIntersecting)
    })
    observer.observe(host.value)
  } else visible.value = true
})
onBeforeUnmount(() => {
  observer?.disconnect()
  query?.removeEventListener('change', reduce)
})
function restart(event: Event) {
  const el = event.currentTarget as HTMLVideoElement
  el.currentTime = p.clip.sourceIn
  el.playbackRate = p.clip.speed ?? 1
  void el.play().catch(() => {})
}
function loop(event: Event) {
  const el = event.currentTarget as HTMLVideoElement
  if (
    el.currentTime >= p.clip.sourceOut ||
    el.currentTime < p.clip.sourceIn - 0.05
  )
    restart(event)
}
const picture = computed(() => ({
  asset: p.asset,
  sessionId: p.sessionId,
  posterTime: p.clip.sourceIn,
  fit: 'contain' as const,
}))
</script>
<template>
  <div ref="host" class="clip-preview">
    <video
      v-if="canPlay && media.url.value && !large"
      :src="media.url.value"
      muted
      playsinline
      @loadedmetadata="restart"
      @timeupdate="loop"
      @ended="restart"
      @error="media.failed"
    />
    <AssetThumbnail v-else v-bind="picture" />
    <IconButton
      class="clip-zoom"
      label="放大查看素材"
      @click.stop="large = true"
      ><Maximize2 :size="14"
    /></IconButton>
  </div>
  <Modal v-model:open="large" :width="900" :title="asset.displayName"
    ><div v-if="large" class="clip-preview">
      <video
        v-if="canPlay && media.url.value"
        :src="media.url.value"
        muted
        playsinline
        @loadedmetadata="restart"
        @timeupdate="loop"
        @ended="restart"
        @error="media.failed"
      />
      <AssetThumbnail v-else v-bind="picture" /></div
  ></Modal>
</template>
<style scoped>
.clip-preview {
  position: relative;
  aspect-ratio: 16/9;
  overflow: hidden;
  background: rgb(var(--editor-canvas));
}
.clip-preview video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.clip-zoom {
  position: absolute;
  right: var(--space-1);
  top: var(--space-1);
  background: rgb(var(--editor-panel) / 0.85);
}
</style>
