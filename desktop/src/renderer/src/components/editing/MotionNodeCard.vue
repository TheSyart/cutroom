<script setup lang="ts">
import { ref } from 'vue'
import LinkButton from '../ui/LinkButton.vue'
import { AtSign, ChevronRight, Sparkles } from 'lucide-vue-next'
import type {
  EditingProcessNode,
  MotionCanvasSize,
  ResolvedStructureMotionNode,
} from '@emperor/core/editing'
import { formatTimecode } from './editingViewModel'
import Button from '../ui/Button.vue'
import MotionScopePreview from './MotionScopePreview.vue'

defineProps<{
  motion: ResolvedStructureMotionNode
  process?: EditingProcessNode
  sessionId: string
  revision: number
  canvas: MotionCanvasSize
  draft?: boolean
  expanded: boolean
  agentTarget?: boolean
}>()
const showHistory = ref(false)
const emit = defineEmits<{
  inspect: [motion: ResolvedStructureMotionNode]
  reference: [motion: ResolvedStructureMotionNode]
}>()
</script>

<template>
  <article
    class="motion-node-card"
    :data-agent-target="agentTarget || undefined"
    :data-testid="`tree-motion-${motion.id}`"
  >
    <div class="motion-stage">
      <MotionScopePreview
        :scene="motion.scene"
        :session-id="sessionId"
        :revision="revision"
        :canvas="canvas"
        :draft="draft"
      />
      <LinkButton
        type="button"
        class="motion-open"
        :aria-label="'展开动效 ' + motion.name"
        @click="emit('inspect', motion)"
      />
      <span class="motion-chip"
        ><Sparkles :size="12" aria-hidden="true" />绘制成品</span
      >
      <Button
        size="sm"
        variant="secondary"
        class="motion-ref-btn"
        :data-testid="`tree-motion-ref-${motion.id}`"
        @click.stop="emit('reference', motion)"
        ><AtSign :size="12" aria-hidden="true" />改动效</Button
      >
    </div>
    <LinkButton
      type="button"
      class="motion-foot"
      :aria-expanded="expanded"
      :aria-label="'查看动效构成 ' + motion.name"
      @click="emit('inspect', motion)"
    >
      <span class="motion-name">{{ motion.name }}</span>
      <span class="motion-time"
        >{{ formatTimecode(motion.start) }}
        <ChevronRight :size="12" :class="{ open: expanded }"
      /></span>
    </LinkButton>
    <div v-if="process?.check || process?.history.length" class="motion-check">
      <span v-if="process.check">✓ {{ process.check }}</span>
      <LinkButton
        v-if="process.history.length"
        :aria-expanded="showHistory"
        @click="showHistory = !showHistory"
        >制作记录</LinkButton
      >
      <p v-if="showHistory">{{ process.history.join(' · ') }}</p>
    </div>
  </article>
</template>

<style scoped>
.motion-check {
  padding: 0 var(--space-2-5) var(--space-2);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}
.motion-check button {
  color: rgb(var(--editor-accent));
  margin-left: var(--space-1);
}

.motion-node-card {
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  box-shadow:
    inset 0 0 0 0.5px rgb(var(--editor-motion) / 0.55),
    var(--elev-1);
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow var(--motion-fast) var(--ease-standard);
}

.motion-node-card:hover,
.motion-node-card[data-agent-target] {
  box-shadow:
    0 0 0 1px rgb(var(--editor-motion)),
    var(--elev-1);
}

.motion-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: rgb(var(--editor-stage));
}
.motion-stage :deep(.scope-preview) {
  border-radius: 0;
  isolation: auto;
}
.motion-stage :deep(button.preview-status),
.motion-stage :deep(.expand) {
  z-index: var(--z-raised);
}
.motion-stage :deep(.expand) {
  top: auto;
  bottom: var(--space-1);
}
.motion-open {
  position: absolute;
  inset: 0;
  width: 100%;
}
.motion-foot {
  width: 100%;
}
.motion-chip {
  position: absolute;
  top: var(--space-1-5);
  left: var(--space-1-5);
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-overlay) / 0.86);
  color: rgb(var(--editor-motion));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  pointer-events: none;
}

.motion-ref-btn {
  z-index: var(--z-raised);
  position: absolute;
  top: var(--space-1-5);
  right: var(--space-1-5);
  opacity: 0;
  transition: opacity var(--motion-fast) var(--ease-standard);
}

.motion-node-card:hover .motion-ref-btn,
.motion-node-card:focus-within .motion-ref-btn {
  opacity: 1;
}

.motion-foot {
  padding: var(--space-1-5) var(--space-2-5);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.motion-name {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.motion-time {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  flex: none;
}
.ds-link-button:hover:not(:disabled) {
  text-decoration: none;
}
.motion-time {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.motion-time .open {
  transform: rotate(90deg);
  color: rgb(var(--editor-motion));
}
</style>
