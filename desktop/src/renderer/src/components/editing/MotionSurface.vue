<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import type { createGallery } from './motionGallery'
const props = defineProps<{
  engine: ReturnType<typeof createGallery>
  id: string
  frame: number
  fast?: boolean
}>()
const emit = defineEmits<{ present: [frame: number]; failure: [] }>()
const canvas = ref<HTMLCanvasElement>(),
  box = ref<HTMLElement>()
let port: ReturnType<typeof props.engine.mountPort> | undefined
const mode = ref<'pending' | 'native' | 'port'>('pending')
let alive = true,
  ready = false,
  busy = false,
  dirty = false,
  width = 480
let timer: ReturnType<typeof setTimeout>
let observer: ResizeObserver | undefined
function failed() {
  if (alive) emit('failure')
}
function presented(f: number) {
  if (!alive || !box.value) return
  clearTimeout(timer)
  box.value.dataset.renderedFrame = String(f)
  box.value.dataset.renderedId = props.id
  emit('present', f)
}
async function draw() {
  dirty = true
  if (!ready || !alive || busy) return
  const f = props.frame
  dirty = false
  if (mode.value === 'port') {
    port?.draw()
    return
  }
  const c = canvas.value
  if (!c) return
  busy = true
  try {
    const w = Math.max(
      160,
      Math.min(
        3840,
        Math.round(width * devicePixelRatio * (props.fast ? 0.5 : 1)),
      ),
    )
    if (c.width !== w) {
      c.width = w
      c.height = Math.round((w * 9) / 16)
    }
    await props.engine.render(c, props.id, f, 1, true)
    presented(f)
  } catch {
    failed()
  } finally {
    busy = false
    if (dirty) void draw()
  }
}
function resize() {
  width = box.value?.clientWidth || 480
  void draw()
}
onMounted(async () => {
  if (typeof ResizeObserver === 'undefined') return
  timer = setTimeout(failed, 45000)
  try {
    await props.engine.ready
    if (!alive) return
    if (props.engine.portFor(props.id)?.unavailable) return failed()
    mode.value = props.engine.portFor(props.id) ? 'port' : 'native'
    if (mode.value === 'port')
      port = props.engine.mountPort(props.id, {
        el: box.value!,
        frame: () => props.frame,
        present: presented,
        fail: failed,
      })
    ready = true
    observer = new ResizeObserver(resize)
    observer.observe(box.value!)
  } catch {
    failed()
  }
})
watch(() => [props.frame, props.fast], draw, { flush: 'post' })
onBeforeUnmount(() => {
  alive = false
  clearTimeout(timer)
  observer?.disconnect()
  port?.release()
})
</script>
<template>
  <div ref="box" class="motion-surface" :data-mode="mode">
    <canvas
      v-if="mode === 'native'"
      ref="canvas"
      :data-style-id="id"
      :aria-label="id + ' 实时动效'"
    />
  </div>
</template>
<style scoped>
.motion-surface {
  position: relative;
  width: 100%;
  aspect-ratio: 16/9;
  overflow: hidden;
  pointer-events: none;
}
canvas,
:deep(iframe) {
  display: block;
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  border: 0;
}
:deep(iframe) {
  width: 1920px;
  height: 1080px;
  transform-origin: 0 0;
}
</style>
