<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { activeSoundAudition } from './soundAudition'
import { useEditingWorkspace } from './editingStore'
import { useEditMediaSource } from './useEditMediaSource'
import { Headphones, Play, Square } from 'lucide-vue-next'
import type { VideoAsset } from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'

const props = defineProps<{ sessionId: string; asset: VideoAsset }>()
const workspace = useEditingWorkspace()
const token = Symbol()
const active = computed(() => activeSoundAudition.value === token)
const player = ref<HTMLMediaElement | null>(null)
const address = useEditMediaSource(
  () =>
    active.value
      ? { sessionId: props.sessionId, asset: props.asset, height: 540 }
      : null,
  'playback',
  () => Boolean(player.value && !player.value.paused),
)
const playbackError = ref('')
const source = useMediaAddress(() =>
  editingMediaTarget(props.sessionId, address.path.value),
)
watch(
  () => [props.sessionId, props.asset.id, props.asset.path],
  () => {
    stop()
    playbackError.value = ''
  },
)
async function failed() {
  if ((await source.failed()) || address.recover()) return
  playbackError.value = source.failure.value || '素材暂时无法播放'
  stop()
}
function toggle() {
  playbackError.value = ''
  if (active.value) return stop()
  workspace.stopAudition()
  workspace.state.playing = false
  activeSoundAudition.value = token
}
function stop() {
  player.value?.pause()
  if (active.value) activeSoundAudition.value = null
}
watch(
  active,
  (enabled) => {
    if (!enabled) player.value?.pause()
  },
  { flush: 'sync' },
)
watch(
  () => workspace.state.playing,
  (playing) => {
    if (playing && active.value) stop()
  },
  { flush: 'sync' },
)
watch(address.failure, (message) => {
  if (message && active.value && !address.path.value) {
    playbackError.value = message
    stop()
  }
})
onBeforeUnmount(stop)
</script>

<template>
  <div class="file-playback" data-interactive-card>
    <Button
      size="sm"
      variant="ghost"
      :aria-pressed="active"
      @click.stop="toggle"
    >
      <Square v-if="active" :size="12" /><Headphones
        v-else-if="asset.kind === 'audio'"
        :size="12"
      /><Play v-else :size="12" />
      {{
        active ? '关闭预览' : asset.kind === 'audio' ? '试听声音' : '预览视频'
      }}
    </Button>
    <template v-if="active && source.url.value">
      <audio
        v-if="asset.kind === 'audio'"
        ref="player"
        :src="source.url.value"
        :aria-label="asset.displayName"
        controls
        autoplay
        @loadeddata="source.loaded"
        @error="failed"
      />
      <video
        v-else
        ref="player"
        :src="source.url.value"
        :aria-label="asset.displayName"
        controls
        autoplay
        playsinline
        @loadeddata="source.loaded"
        @error="failed"
      />
    </template>
    <small v-if="playbackError || source.failure.value" role="alert">{{
      playbackError || source.failure.value
    }}</small>
  </div>
</template>

<style scoped>
.file-playback {
  display: grid;
  justify-items: start;
  gap: var(--space-1);
  min-width: 0;
}
.file-playback video,
.file-playback audio {
  width: 100%;
  min-width: 0;
}
.file-playback video {
  aspect-ratio: 16 / 9;
  object-fit: contain;
}
</style>
