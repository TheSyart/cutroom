<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import Button from './ui/Button.vue'
import { launchFilmLabels, type FilmKind } from '../launchFilm'
const props = defineProps<{ kind: NonNullable<FilmKind> }>()
const emit = defineEmits<{ done: [why: 'ended' | 'skipped' | 'error'] }>()
const daily = props.kind === 'daily'
const labels = launchFilmLabels[props.kind === 'zh' ? 'zh' : 'en']
const muted = ref(true)
const player = ref<HTMLVideoElement>()
const url = daily
  ? '/launch/Iris-3s.mp4'
  : '/launch/Journey-30s-' + props.kind + '.mp4'
let timeout: ReturnType<typeof setTimeout>
// Detect actual stalls. A backgrounded window can stay paused longer than
// the entire movie and should not be counted as a playback failure.
function watchPlayback() {
  clearTimeout(timeout)
  if (!daily && document.hidden) return
  timeout = setTimeout(() => emit('done', 'error'), daily ? 3100 : 8000)
}
function escape(e: KeyboardEvent) {
  if (!daily && e.key === 'Escape') {
    e.preventDefault()
    e.stopImmediatePropagation()
    emit('done', 'skipped')
  }
}
onMounted(() => {
  window.addEventListener('keydown', escape, true)
  watchPlayback()
  document.addEventListener('visibilitychange', watchPlayback)
  player.value?.play().catch(() => emit('done', 'error'))
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', escape, true)
  document.removeEventListener('visibilitychange', watchPlayback)
  clearTimeout(timeout)
  player.value?.pause()
})
</script>
<template>
  <section class="launch-film" data-testid="launch-film" :data-kind="kind">
    <video
      ref="player"
      playsinline
      :muted="muted"
      :src="url"
      @timeupdate="!daily && watchPlayback()"
      @ended="emit('done', 'ended')"
      @error="emit('done', 'error')"
    />
    <div v-if="!daily" class="launch-controls">
      <Button glass data-testid="launch-sound" @click="muted = !muted">{{
        muted ? labels.sound : labels.mute
      }}</Button>
      <Button glass data-testid="launch-skip" @click="emit('done', 'skipped')"
        >{{ labels.skip }} →</Button
      >
    </div>
  </section>
</template>
<style scoped>
.launch-film {
  position: fixed;
  inset: 0;
  background: var(--launch-film-backdrop);
  isolation: isolate;
}
.launch-film video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.launch-controls {
  position: absolute;
  bottom: 7%;
  right: 5%;
  display: flex;
  gap: var(--space-3);
  -webkit-app-region: no-drag;
}
.launch-controls :deep(button) {
  background: rgb(16 18 24 / 70%);
  color: white;
}
</style>
