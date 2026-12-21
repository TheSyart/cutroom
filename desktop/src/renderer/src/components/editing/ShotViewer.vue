<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Shot } from 'virtual:cutroom-shots'
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Spline,
} from 'lucide-vue-next'
import { useReducedMotion } from '../../composables/useReducedMotion'
import IconButton from '../ui/IconButton.vue'
import Button from '../ui/Button.vue'
import RangeInput from '../ui/RangeInput.vue'

const props = defineProps<{ shot: Shot; active: boolean }>()
const expanded = defineModel<boolean>('expanded', { required: true })
const video = ref<HTMLVideoElement>()
const playing = ref(false)
const failed = ref(false)
const reduced = useReducedMotion()
const progress = ref(0)
const showPath = ref(true)
const frame = computed(() => {
  const frames = props.shot.diagram?.frames
  if (!frames?.length) return [0, 0, 0, 0]
  return frames[
    Math.min(
      frames.length - 1,
      Math.round(progress.value * (frames.length - 1)),
    )
  ]
})
const spread = computed(() => Math.tan((frame.value[3] * Math.PI) / 360) * 29)
let pending: number | undefined
function stopSync() {
  if (pending !== undefined) video.value?.cancelVideoFrameCallback?.(pending)
  pending = undefined
}
function sync(time?: number) {
  const el = video.value
  if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return
  progress.value = Math.min(
    1,
    Math.max(0, (time ?? el.currentTime) / el.duration),
  )
}
// Track the presented frame, including paused seeks. timeupdate alone can trail the subject.
function watchFrame() {
  const el = video.value
  if (
    !el ||
    pending !== undefined ||
    !playing.value ||
    !el.requestVideoFrameCallback
  )
    return
  pending = el.requestVideoFrameCallback((_, info) => {
    pending = undefined
    if (el !== video.value) return
    sync(info.mediaTime)
    watchFrame()
  })
}
function onPlay() {
  playing.value = true
  watchFrame()
}
function onPause() {
  playing.value = false
  stopSync()
  sync()
}
function start() {
  const el = video.value
  if (el && props.active) void el.play()?.catch(() => {})
}
function autoplay() {
  if (!reduced.value) start()
}
function toggle() {
  if (video.value?.paused) start()
  else video.value?.pause()
}
function replay() {
  if (!video.value) return
  if (failed.value) {
    failed.value = false
    video.value.load()
  } else video.value.currentTime = 0
  start()
}
function seek(e: Event) {
  const el = video.value
  if (!el || !Number.isFinite(el.duration)) return
  progress.value = (e.target as HTMLInputElement).valueAsNumber
  el.currentTime = progress.value * el.duration
}
watch(
  () => props.shot.id,
  () => {
    stopSync()
    playing.value = false
    progress.value = 0
    failed.value = false
  },
)
watch([reduced, () => props.active], () => {
  if (reduced.value || !props.active) video.value?.pause()
  else start()
})
onBeforeUnmount(stopSync)
</script>
<template>
  <div class="shot-viewer">
    <div class="shot-screen">
      <video
        ref="video"
        :key="shot.id"
        :src="'/shot-library/' + shot.id + '.mp4'"
        :poster="'/shot-library/' + shot.id + '.jpg'"
        muted
        loop
        playsinline
        :preload="active ? 'auto' : 'none'"
        :aria-label="shot.name + (shot.spatial ? '白模演示' : '镜头演示')"
        @loadeddata="autoplay"
        @play="onPlay"
        @pause="onPause"
        @seeked="sync()"
        @timeupdate="pending === undefined && sync()"
        @click="toggle"
        @error="failed = true"
      />
      <Button class="shot-center" v-if="failed" @click="replay"
        >预览加载失败，重试</Button
      >
      <IconButton
        v-else-if="!playing"
        class="shot-center"
        label="播放预览"
        size="lg"
        shape="circle"
        @click="start"
        ><Play
      /></IconButton>
      <div
        v-if="shot.diagram && showPath && !failed"
        class="shot-map"
        data-testid="shot-diagram"
      >
        <svg viewBox="0 0 160 106" aria-hidden="true">
          <defs>
            <pattern
              id="shot-dots"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="5" cy="5" r=".75" fill="currentColor" opacity=".22" />
            </pattern>
          </defs>
          <rect width="160" height="106" fill="url(#shot-dots)" />
          <polyline
            :points="shot.diagram.path"
            fill="none"
            stroke="currentColor"
            stroke-width="1.55"
            stroke-opacity=".57"
          />
          <circle
            v-if="frame.length === 6"
            :cx="frame[4]"
            :cy="frame[5]"
            r="5"
            fill="currentColor"
            opacity=".66"
          />
          <g
            :transform="
              'translate(' +
              frame[0] +
              ' ' +
              frame[1] +
              ') rotate(' +
              frame[2] +
              ')'
            "
            fill="currentColor"
          >
            <path
              :d="'M 3 0 L 29 ' + spread + ' L 29 ' + -spread + ' Z'"
              opacity=".22"
            />
            <rect x="-5" y="-4" width="8" height="8" rx="1.8" />
            <path d="M 4 -2 L 8 -5 L 8 5 L 4 2 Z" />
          </g>
        </svg>
        <span>{{ shot.diagram.view }}</span>
      </div>
    </div>
    <div class="shot-controls">
      <IconButton
        :label="playing ? '暂停' : '播放'"
        :disabled="failed"
        @click="toggle"
        ><Pause v-if="playing" /><Play v-else
      /></IconButton>
      <IconButton label="重播" @click="replay"><RotateCcw /></IconButton>
      <RangeInput
        class="shot-progress"
        tone="editor"
        min="0"
        max="1"
        step=".001"
        :value="progress"
        :disabled="failed"
        aria-label="预览进度"
        @input="seek"
      />
      <Button
        v-if="shot.diagram"
        :aria-pressed="showPath"
        size="sm"
        class="shot-path"
        @click="showPath = !showPath"
        ><Spline />轨迹</Button
      >
      <IconButton
        :label="expanded ? '缩小' : '放大'"
        @click="expanded = !expanded"
        ><Minimize v-if="expanded" /><Maximize v-else
      /></IconButton>
    </div>
  </div>
</template>
<style scoped>
.shot-screen {
  position: relative;
  overflow: hidden;
  border-radius: var(--r-md);
  aspect-ratio: 16/9;
  background: var(--editor-library-preview);
}
.shot-screen video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  cursor: pointer;
}
.shot-screen .shot-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: var(--editor-library-preview-ink);
  background: var(--editor-library-preview);
}
.shot-map {
  position: absolute;
  right: 2.5%;
  bottom: 4%;
  width: clamp(78px, 27%, 184px);
  background: rgb(var(--surface-base) / 0.92);
  color: rgb(var(--text-1));
  border: 0.5px solid var(--editor-library-line);
  border-radius: var(--r-sm);
  pointer-events: none;
}
.shot-map svg {
  width: 100%;
  height: auto;
  display: block;
  stroke: none;
}
.shot-map span {
  position: absolute;
  bottom: var(--space-0-5);
  left: var(--space-1-5);
  font-size: var(--fs-xxxs);
  color: var(--editor-library-sub);
}
.shot-controls {
  display: flex;
  gap: var(--space-1);
  align-items: center;
  margin-top: var(--space-2);
}
.shot-controls .shot-progress {
  flex: 1;
  min-width: 28px;
  accent-color: var(--editor-library-ink);
  cursor: pointer;
}
.shot-controls .shot-path {
  padding-inline: var(--space-2);
  font-size: var(--fs-xs);
  gap: var(--space-1);
}
.shot-path[aria-pressed='true'] {
  background: var(--editor-library-soft);
  color: var(--editor-library-control);
}
@media (prefers-reduced-transparency: reduce) {
  .shot-map {
    background: var(--editor-library-surface);
  }
}
</style>
