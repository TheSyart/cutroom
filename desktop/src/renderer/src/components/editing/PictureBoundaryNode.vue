<script setup lang="ts">
import { Scissors } from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import { computed } from 'vue'
import { MOTION_FPS, type PictureBoundary } from '@emperor/core/editing'
import PictureBoundaryVideo from './PictureBoundaryVideo.vue'
const props = defineProps<{
  boundary: PictureBoundary
  selected?: boolean
  detail?: boolean
  beforeTitle?: string
  afterTitle?: string
}>()
const emit = defineEmits<{ select: [id: string] }>()
const dissolve = computed(() => props.boundary.transition.kind === 'dissolve')
const seconds = (frames: number) => Number((frames / MOTION_FPS).toFixed(3))
</script>
<template>
  <section
    v-if="detail"
    class="boundary-detail"
    :data-boundary-id="boundary.id"
  >
    <small><Scissors :size="12" />画面交界</small
    ><strong>{{ dissolve ? '叠化转场' : '硬切' }}</strong>
    <span
      >{{ beforeTitle || boundary.before.id }} →
      {{ afterTitle || boundary.after.id }}</span
    >
    <dl>
      <dt>交界时间</dt>
      <dd>{{ seconds(boundary.frame) }} 秒 · 帧 {{ boundary.frame }}</dd>
      <dt>转场时长</dt>
      <dd>{{ seconds(boundary.transition.durationFrames) }} 秒</dd>
    </dl>
  </section>
  <Button
    v-else
    type="button"
    :class="['boundary-node', { dissolve, selected }]"
    :data-boundary-id="boundary.id"
    :data-kind="boundary.transition.kind"
    :aria-pressed="Boolean(selected)"
    :aria-label="`${seconds(boundary.frame)} 秒${dissolve ? '叠化转场' : '硬切'}`"
    @click.stop="emit('select', boundary.id)"
  >
    <template v-if="dissolve"
      ><PictureBoundaryVideo class="boundary-loop" :boundary="boundary" /><span
        ><strong>叠化</strong
        ><small
          >{{ seconds(boundary.transition.durationFrames) }} 秒</small
        ></span
      ></template
    >
    <template v-else><Scissors :size="12" />硬切</template>
  </Button>
</template>
<style scoped>
.boundary-node,
.boundary-detail {
  box-sizing: border-box;
  color: rgb(var(--editor-text));
  background: rgb(var(--editor-panel));
  border: 0.5px solid rgb(var(--editor-line));
}
.boundary-node[data-size] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  height: 23px;
  padding: 0 var(--space-2);
  border-radius: var(--r-full);
  font: inherit;
  font-size: var(--fs-xxxs);
  cursor: pointer;
}
.boundary-node.dissolve {
  width: 145px;
  height: 40px;
  gap: var(--space-2);
  justify-content: flex-start;
  border-radius: var(--r-sm);
  padding: 2px var(--space-1);
  text-align: left;
}
.boundary-loop {
  flex: 0 0 65px;
  height: 32px;
  border-radius: var(--r-xs);
}
.boundary-node small,
.boundary-node strong {
  display: block;
}
.boundary-node small,
.boundary-detail small,
.boundary-detail dt,
.boundary-detail > span {
  color: rgb(var(--editor-muted));
}
.boundary-node.selected,
.boundary-node:focus-visible {
  border-color: rgb(var(--editor-accent));
}
.boundary-detail {
  display: grid;
  gap: var(--space-2);
  align-content: start;
  padding: var(--space-3);
  border-radius: var(--r-md);
  font-size: var(--fs-s);
}
.boundary-detail small {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.boundary-detail strong {
  font-size: var(--fs-base);
}
.boundary-detail dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-1);
  margin: 0;
  font-size: var(--fs-xxs);
}
.boundary-detail dd {
  margin: 0;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
