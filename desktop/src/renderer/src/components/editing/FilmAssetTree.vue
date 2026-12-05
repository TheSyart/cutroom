<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  watch,
} from 'vue'
import {
  ArrowRight,
  AudioLines,
  ChevronRight,
  FileImage,
  Film,
  FolderOpen,
  Info,
  Layers3,
  Sparkles,
  Search,
  X,
  Target,
  Upload,
} from 'lucide-vue-next'
import type {
  EditingProcessNode,
  FilmAssetUse,
  FilmStructureFacts,
  ResolvedStructureScene,
  VideoProject,
} from '@emperor/core/editing'
import EditingProcessCard from './EditingProcessCard.vue'
import ResourceMediaPreview from './ResourceMediaPreview.vue'
import ResourceCandidateShelf from './ResourceCandidateShelf.vue'
import { useEditingWorkspace } from './editingStore'
import IconButton from '../ui/IconButton.vue'
import LinkButton from '../ui/LinkButton.vue'
import SearchField from '../ui/SearchField.vue'
import { formatTimecode } from './editingViewModel'

const props = defineProps<{
  project: VideoProject
  work?: EditingProcessNode[]
  sessionId: string
  facts: FilmStructureFacts
  scenes: ResolvedStructureScene[]
  expandedAssetId?: string | null
}>()
const emit = defineEmits<{
  locate: [use: FilmAssetUse, sceneId?: string]
  'update:expandedAssetId': [assetId: string | null]
  'import-media': []
  layout: []
}>()
const open = ref(true)
const selected = ref<string | null>(null)
const workspace = useEditingWorkspace()
const sourceFilter = ref<string | null>(null)
const query = ref('')
const searching = ref(false)
const searchInput = ref<InstanceType<typeof SearchField>>()
const pending = ref(false)
const feedback = ref('')
const sourceName = (kind: string) =>
  groups.find((g) => g.kind === kind)?.label ?? kind
const gallery = computed(() => {
  const tokens = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return props.facts.files.filter((file) => {
    if (sourceFilter.value && sourceFilter.value !== file.origin.kind)
      return false
    const text = [
      file.displayName,
      file.assetId,
      sourceName(file.origin.kind),
      mediaKind[file.kind],
      originTitle(file),
    ]
      .join(' ')
      .toLowerCase()
    return tokens.every((t) => text.includes(t))
  })
})
function toggleGroup(kind: string) {
  sourceFilter.value = sourceFilter.value === kind ? null : kind
  selected.value = null
  feedback.value = ''
}
function pickFile(id: string) {
  open.value = true
  feedback.value = ''
  toggleFile(id)
}
function toggleSearch() {
  searching.value = !searching.value
  if (searching.value) void nextTick(() => searchInput.value?.focus())
  else query.value = ''
}
async function removeFile(assetId: string) {
  if (pending.value) return
  pending.value = true
  feedback.value = ''
  const sessionId = props.sessionId
  try {
    await workspace.changeLibraryAsset({ assetId })
    if (props.sessionId === sessionId) feedback.value = '已从本工程移除'
  } catch (cause) {
    if (props.sessionId === sessionId)
      feedback.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    pending.value = false
  }
}
const historyId = ref<string | null>(null)
const canvas = ref<HTMLElement>()
const groups = [
  { kind: 'imported', label: '本地导入', icon: Upload },
  { kind: 'generated', label: 'AI 生成', icon: Sparkles },
  { kind: 'unknown', label: '来源未标注', icon: Info },
] as const
const assets = computed(
  () => new Map(props.project.assets.map((asset) => [asset.id, asset])),
)
const products = computed(() => {
  const done = new Map<string, EditingProcessNode>()
  for (const node of props.work ?? []) {
    const id = node.media?.assetId
    if (
      node.state === 'done' &&
      node.media?.materialized &&
      id &&
      assets.value.has(id)
    )
      done.set(id, node)
  }
  return done
})
const branches = computed(() =>
  groups
    .map((group) => ({
      ...group,
      count: props.facts.files.filter((file) => file.origin.kind === group.kind)
        .length,
      pending:
        group.kind === 'generated'
          ? (props.work ?? []).filter(
              (node) =>
                !node.media?.assetId ||
                !products.value.has(node.media.assetId) ||
                node.state !== 'done',
            )
          : [],
    }))
    .filter((group) => group.count || group.pending.length),
)
const selectedFile = computed(() =>
  props.facts.files.find((file) => file.assetId === selected.value),
)
const selectedProduct = computed(() =>
  selected.value ? products.value.get(selected.value) : undefined,
)
watch(
  () => props.work?.map((n) => ({ id: n.media?.callId, state: n.state })) ?? [],
  (next, previous) => {
    const known = new Set(previous?.map((n) => n.id))
    if (next.some((n) => !known.has(n.id))) open.value = true
  },
  { immediate: true },
)
const mediaKind = { image: '图片', video: '视频', audio: '音频' } as const
const mediaIcon = { image: FileImage, video: Film, audio: AudioLines } as const
function originTitle(file: FilmStructureFacts['files'][number]) {
  const origin = file.origin
  if (origin.kind !== 'generated') return file.assetId
  return [
    origin.provider,
    'model' in origin && origin.model,
    'taskId' in origin && origin.taskId,
    'receiptId' in origin && origin.receiptId,
    'chatCall' in origin && origin.chatCall?.callId,
    file.assetId,
  ]
    .filter(Boolean)
    .join(' · ')
}
const uses = computed(() => {
  const file = props.facts.files.find((f) => f.assetId === selected.value)
  return props.facts.uses
    .filter((use) => use.assetId === selected.value)
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((use) => {
      const motion =
        use.kind === 'motionObject'
          ? props.project.motionScenes?.find((m) => m.id === use.motionSceneId)
          : undefined
      const entry = props.facts.sceneEntries.find(
        (e) => e.useId === use.id && e.start <= use.start && use.start < e.end,
      )
      const scene = props.scenes.find((s) => s.id === entry?.sceneId)
      const object =
        use.kind === 'motionObject'
          ? use.scene3dPart
            ? motion?.scene3d?.parts.find((p) => p.id === use.objectId)
            : motion?.objects.find((o) => o.id === use.objectId)
          : undefined
      const title =
        object?.name ??
        (use.kind === 'motionObject' ? use.objectId : file?.displayName)
      const scope = scene
        ? '分镜 ' +
          String(props.scenes.indexOf(scene) + 1).padStart(2, '0') +
          ' · ' +
          scene.title
        : (motion?.name ?? '时间线')
      return { use, title, scene, scope }
    })
})
function revealAsset(id?: string | null) {
  open.value = true
  selected.value = id ?? null
  sourceFilter.value = null
  query.value = ''
  void nextTick(() => {
    const grid = canvas.value?.querySelector<HTMLElement>('.gallery-grid')
    const tile = grid?.querySelector<HTMLElement>('[data-selected="true"]')
    if (!grid || !tile || !grid.offsetHeight) return
    const bounds = grid.getBoundingClientRect(),
      target = tile.getBoundingClientRect()
    const scale = bounds.height / grid.offsetHeight
    if (scale && target.top < bounds.top)
      grid.scrollTop += (target.top - bounds.top) / scale
    else if (scale && target.bottom > bounds.bottom)
      grid.scrollTop += (target.bottom - bounds.bottom) / scale
  })
}
defineExpose({ revealAsset })
watch(
  () => props.project.projectId,
  () => {
    sourceFilter.value = null
    query.value = ''
    feedback.value = ''
    open.value = true
    selected.value = null
  },
)
watch(
  () => props.expandedAssetId,
  (id) => {
    if (id) revealAsset(id)
    else selected.value = null
  },
  { immediate: true },
)
watch(gallery, (files) => {
  if (selected.value && !files.some((file) => file.assetId === selected.value))
    selected.value = null
})
function toggleFile(id: string) {
  selected.value = selected.value === id ? null : id
  emit('update:expandedAssetId', selected.value)
}
const fileKey = (id: string) => 'file/' + id
const groupKey = (kind: string) => 'source/' + kind
const useKey = (id: string) => 'use/' + id
const wires = ref<{ child: string; d: string; active: boolean }[]>([])
let observer: ResizeObserver | undefined
let previousGeometry = ''
let queued = false
const observed = new Set<HTMLElement>()
function measure() {
  queued = false
  const root = canvas.value
  if (!root || !root.offsetWidth) return
  const bounds = root.getBoundingClientRect()
  const scale = bounds.width / root.offsetWidth
  if (!scale) return
  const nodes = new Map<string, HTMLElement>()
  for (const node of root.querySelectorAll<HTMLElement>('[data-media-node]'))
    nodes.set(node.dataset.mediaNode!, node)
  for (const node of observed)
    if (!root.contains(node)) {
      observer?.unobserve(node)
      observed.delete(node)
    }
  for (const node of nodes.values())
    if (!observed.has(node)) {
      observer?.observe(node)
      observed.add(node)
    }
  const next = []
  for (const [child, node] of nodes) {
    const parent = nodes.get(node.dataset.mediaParent ?? '')
    if (!parent) continue
    const from = parent.getBoundingClientRect(),
      to = node.getBoundingClientRect()
    const childOnRight = to.left >= from.right
    const x = ((childOnRight ? from.right : from.left) - bounds.left) / scale,
      y = (from.top + from.height / 2 - bounds.top) / scale
    const tx = ((childOnRight ? to.left : to.right) - bounds.left) / scale,
      ty = (to.top + to.height / 2 - bounds.top) / scale
    const mid = (x + tx) / 2
    next.push({
      child,
      d: `M${x} ${y} C${mid} ${y} ${mid} ${ty} ${tx} ${ty}`,
      active: child.startsWith('use/'),
    })
  }
  const geometry = JSON.stringify([root.offsetWidth, root.offsetHeight, next])
  if (geometry === previousGeometry) return
  previousGeometry = geometry
  wires.value = next
  emit('layout')
}
function scheduleMeasure() {
  if (!queued) {
    queued = true
    void nextTick(measure)
  }
}
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined')
    observer = new ResizeObserver(scheduleMeasure)
  scheduleMeasure()
})
onUpdated(scheduleMeasure)
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="canvas" class="film-asset-tree" :data-expanded="open">
    <svg class="asset-wires" aria-hidden="true">
      <path
        v-for="wire in wires"
        :key="wire.child"
        :d="wire.d"
        :class="{ active: wire.active }"
      />
    </svg>
    <article
      data-editorial-kind="asset"
      class="asset-card asset-root"
      data-media-node="root"
    >
      <header class="gallery-head">
        <LinkButton
          class="root-toggle"
          :aria-expanded="open"
          aria-label="展开或收起工程素材来源"
          @click="open = !open"
        >
          <FolderOpen /><strong>素材</strong
          ><small>{{ gallery.length }} 项</small
          ><ChevronRight :class="{ opened: open }" />
        </LinkButton>
        <div class="gallery-actions">
          <IconButton
            class="minor-action"
            size="xs"
            label="搜索工程素材"
            :aria-expanded="searching"
            @click="toggleSearch"
          >
            <Search />
          </IconButton>
          <IconButton
            class="minor-action"
            size="xs"
            label="导入本地素材"
            @click="emit('import-media')"
          >
            <Upload />
          </IconButton>
        </div>
      </header>
      <div
        v-if="searching || sourceFilter"
        class="gallery-filters"
        data-interactive-card
      >
        <SearchField
          v-if="searching"
          ref="searchInput"
          v-model="query"
          size="sm"
          class="gallery-search"
          aria-label="搜索工程素材"
          placeholder="搜索工程素材"
        />
        <LinkButton
          v-if="sourceFilter"
          class="source-clear"
          @click="sourceFilter = null"
        >
          {{ sourceName(sourceFilter) }} <X />
        </LinkButton>
      </div>
      <div
        class="gallery-grid"
        role="region"
        aria-label="工程素材，三列，上下滚动"
        tabindex="0"
        data-interactive-card
        @wheel="
          (event) => {
            if (!event.ctrlKey && !event.metaKey) event.stopPropagation()
          }
        "
      >
        <article
          v-for="file in gallery"
          :key="file.assetId"
          class="media-tile"
          :data-asset="file.assetId"
          :data-media-node="fileKey(file.assetId)"
          :data-media-call-id="products.get(file.assetId)?.media?.callId"
          :data-phase="products.get(file.assetId)?.media?.phase"
          :data-media-state="products.has(file.assetId) ? 'product' : undefined"
          :data-selected="selected === file.assetId"
        >
          <ResourceMediaPreview
            v-if="assets.has(file.assetId)"
            mode="tile"
            :session-id="sessionId"
            :asset="assets.get(file.assetId)!"
          />
          <LinkButton
            class="file-open"
            :data-use-count="file.useCount"
            :aria-label="file.displayName + '，' + file.useCount + ' 处使用'"
            :aria-expanded="selected === file.assetId"
            @click="pickFile(file.assetId)"
          >
            <strong class="tile-title" :title="file.displayName">{{
              file.displayName
            }}</strong>
            <span class="tile-meta"
              ><span>{{ sourceName(file.origin.kind) }}</span
              ><span>{{
                file.useCount
                  ? '使用 ' + file.useCount + ' 次 ›'
                  : '未放入时间线'
              }}</span></span
            >
          </LinkButton>
        </article>
      </div>
      <p v-if="!gallery.length" class="gallery-empty">
        {{ facts.files.length ? '没有匹配的工程素材' : '暂无工程素材' }}
      </p>
      <ResourceCandidateShelf v-if="sessionId" :session-id="sessionId" />
      <p v-if="feedback" class="gallery-empty" role="status">{{ feedback }}</p>
      <div
        v-if="
          selectedFile &&
          (assets.get(selectedFile.assetId)?.libraryResourceId ||
            selectedProduct?.history.length)
        "
        class="selected-actions"
      >
        <LinkButton
          v-if="assets.get(selectedFile.assetId)?.libraryResourceId"
          class="text-action"
          :disabled="
            pending || selectedFile.useCount > 0 || workspace.readOnly.value
          "
          @click="removeFile(selectedFile.assetId)"
          >从本工程移除</LinkButton
        >
        <LinkButton
          v-if="selectedProduct?.history.length"
          class="text-action"
          :aria-expanded="historyId === selectedProduct.id"
          @click="
            historyId =
              historyId === selectedProduct.id ? null : selectedProduct.id
          "
          >制作记录</LinkButton
        >
        <p
          v-if="selectedProduct && historyId === selectedProduct.id"
          class="file-meta"
        >
          {{ selectedProduct.history.join(' · ') }}
        </p>
      </div>
      <slot />
    </article>
    <div v-if="open && branches.length" class="asset-branches">
      <section v-for="group in branches" :key="group.kind" class="asset-branch">
        <article
          class="asset-card source"
          data-editorial-kind="asset"
          role="button"
          tabindex="0"
          :aria-pressed="sourceFilter === group.kind"
          @keydown.space.prevent="toggleGroup(group.kind)"
          @click="toggleGroup(group.kind)"
          @keydown.enter.prevent="toggleGroup(group.kind)"
          :data-origin="group.kind"
          :data-media-node="groupKey(group.kind)"
          data-media-parent="root"
        >
          <div class="eyebrow"><component :is="group.icon" />素材来源</div>
          <div class="spread">
            <strong>{{ group.label }}</strong
            ><small>{{ String(group.count).padStart(2, '0') }}</small>
          </div>
        </article>
        <div v-if="group.pending.length" class="asset-files">
          <div
            v-for="node in group.pending"
            :key="node.id"
            class="file-row"
            :data-media-call-id="node.media?.callId"
            :data-phase="node.media?.phase"
            :data-media-state="node.state"
          >
            <EditingProcessCard
              class="file"
              :data-media-node="'process/' + node.id"
              :data-media-parent="groupKey(group.kind)"
              :node="node"
              :progress="
                node.media?.progress != null && node.state === 'working'
                  ? node.body + ' · ' + node.media.progress + '%'
                  : undefined
              "
            />
          </div>
        </div>
      </section>
    </div>
    <div v-if="selectedFile && uses.length" class="use-list">
      <LinkButton
        v-for="row in uses"
        :key="row.use.id"
        class="asset-card use"
        data-editorial-kind="asset"
        :data-media-node="useKey(row.use.id)"
        data-media-parent="root"
        :data-use-id="row.use.id"
        :data-asset-id="selectedFile.assetId"
        :data-scene-id="row.scene?.id"
        :data-object-id="
          row.use.kind === 'motionObject' ? row.use.objectId : undefined
        "
        :data-motion-id="
          row.use.kind === 'motionObject' ? row.use.motionSceneId : undefined
        "
        :data-clip-id="row.use.kind === 'clip' ? row.use.clipId : undefined"
        :data-start="row.use.start"
        :data-end="row.use.end"
        @click="emit('locate', row.use, row.scene?.id)"
      >
        <span class="eyebrow"
          ><component
            :is="
              row.use.kind === 'motionObject'
                ? Layers3
                : mediaIcon[selectedFile.kind]
            "
          />{{ row.scope }}</span
        >
        <span class="spread"
          ><strong class="file-title">{{ row.title }}</strong
          ><Target
        /></span>
        <span class="file-meta"
          >{{ formatTimecode(row.use.start) }} –
          {{ formatTimecode(row.use.end) }}</span
        >
        <span class="link-hint"
          >定位到{{
            row.use.kind === 'motionObject'
              ? '对象'
              : selectedFile.kind === 'audio'
                ? '声音'
                : '片段'
          }}<ArrowRight
        /></span>
      </LinkButton>
    </div>
  </div>
</template>

<style scoped>
.film-asset-tree,
.asset-branch,
.file-row {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  width: max-content;
}
.film-asset-tree {
  flex-direction: row;
  position: relative;
  gap: calc(var(--space-8) + var(--space-5));
}
.asset-root {
  order: 1;
}
.asset-branches {
  order: 0;
}
.use-list {
  order: 2;
}
.selected-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0 var(--space-3) var(--space-2);
}
.asset-branch {
  gap: calc(var(--space-8) + var(--space-6));
}
.file-row {
  gap: calc(2 * var(--space-8));
}
.asset-branches,
.asset-files,
.use-list {
  display: grid;
  justify-content: start;
  gap: var(--space-4);
}
.film-asset-tree .asset-card {
  position: relative;
  box-sizing: border-box;
  display: grid;
  gap: var(--space-2);
  min-width: 0;
  align-content: start;
  border-radius: var(--r-lg);
  border: 0;
  box-shadow: inset 0 0 0 0.5px var(--hairline);
  background: rgb(var(--surface-base));
  color: rgb(var(--text-1));
  padding: var(--space-3) var(--space-4);
  text-align: left;
  font: inherit;
}
.asset-card strong {
  font: var(--weight-semibold) var(--type-body-sm) var(--font-sans);
}
.film-asset-tree .asset-root {
  display: block;
  width: clamp(288px, calc(100vw - 48px), 510px);
  padding: 0;
  border-inline-start: 3px solid var(--editor-tree-asset);
  background: rgb(var(--surface-base));
}
.gallery-head,
.gallery-actions,
.asset-root .root-toggle,
.source-clear,
.gallery-filters {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
}
.gallery-head {
  justify-content: space-between;
  padding: var(--space-3);
  gap: var(--space-1-5);
}
.gallery-head button,
.gallery-filters button,
.file-open {
  font: inherit;
  color: inherit;
  cursor: pointer;
}
.gallery-head .root-toggle {
  min-width: 0;
  gap: var(--space-1-5);
}
.gallery-head .root-toggle strong {
  font: var(--weight-semibold) var(--type-body) var(--font-sans);
}
.gallery-head .root-toggle small {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  white-space: nowrap;
}
.gallery-head .root-toggle svg {
  color: var(--editor-tree-asset);
  width: var(--icon-md);
  height: var(--icon-md);
}
.gallery-head .root-toggle svg:last-child {
  width: var(--icon-xs);
  height: var(--icon-xs);
}
.gallery-actions .minor-action {
  display: grid;
  place-items: center;
  border: 0;
  background: none;
  color: rgb(var(--text-2));
  padding: var(--space-0-5);
}
.gallery-actions svg,
.source-clear svg {
  width: var(--icon-sm);
  height: var(--icon-sm);
}
.source-clear {
  font-size: var(--fs-xxs);
  box-shadow: inset 0 0 0 1px rgb(var(--editor-accent) / 0.36);
  background: rgb(var(--surface-base));
  color: rgb(var(--editor-accent));
  padding: var(--space-1) var(--space-2);
  border-radius: var(--r-xs);
  white-space: nowrap;
}
.gallery-filters {
  margin: 0 var(--space-2-5) var(--space-2);
}
.gallery-search {
  min-width: 0;
  flex: 1;
}
.gallery-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: max-content;
  gap: var(--space-2);
  max-height: 204px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  touch-action: pan-y;
  margin: 0 var(--space-2) var(--space-2);
  padding: var(--space-0-5) var(--space-1) var(--space-0-5) var(--space-0-5);
}
.gallery-grid:empty {
  display: none;
}
.gallery-empty {
  margin: var(--space-1) var(--space-3) var(--space-3);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
}
.media-tile {
  display: grid;
  gap: var(--space-1-5);
  min-width: 0;
  padding: var(--space-2) var(--space-2) var(--space-1-5);
  box-sizing: border-box;
  box-shadow: inset 0 0 0 1px var(--hairline);
  border-radius: var(--r-sm);
  background: color-mix(
    in srgb,
    var(--editor-tree-asset) 6%,
    rgb(var(--surface-base))
  );
}
.media-tile[data-selected='true'],
.source[aria-pressed='true'] {
  outline: 1px solid var(--editor-tree-asset);
  outline-offset: -1px;
}
.file-open {
  display: grid;
  gap: var(--space-0-5);
  min-width: 0;
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  padding: 0;
}
.file-open .tile-title {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-weight: var(--weight-semibold);
  font-size: var(--fs-xs);
}
.tile-meta {
  display: flex;
  gap: var(--space-0-5);
  justify-content: space-between;
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
}
@media (max-width: 420px) {
  .gallery-head {
    padding: var(--space-2);
  }
  .gallery-grid {
    gap: var(--space-1-5);
    margin-inline: var(--space-2);
  }
  .media-tile {
    padding: var(--space-1-5);
  }
  .tile-meta {
    flex-wrap: wrap;
  }
  .file-open .tile-title {
    font-size: var(--fs-xxxs);
  }
  .gallery-actions {
    gap: var(--space-0-5);
  }
}

.source {
  width: 168px;
  min-height: 82px;
}
.file {
  width: 239px;
}
.use,
.empty {
  width: 245px;
}
.asset-wires {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}
.asset-wires path {
  fill: none;
  stroke: rgb(var(--editor-accent) / 0.48);
  stroke-width: 1.4;
}
.asset-wires path.active {
  stroke: rgb(var(--editor-accent));
}
.eyebrow,
.file-meta,
.footer,
.spread small,
.empty {
  color: rgb(var(--text-3));
  font: var(--weight-regular) var(--type-caption) var(--font-sans);
}
.eyebrow,
.spread,
.root-toggle,
.footer,
.text-action,
.link-hint {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
}
.spread,
.footer,
.root-toggle {
  justify-content: space-between;
}
.root-toggle,
.text-action,
.file-image {
  appearance: none;
  background: transparent;
  border: 0;
  color: inherit;
  padding: 0;
  cursor: pointer;
  font: inherit;
}
.root-toggle strong {
  font: var(--weight-semibold) var(--type-title) var(--font-sans);
}
.eyebrow svg,
.text-action svg,
.spread svg,
.root-toggle svg,
.link-hint svg {
  width: var(--icon-sm);
  height: var(--icon-sm);
  flex-shrink: 0;
}
.root-toggle svg.opened {
  transform: rotate(90deg);
}
.file-title {
  overflow-wrap: anywhere;
}
.film-asset-tree .file-image {
  display: block;
  position: relative;
  width: 100%;
  aspect-ratio: 16/9;
  overflow: hidden;
  border-radius: var(--r-md);
  background: rgb(var(--editor-stage));
}
.file-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.file-image svg {
  position: absolute;
  right: var(--space-1);
  top: var(--space-1);
  border-radius: var(--r-sm);
  padding: var(--space-0-5);
  width: var(--icon-lg);
  height: var(--icon-lg);
  background: rgb(var(--surface-base) / 0.82);
}
.footer {
  box-shadow: inset 0 0.5px var(--hairline);
  padding-top: var(--space-2);
}
.text-action,
.link-hint {
  width: fit-content;
  font: var(--weight-medium) var(--type-caption) var(--font-sans);
  color: rgb(var(--editor-accent));
}
.import {
  position: absolute;
  right: var(--space-3);
  top: var(--space-3);
}
.use {
  appearance: none;
  cursor: pointer;
}
.film-asset-tree .use:hover,
.film-asset-tree .file.selected {
  box-shadow: inset 0 0 0 1px rgb(var(--editor-accent) / 0.8);
  text-decoration: none;
}
button:focus-visible {
  outline: 2px solid rgb(var(--editor-accent));
  outline-offset: 2px;
}
</style>
