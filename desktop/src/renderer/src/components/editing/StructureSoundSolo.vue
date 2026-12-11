<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { activeSoundAudition as activeSolo } from './soundAudition'
import Button from '../ui/Button.vue'
import RangeInput from '../ui/RangeInput.vue'
import { Headphones, Square } from 'lucide-vue-next'
import type { VideoAsset, VideoClip } from '@emperor/core/editing'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import {
  clipPlaybackGain,
  formatTimecode,
  sourceTimeAt,
} from './editingViewModel'
import { useEditingWorkspace } from './editingStore'
import { useEditMediaSource } from './useEditMediaSource'

const props = defineProps<{
  sessionId: string
  asset: VideoAsset
  clip: VideoClip
  start: number
  end: number
  label: string
}>()
const workspace = useEditingWorkspace()
const token = Symbol()
const active = computed(() => activeSolo.value === token)
const player = ref<HTMLAudioElement | null>(null)
const at = ref(props.start)
const error = ref('')
let frame = 0
let deadline: ReturnType<typeof setTimeout> | undefined
const source = useEditMediaSource(
  () =>
    active.value
      ? { sessionId: props.sessionId, asset: props.asset, height: 540 }
      : null,
  'playback',
  () => Boolean(player.value && !player.value.paused),
)
const media = useMediaAddress(() =>
  editingMediaTarget(props.sessionId, source.path.value),
)

function clearTimers() {
  cancelAnimationFrame(frame)
  clearTimeout(deadline)
}
function stop() {
  clearTimers()
  player.value?.pause()
  if (active.value) activeSolo.value = null
}
function toggle() {
  if (active.value) return stop()
  workspace.stopAudition()
  workspace.state.playing = false
  error.value = ''
  at.value = props.start
  activeSolo.value = token
}
function sync() {
  const el = player.value
  if (!el || !active.value) return
  const local = (el.currentTime - props.clip.sourceIn) / props.clip.speed
  at.value = Math.max(props.start, props.clip.timelineStart + local)
  el.volume = clipPlaybackGain(props.clip, local)
  el.muted = props.clip.muted
  if (at.value >= props.end) return stop()
  frame = requestAnimationFrame(sync)
}
function armDeadline() {
  clearTimeout(deadline)
  const el = player.value
  if (!el || el.paused) return
  const remaining =
    (sourceTimeAt(props.clip, props.end - props.clip.timelineStart) -
      el.currentTime) /
    props.clip.speed
  if (remaining <= 0) return stop()
  deadline = setTimeout(armDeadline, Math.max(4, remaining * 1000))
}
async function startPlayback() {
  const el = player.value
  if (!el || !active.value) return
  el.playbackRate = props.clip.speed
  el.currentTime = sourceTimeAt(props.clip, at.value - props.clip.timelineStart)
  el.volume = clipPlaybackGain(props.clip, at.value - props.clip.timelineStart)
  el.muted = props.clip.muted
  try {
    await el.play()
    if (!active.value || el !== player.value) return el.pause()
    clearTimers()
    sync()
    armDeadline()
  } catch (cause) {
    if (
      !active.value ||
      el !== player.value ||
      (cause as Error).name === 'AbortError'
    )
      return
    error.value = '无法播放这段声音'
    stop()
  }
}
async function fail() {
  if ((await media.failed()) || source.recover()) return
  error.value = '声音文件不可播放'
  stop()
}
function seek(event: Event) {
  const el = player.value
  if (!el) return
  at.value = Number((event.target as HTMLInputElement).value)
  el.currentTime = sourceTimeAt(props.clip, at.value - props.clip.timelineStart)
  armDeadline()
}
watch(
  active,
  (enabled) => {
    if (!enabled) {
      clearTimers()
      player.value?.pause()
    }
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
watch(
  () => [
    props.sessionId,
    workspace.state.view,
    props.clip.id,
    props.clip.speed,
    props.start,
    props.end,
  ],
  stop,
)
watch(
  () => media.state.value,
  (state) => {
    if (active.value && (state === 'missing' || state === 'failed')) {
      error.value = media.failure.value || '声音文件不可用'
      stop()
    }
  },
)
watch(source.failure, (cause) => {
  if (cause && active.value && !source.path.value) {
    error.value = cause
    stop()
  }
})
onBeforeUnmount(stop)
</script>
<template>
  <span class="sound-solo">
    <Button
      type="button"
      size="sm"
      variant="ghost"
      :aria-pressed="active"
      :data-clip-id="clip.id"
      :data-start="start"
      :data-end="end"
      @click.stop="toggle"
    >
      <Square v-if="active" :size="12" /><Headphones v-else :size="12" />{{
        active ? '停止单听' : label
      }}
    </Button>
    <template v-if="active">
      <audio
        v-if="media.url.value"
        ref="player"
        :src="media.url.value"
        @loadedmetadata="startPlayback"
        @ended="stop"
        @error="fail"
      />
      <span v-if="!player" role="status">读取中…</span>
      <RangeInput
        v-else
        tone="editor"
        glass
        class="seek"
        aria-label="单听进度"
        :min="start"
        :max="end"
        step=".01"
        :value="at"
        @pointerdown.stop
        @input="seek"
      />
      <small>{{ formatTimecode(Math.min(end, at)) }}</small>
    </template>
    <small v-if="error" role="alert">{{ error }}</small>
  </span>
</template>
<style scoped>
.sound-solo {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1);
  min-width: 0;
}
.seek {
  max-width: 76px;
}
small {
  font-variant-numeric: tabular-nums;
}
</style>
