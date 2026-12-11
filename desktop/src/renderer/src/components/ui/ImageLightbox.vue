<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  ImageOff,
  LoaderCircle,
  X,
} from 'lucide-vue-next'
import { closeImageViewer, imageViewer, selectViewerImage } from './imageViewer'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import { fitScale } from './imageViewerGeometry'
import { pushModalLayer } from './modalStack'
import LiquidGlassLayer from './LiquidGlassLayer.vue'
import { useFocusTrap } from './useFocusTrap'

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const picture = ref<HTMLImageElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const items = computed(() => imageViewer.value?.items ?? [])
const index = computed(() => imageViewer.value?.index ?? 0)
const item = computed(() => items.value[index.value])
const mediaTarget = computed(() => {
  const image = item.value
  if (image?.path)
    return editingMediaTarget(imageViewer.value!.owner, image.path)
  return image?.file?.target.source === 'reference' ? image.file.target : null
})
const media = useMediaAddress(() => mediaTarget.value)
const src = computed(() =>
  mediaTarget.value ? media.url.value : item.value?.src,
)
const natural = ref({ width: 0, height: 0 })
const available = ref({ width: 0, height: 0 })
const zoom = ref('fit')
const failed = ref(false)
const unavailable = computed(
  () =>
    failed.value ||
    ['unplayable', 'missing', 'failed'].includes(media.state.value),
)
const fitted = computed(() =>
  fitScale(
    natural.value.width,
    natural.value.height,
    available.value.width,
    available.value.height,
  ),
)
const scale = computed(() =>
  zoom.value === 'fit' ? fitted.value : Number(zoom.value),
)
const imageStyle = computed(() =>
  natural.value.width
    ? {
        width:
          Math.max(1, Math.floor(natural.value.width * scale.value)) + 'px',
        height:
          Math.max(1, Math.floor(natural.value.height * scale.value)) + 'px',
      }
    : undefined,
)
let observer: ResizeObserver | undefined
let releaseLayer = () => {}
useFocusTrap(root, () => true, {
  initialFocus: () => closeButton.value,
  restoreFocus: false,
})

function measure() {
  if (!stage.value) return
  available.value = {
    width: stage.value.clientWidth,
    height: stage.value.clientHeight,
  }
}

function loaded(event: Event) {
  const image = event.target as HTMLImageElement
  if (image !== picture.value) return
  media.loaded()
  measure()
  natural.value = { width: image.naturalWidth, height: image.naturalHeight }
}

function imageFailed(event: Event) {
  if (event.target !== picture.value) return
  if (mediaTarget.value) void media.failed()
  else failed.value = true
}

async function setZoom(value: string, point?: { x: number; y: number }) {
  const viewport = stage.value
  const image = picture.value
  if (!image || !viewport || !natural.value.width) return
  const before = image.getBoundingClientRect()
  const bounds = viewport.getBoundingClientRect()
  const x = point?.x ?? bounds.left + viewport.clientWidth / 2
  const y = point?.y ?? bounds.top + viewport.clientHeight / 2
  const fx = before.width ? (x - before.left) / before.width : 0.5
  const fy = before.height ? (y - before.top) / before.height : 0.5
  zoom.value = value
  await nextTick()
  if (picture.value !== image) return
  const after = image.getBoundingClientRect()
  viewport.scrollLeft += after.left + after.width * fx - x
  viewport.scrollTop += after.top + after.height * fy - y
}
function toggleZoom(event: MouseEvent) {
  const value = fitted.value < 1 ? '1' : fitted.value < 1.5 ? '1.5' : '2'
  void setZoom(zoom.value === 'fit' ? value : 'fit', {
    x: event.clientX,
    y: event.clientY,
  })
}
function navigate(index: number) {
  const control = document.activeElement
  selectViewerImage(index)
  // Chromium blurs a navigation button when reaching the end disables it.
  void nextTick(() => {
    if (control instanceof HTMLButtonElement && control.disabled)
      closeButton.value?.focus({ preventScroll: true })
  })
}
function keydown(event: KeyboardEvent) {
  if (event.isComposing || event.target instanceof HTMLSelectElement) return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    event.stopPropagation()
    navigate(index.value + (event.key === 'ArrowLeft' ? -1 : 1))
  }
}

watch([() => item.value?.id, src], () => {
  zoom.value = 'fit'
  failed.value = false
  natural.value = { width: 0, height: 0 }
  if (stage.value) {
    stage.value.scrollTop = 0
    stage.value.scrollLeft = 0
  }
})
onMounted(() => {
  releaseLayer = pushModalLayer({ onEscape: closeImageViewer })
  if (typeof ResizeObserver !== 'undefined' && stage.value) {
    observer = new ResizeObserver(measure)
    observer.observe(stage.value)
  }
  window.addEventListener('resize', measure)
  measure()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('resize', measure)
  releaseLayer()
})
</script>

<template>
  <Teleport to="body">
    <div
      ref="root"
      class="image-lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="`图片预览：${item?.name || '图片'}`"
      :data-zoomed="zoom !== 'fit'"
      @keydown="keydown"
    >
      <header class="viewer-header" data-glass-host="">
        <LiquidGlassLayer preset="pill" :swell="false" />
        <div
          class="viewer-title"
          :title="
            [
              item?.name,
              item?.caption,
              natural.width && natural.width + ' × ' + natural.height,
            ]
              .filter(Boolean)
              .join(' · ')
          "
        >
          <ImageIcon :size="16" aria-hidden="true" />
          <strong>{{ item?.name }}</strong>
          <span v-if="items.length > 1" class="viewer-counter"
            >{{ index + 1 }} / {{ items.length }}</span
          >
        </div>
        <select
          class="viewer-zoom"
          aria-label="图片缩放"
          :value="zoom"
          :disabled="!natural.width || unavailable"
          @change="setZoom(($event.target as HTMLSelectElement).value)"
        >
          <option value="fit">
            适应窗口{{
              natural.width ? ' · ' + Math.round(fitted * 100) + '%' : ''
            }}
          </option>
          <option value="1">100%</option>
          <option value="1.5">150%</option>
          <option value="2">200%</option>
        </select>
        <button
          ref="closeButton"
          type="button"
          class="viewer-button viewer-close"
          aria-label="关闭图片预览"
          title="关闭预览（Esc）"
          @click="closeImageViewer"
        >
          <X :size="16" />
        </button>
      </header>
      <div ref="stage" class="viewer-stage" @click.self="closeImageViewer">
        <div class="viewer-sheet" @click.self="closeImageViewer">
          <span v-if="unavailable" class="viewer-status" role="alert"
            ><ImageOff :size="20" />图片无法显示</span
          >
          <span v-else-if="!natural.width" class="viewer-status" role="status"
            ><LoaderCircle
              :size="20"
              class="viewer-spinner"
            />正在加载图片</span
          >
          <img
            v-if="src && !unavailable"
            :key="item?.id + ':' + src"
            ref="picture"
            class="viewer-image"
            :class="{ 'is-loading': !natural.width }"
            :src="src"
            :alt="item?.name"
            :style="imageStyle"
            draggable="false"
            @load="loaded"
            @error="imageFailed"
            @click="toggleZoom"
          />
        </div>
      </div>
      <template v-if="items.length > 1">
        <button
          class="viewer-button viewer-previous"
          data-glass-host=""
          type="button"
          aria-label="上一张"
          :disabled="index === 0"
          @click="navigate(index - 1)"
        >
          <LiquidGlassLayer preset="pill" :disabled="index === 0" />
          <ChevronLeft :size="20" />
        </button>
        <button
          class="viewer-button viewer-next"
          type="button"
          aria-label="下一张"
          :disabled="index === items.length - 1"
          @click="navigate(index + 1)"
        >
          <ChevronRight :size="20" />
        </button>
      </template>
    </div>
  </Teleport>
</template>

<style scoped>
.image-lightbox {
  position: fixed;
  inset: 0;
  z-index: var(--z-lightbox);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  overflow: hidden;
  background: rgb(var(--surface-viewer-scrim) / var(--image-viewer-veil));
  backdrop-filter: blur(min(2px, var(--backdrop-blur)));
  color: rgb(var(--editor-viewer-text));
  color-scheme: dark;
  -webkit-app-region: no-drag;
}
.viewer-header,
.viewer-title,
.viewer-button,
.viewer-status {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.viewer-header {
  padding: var(--space-2) var(--space-3) var(--space-1);
}
.viewer-title,
.viewer-button,
.viewer-zoom {
  border: none;
  background: rgb(var(--surface-viewer-control) / 94%);
  color: inherit;
  border-radius: var(--r-full);
}
.viewer-title {
  min-width: 0;
  padding: var(--space-1) var(--space-3);
}
.viewer-title strong {
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.viewer-title svg {
  flex: none;
}
.viewer-counter {
  color: rgb(var(--editor-viewer-text) / 72%);
  font-size: var(--fs-xxs);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.viewer-zoom {
  width: auto;
  flex: none;
  margin-left: auto;
  padding: var(--space-1) var(--space-2);
  font-size: var(--fs-xs);
  cursor: pointer;
}
.viewer-button {
  width: var(--control-md);
  height: var(--control-md);
  justify-content: center;
  flex: none;
  cursor: pointer;
}
.viewer-button:hover {
  background: rgb(var(--surface-viewer-scrim));
}
.viewer-button:focus-visible,
.viewer-zoom:focus-visible {
  outline: 2px solid rgb(var(--focus-ring));
  outline-offset: 2px;
}
.viewer-stage {
  position: relative;
  min-height: 0;
  min-width: 0;
  margin: var(--space-1) var(--space-3) var(--space-3);
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.viewer-sheet {
  display: grid;
  place-items: center;
  width: max-content;
  min-width: 100%;
  height: max-content;
  min-height: 100%;
}
.viewer-image {
  display: block;
  max-width: none;
  max-height: none;
  object-fit: contain;
  background: rgb(var(--surface-viewer-image));
  box-shadow: var(--shadow-viewer-image);
  cursor: zoom-in;
  user-select: none;
}
.image-lightbox[data-zoomed='true'] .viewer-image {
  cursor: zoom-out;
}
.viewer-image.is-loading {
  width: 0;
  height: 0;
  visibility: hidden;
}
.viewer-status {
  grid-area: 1 / 1;
  justify-content: center;
  font-size: var(--fs-xs);
}
.viewer-spinner {
  animation: viewer-spin 1s linear infinite;
}
.viewer-previous,
.viewer-next {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0;
  transition: opacity var(--motion-fast) var(--ease-standard);
}
.viewer-previous {
  left: var(--space-3);
}
.viewer-next {
  right: var(--space-3);
}
.image-lightbox:hover .viewer-button,
.viewer-button:focus-visible {
  opacity: 1;
}
.viewer-button:disabled {
  visibility: hidden;
}
@keyframes viewer-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (hover: none) {
  .viewer-previous,
  .viewer-next {
    opacity: 1;
  }
}
@media (max-width: 600px) {
  .viewer-header {
    padding: var(--space-2);
  }
  .viewer-stage {
    margin: 0 var(--space-1) var(--space-1);
  }
}
</style>
