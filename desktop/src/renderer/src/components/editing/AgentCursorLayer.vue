<script setup lang="ts">
import { computed } from 'vue'
import type { VideoAgentActivityEvent } from '@emperor/core/editing'
import { resolveExternalMcpIdentity } from '../../model/mcpClientIdentity'

const props = defineProps<{
  activity: VideoAgentActivityEvent | null
  targetRect: { x: number; y: number; w: number; h: number } | null
  canvasWidth: number
}>()

const visible = computed(() => Boolean(props.activity && props.targetRect))
const displayAgentLabel = computed(() => {
  const act = props.activity
  if (!act) return ''
  if (act.origin === 'external_mcp' || act.source === 'external_mcp') {
    return (
      resolveExternalMcpIdentity({ agentLabel: act.agentLabel })?.displayName ||
      act.agentLabel
    )
  }
  return act.agentLabel
})

const cursorStyle = computed(() => {
  const rect = props.targetRect
  if (!rect) return { transform: 'translate3d(0px, 0px, 0px)' }
  const estimatedPillWidth = 220
  const maxX = Math.max(24, props.canvasWidth - estimatedPillWidth - 12)
  const x = Math.min(Math.round(rect.x + rect.w * 0.36), maxX)
  const y = Math.round(rect.y + Math.min(rect.h * 0.42, 42))
  return {
    transform: `translate3d(${x}px, ${y}px, 0px)`,
  }
})
</script>

<template>
  <div
    class="agent-cursor-layer"
    aria-hidden="true"
    data-testid="agent-cursor-layer"
  >
    <div
      class="ai-cursor"
      :data-visible="visible || undefined"
      :style="cursorStyle"
      data-testid="agent-live-cursor"
    >
      <span class="ai-cursor-ring" />
      <svg class="ai-cursor-pointer" viewBox="0 0 20 20">
        <path
          d="M3.2 2.4 L16.2 9.4 L10.2 11.2 L8.2 17.2 Z"
          class="ai-cursor-arrow"
          stroke-width="1.2"
          stroke-linejoin="round"
        />
      </svg>
      <div v-if="activity" class="ai-cursor-pill">
        <span class="ai-cursor-name">{{ displayAgentLabel }}</span>
        <span class="ai-cursor-action"
          >{{ activity.actionLabel
          }}{{
            activity.phase === 'done'
              ? activity.status === 'cancelled'
                ? ' · 已取消'
                : activity.isError
                  ? ' · 失败'
                  : ' · 完成'
              : ''
          }}</span
        >
      </div>
    </div>
  </div>
</template>

<style scoped>
.agent-cursor-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: var(--z-overlay);
  overflow: visible;
}

.ai-cursor {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  opacity: 0;
  will-change: transform, opacity;
  transition:
    transform var(--motion-slow) var(--ease-out),
    opacity var(--motion-base) var(--ease-standard);
}

.ai-cursor[data-visible] {
  opacity: 1;
}

.ai-cursor-pointer {
  width: 18px;
  height: 18px;
  flex: none;
  filter: drop-shadow(0 3px 8px rgb(0 0 0 / 0.45));
}

.ai-cursor-arrow {
  fill: rgb(var(--ai-live));
  stroke: rgb(var(--ai-live-ink));
}

.ai-cursor-pill {
  margin-top: var(--space-2-5);
  padding: var(--space-1) var(--space-2-5) var(--space-1) var(--space-2);
  border-radius: var(--r-full);
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  background: linear-gradient(
    135deg,
    rgb(var(--ai-live)),
    rgb(var(--ai-live-2))
  );
  color: rgb(var(--ai-live-ink));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
  box-shadow:
    0 4px 16px rgb(var(--ai-live) / 0.35),
    var(--elev-2);
}

.ai-cursor-action {
  font-weight: var(--weight-medium);
  padding-left: var(--space-1-5);
  box-shadow: inset 0.5px 0 0 var(--stroke-inverted);
}

.ai-cursor-ring {
  position: absolute;
  left: calc(var(--space-1-5) * -1);
  top: calc(var(--space-1-5) * -1);
  width: 20px;
  height: 20px;
  border-radius: var(--r-full);
  box-shadow: inset 0 0 0 1.5px rgb(var(--ai-live));
  opacity: 0;
}

.ai-cursor[data-visible] .ai-cursor-ring {
  animation: cursor-pulse 1.4s var(--ease-out) infinite;
}

@keyframes cursor-pulse {
  0% {
    opacity: 0.78;
    transform: scale(0.5);
  }
  100% {
    opacity: 0;
    transform: scale(1.9);
  }
}
</style>
