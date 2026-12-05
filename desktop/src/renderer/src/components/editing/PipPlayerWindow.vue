<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { AtSign, GripHorizontal, X } from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'

export interface PipSlotRect {
  x: number
  y: number
  w: number
  h: number
}

const MIN_PIP_WIDTH = 320
const MAX_PIP_WIDTH = 760
const PIP_CHROME_HEIGHT = 96

const props = defineProps<{
  mode: 'hidden' | 'in-node' | 'pip'
  slotRect: PipSlotRect | null
  title: string
}>()

const emit = defineEmits<{
  close: []
  reference: []
}>()

const pipLeft = ref(420)
const pipTop = ref(84)
const pipWidth = ref(460)
const dragging = ref(false)
const resizing = ref(false)

let cleanupDrag: (() => void) | null = null

function clampPipPosition(left: number, top: number, width: number) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900
  const height = Math.round((width * 9) / 16) + PIP_CHROME_HEIGHT
  const maxLeft = Math.max(12, vw - width - 12)
  const maxTop = Math.max(52, vh - height - 12)
  return {
    left: Math.round(Math.min(maxLeft, Math.max(12, left))),
    top: Math.round(Math.min(maxTop, Math.max(52, top))),
  }
}

function startDrag(event: PointerEvent): void {
  if (props.mode !== 'pip') return
  const target = event.target as HTMLElement | null
  if (target?.closest('button')) return
  event.preventDefault()
  const originLeft = pipLeft.value
  const originTop = pipTop.value
  const startX = event.clientX
  const startY = event.clientY
  dragging.value = true

  const onMove = (ev: PointerEvent) => {
    const next = clampPipPosition(
      originLeft + (ev.clientX - startX),
      originTop + (ev.clientY - startY),
      pipWidth.value,
    )
    pipLeft.value = next.left
    pipTop.value = next.top
  }
  const onUp = () => {
    dragging.value = false
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    cleanupDrag = null
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  cleanupDrag = onUp
}

function startResize(event: PointerEvent): void {
  if (props.mode !== 'pip') return
  event.preventDefault()
  event.stopPropagation()
  const startX = event.clientX
  const startW = pipWidth.value
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440
  const maxAllowed = Math.min(
    MAX_PIP_WIDTH,
    Math.max(MIN_PIP_WIDTH, vw - pipLeft.value - 12),
  )
  resizing.value = true

  const onMove = (ev: PointerEvent) => {
    const nextW = Math.round(
      Math.min(
        maxAllowed,
        Math.max(MIN_PIP_WIDTH, startW + (ev.clientX - startX)),
      ),
    )
    pipWidth.value = nextW
  }
  const onUp = () => {
    resizing.value = false
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    cleanupDrag = null
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  cleanupDrag = onUp
}

onBeforeUnmount(() => {
  cleanupDrag?.()
})

const hostStyle = computed<Record<string, string>>(() => {
  if (props.mode === 'in-node' && props.slotRect) {
    return {
      left: `${props.slotRect.x}px`,
      top: `${props.slotRect.y}px`,
      width: `${props.slotRect.w}px`,
      height: `${props.slotRect.h}px`,
    }
  }
  if (props.mode === 'pip') {
    const pos = clampPipPosition(pipLeft.value, pipTop.value, pipWidth.value)
    const stageH = Math.round((pipWidth.value * 9) / 16)
    return {
      left: `${pos.left}px`,
      top: `${pos.top}px`,
      width: `${pipWidth.value}px`,
      height: `${stageH + PIP_CHROME_HEIGHT}px`,
    }
  }
  return {} as Record<string, string>
})
</script>

<template>
  <div
    class="single-player-host"
    :data-mode="mode"
    :data-dragging="dragging || undefined"
    :data-resizing="resizing || undefined"
    :style="hostStyle"
    data-testid="single-player-host"
  >
    <div class="single-player-frame">
      <header
        v-if="mode === 'pip'"
        class="pip-header"
        data-testid="pip-window-header"
        @pointerdown="startDrag"
      >
        <div class="pip-title-group">
          <GripHorizontal :size="14" class="pip-grip" aria-hidden="true" />
          <strong class="pip-title">{{ title }}</strong>
          <span class="pip-size-tag" data-testid="pip-size-tag"
            >{{ pipWidth }}px</span
          >
        </div>
        <div class="pip-actions">
          <slot name="pip-extra" />
          <Button
            size="sm"
            variant="ghost"
            data-testid="pip-ref-scene"
            @click="emit('reference')"
          >
            <AtSign :size="12" aria-hidden="true" />
            引用
          </Button>
          <IconButton
            size="sm"
            label="关闭画中画"
            data-testid="pip-close"
            @click="emit('close')"
          >
            <X :size="14" />
          </IconButton>
        </div>
      </header>

      <div class="single-player-body">
        <slot />
      </div>

      <div
        v-if="mode === 'pip'"
        class="pip-resize-handle"
        role="separator"
        aria-label="缩放画中画窗口"
        :aria-valuemin="MIN_PIP_WIDTH"
        :aria-valuemax="MAX_PIP_WIDTH"
        :aria-valuenow="pipWidth"
        data-testid="pip-resize-handle"
        @pointerdown="startResize"
      />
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

.single-player-host[data-mode='pip'] {
  position: fixed;
  z-index: var(--z-modal);
  border-radius: var(--r-lg);
  background: rgb(var(--surface-base));
  box-shadow:
    var(--elev-3),
    0 0 0 1px rgb(var(--editor-accent) / 0.55);
  overflow: hidden;
}

.single-player-frame {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.pip-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1-5) var(--space-2-5);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 -0.5px 0 var(--stroke-2);
  cursor: grab;
  user-select: none;
  flex: none;
}

.single-player-host[data-dragging] .pip-header {
  cursor: grabbing;
}

.pip-title-group {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  min-width: 0;
}

.pip-grip {
  color: rgb(var(--text-3));
  flex: none;
}

.pip-title {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pip-size-tag {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  flex: none;
}

.pip-actions {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  flex: none;
}

.single-player-body {
  flex: 1;
  min-height: 0;
  display: flex;
}

.single-player-body :deep(.program-monitor) {
  flex: 1;
}

.pip-resize-handle {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 18px;
  height: 18px;
  cursor: nwse-resize;
  z-index: var(--z-raised);
  display: grid;
  place-items: center;
}

.pip-resize-handle::after {
  content: '';
  width: 8px;
  height: 8px;
  border-right: 2px solid rgb(var(--editor-accent));
  border-bottom: 2px solid rgb(var(--editor-accent));
  border-radius: 0 0 2px 0;
}
</style>
