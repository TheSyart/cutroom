<script setup lang="ts">
import { recipeTiming } from '../../../../../../packages/core/src/editing/reuse/recipe-timing'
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
import { desktopBridge } from '../../api/desktopBridge'
import { createGallery, groups } from './motionGallery'

import { useReducedMotion } from '../../composables/useReducedMotion'
import RangeInput from '../ui/RangeInput.vue'
import Button from '../ui/Button.vue'
import Chip from '../ui/Chip.vue'
import IconButton from '../ui/IconButton.vue'
import CatalogDialog from './CatalogDialog.vue'
import {
  filterMotionStyles,
  getMotionStyleById,
  MAX_SELECTED_MOTION_STYLES,
  MOTION_STYLE_ITEMS,
  MOTION_STYLE_SERIES,
  type MotionStyleItem,
} from './motionStyleCatalog'

const audioFiles = import.meta.glob<string>(
  '../../../../../../skills/motion-director/recipes/*/beat.wav',
  { eager: true, query: '?url', import: 'default' },
)
const fallbackBeat = computed(
  () =>
    audioFiles[
      '../../../../../../skills/motion-director/recipes/' +
        active.value?.id +
        '/beat.wav'
    ],
)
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
const portSpec = computed(() =>
  open.value ? engine().portFor(active.value?.id ?? '') : undefined,
)
const frames = computed(
  () =>
    portSpec.value?.frames ??
    recipeTiming(active.value?.id ?? '').durationFrames,
)
const sound = ref('')
const beat = computed(() => (portSpec.value ? sound.value : fallbackBeat.value))
watchPostEffect((clean) => {
  const key = active.value?.id,
    file = portSpec.value?.audio
  sound.value = ''
  if (!open.value || !key || !file) return
  let cancelled = false,
    url = ''
  clean(() => {
    cancelled = true
    if (url) URL.revokeObjectURL(url)
  })
  void desktopBridge()
    ?.motionPort?.(key, 'audio')
    .then((data) => {
      if (!cancelled && typeof data !== 'string') {
        url = URL.createObjectURL(
          new Blob([new Uint8Array(data)], {
            type: file.endsWith('wav') ? 'audio/wav' : 'audio/mp4',
          }),
        )
        sound.value = url
      }
    })
    .catch(() => {
      if (!cancelled) failure.value = '动效音轨加载失败'
    })
})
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
            .render(tile, tile.dataset.styleId!, 138)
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
const preview = ref<HTMLCanvasElement>(),
  audio = ref<HTMLAudioElement>()
const reducedMotion = useReducedMotion()
const paused = ref(reducedMotion.value),
  position = ref(0),
  zoom = ref(1),
  failure = ref('')
watch(reducedMotion, (v) => {
  paused.value = v
})
watch(
  () => active.value?.id,
  () => {
    position.value = 0
    zoom.value = 1
    failure.value = ''
  },
)
let hover: ReturnType<typeof setTimeout> | undefined
function stopHover() {
  clearTimeout(hover)
}
function inspect(id: string) {
  stopHover()
  if (!reducedMotion.value)
    hover = setTimeout(() => {
      focusedId.value = id
    }, 250)
}
function cleanup() {
  stopHover()
  observer?.disconnect()
  gallery?.dispose()
  gallery = undefined
}
watch(open, (visible) => {
  if (!visible) cleanup()
})
onBeforeUnmount(cleanup)
let epoch = 0
function seek(e: Event) {
  position.value = Number((e.target as HTMLInputElement).value)
  epoch = performance.now() - (position.value * 1000) / 30
  if (audio.value) audio.value.currentTime = position.value / 30
}
watchPostEffect((dispose) => {
  const target = preview.value,
    id = active.value?.id,
    still = paused.value,
    player = audio.value
  if (
    !target ||
    !id ||
    !open.value ||
    typeof requestAnimationFrame === 'undefined'
  )
    return
  target.dataset.styleId = id
  let cancelled = false,
    handle = 0,
    last = -1,
    scale = -1
  const start = () => {
    epoch = performance.now() - (position.value * 1000) / 30
  }
  if (still) player?.pause()
  else if (player) {
    player.currentTime = position.value / 30
    void player.play().catch(() => {})
  }
  const tick = async (now: number) => {
    if (cancelled) return
    if (last < 0) start()
    if (!still)
      position.value = Math.max(
        0,
        Math.floor(
          (player && !player.paused
            ? player.currentTime
            : (now - epoch) / 1000) * 30,
        ) % frames.value,
      )
    if (last !== position.value || scale !== zoom.value) {
      last = position.value
      scale = zoom.value
      try {
        await engine().render(target, id, last, scale, true)
      } catch {
        if (!cancelled) failure.value = '实时预览暂不可用'
        return
      }
    }
    if (!cancelled) handle = requestAnimationFrame(tick)
  }
  handle = requestAnimationFrame(tick)
  dispose(() => {
    cancelled = true
    cancelAnimationFrame(handle)
    player?.pause()
  })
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
        <div class="preview">
          <canvas
            ref="preview"
            width="768"
            height="432"
            :aria-label="active.name + ' 实时动效'"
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
        <p v-if="failure" role="alert">{{ failure }}</p>
        <div class="motion-controls">
          <RangeInput
            aria-label="预览进度"
            min="0"
            :max="frames - 1"
            :value="position"
            @input="seek"
          />
          <label
            >缩放
            <RangeInput
              aria-label="预览缩放"
              min="0.8"
              max="1.2"
              step="0.01"
              :value="zoom"
              @input="zoom = Number(($event.target as HTMLInputElement).value)"
          /></label>
          <Button size="sm" @click="saveSource(active.id)">下载源码</Button>
        </div>
        <audio
          v-if="beat"
          :key="active.id"
          ref="audio"
          :src="beat"
          loop
          muted
          controls
        />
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
