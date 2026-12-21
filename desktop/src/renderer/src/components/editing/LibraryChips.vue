<script setup lang="ts">
import { computed } from 'vue'
import { LibraryBig, Palette, Video, X } from 'lucide-vue-next'
import Chip from '../ui/Chip.vue'
import {
  pendingShotFor,
  selectShot,
  pendingItemsFor,
  toggleItem,
} from './shotSelection'
import { getMotionStyleById } from './motionStyleCatalog'
import {
  removeSelectedMotionStyle,
  selectedMotionStyleIdsFor,
} from './motionStyleSelection'

const props = defineProps<{ sessionId?: string | null; disabled?: boolean }>()
const shot = computed(() => pendingShotFor(props.sessionId)?.shot)
const styles = computed(() =>
  selectedMotionStyleIdsFor(props.sessionId)
    .map(getMotionStyleById)
    .filter((x) => !!x),
)
</script>

<template>
  <Chip
    v-for="item of pendingItemsFor(sessionId)"
    :key="item.ref.kind + item.ref.id + item.ref.version"
    tone="accent"
    :disabled="disabled"
    :data-testid="'pinned-library-' + item.ref.id"
    :title="'取消暂选 · ' + item.label"
    @click="toggleItem(sessionId, item)"
  >
    <template #icon><LibraryBig :size="14" aria-hidden="true" /></template>
    <span class="library-chip"
      ><span class="library-label">{{ item.label }}</span
      ><X :size="12" aria-hidden="true"
    /></span>
  </Chip>
  <Chip
    v-if="shot"
    tone="accent"
    :disabled="disabled"
    :data-testid="'pinned-shot-' + shot.id"
    :title="'移除本次镜头 · ' + shot.name"
    @click="selectShot(sessionId)"
  >
    <template #icon><Video :size="14" aria-hidden="true" /></template>
    <span class="library-chip"
      >镜头 · {{ shot.name }}<X :size="12" aria-hidden="true"
    /></span>
  </Chip>
  <Chip
    v-for="style in styles"
    :key="style.id"
    tone="accent"
    :disabled="disabled"
    :data-testid="'pinned-motion-style-' + style.id"
    :title="'点击移除动效风格 ' + style.id + ' ' + style.name"
    @click="removeSelectedMotionStyle(sessionId, style.id)"
  >
    <template #icon><Palette :size="14" aria-hidden="true" /></template>
    <span class="library-chip"
      >{{ style.referenceOnly ? '动效' : style.id }} · {{ style.name
      }}<X :size="12" aria-hidden="true"
    /></span>
  </Chip>
</template>
<style scoped>
.library-label {
  max-width: 16em;
  overflow: hidden;
  text-overflow: ellipsis;
}
.library-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  white-space: nowrap;
}
</style>
