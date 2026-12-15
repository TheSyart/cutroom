<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Focus,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import Button from '../../ui/Button.vue'
import IconButton from '../../ui/IconButton.vue'
import RangeInput from '../../ui/RangeInput.vue'
import { capturePreviewFrame } from '../capturePreviewFrame'
import { formatTimecode } from '../editingViewModel'
import type { Take } from './directorModel'

const props = defineProps<{
  take: Take
  peer?: Take
  label: string
  peerLabel?: string
  cue?: { at: number; label: string }
}>()
const emit = defineEmits<{ select: [index: number]; reload: [] }>()
const position = defineModel<number>('position', { required: true })
const deck = ref<HTMLElement>(),
  main = ref<HTMLVideoElement>(),
  compare = ref<HTMLVideoElement>()
const muted = ref(false),
  playing = ref(false),
  speed = ref(1),
  error = ref('')
let generation = 0,
  raf = 0
const clock = (v: HTMLVideoElement, t: number) =>
  Math.min(t, Number.isFinite(v.duration) ? v.duration : t)
function seek(t: number) {
  // The parent echoes v-model on the next render. Seek both decoders now.
  const next = Math.max(0, Math.min(t, props.take.duration))
  position.value = next
  for (const v of [main.value, compare.value])
    if (v?.readyState) v.currentTime = clock(v, next)
}
function load(event: Event) {
  const el = event.currentTarget as HTMLVideoElement
  el.playbackRate = speed.value
  el.currentTime = clock(el, position.value)
}
function pause() {
  generation++
  cancelAnimationFrame(raf)
  main.value?.pause()
  compare.value?.pause()
  playing.value = false
}
function ended() {
  pause()
  position.value = props.take.duration
}
function tick() {
  const v = main.value,
    c = compare.value
  if (!v || v.paused) return
  if (!v.seeking) position.value = v.currentTime
  if (
    c?.readyState &&
    !c.seeking &&
    Math.abs(c.currentTime - position.value) > 0.06
  )
    c.currentTime = clock(c, position.value)
  raf = requestAnimationFrame(tick)
}
async function play() {
  const v = main.value,
    other = compare.value
  if (!v) return
  if (!v.paused || playing.value) {
    pause()
    return
  }
  if (v.ended || position.value >= props.take.duration - 0.001) seek(0)
  const id = ++generation
  try {
    await Promise.all([v.play(), other?.play()])
    if (id !== generation) return
    playing.value = true
    tick()
  } catch {
    if (id === generation) {
      pause()
      error.value = '播放中断，请重新载入样片。'
    }
  }
}
function failed() {
  pause()
  error.value = '样片暂时无法读取，请刷新后重试。'
}
function rate() {
  speed.value = speed.value === 1 ? 0.5 : 1
  for (const v of [main.value, compare.value])
    if (v) v.playbackRate = speed.value
}
function shortcut(e: KeyboardEvent) {
  if (
    e.defaultPrevented ||
    e.isComposing ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    document.querySelector('[aria-modal="true"], [role="menu"], dialog[open]')
  )
    return
  if (
    e.target instanceof Element &&
    e.target.closest(
      'input,textarea,select,[contenteditable="true"],#editor-chat-panel',
    )
  )
    return
  if (e.code === 'Space') {
    if (e.target instanceof Element && e.target.closest('button')) return
    if (!e.repeat) void play()
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight')
    seek(position.value + (e.code === 'ArrowRight' ? 0.25 : -0.25))
  else if (e.key.toLowerCase() === 'm') muted.value = !muted.value
  else if (/^[1-9]$/.test(e.key)) emit('select', Number(e.key) - 1)
  else return
  e.preventDefault()
}
watch(
  () =>
    [props.take.id, props.take.url, props.peer?.id, props.peer?.url] as const,
  () => {
    pause()
    error.value = ''
  },
  { flush: 'pre' },
)
function capture() {
  const el = main.value
  if (!el?.parentElement || el.readyState < 2 || el.seeking)
    throw Error('当前试拍画面尚未就绪。')
  return capturePreviewFrame(
    el.parentElement,
    props.take.start + el.currentTime,
  )
}
function fullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void deck.value?.requestFullscreen()
}
onMounted(() => window.addEventListener('keydown', shortcut))
onBeforeUnmount(() => {
  pause()
  window.removeEventListener('keydown', shortcut)
})
defineExpose({ pause, capture })
</script>

<template>
  <section class="director-player" ref="deck" aria-label="试拍播放器">
    <div class="screens" :class="{ pair: peer }">
      <div v-if="peer" class="screen">
        <video
          v-if="peer.url"
          ref="compare"
          :key="peer.id"
          muted
          playsinline
          preload="auto"
          :src="peer.url"
          @loadedmetadata="load"
          @click="play"
          @error="failed"
        ></video>
        <span class="corner">{{ peerLabel }} · {{ peer.concept }}</span>
      </div>
      <div class="screen">
        <div data-preview-active="true" class="media">
          <video
            v-if="take.url"
            ref="main"
            :key="take.id"
            data-testid="director-player"
            crossorigin="anonymous"
            playsinline
            preload="auto"
            :muted="muted"
            :src="take.url"
            @loadedmetadata="load"
            @error="failed"
            @click="play"
            @ended="ended"
            @pause="main?.paused && pause()"
          ></video>
        </div>
        <span v-if="peer" class="corner"
          >{{ label }} · {{ take.concept }}
          <Volume2 v-if="!muted && take.hasAudio" :size="14"
        /></span>
      </div>
      <div
        v-if="error || !take.url || (peer && !peer.url)"
        role="alert"
        class="media-error"
      >
        {{ error || '缺少可播放的样片。'
        }}<Button @click="emit('reload')">重新载入</Button>
      </div>
    </div>
    <div class="controls">
      <RangeInput
        tone="editor"
        aria-label="试拍播放位置"
        :min="0"
        :max="take.duration"
        :step="0.001"
        :value="position"
        @input="seek(Number(($event.target as HTMLInputElement).value))"
      />
      <div class="transport">
        <IconButton :label="playing ? '暂停试拍' : '播放试拍'" @click="play"
          ><Pause v-if="playing" :size="16" fill="currentColor" /><Play
            v-else
            :size="16"
            fill="currentColor"
        /></IconButton>
        <IconButton label="回到片段开始" @click="seek(0)"
          ><RotateCcw :size="16"
        /></IconButton>
        <span class="clock"
          >{{ formatTimecode(take.start + position) }}
          <span>/ {{ formatTimecode(take.end) }}</span></span
        >
        <Button
          v-if="cue"
          size="sm"
          class="cue"
          @click="seek(cue.at - take.start)"
          ><Focus :size="14" />{{ cue.label }}</Button
        >
        <span class="fill"></span>
        <Button size="sm" aria-label="切换播放速度" @click="rate"
          >{{ speed }}×</Button
        >
        <IconButton
          :label="take.hasAudio ? '切换声音' : '当前样片没有声音'"
          :disabled="!take.hasAudio"
          @click="muted = !muted"
          ><VolumeX v-if="muted || !take.hasAudio" :size="16" /><Volume2
            v-else
            :size="16"
        /></IconButton>
        <IconButton label="切换试拍全屏" @click="fullscreen"
          ><Maximize :size="16"
        /></IconButton>
      </div>
    </div>
  </section>
</template>
<style scoped>
.director-player {
  background: rgb(var(--surface-base));
  border-radius: var(--r-lg);
  box-shadow: 0 0 0 1px var(--stroke-2);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.screens {
  position: relative;
  display: flex;
  aspect-ratio: 2/1;
  max-height: max(
    225px,
    calc(100dvh - var(--editor-chat-height, 120px) - 328px)
  );
  min-height: 0;
}
.screen,
.media,
video {
  display: block;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  object-fit: contain;
  background: rgb(var(--monitor-fs-backdrop-outer));
}
.screen {
  flex: 1;
  position: relative;
}
.video,
.screen video {
  cursor: pointer;
}
.corner,
.media-error {
  background: rgb(var(--monitor-fs-backdrop-outer) / 0.8);
  color: rgb(var(--media-overlay-fg));
  font: var(--font-xxs);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--r-sm);
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  max-width: 88%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}
.media-error {
  inset: 0;
  display: grid;
  place-content: center;
  max-width: none;
  pointer-events: auto;
  white-space: normal;
}
.media-error .ds-button {
  color: inherit;
}
.controls {
  padding: 0 var(--space-4) var(--space-2);
}
.transport {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.clock {
  font: var(--font-code-small);
  white-space: nowrap;
}
.clock span {
  color: rgb(var(--text-3));
}
.fill {
  flex: 1;
}
.cue {
  max-width: 32%;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px var(--stroke-1);
}
.director-player:fullscreen .screens {
  max-height: none;
  aspect-ratio: auto;
  flex: 1;
}
@media (max-width: 880px) {
  .screens.pair {
    flex-direction: column;
    aspect-ratio: 1/1;
    max-height: none;
  }
  .clock span,
  .cue {
    display: none;
  }
  .transport {
    gap: var(--space-1);
  }
}
</style>
