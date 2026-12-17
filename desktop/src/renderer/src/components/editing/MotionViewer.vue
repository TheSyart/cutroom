<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import {
  Play,
  Pause,
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import RangeInput from '../ui/RangeInput.vue'
import IconButton from '../ui/IconButton.vue'
import Button from '../ui/Button.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import MotionSurface from './MotionSurface.vue'
import type { createGallery } from './motionGallery'
import { motionTransport } from './motionTransport'
import { recipeTiming } from '../../../../../../packages/core/src/editing/reuse/recipe-timing'
import { desktopBridge } from '../../api/desktopBridge'
const props = defineProps<{
  engine: ReturnType<typeof createGallery>
  id: string
  name: string
  full?: boolean
  suspended?: boolean
}>()
const emit = defineEmits<{ expand: [] }>()
const frameState = defineModel<number>('frame', { required: true })
const paused = defineModel<boolean>('paused', { required: true })
const muted = defineModel<boolean>('muted', { required: true })
const port = computed(() => props.engine.portFor(props.id))
const frames = computed(
  () => port.value?.frames ?? recipeTiming(props.id).durationFrames,
)
const failed = ref(false),
  attempt = ref(0),
  zoom = ref(1),
  x = ref(0),
  y = ref(0),
  view = ref<HTMLElement>()
const { frame, ready, scrubbing, seek, audio } = motionTransport(
  () => frames.value,
  () => paused.value || !!props.suspended || failed.value,
  frameState.value,
)
watch(frame, (f) => (frameState.value = f))
watch(frameState, (f) => {
  if (f !== frame.value) seek(f)
})
const tracks = import.meta.glob<string>(
  '../../../../../../skills/motion-director/recipes/*/beat.wav',
  { eager: true, query: '?url', import: 'default' },
)
const sound = ref(''),
  soundError = ref(false)
watch(
  () => port.value?.audio,
  async (file, _, cleanup) => {
    let active = true,
      url = ''
    cleanup(() => {
      active = false
      if (url) URL.revokeObjectURL(url)
    })
    sound.value = ''
    if (!file) {
      sound.value =
        tracks[
          '../../../../../../skills/motion-director/recipes/' +
            props.id +
            '/beat.wav'
        ] || ''
      return
    }
    try {
      const data = await desktopBridge()?.motionPort?.(props.id, 'audio')
      if (active && data)
        sound.value = url = URL.createObjectURL(
          new Blob([new Uint8Array(data)], {
            type: file.endsWith('wav') ? 'audio/wav' : 'audio/mp4',
          }),
        )
    } catch {
      soundError.value = true
    }
  },
  { immediate: true },
)
function retry() {
  ready.value = false
  failed.value = false
  attempt.value++
}
function toggleSound() {
  const el = audio.value
  if (!el) return
  const nextMuted = !muted.value
  muted.value = nextMuted
  el.muted = nextMuted
  if (!nextMuted && !paused.value) {
    el.currentTime = frame.value / 30
    void el.play().catch(() => (soundError.value = true))
  } else {
    el.pause()
    seek(frame.value)
  }
}
function scale(n: number) {
  zoom.value = Math.max(1, Math.min(4, n))
  x.value = y.value = 0
}
let drag:
  { x: number; y: number; dx: number; dy: number; frame: number } | undefined
function start(e: PointerEvent) {
  if (e.button !== 0) return
  view.value?.setPointerCapture(e.pointerId)
  drag = {
    x: e.clientX,
    y: e.clientY,
    dx: x.value,
    dy: y.value,
    frame: frame.value,
  }
  scrubbing.value = zoom.value === 1
}
function move(e: PointerEvent) {
  if (!drag || !view.value) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y,
    w = view.value.clientWidth,
    h = view.value.clientHeight
  const clamp = (v: number, d: number) => Math.max(-d, Math.min(v, d))
  if (zoom.value === 1) seek(drag.frame + (dx / w) * frames.value)
  else {
    x.value = clamp(drag.dx + dx, (w * (zoom.value - 1)) / 2)
    y.value = clamp(drag.dy + dy, (h * (zoom.value - 1)) / 2)
  }
}
function end() {
  drag = undefined
  scrubbing.value = false
}
const events = ['pointerup', 'pointercancel', 'blur', 'resize']
onMounted(() => events.forEach((n) => window.addEventListener(n, end)))
onBeforeUnmount(() => events.forEach((n) => window.removeEventListener(n, end)))
const clock = (n: number) =>
  new Date((n / 30) * 1000).toISOString().slice(14, 19)
</script>
<template>
  <div class="viewer" :class="{ large: full }" :data-preview-id="id">
    <div
      class="preview"
      ref="view"
      :class="{ pan: zoom > 1 }"
      @pointerdown="start"
      @pointermove="move"
      @lostpointercapture="end"
    >
      <div
        class="plane"
        :style="{
          width: zoom * 100 + '%',
          transform: 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px)',
        }"
      >
        <MotionSurface
          v-if="!failed"
          :key="attempt"
          :engine="engine"
          :id="id"
          :frame="frame"
          :fast="scrubbing"
          @present="ready = true"
          @failure="failed = true"
        />
      </div>
      <div v-if="!ready || failed" class="notice" @pointerdown.stop>
        <template v-if="failed"
          >{{ id }}
          {{
            port?.unavailable
              ? '本地动效包缺失或校验失败，请恢复后重启'
              : '加载失败'
          }}
          <Button size="sm" @click="retry">重试</Button></template
        >
        <template v-else>正在加载 {{ id }}</template>
      </div>
    </div>
    <div class="transport" data-glass-host="">
      <LiquidGlassLayer preset="card" />
      <RangeInput
        aria-label="预览进度"
        min="0"
        :max="frames - 1"
        :value="frame"
        @pointerdown="scrubbing = true"
        @input="seek(Number(($event.target as HTMLInputElement).value))"
      />
      <div class="keys">
        <IconButton
          :label="paused ? '播放预览' : '暂停预览'"
          :tooltip="false"
          shape="circle"
          @click="paused = !paused"
          ><Play v-if="paused" :size="14" /><Pause v-else :size="14"
        /></IconButton>
        <span>{{ clock(frame) }} / {{ clock(frames) }}</span>
        <IconButton
          v-if="sound"
          :label="muted ? '开启声音' : '静音'"
          :tooltip="false"
          @click="toggleSound"
          ><VolumeX v-if="muted" :size="14" /><Volume2 v-else :size="14"
        /></IconButton>
        <IconButton label="缩小" :tooltip="false" @click="scale(zoom - 0.5)"
          ><Minus :size="14"
        /></IconButton>
        <Button size="sm" aria-label="适合窗口" @click="scale(1)">{{
          zoom === 1 ? '适合' : zoom + '×'
        }}</Button>
        <IconButton label="放大" :tooltip="false" @click="scale(zoom + 0.5)"
          ><Plus :size="14"
        /></IconButton>
        <IconButton
          :label="full ? '退出全屏' : '全屏预览'"
          :tooltip="false"
          @click="emit('expand')"
          ><Minimize2 v-if="full" :size="16" /><Maximize2 v-else :size="16"
        /></IconButton>
      </div>
    </div>
    <audio
      v-if="sound"
      ref="audio"
      :src="sound"
      :muted="muted"
      loop
      preload="auto"
      @loadedmetadata="seek(frame)"
      @error="soundError = true"
    />
    <small v-if="soundError">音轨暂不可用</small>
  </div>
</template>
<style scoped>
.viewer {
  display: grid;
  gap: var(--space-2-5);
  margin: var(--space-3-5) 0;
  min-width: 0;
}
.preview {
  width: 100%;
  aspect-ratio: 16/9;
  position: relative;
  overflow: hidden;
  background: rgb(var(--surface-canvas));
  cursor: ew-resize;
  touch-action: none;
  user-select: none;
  border-radius: var(--r-sm);
}
.pan {
  cursor: grab;
}
.pan:active {
  cursor: grabbing;
}
.plane {
  position: absolute;
  left: 50%;
  top: 50%;
}
.notice {
  position: absolute;
  inset: 0;
  display: flex;
  gap: var(--space-2);
  align-items: center;
  justify-content: center;
  color: rgb(var(--text-1));
  font-size: var(--fs-xs);
}
.transport {
  position: relative;
  isolation: isolate;
  border-radius: var(--r-lg);
  padding: var(--space-2) var(--space-2-5);
  background: var(--editor-library-soft);
}
.transport :deep(input) {
  width: 100%;
}
.keys {
  display: flex;
  align-items: center;
  gap: var(--space-0-5);
  position: relative;
  flex-wrap: wrap;
}
.keys span {
  font: 11px monospace;
  margin-right: auto;
}
.large {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: var(--space-3-5);
  height: 100%;
  margin: 0;
}
.large .preview {
  width: min(100%, calc((100dvh - 145px) * 16 / 9));
  flex: none;
}
.large .transport {
  width: min(750px, 95%);
  background: var(--editor-library-bg, rgb(var(--surface-raised)));
}
</style>
