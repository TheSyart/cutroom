<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Maximize2 } from 'lucide-vue-next'
import {
  motionFrameAt,
  motionVisualParts,
  hasStationaryLegacyDiskPart,
  type MotionCanvasSize,
  type MotionScene,
} from '@emperor/core/editing'
import { renderMotionFrame, readyMotionFrame } from './motionFrame'
import { enlargedMotionCard, queueMotionCardFrame } from './motionCardQueue'
import IconButton from '../ui/IconButton.vue'
import Button from '../ui/Button.vue'
import Modal from '../ui/Modal.vue'

const props = defineProps<{
  scene: MotionScene
  sessionId: string
  revision: number
  objectId?: string
  label?: string
  partId?: string
  scene3dPartId?: string
  canvas?: MotionCanvasSize
  draft?: boolean
  compact?: boolean
  range?: { start: number; end: number }
  paused?: boolean
}>()
const stage = ref<HTMLElement>()
const enlarged = ref(false)
const cardId = Symbol('motion preview')
watch(
  enlarged,
  (open) => {
    if (open) enlargedMotionCard.value = cardId
    else if (enlargedMotionCard.value === cardId)
      enlargedMotionCard.value = undefined
  },
  { flush: 'sync' },
)
const visible = ref(false)
const poster = ref('')
const source = ref('')
const error = ref('')
const retry = ref(0)
const drawnFrame = ref<number>()
const scopedScene = computed(() => {
  const scene = props.scene,
    id = props.scene3dPartId
  if (!id || !scene.scene3d) return scene
  const byId = new Map(scene.scene3d.parts.map((p) => [p.id, p]))
  const parts = scene.scene3d.parts.map((part) => {
    let ancestor = part
    while (ancestor.id !== id && ancestor.parentId)
      ancestor = byId.get(ancestor.parentId)!
    if (ancestor.id === id) return part
    // Preserve transform ancestors and dependency clocks while isolating geometry.
    return { ...part, geometry: undefined, material: undefined }
  })
  return { ...scene, objects: [], scene3d: { ...scene.scene3d, parts } }
})
const object = computed(() =>
  props.scene.objects.find((o) => o.id === props.objectId),
)
const part = computed(
  () =>
    object.value &&
    motionVisualParts(object.value, props.scene).find(
      (p) => p.id === props.partId,
    ),
)
const title = computed(
  () =>
    props.label ?? part.value?.name ?? object.value?.name ?? props.scene.name,
)
// Keep cutouts legible on the color actually used by this scene in the film.
const matte = computed(() => {
  const color = props.scene.background ?? props.scene.designBrief?.palette?.[0]
  return color && /^#[0-9a-f]{3,8}$/i.test(color) ? color : undefined
})
const documentVisible = ref(true)
const reduced = ref(false)
let observer: IntersectionObserver | undefined
let media: MediaQueryList | undefined

function syncVisibility() {
  documentVisible.value = document.visibilityState !== 'hidden'
  reduced.value = media?.matches ?? false
}
onMounted(() => {
  media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  syncVisibility()
  media?.addEventListener('change', syncVisibility)
  document.addEventListener('visibilitychange', syncVisibility)
  if (typeof IntersectionObserver === 'undefined') visible.value = true
  else {
    observer = new IntersectionObserver(([entry]) => {
      visible.value = !!entry?.isIntersecting
    })
    if (stage.value) observer.observe(stage.value)
  }
})
onBeforeUnmount(() => {
  if (enlargedMotionCard.value === cardId) enlargedMotionCard.value = undefined
  observer?.disconnect()
  media?.removeEventListener('change', syncVisibility)
  document.removeEventListener('visibilitychange', syncVisibility)
})

watch(
  () =>
    [
      props.scene,
      props.scene.version,
      props.range?.start,
      props.range?.end,
      props.sessionId,
      props.revision,
      props.objectId,
      props.partId,
      props.scene3dPartId,
      props.canvas?.width,
      props.canvas?.height,
      props.draft,
    ] as const,
  () => {
    poster.value = ''
    source.value = ''
    error.value = ''
  },
  { flush: 'sync' },
)

watch(
  () =>
    [
      props.scene,
      props.scene.version,
      props.range?.start,
      props.range?.end,
      props.sessionId,
      props.revision,
      props.objectId,
      props.partId,
      props.scene3dPartId,
      props.canvas?.width,
      props.canvas?.height,
      props.draft,
      enlarged.value,
      visible.value,
      documentVisible.value,
      reduced.value,
      retry.value,
      props.paused,
      enlargedMotionCard.value,
    ] as const,
  async (_, __, cleanup) => {
    let active = true
    let timer: ReturnType<typeof setTimeout>
    cleanup(() => {
      active = false
      clearTimeout(timer)
    })
    if (
      (!visible.value && !enlarged.value) ||
      !documentVisible.value ||
      props.paused ||
      (enlargedMotionCard.value && enlargedMotionCard.value !== cardId)
    )
      return
    const scene = scopedScene.value
    const item = object.value
    if ((props.objectId && !item) || (props.partId && !part.value)) {
      error.value = '预览目标已不存在。'
      return
    }
    const width = enlarged.value ? 860 : props.compact ? 160 : 288
    const opts = {
      sessionId: props.sessionId,
      draft: props.draft,
      canvas: props.canvas,
      previewScope: props.objectId
        ? { objectId: props.objectId, partId: props.partId }
        : undefined,
      cacheScope: JSON.stringify([
        'structure-card',
        props.scene3dPartId,
        props.revision,
        !!props.draft,
      ]),
    }
    const first = props.range
      ? Math.min(
          scene.durationFrames - 1,
          Math.max(
            0,
            Math.ceil(props.range.start * 30 - 1e-6) - scene.startFrame,
          ),
        )
      : 0
    const last = props.range
      ? Math.min(
          scene.durationFrames,
          Math.ceil(props.range.end * 30 - 1e-6) - scene.startFrame,
        )
      : scene.durationFrames
    const at = (offset: number) =>
      motionFrameAt(scene, (scene.startFrame + first + offset) / 30) ??
      scene.sourceInFrame
    const total = Math.max(1, last - first)
    const cueAt = (value: number | string) =>
      typeof value === 'number'
        ? value
        : ((
            item?.cues?.find((c) => c.key === value) ??
            scene.cues?.find((c) => c.key === value)
          )?.localTime ?? 0)
    // Static text cards show the settled type immediately, including late cue labels.
    const enterEnd = item?.enter
      ? cueAt(item.enter.at) + (item.enter.duration ?? 0.42)
      : 0
    const exitAt = item?.exit ? cueAt(item.exit.at) : Infinity
    const rate = scene.playback?.rate ?? 1
    const still = Math.min(
      total - 1,
      Math.max(
        0,
        Math.min(
          Math.floor((exitAt * 30) / rate) - 1,
          Math.max(Math.ceil((enterEnd * 30) / rate), Math.floor(total * 0.55)),
        ),
      ),
    )
    function load(frame: number, priority: number) {
      return (
        readyMotionFrame(scene, frame, width, opts) ??
        queueMotionCardFrame(
          enlarged.value ? 0 : priority,
          () => active,
          () => renderMotionFrame(scene, frame, width, opts),
        )
      )
    }
    const publish = (url: string, frame: number) => {
      source.value = url
      drawnFrame.value = frame
      error.value = ''
    }
    function fail(cause: unknown) {
      if (active)
        error.value = cause instanceof Error ? cause.message : String(cause)
    }
    try {
      const initial = await load(at(still), item ? 1 : 2)
      if (!active || !initial) return
      poster.value = initial
      publish(initial, at(still))
      const objects = item ? [item] : scene.objects
      const dynamic = objects.some(
        (o) =>
          o.draw.trim() ||
          o.parts?.some((p) => p.rotationDegrees) ||
          /<animate(?:Transform|Motion)?\b|@keyframes|animation\s*:/i.test(
            o.html + scene.style,
          ) ||
          (!item && (o.enter || o.exit)),
      )
      if (!dynamic || reduced.value || total < 2) return
      if (
        item &&
        part.value &&
        !/@keyframes|animation\s*:/i.test(scene.style ?? '') &&
        hasStationaryLegacyDiskPart(item, part.value)
      )
        return
      // Keep at most one request in flight. Skipped painting never delays the project clock.
      const start = performance.now()
      const frameStep = props.compact ? 9 : 3
      const tickMs = (frameStep * 1000) / 30
      const tick = async () => {
        const offset = Math.floor((performance.now() - start) * 0.03) % total
        const local = at(Math.floor(offset / frameStep) * frameStep)
        try {
          const result = await load(local, 3)
          if (!active || !result) return
          publish(result, local)
          timer = setTimeout(
            tick,
            Math.max(12, tickMs - ((performance.now() - start) % tickMs)),
          )
        } catch (cause) {
          fail(cause)
        }
      }
      timer = setTimeout(tick, tickMs)
    } catch (cause) {
      fail(cause)
    }
  },
  { immediate: true },
)
</script>

<template>
  <div
    ref="stage"
    class="scope-preview"
    :style="{ backgroundColor: matte }"
    :data-preview-part="partId"
    :data-preview-object="objectId"
  >
    <img
      v-if="source || poster"
      :src="source || poster"
      :alt="title"
      :data-frame="drawnFrame"
      draggable="false"
    />
    <span v-if="error && compact" class="preview-status" :title="error"
      >预览失败</span
    >
    <Button
      v-else-if="error"
      size="sm"
      variant="secondary"
      class="preview-status"
      :title="error"
      @click.stop="retry++"
      >预览失败 · 重试</Button
    >
    <span v-else-if="!poster" class="preview-status" role="status"
      >正在绘制…</span
    >
    <IconButton
      v-if="!compact"
      class="expand"
      size="xs"
      :label="'放大' + title"
      @click.stop="enlarged = true"
    >
      <Maximize2 :size="14" />
    </IconButton>
  </div>
  <Modal v-if="enlarged" v-model:open="enlarged" :title="title" :width="900">
    <div class="scope-preview large" :style="{ backgroundColor: matte }">
      <img
        v-if="source || poster"
        :src="source || poster"
        :alt="title"
        :data-frame="drawnFrame"
        draggable="false"
      />
      <Button
        v-if="error"
        size="sm"
        variant="secondary"
        class="preview-status"
        :title="error"
        @click.stop="retry++"
        >预览失败 · 重试</Button
      >
    </div>
  </Modal>
</template>

<style scoped>
.scope-preview {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  border-radius: var(--r-sm);
  color: rgb(var(--text-2));
  background-color: rgb(var(--editor-preview-matte));
}
.scope-preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.scope-preview .expand {
  position: absolute;
  right: var(--space-1);
  top: var(--space-1);
  background: rgb(var(--surface-overlay) / 0.85);
  color: rgb(var(--text-1));
}
.preview-status {
  position: absolute;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  padding: var(--space-1) var(--space-2);
  background: rgb(var(--surface-base) / 0.85);
  border: none;
  border-radius: var(--r-sm);
}
.large {
  max-height: 70vh;
}
</style>
