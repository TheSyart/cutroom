<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
  watchPostEffect,
  type ObjectDirective,
} from 'vue'
import {
  Check,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-vue-next'
import { useReducedMotion } from '../../composables/useReducedMotion'
import Button from '../ui/Button.vue'
import Chip from '../ui/Chip.vue'
import IconButton from '../ui/IconButton.vue'
import CatalogDialog from './CatalogDialog.vue'
import {
  drawMotionStylePreview,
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
const results = computed(() =>
  activeSeries.value === 'ALL' && !query.value.trim()
    ? overview.value
    : filterMotionStyles(activeSeries.value, query.value),
)
const active = computed(
  () =>
    results.value.find((item) => item.id === focusedId.value) ??
    results.value[0],
)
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

// Keep the full list keyboard-accessible, but allocate pixels only for visible cards.
let observer: IntersectionObserver | undefined
const vThumbnail: ObjectDirective<HTMLCanvasElement, MotionStyleItem> = {
  mounted(canvas, { value }) {
    if (typeof IntersectionObserver === 'undefined') return
    canvas.dataset.styleId = value.id
    observer ??= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const tile = entry.target as HTMLCanvasElement
        const item = getMotionStyleById(tile.dataset.styleId ?? '')
        tile.width = entry.isIntersecting ? 480 : 0
        if (entry.isIntersecting && item)
          drawMotionStylePreview(tile, item, 1.3)
      }
    })
    observer.observe(canvas)
  },
  unmounted(canvas) {
    observer?.unobserve(canvas)
  },
}
onBeforeUnmount(() => observer?.disconnect())

const preview = ref<HTMLCanvasElement>()
const reducedMotion = useReducedMotion()
const paused = ref(reducedMotion.value)
watch(reducedMotion, (value) => {
  paused.value = value
})
let elapsed = 0
watchPostEffect((cleanup) => {
  const canvas = preview.value
  if (!canvas) return
  const item = active.value
  if (!item) return
  drawMotionStylePreview(canvas, item, elapsed)
  if (paused.value || typeof requestAnimationFrame !== 'function') return
  let last = performance.now()
  const tick = (now: number) => {
    elapsed += (now - last) / 1000
    last = now
    drawMotionStylePreview(canvas, item, elapsed)
    frame = requestAnimationFrame(tick)
  }
  let frame = requestAnimationFrame(tick)
  cleanup(() => cancelAnimationFrame(frame))
})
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
              v-for="item in results"
              :key="item.id"
              class="cr-visual-card"
              :data-selected="active?.id === item.id"
            >
              <Button
                class="cr-select"
                :data-style-option="item.id"
                :aria-pressed="active?.id === item.id"
                @click="select(item)"
                @dblclick="applySingle(item)"
              >
                <canvas
                  v-thumbnail="item"
                  width="0"
                  height="270"
                  aria-hidden="true"
                />
                <span class="code">{{ item.id }}</span>
                <span
                  v-if="selectedIds.includes(item.id)"
                  class="check"
                  aria-label="已加入组合"
                  ><Check :size="14"
                /></span>
                <span class="cr-card-title"
                  ><strong>{{ item.name }}</strong></span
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
        <div class="preview">
          <canvas
            ref="preview"
            width="768"
            height="432"
            :aria-label="active.name + ' 动效示意'"
          />
          <IconButton
            :label="paused ? '播放预览' : '暂停预览'"
            :tooltip="false"
            shape="circle"
            @click="paused = !paused"
          >
            <Play v-if="paused" :size="14" /><Pause v-else :size="14" />
          </IconButton>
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
.cr-select canvas,
.preview canvas {
  display: block;
  width: 100%;
}
.cr-select canvas {
  aspect-ratio: 2.45;
  object-fit: cover;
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
.preview {
  position: relative;
  margin: var(--space-4) 0;
}
.preview canvas {
  border-radius: var(--r-sm);
}
.preview .ds-icon-button {
  position: absolute;
  bottom: var(--space-3);
  left: var(--space-3);
  background: rgb(var(--media-overlay-bg) / 0.8);
  color: rgb(var(--media-overlay-fg));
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
</style>
