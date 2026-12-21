<script setup lang="ts">
import { ref, watch, onBeforeUnmount, onMounted } from 'vue'
import { core } from '../../api/http'
import type { Entry } from './creativeCatalog'

const props = defineProps<{ item: Entry; detail?: boolean; play: boolean }>()
const surface = ref<HTMLDivElement>()
const player = ref<HTMLVideoElement>()
const visible = ref(false)
const url = ref('')
const failed = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (
    props.detail ||
    !surface.value ||
    typeof IntersectionObserver === 'undefined'
  ) {
    visible.value = true
    return
  }
  observer = new IntersectionObserver(([e]) => {
    visible.value = !!e?.isIntersecting
  })
  observer.observe(surface.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch(
  [() => props.item, visible],
  async ([item, active], _, onCleanup) => {
    let stale = false
    onCleanup(() => {
      stale = true
    })
    failed.value = false
    url.value = ''
    if (!active) return
    try {
      const result = await core('resourceLibrary.casePreview', item.ref)
      if (!stale) url.value = result.url
    } catch {
      if (!stale) failed.value = true
    }
  },
  { immediate: true },
)
watch(
  [() => props.play, player, () => url.value],
  ([play, video, src]) => {
    if (!video || !src) return
    if (play) void video.play()?.catch(() => {})
    else video.pause()
  },
  { flush: 'post' },
)
</script>
<template>
  <div ref="surface" class="case-preview">
    <small v-if="failed" role="status">案例预览不可用</small>
    <video
      v-else-if="url"
      ref="player"
      crossorigin="anonymous"
      :src="url"
      :controls="detail"
      :aria-label="item.label"
      muted
      loop
      playsinline
      preload="metadata"
      @error="failed = true"
    />
  </div>
</template>
<style scoped>
.case-preview {
  position: relative;
  display: grid;
  place-items: center;
  height: 100%;
  width: 100%;
  color: var(--editor-library-preview-ink);
  background: var(--editor-library-preview);
}
video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
