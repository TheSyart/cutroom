<script setup lang="ts">
import { computed } from 'vue'
import { AtSign, Minimize2 } from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'

export interface PlayerSlotRect {
  x: number
  y: number
  w: number
  h: number
}

const props = defineProps<{
  mode: 'hidden' | 'in-node' | 'fullscreen'
  slotRect: PlayerSlotRect | null
  title: string
  spec?: string
  playing?: boolean
}>()

const emit = defineEmits<{
  close: []
  objects: []
  reference: []
}>()

const hostStyle = computed<Record<string, string>>(() => {
  if (props.mode === 'in-node' && props.slotRect) {
    return {
      left: `${props.slotRect.x}px`,
      top: `${props.slotRect.y}px`,
      width: `${props.slotRect.w}px`,
      height: `${props.slotRect.h}px`,
    }
  }
  return {} as Record<string, string>
})
</script>

<template>
  <div
    class="single-player-host"
    :data-mode="mode"
    :style="hostStyle"
    data-testid="single-player-host"
  >
    <div class="single-player-frame">
      <header
        v-if="mode === 'fullscreen'"
        class="fs-header"
        data-testid="fullscreen-window-header"
      >
        <div class="fs-title-group">
          <span
            class="fs-status-dot"
            :data-live="playing || undefined"
            aria-hidden="true"
          />
          <strong class="fs-title">{{ title }}</strong>
          <span v-if="spec" class="fs-spec-pill" data-testid="fullscreen-spec">
            {{ spec }}
          </span>
        </div>
        <div class="fs-actions" data-glass-host="">
          <LiquidGlassLayer preset="tinted" :swell="false" />
          <Button
            class="fs-pill-btn"
            data-testid="fullscreen-ref-scene"
            @click="emit('reference')"
          >
            <AtSign :size="12" aria-hidden="true" />
            <span>引用当前片段</span>
          </Button>
          <Button
            class="fs-pill-btn"
            data-testid="fullscreen-ref-object"
            @click="emit('objects')"
            >引用对象</Button
          >
          <Button
            class="fs-pill-btn"
            data-testid="fullscreen-close"
            title="退出全屏 (Esc)"
            @click="emit('close')"
          >
            <Minimize2 :size="14" aria-hidden="true" />
            <span>退出全屏</span>
            <span class="fs-kbd">Esc</span>
          </Button>
        </div>
      </header>

      <div class="single-player-body">
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.single-player-host {
  position: absolute;
  z-index: var(--z-sticky);
  pointer-events: auto;
}

.single-player-host[data-mode='hidden'] {
  position: fixed;
  left: 0;
  top: 0;
  transform: translate3d(-100vw, 0, 0);
  width: 320px;
  height: 180px;
  opacity: 0;
  pointer-events: none;
}

.single-player-host[data-mode='in-node'] {
  border-radius: var(--r-md) var(--r-md) 0 0;
  overflow: hidden;
}

.single-player-host[data-mode='fullscreen'] {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  background: radial-gradient(
    ellipse 80% 74% at 50% 48%,
    rgb(var(--monitor-fs-backdrop-inner)) 0%,
    rgb(var(--monitor-fs-backdrop-outer)) 100%
  );
  color: rgb(var(--monitor-fs-text));
  overflow: hidden;
}

.single-player-frame {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.fs-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: var(--z-raised);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3-5) var(--space-5) var(--space-6);
  background: var(--monitor-fs-top-scrim);
  user-select: none;
}

.fs-title-group {
  display: flex;
  align-items: center;
  gap: var(--space-2-5);
  min-width: 0;
}

.fs-status-dot {
  flex: none;
  width: var(--dot-sm);
  height: var(--dot-sm);
  border-radius: var(--r-full);
  background: rgb(var(--monitor-fs-muted) / 0.55);
  transition:
    background-color var(--motion-base) var(--ease-standard),
    box-shadow var(--motion-base) var(--ease-standard);
}

.fs-status-dot[data-live] {
  background: rgb(var(--monitor-fs-accent));
  box-shadow: 0 0 0 3px rgb(var(--monitor-fs-accent) / 0.22);
}

.fs-title {
  font-size: var(--fs-s);
  font-weight: var(--weight-semibold);
  color: rgb(var(--monitor-fs-text));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fs-spec-pill {
  flex: none;
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: var(--monitor-fs-pill-bg);
  color: rgb(var(--monitor-fs-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.fs-actions {
  position: relative;
  padding: var(--space-1);
  border-radius: var(--r-full);
  background: rgb(var(--monitor-fs-panel-raised));
  box-shadow: var(--monitor-fs-pill-shadow);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: none;
}

.fs-actions .ds-button.fs-pill-btn {
  color: rgb(var(--monitor-fs-text));
}
.fs-actions .ds-button.fs-pill-btn:hover:not(:disabled) {
  background: rgb(var(--monitor-fs-selected));
  color: rgb(var(--monitor-fs-text));
}

.fs-kbd {
  padding: 0 var(--space-1);
  border-radius: var(--r-xs);
  background: rgb(var(--monitor-fs-selected) / 0.85);
  color: rgb(var(--monitor-fs-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.single-player-body {
  flex: 1;
  min-height: 0;
  display: flex;
}

.single-player-body :deep(.program-monitor) {
  flex: 1;
}
</style>
