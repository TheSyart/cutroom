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
  MOTION_SCENE_PRESETS,
  MOTION_STYLE_ITEMS,
  MOTION_STYLE_SERIES,
  type MotionScenePreset,
  type MotionStyleItem,
} from './motionStyleCatalog'
import craftTiers, { type MotionCraftTier } from 'virtual:cutroom-craft-tiers'

type CraftTierFilter = 'ALL' | 'CRAFTED' | 'PORT' | 'GUIDE'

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
const activeScene = ref<'ALL' | MotionScenePreset>('ALL')
const activeTier = ref<CraftTierFilter>('ALL')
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

function craftTierOf(id: string): MotionCraftTier {
  return craftTiers[id] ?? 'style_guide'
}

function matchesTier(item: MotionStyleItem, filter: CraftTierFilter): boolean {
  if (filter === 'ALL') return true
  const tier = craftTierOf(item.id)
  if (filter === 'CRAFTED') return tier === 'crafted'
  if (filter === 'PORT') return tier === 'full_port' || tier === 'full_source'
  return tier === 'style_guide'
}

function tierShortLabel(id: string): string {
  const tier = craftTierOf(id)
  if (tier === 'crafted') return '精制'
  if (tier === 'full_port' || tier === 'full_source') return '完整'
  return '规范'
}

function tierFullLabel(id: string): string {
  const tier = craftTierOf(id)
  if (tier === 'crafted') return '精制画廊'
  if (tier === 'full_port' || tier === 'full_source') return '完整复刻'
  return '风格规范'
}

function tierTone(id: string): 'crafted' | 'port' | 'guide' {
  const tier = craftTierOf(id)
  if (tier === 'crafted') return 'crafted'
  if (tier === 'full_port' || tier === 'full_source') return 'port'
  return 'guide'
}

const tierOptions = computed(() => {
  const base = filterMotionStyles(activeSeries.value, query.value).filter(
    (item) =>
      activeScene.value === 'ALL' || item.scenes.includes(activeScene.value),
  )
  const counts = {
    ALL: base.length,
    CRAFTED: base.filter((x) => matchesTier(x, 'CRAFTED')).length,
    PORT: base.filter((x) => matchesTier(x, 'PORT')).length,
    GUIDE: base.filter((x) => matchesTier(x, 'GUIDE')).length,
  }
  const list: { id: CraftTierFilter; label: string; count: number }[] = [
    { id: 'ALL', label: '全部工艺', count: counts.ALL },
    { id: 'CRAFTED', label: '精制画廊', count: counts.CRAFTED },
    { id: 'PORT', label: '完整复刻', count: counts.PORT },
  ]
  if (counts.GUIDE > 0 || activeTier.value === 'GUIDE') {
    list.push({ id: 'GUIDE', label: '风格规范', count: counts.GUIDE })
  }
  return list
})

const sceneOptions = computed(() => {
  const base = filterMotionStyles(activeSeries.value, query.value).filter(
    (item) => matchesTier(item, activeTier.value),
  )
  return [
    { id: 'ALL' as const, label: '全部场景', count: base.length },
    ...MOTION_SCENE_PRESETS.map((scene) => ({
      id: scene,
      label: scene,
      count: base.filter((item) => item.scenes.includes(scene)).length,
    })),
  ]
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
    (activeSeries.value === 'ALL' || exact.series === activeSeries.value) &&
    (activeScene.value === 'ALL' || exact.scenes.includes(activeScene.value)) &&
    matchesTier(exact, activeTier.value)
  )
    return [exact]
  const raw =
    activeSeries.value === 'ALL' && !query.value.trim()
      ? overview.value
      : filterMotionStyles(activeSeries.value, query.value)
  return raw.filter(
    (item) =>
      (activeScene.value === 'ALL' || item.scenes.includes(activeScene.value)) &&
      matchesTier(item, activeTier.value),
  )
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
    activeScene.value = 'ALL'
    activeTier.value = 'ALL'
    query.value = ''
  }
  focusedId.value = id
}
const inCombo = computed(
  () => !!active.value && props.selectedIds.includes(active.value.id),
)
watch([activeSeries, activeScene, activeTier, query], () =>
  catalog.value?.resetList(),
)
watch(open, (visible) => {
  if (visible) focusedId.value = props.selectedIds[0] ?? ''
})
function resetSearch() {
  query.value = ''
  activeSeries.value = 'ALL'
  activeScene.value = 'ALL'
  activeTier.value = 'ALL'
  void catalog.value?.focusSearch()
}
function filterByScene(scene: MotionScenePreset) {
  activeScene.value = activeScene.value === scene ? 'ALL' : scene
}
function searchByTag(tag: string) {
  query.value = tag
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
watch([query, activeSeries, activeScene, activeTier], () => {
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
    placeholder="搜索风格、编号、场景或用途"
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
      <div class="sub-filters">
        <div
          class="scene-strip"
          role="group"
          aria-label="适用场景预设"
          data-testid="motion-scene-strip"
        >
          <Button
            v-for="scene in sceneOptions"
            :key="scene.id"
            size="sm"
            class="scene-pill"
            :aria-pressed="activeScene === scene.id"
            :data-scene-tab="scene.id"
            @click="activeScene = scene.id"
          >
            {{ scene.label }}<span class="cr-count">{{ scene.count }}</span>
          </Button>
        </div>
        <div
          class="tier-strip"
          role="group"
          aria-label="工艺等级筛选"
          data-testid="motion-tier-strip"
        >
          <Button
            v-for="tier in tierOptions"
            :key="tier.id"
            size="sm"
            class="tier-pill"
            :aria-pressed="activeTier === tier.id"
            :data-tier-tab="tier.id"
            @click="activeTier = tier.id"
          >
            {{ tier.label }}<span class="cr-count">{{ tier.count }}</span>
          </Button>
        </div>
      </div>
      <div class="cr-results" data-testid="motion-style-grid">
        <section v-if="results.length" class="cr-block">
          <header class="cr-section-heading">
            <h2>
              {{
                query
                  ? '搜索结果'
                  : activeScene !== 'ALL'
                    ? activeScene
                    : MOTION_STYLE_SERIES.find((s) => s.id === activeSeries)
                        ?.name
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
                    @failed="stopHover" />
                  <span
                    class="tier-badge"
                    :data-tier-tone="tierTone(item.id)"
                    >{{ tierShortLabel(item.id) }}</span
                  ></span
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
                <span class="card-scenes"
                  ><span
                    v-for="sc in item.scenes.slice(0, 2)"
                    :key="sc"
                    class="mini-scene"
                    >{{ sc }}</span
                  ></span
                >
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
        <div class="detail-head-row">
          <div class="cr-category">{{ active.category }}</div>
          <span
            class="detail-tier"
            :data-tier-tone="tierTone(active.id)"
            data-testid="motion-detail-tier"
            >{{ tierFullLabel(active.id) }}</span
          >
        </div>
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
        <div class="detail-block">
          <strong class="detail-label">适用场景</strong>
          <div class="detail-chips" data-testid="motion-detail-scenes">
            <Button
              v-for="sc in active.scenes"
              :key="sc"
              size="sm"
              class="scene-chip"
              :aria-pressed="activeScene === sc"
              @click="filterByScene(sc)"
              >{{ sc }}</Button
            >
          </div>
          <p class="detail-fit">{{ active.fit }}</p>
        </div>
        <div class="detail-block">
          <strong class="detail-label">使用建议</strong>
          <p class="use-hint" data-testid="motion-detail-hint">
            {{ active.useHint }}
          </p>
        </div>
        <div v-if="active.tags.length" class="detail-block">
          <strong class="detail-label">关键词标签</strong>
          <div class="detail-chips">
            <Button
              v-for="tag in active.tags.slice(0, 8)"
              :key="tag"
              size="sm"
              class="kw-chip"
              @click="searchByTag(tag)"
              >{{ tag }}</Button
            >
          </div>
        </div>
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
  box-shadow: inset 0 0 0 0.5px var(--editor-library-line);
}
.sub-filters {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  padding: var(--space-2) 0;
  border-bottom: 0.5px solid var(--editor-library-line);
  flex: none;
}
.scene-strip,
.tier-strip {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--editor-library-line) transparent;
}
.scene-pill,
.tier-pill {
  flex: none;
  gap: var(--space-1);
  border-radius: var(--r-full);
  font-size: var(--fs-xxs);
}
.scene-pill.ds-button[aria-pressed='true'] {
  background: rgb(var(--ai-live));
  color: rgb(var(--media-overlay-fg));
}
.tier-pill.ds-button[aria-pressed='true'] {
  background: var(--editor-library-control);
  color: var(--editor-library-control-ink);
}
.tier-badge {
  position: absolute;
  right: var(--space-2);
  bottom: var(--space-2);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-full);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  background: rgb(var(--media-overlay-bg) / 0.82);
  color: rgb(var(--media-overlay-fg));
  box-shadow: inset 0 0 0 0.5px rgb(var(--media-overlay-fg) / 0.2);
}
.tier-badge[data-tier-tone='crafted'] {
  color: rgb(var(--ok));
  box-shadow: inset 0 0 0 0.5px rgb(var(--ok) / 0.45);
}
.tier-badge[data-tier-tone='port'] {
  color: rgb(var(--info));
  box-shadow: inset 0 0 0 0.5px rgb(var(--info) / 0.45);
}
.card-scenes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  padding: 0 var(--space-2-5) var(--space-2-5);
}
.mini-scene {
  font-size: var(--fs-xxxs);
  color: var(--editor-library-sub);
  background: var(--editor-library-soft);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  box-shadow: inset 0 0 0 0.5px var(--editor-library-line);
}
.detail-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.detail-tier {
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: var(--editor-library-soft);
  color: var(--editor-library-sub);
  box-shadow: inset 0 0 0 0.5px var(--editor-library-line);
}
.detail-tier[data-tier-tone='crafted'] {
  background: rgb(var(--ok-soft));
  color: rgb(var(--ok));
  box-shadow: inset 0 0 0 0.5px rgb(var(--ok) / 0.35);
}
.detail-tier[data-tier-tone='port'] {
  background: rgb(var(--info-soft));
  color: rgb(var(--info));
  box-shadow: inset 0 0 0 0.5px rgb(var(--info) / 0.35);
}
.detail-block {
  margin-bottom: var(--space-3);
}
.detail-label {
  display: block;
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: var(--editor-library-muted);
  margin-bottom: var(--space-1-5);
}
.detail-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5);
  margin-bottom: var(--space-1-5);
}
.scene-chip {
  border-radius: var(--r-full);
  font-size: var(--fs-xxs);
}
.scene-chip.ds-button[aria-pressed='true'] {
  background: rgb(var(--ai-live));
  color: rgb(var(--media-overlay-fg));
}
.kw-chip {
  border-radius: var(--r-xs);
  font-size: var(--fs-xxs);
  background: var(--editor-library-soft);
}
.detail-fit {
  margin: 0;
}
.use-hint {
  margin: 0;
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--r-sm);
  background: var(--editor-library-soft);
  color: var(--editor-library-ink);
  box-shadow: inset 0 0 0 0.5px var(--editor-library-line);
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
