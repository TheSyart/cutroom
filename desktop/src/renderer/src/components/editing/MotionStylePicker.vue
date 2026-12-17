<script setup lang="ts">
import MotionHover from './MotionHover.vue'
import MotionViewer from './MotionViewer.vue'
import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
  nextTick,
  type ObjectDirective,
} from 'vue'
import { Check, Palette, Plus, RotateCcw, X } from 'lucide-vue-next'
import { createGallery, groups } from './motionGallery'

import { useReducedMotion } from '../../composables/useReducedMotion'
import Button from '../ui/Button.vue'
import Chip from '../ui/Chip.vue'
import CatalogDialog from './CatalogDialog.vue'
import {
  filterMotionStyles,
  getMotionStyleById,
  MAX_SELECTED_MOTION_STYLES,
  MOTION_STYLE_ITEMS,
  MOTION_STYLE_SERIES,
  type MotionStyleItem,
} from './motionStyleCatalog'

const props = defineProps<{
  selectedIds: readonly string[]
  disabled?: boolean
  hideTrigger?: boolean
}>()
const emit = defineEmits<{ 'update:selectedIds': [ids: string[]] }>()
const open = defineModel<boolean>('open', { default: false })
const catalog = ref<InstanceType<typeof CatalogDialog>>()
const query = ref('')
const activeSeries = ref('ALL')
const focusedId = ref('')
const selectedItems = computed(() =>
  props.selectedIds
    .map(getMotionStyleById)
    .filter((item): item is MotionStyleItem => !!item),
)
const triggerLabel = computed(() => {
  const [first, ...others] = selectedItems.value
  if (!first) return '动效风格'
  return (
    first.id + ' · ' + first.name + (others.length ? ' +' + others.length : '')
  )
})

// Show a sample of each series before repeating a series in the unfiltered grid.
const overview = computed(() => {
  const rows: MotionStyleItem[][] = []
  for (const series of MOTION_STYLE_SERIES.slice(1)) {
    filterMotionStyles(series.id, '').forEach((item, index) => {
      const row = (rows[index] ??= [])
      row.push(item)
    })
  }
  return rows.flat()
})
const results = computed(() => {
  const exact = getMotionStyleById(query.value.trim().toUpperCase())
  if (
    exact &&
    (activeSeries.value === 'ALL' || exact.series === activeSeries.value)
  )
    return [exact]
  return activeSeries.value === 'ALL' && !query.value.trim()
    ? overview.value
    : filterMotionStyles(activeSeries.value, query.value)
})
const cards = computed(() => {
  const seen = new Set<string>()
  return results.value.filter((x) => {
    const key = groups.get(x.id)?.ids[0] ?? x.id
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
})
const active = computed(
  () => results.value.find((x) => x.id === focusedId.value) ?? results.value[0],
)
const group = computed(() => groups.get(active.value?.id ?? ''))
function chooseVariant(id: string) {
  if (!results.value.some((x) => x.id === id)) {
    activeSeries.value = 'ALL'
    query.value = ''
  }
  focusedId.value = id
}
const inCombo = computed(
  () => !!active.value && props.selectedIds.includes(active.value.id),
)
watch([activeSeries, query], () => catalog.value?.resetList())
watch(open, (visible) => {
  if (visible) focusedId.value = props.selectedIds[0] ?? ''
})
function resetSearch() {
  query.value = ''
  activeSeries.value = 'ALL'
  void catalog.value?.focusSearch()
}
function select(item: MotionStyleItem) {
  focusedId.value = item.id
  void catalog.value?.showDetail()
}
function applySingle(item: MotionStyleItem) {
  emit('update:selectedIds', [item.id])
  open.value = false
}
function toggleCombo(item: MotionStyleItem) {
  const ids = props.selectedIds
  if (ids.includes(item.id))
    emit(
      'update:selectedIds',
      ids.filter((id) => id !== item.id),
    )
  else if (ids.length < MAX_SELECTED_MOTION_STYLES)
    emit('update:selectedIds', [...ids, item.id])
}

let gallery: ReturnType<typeof createGallery> | undefined
function engine() {
  return (gallery ??= createGallery())
}
async function saveSource(id: string) {
  try {
    await engine().download(id)
  } catch {
    failure.value = '源码保存失败，请检查文件名和目录权限后重试。'
  }
}
let observer: IntersectionObserver | undefined
const vThumbnail: ObjectDirective<HTMLCanvasElement, MotionStyleItem> = {
  mounted(canvas, { value }) {
    canvas.dataset.styleId = value.id
    if (typeof IntersectionObserver === 'undefined') return
    observer ??= new IntersectionObserver((entries) => {
      for (const e of entries) {
        const tile = e.target as HTMLCanvasElement
        tile.width = e.isIntersecting ? 480 : 0
        if (e.isIntersecting)
          void engine()
            .render(
              tile,
              tile.dataset.styleId!,
              tile.dataset.styleId === 'MF2' ? 24 : 138,
            )
            .catch(() => {
              tile.hidden = true
            })
      }
    })
    observer.observe(canvas)
  },
  unmounted(canvas) {
    observer?.unobserve(canvas)
  },
}
const reducedMotion = useReducedMotion()
const failure = ref(''),
  paused = ref(reducedMotion.value),
  muted = ref(true),
  position = ref(0)
const hovering = ref(''),
  ratio = ref<number | null>(null)
const hoverViews = ref<InstanceType<typeof MotionHover>[]>([])
const full = ref<MotionStyleItem>(),
  dialog = ref<HTMLDialogElement>()
const fullFrame = ref(0),
  fullPaused = ref(false)
let clickTimer: ReturnType<typeof setTimeout>
function stopHover() {
  hovering.value = ''
  ratio.value = null
}
function inspect(id: string) {
  if (!full.value && !reducedMotion.value) {
    ratio.value = null
    hovering.value = id
  }
}
function scrub(e: MouseEvent) {
  if (!hovering.value || !e.movementX) return
  const b = (e.currentTarget as HTMLElement).getBoundingClientRect()
  ratio.value = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width))
}
function single(e: MouseEvent, item: MotionStyleItem) {
  clearTimeout(clickTimer)
  if (!e.detail) select(item)
  else if (e.detail === 1)
    clickTimer = setTimeout(() => {
      stopHover()
      select(item)
    }, 320)
}
async function expand(item: MotionStyleItem) {
  clearTimeout(clickTimer)
  const same = active.value?.id === item.id
  fullFrame.value = same ? position.value : (hoverViews.value[0]?.frame ?? 0)
  fullPaused.value = same ? paused.value : reducedMotion.value
  full.value = item
  stopHover()
  await nextTick()
  dialog.value?.showModal?.()
}
function exit() {
  if (full.value?.id === active.value?.id) {
    position.value = fullFrame.value
    paused.value = fullPaused.value
  }
  full.value = undefined
  dialog.value?.close?.()
}
watch(reducedMotion, (v) => {
  paused.value = v
  stopHover()
})
watch(
  () => active.value?.id,
  () => {
    position.value = 0
    paused.value = reducedMotion.value
    failure.value = ''
  },
)
watch([query, activeSeries], () => {
  stopHover()
  clearTimeout(clickTimer)
})
function cleanup() {
  clearTimeout(clickTimer)
  stopHover()
  full.value = undefined
  observer?.disconnect()
  gallery?.dispose()
  gallery = undefined
}
watch(open, (v) => {
  if (!v) cleanup()
})
onBeforeUnmount(cleanup)
</script>

<template>
  <Chip
    v-if="!hideTrigger"
    :tone="selectedItems.length ? 'accent' : 'default'"
    :active="open"
    :disabled="disabled"
    chevron
    aria-haspopup="dialog"
    aria-label="动效风格"
    :aria-expanded="open"
    data-testid="motion-style-trigger"
    @click="open = true"
    @keydown.down.prevent="open = true"
  >
    <template #icon><Palette :size="14" aria-hidden="true" /></template>
    {{ triggerLabel }}
  </Chip>
  <CatalogDialog
    v-if="open"
    ref="catalog"
    v-model="query"
    title="动效库"
    detail-label="风格详情"
    placeholder="搜索风格、编号或用途"
    search-test-id="motion-style-search"
    @close="open = false"
  >
    <template #count
      ><span data-testid="motion-style-count"
        >{{ results.length }} / {{ MOTION_STYLE_ITEMS.length }} 款</span
      ></template
    >
    <template #actions>
      <Button
        :disabled="!selectedIds.length"
        data-testid="motion-style-reset"
        @click="emit('update:selectedIds', [])"
      >
        <RotateCcw :size="14" />自动匹配
      </Button>
    </template>
    <template #default>
      <div class="cr-types series" role="group" aria-label="动效风格系列">
        <Button
          v-for="s in MOTION_STYLE_SERIES"
          :key="s.id"
          class="cr-filter"
          :aria-pressed="activeSeries === s.id"
          :data-series-tab="s.id"
          @click="activeSeries = s.id"
        >
          {{
            s.name
              .replace(/^(A–G|[A-Z]) /, '')
              .replace('Cutroom 3D与实战', '3D 与实战')
          }}
          <span class="cr-count">{{ s.count }}</span>
        </Button>
      </div>
      <div class="cr-results" data-testid="motion-style-grid">
        <section v-if="results.length" class="cr-block">
          <header class="cr-section-heading">
            <h2>
              {{
                query
                  ? '搜索结果'
                  : MOTION_STYLE_SERIES.find((s) => s.id === activeSeries)?.name
              }}
            </h2>
            <span class="cr-section-count">{{ results.length }}</span>
          </header>
          <div class="cr-visual-grid">
            <article
              v-for="item in cards"
              :key="item.id"
              class="cr-visual-card"
              :data-selected="
                active?.id === item.id || group?.ids.includes(item.id)
              "
            >
              <Button
                class="cr-select"
                :data-style-option="item.id"
                :aria-pressed="
                  active?.id === item.id || !!group?.ids.includes(item.id)
                "
                @mouseenter="inspect(item.id)"
                @mouseleave="stopHover"
                @mousemove="scrub"
                @click="single($event, item)"
                @dblclick="expand(item)"
              >
                <span class="thumb"
                  ><canvas
                    v-thumbnail="item"
                    width="0"
                    height="270"
                    aria-hidden="true" />
                  <MotionHover
                    v-if="hovering === item.id"
                    ref="hoverViews"
                    :engine="engine()"
                    :id="item.id"
                    :ratio="ratio"
                    @failed="stopHover" /></span
                ><span class="code">{{ item.id }}</span>
                <span
                  v-if="selectedIds.includes(item.id)"
                  class="check"
                  aria-label="已加入组合"
                  ><Check :size="14"
                /></span>
                <span class="cr-card-title"
                  ><strong>{{
                    groups.get(item.id)?.name ?? item.name
                  }}</strong></span
                >
                <span class="cr-card-meta"
                  >{{ item.category
                  }}<span class="swatches"
                    ><i
                      v-for="(color, i) in item.palette"
                      :key="i"
                      :style="{ background: color }" /></span
                ></span>
              </Button>
            </article>
          </div>
        </section>
        <div v-else class="cr-empty">
          <h2>没有匹配的动效风格</h2>
          <Button variant="secondary" @click="resetSearch">重置筛选</Button>
        </div>
      </div>
    </template>
    <template #identifier
      ><span class="cr-detail-label">{{ active?.id }}</span></template
    >
    <template v-if="active" #detail>
      <div
        :key="active.id"
        class="cr-detail-scroll"
        data-testid="motion-style-detail"
      >
        <div class="cr-category">{{ active.category }}</div>
        <h2 class="cr-resource-name">{{ active.name }}</h2>
        <MotionViewer
          :engine="engine()"
          :id="active.id"
          :name="active.name"
          v-model:frame="position"
          v-model:paused="paused"
          v-model:muted="muted"
          :suspended="!!hovering || !!full"
          @expand="expand(active)"
        />
        <p v-if="failure" role="alert">{{ failure }}</p>
        <div class="motion-controls">
          <Button size="sm" @click="saveSource(active.id)">下载源码</Button>
        </div>
        <div v-if="group" class="motion-controls">
          <Button
            v-for="(id, i) in group.ids"
            :key="id"
            size="sm"
            :aria-pressed="id === active.id"
            @click="chooseVariant(id)"
            >{{ id }} · {{ group.variants[i] }}</Button
          >
        </div>
        <p>{{ active.desc }}</p>
        <strong>适用场景</strong>
        <p>{{ active.fit }}</p>
        <div class="swatches">
          <i
            v-for="(color, i) in active.palette"
            :key="i"
            :style="{ background: color }"
          />
        </div>
      </div>
      <footer>
        <div class="cr-section-heading">
          <strong>风格组合</strong
          ><span class="cr-section-count"
            >{{ selectedItems.length }} / {{ MAX_SELECTED_MOTION_STYLES }}</span
          >
        </div>
        <div v-if="selectedItems.length" class="combo">
          <Button
            v-for="item in selectedItems"
            :key="item.id"
            size="sm"
            :aria-label="'移除' + item.name"
            :title="item.name"
            @click="toggleCombo(item)"
          >
            {{ item.id }} <X :size="12" />
          </Button>
        </div>
        <div class="actions">
          <Button
            class="cr-action"
            variant="secondary"
            :disabled="
              !inCombo && selectedIds.length >= MAX_SELECTED_MOTION_STYLES
            "
            data-testid="motion-style-toggle-combo"
            @click="toggleCombo(active)"
          >
            <Plus v-if="!inCombo" :size="14" />{{
              inCombo ? '移出组合' : '加入组合'
            }}
          </Button>
          <Button
            class="cr-action"
            variant="primary"
            data-testid="motion-style-apply"
            @click="
              selectedIds.length > 1 ? (open = false) : applySingle(active)
            "
          >
            {{ selectedIds.length > 1 ? '应用组合' : '应用此风格' }}
          </Button>
        </div>
      </footer>
    </template>
  </CatalogDialog>
  <teleport to="body">
    <dialog
      v-if="full"
      ref="dialog"
      class="motion-full"
      :aria-label="full.name"
      @cancel.prevent="exit"
    >
      <div class="caption">{{ full.name }} · {{ full.id }}</div>
      <MotionViewer
        :id="full.id"
        :name="full.name"
        full
        :engine="engine()"
        v-model:frame="fullFrame"
        v-model:paused="fullPaused"
        v-model:muted="muted"
        @expand="exit"
      />
    </dialog>
  </teleport>
</template>

<style scoped>
@media (min-width: 821px) {
  .series {
    flex-wrap: wrap;
  }
  .series .cr-filter {
    padding-inline: var(--space-3);
  }
}
.motion-full {
  position: fixed;
  inset: 0;
  margin: 0;
  border: 0;
  max-width: none;
  max-height: none;
  width: 100vw;
  height: 100dvh;
  box-sizing: border-box;
  background: rgb(var(--surface-canvas));
  padding: var(--space-8) var(--space-4) var(--space-2);
  color: var(--editor-library-text);
}
.caption {
  position: absolute;
  top: var(--space-3);
  left: var(--space-4);
  color: rgb(var(--text-1));
  font-size: var(--fs-s);
}
.thumb {
  position: relative;
  display: block;
  aspect-ratio: 16/9;
  width: 100%;
  overflow: hidden;
}
.cr-select canvas {
  display: block;
  width: 100%;
}
.cr-select canvas {
  aspect-ratio: 16 / 9;
  object-fit: contain;
}
.code,
.check {
  position: absolute;
  top: var(--space-2-5);
  background: rgb(var(--media-overlay-bg) / 0.78);
  color: rgb(var(--media-overlay-fg));
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  font: var(--font-code-small);
}
.code {
  left: var(--space-2-5);
}
.check {
  right: var(--space-2-5);
  display: grid;
  place-items: center;
}
.swatches,
.actions,
.combo {
  display: flex;
  gap: var(--space-1);
}
.swatches i {
  height: var(--space-2-5);
  border-radius: var(--r-xs);
  flex: 1;
  box-shadow: inset 0 0 0 0.5px var(--editor-library-line);
}
.cr-card-meta .swatches i {
  flex: none;
  width: var(--space-2-5);
  border-radius: var(--r-full);
}
.cr-detail-scroll {
  flex: 1;
}
p {
  font: var(--font-s);
  color: var(--editor-library-sub);
  margin: 0 0 var(--space-4);
}
footer {
  padding: var(--space-4);
  border-top: 0.5px solid var(--editor-library-line);
}
.combo {
  flex-wrap: wrap;
  margin-bottom: var(--space-3);
}
.combo .ds-button {
  background: var(--editor-library-soft);
  border-radius: var(--r-sm);
}
.actions {
  gap: var(--space-2-5);
}
.actions .cr-action {
  flex: 1;
}
.motion-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}
.motion-controls input {
  width: 100%;
  min-width: 0;
}
.motion-controls label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}
.motion-controls [aria-pressed='true'] {
  font-weight: var(--weight-semibold);
}
audio {
  width: 100%;
}
</style>
