<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { AtSign, Sparkles } from 'lucide-vue-next'
import type { ResolvedStructureMotionNode } from '@emperor/core/editing'
import { desktopMotionFrame } from '../../api/backend'
import { formatTimecode } from './editingViewModel'
import Button from '../ui/Button.vue'

const props = defineProps<{
  motion: ResolvedStructureMotionNode
  sessionId: string
  agentTarget?: boolean
}>()

const emit = defineEmits<{
  play: [motion: ResolvedStructureMotionNode]
  reference: [motion: ResolvedStructureMotionNode]
}>()

const frameCache = new Map<string, string>()
const previewUrl = ref<string | null>(null)
const activeSlot = ref<'start' | 'mid' | 'end'>('mid')

function frameIndexFor(slot: 'start' | 'mid' | 'end'): number {
  const total = Math.max(1, props.motion.durationFrames)
  if (slot === 'start') return Math.min(total - 1, Math.floor(total * 0.12))
  if (slot === 'end') return Math.min(total - 1, Math.floor(total * 0.85))
  return Math.min(total - 1, Math.floor(total * 0.45))
}

async function loadFrame(slot: 'start' | 'mid' | 'end'): Promise<void> {
  const frame = frameIndexFor(slot)
  const key = `${props.sessionId}:${props.motion.id}:${props.motion.durationFrames}:${frame}`
  const cached = frameCache.get(key)
  if (cached) {
    previewUrl.value = cached
    return
  }
  try {
    const dataUrl = await desktopMotionFrame(props.motion.scene, frame, 280, {
      sessionId: props.sessionId,
    })
    if (dataUrl) {
      if (frameCache.size > 48) {
        const oldest = frameCache.keys().next().value
        if (oldest) frameCache.delete(oldest)
      }
      frameCache.set(key, dataUrl)
      if (activeSlot.value === slot) previewUrl.value = dataUrl
    }
  } catch {
    /* Graceful fallback to badge placeholder when renderer bridge is absent (e.g. unit tests) */
  }
}

function onStagePointerMove(event: PointerEvent): void {
  const el = event.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0) return
  const ratio = (event.clientX - rect.left) / rect.width
  const next: 'start' | 'mid' | 'end' =
    ratio < 0.33 ? 'start' : ratio > 0.67 ? 'end' : 'mid'
  if (next !== activeSlot.value) {
    activeSlot.value = next
    void loadFrame(next)
  }
}

function onStagePointerLeave(): void {
  if (activeSlot.value !== 'mid') {
    activeSlot.value = 'mid'
    void loadFrame('mid')
  }
}

onMounted(() => {
  void loadFrame('mid')
})

watch(
  () => [props.sessionId, props.motion.id, props.motion.durationFrames],
  () => {
    activeSlot.value = 'mid'
    void loadFrame('mid')
  },
)
</script>

<template>
  <article
    class="motion-node-card"
    :data-agent-target="agentTarget || undefined"
    :data-testid="`tree-motion-${motion.id}`"
    role="button"
    tabindex="0"
    :aria-label="`跳播动效 ${motion.name}`"
    @click="emit('play', motion)"
    @keydown.enter.prevent="emit('play', motion)"
  >
    <div
      class="motion-stage"
      @pointermove="onStagePointerMove"
      @pointerleave="onStagePointerLeave"
    >
      <img
        v-if="previewUrl"
        class="motion-artwork"
        :src="previewUrl"
        :alt="motion.name"
      />
      <div v-else class="motion-fallback">
        <Sparkles :size="16" aria-hidden="true" />
        <span>{{ motion.name }}</span>
      </div>
      <span class="motion-chip">
        <Sparkles :size="12" aria-hidden="true" />
        绘制成品
      </span>
      <Button
        size="sm"
        variant="secondary"
        class="motion-ref-btn"
        :data-testid="`tree-motion-ref-${motion.id}`"
        @click.stop="emit('reference', motion)"
      >
        <AtSign :size="12" aria-hidden="true" />
        改动效
      </Button>
    </div>
    <div class="motion-foot">
      <span class="motion-name">{{ motion.name }}</span>
      <span class="motion-time">{{ formatTimecode(motion.start) }}</span>
    </div>
  </article>
</template>

<style scoped>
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
  background-color: rgb(var(--editor-stage));
  background-image:
    linear-gradient(45deg, rgb(var(--surface-raised) / 0.35) 25%, transparent 25%),
    linear-gradient(-45deg, rgb(var(--surface-raised) / 0.35) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgb(var(--surface-raised) / 0.35) 75%),
    linear-gradient(-45deg, transparent 75%, rgb(var(--surface-raised) / 0.35) 75%);
  background-size: 14px 14px;
  background-position:
    0 0,
    0 7px,
    7px -7px,
    -7px 0;
  overflow: hidden;
}

.motion-artwork {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.motion-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  padding: var(--space-2);
  color: rgb(var(--editor-motion));
  font-size: var(--fs-xxs);
  text-align: center;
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
</style>
