<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue'
import MotionSurface from './MotionSurface.vue'
import { motionTransport } from './motionTransport'
import type { createGallery } from './motionGallery'
import { recipeTiming } from '../../../../../../packages/core/src/editing/reuse/recipe-timing'
const props = defineProps<{
  engine: ReturnType<typeof createGallery>
  id: string
  ratio: number | null
}>()
defineEmits<{ failed: [] }>()
const n = () =>
  props.engine.portFor(props.id)?.frames ??
  recipeTiming(props.id).durationFrames
const { frame, seek, ready, scrubbing } = motionTransport(n, () => false)
let timer: ReturnType<typeof setTimeout>
watch(
  () => [props.ratio, n()],
  () => {
    if (props.ratio === null) return
    scrubbing.value = true
    seek(props.ratio * n())
    clearTimeout(timer)
    timer = setTimeout(() => {
      scrubbing.value = false
    }, 160)
  },
  { immediate: true },
)
onBeforeUnmount(() => clearTimeout(timer))
defineExpose({ frame })
</script>
<template>
  <div class="hover-preview">
    <MotionSurface
      :engine="engine"
      :id="id"
      :frame="frame"
      :fast="scrubbing"
      @present="ready = true"
      @failure="$emit('failed')"
    /><i v-if="ready" :style="{ width: (100 * frame) / n() + '%' }" />
  </div>
</template>
<style scoped>
.hover-preview {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
i {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2px;
  background: white;
  box-shadow: var(--elev-1);
}
</style>
