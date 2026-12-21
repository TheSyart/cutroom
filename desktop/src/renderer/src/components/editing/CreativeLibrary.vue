<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import {
  ArrowLeft,
  ArrowUpRight,
  Brain,
  Check,
  ChevronLeft,
  Layers,
  Maximize,
  Minimize,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-vue-next'
import type { ResourcePlacement } from '@emperor/core/api'
import shots from 'virtual:cutroom-shots'
import { core } from '../../api/http'
import { useReducedMotion } from '../../composables/useReducedMotion'
import Button from '../ui/Button.vue'
import Select from '../ui/Select.vue'
import TextField from '../ui/TextField.vue'
import SearchField from '../ui/SearchField.vue'
import CatalogDialog from './CatalogDialog.vue'
import MotionHover from './MotionHover.vue'
import MotionViewer from './MotionViewer.vue'
import ShotViewer from './ShotViewer.vue'
import CreativeCase from './CreativeCase.vue'
import ResourceMediaPreview from './ResourceMediaPreview.vue'
import ResourceLibraryPanel from './ResourceLibraryPanel.vue'
import MotionStylePicker from './MotionStylePicker.vue'
import { useEditingWorkspace } from './editingStore'
import { useMotionTiles } from './useMotionTiles'
import { MAX_SELECTED_MOTION_STYLES } from './motionStyleCatalog'
import {
  selectedMotionStyleIdsFor,
  setSelectedMotionStyleIds,
} from './motionStyleSelection'
import {
  pendingShotFor,
  selectShot,
  pendingItemsFor,
  toggleItem,
  sameReference,
} from './shotSelection'
import {
  creativeResults,
  blankFilters,
  sourceOf,
  kindOf,
  mediumOf,
  kinds,
  keyOf,
  relatedItems,
  type Category,
  type Inventory,
  type Entry,
} from './creativeCatalog'
import { sourceLabel, useCreativeMemory } from './useCreativeMemory'
const props = defineProps<{
  sessionId?: string | null
  locate: (row: ResourcePlacement) => Promise<void>
}>()
const emit = defineEmits<{ close: []; handoff: [] }>()
const workspace = useEditingWorkspace()
const catalog = shallowRef<Inventory>()
const session = computed(() => props.sessionId || undefined)
const loading = ref(true),
  error = ref('')
const q = ref(''),
  filters = ref(blankFilters()),
  chosen = ref('')
const large = ref(false),
  detail = ref(false),
  hover = ref('')
const mode = ref<'catalog' | 'memory' | 'media'>('catalog')
const find = ref<InstanceType<typeof SearchField>>(),
  list = ref<HTMLDivElement>()
const mediaId = ref(''),
  series = ref(false)
const { engine, vThumbnail, dispose } = useMotionTiles()
const {
  memory,
  edit,
  newText,
  undoToken,
  error: memoryError,
  busy,
  read,
  change,
  save,
} = useCreativeMemory()
const reduced = useReducedMotion()
const mediaQuery = window.matchMedia?.('(max-width:800px)')
const narrow = ref(!!mediaQuery?.matches)
function resize() {
  narrow.value = !!mediaQuery?.matches
}
onMounted(() => mediaQuery?.addEventListener('change', resize))
onBeforeUnmount(() => mediaQuery?.removeEventListener('change', resize))
const position = ref(0),
  paused = ref(reduced.value),
  muted = ref(true)
const removed = shallowRef<Entry>()
const entries = computed(() => catalog.value?.entries ?? [])
const materials = computed(
  () => new Map(catalog.value?.media.map((m) => [m.id, m])),
)
const assets = computed(
  () => new Map(workspace.displayProject.value?.assets.map((a) => [a.id, a])),
)
const shotMap = new Map(shots.map((s) => [s.id, s]))
const results = computed(() =>
  creativeResults(entries.value, filters.value, q.value),
)
const item = computed(
  () =>
    results.value.find((e) => keyOf(e) === chosen.value) ?? results.value[0],
)
const related = computed(() =>
  item.value ? relatedItems(entries.value, item.value) : [],
)
const original = computed(() =>
  item.value?.ref.kind === 'recipe'
    ? related.value.find((e) => e.caseStudy?.approval === 'creator')
    : undefined,
)
const resource = (e: Entry) => materials.value.get(e.familyId)
const asset = (e: Entry) =>
  e.ref.scope === 'project' ? assets.value.get(e.ref.id) : undefined
const styles = computed(() => selectedMotionStyleIdsFor(session.value))
const shot = computed(() =>
  item.value?.ref.kind === 'shot' ? shotMap.get(item.value.ref.id) : undefined,
)
const source = (m: { example?: string }) =>
  entries.value.find((e) => e.ref.id === m.example)
const facet = (f: (e: Entry) => string | undefined) =>
  computed(() => [
    ...new Set(
      entries.value
        .filter(
          (e) =>
            filters.value.kind === '全部' || kindOf(e) === filters.value.kind,
        )
        .map(f)
        .filter((v): v is string => !!v),
    ),
  ])
const goals = facet((e) => e.purpose),
  medias = facet(mediumOf),
  methods = facet((e) => e.technique)
const isChosen = computed(() => {
  const e = item.value
  if (!e) return false
  if (e.ref.kind === 'shot')
    return pendingShotFor(session.value)?.shot.id === e.ref.id
  if (e.ref.kind === 'recipe') return styles.value.includes(e.ref.id)
  return pendingItemsFor(session.value).some((x) => sameReference(x.ref, e.ref))
})
function toggle() {
  const e = item.value
  if (!e) return false
  error.value = ''
  if (e.ref.kind === 'shot')
    return selectShot(session.value, isChosen.value ? undefined : e.ref.id)
  if (e.ref.kind === 'recipe') {
    if (!isChosen.value && styles.value.length >= MAX_SELECTED_MOTION_STYLES) {
      error.value = '最多选择三款动效，请先取消一项'
      return false
    }
    setSelectedMotionStyleIds(
      session.value,
      isChosen.value
        ? styles.value.filter((id) => id !== e.ref.id)
        : [...styles.value, e.ref.id],
    )
  } else toggleItem(session.value, e)
  return true
}
function send() {
  if (isChosen.value || toggle()) emit('handoff')
}
let generation = 0
async function load() {
  const id = ++generation
  loading.value = true
  error.value = ''
  try {
    const result = await core('resourceLibrary.creativeCatalog', {
      sessionId: session.value,
    })
    if (id === generation) catalog.value = result
  } catch {
    if (id === generation) error.value = '无法加载创作库，请重试'
  } finally {
    if (id === generation) loading.value = false
  }
}
function reset(kind: Category = '全部') {
  q.value = ''
  filters.value = blankFilters(kind)
  chosen.value = ''
  large.value = detail.value = false
  hover.value = ''
}
function back() {
  if (large.value) {
    large.value = false
    return
  }
  if (mode.value !== 'catalog') {
    mode.value = 'catalog'
    edit.value = ''
    return
  }
  detail.value = false
  void nextTick(() =>
    list.value
      ?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
      ?.focus(),
  )
}
function pick(e: Entry) {
  hover.value = ''
  chosen.value = keyOf(e)
  detail.value = true
  if (session.value)
    void core('resourceLibrary.inspectReference', {
      sessionId: session.value,
      ref: e.ref,
    }).catch(() => {})
}
function jump(e: Entry) {
  mode.value = 'catalog'
  reset(kindOf(e))
  pick(e)
  void nextTick(() =>
    list.value
      ?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
      ?.scrollIntoView?.({ block: 'nearest' }),
  )
}
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }))
const sources = options(['全部来源', '内置', '个人', '当前工程'])
function returnFromMedia() {
  mode.value = 'catalog'
  void load()
}
function openMemory() {
  mode.value = 'memory'
  large.value = false
  void read()
}
function editMemory(id: string, text: string) {
  edit.value = id
  newText.value = text
}
function manage(id = '') {
  mediaId.value = id
  mode.value = 'media'
}
async function locateMedia(row: ResourcePlacement) {
  await props.locate(row)
  emit('close')
}
async function visibility(e: Entry, listed: boolean) {
  try {
    await core('resourceLibrary.setCaseListed', { ref: e.ref, listed })
    if (
      !listed &&
      pendingItemsFor(session.value).some((x) => sameReference(x.ref, e.ref))
    )
      toggleItem(session.value, e)
    removed.value = listed ? undefined : e
    await load()
    if (listed) jump(e)
    else detail.value = large.value = false
  } catch {
    error.value = '案例已发生变化，请刷新后再试'
  }
}
function keyboard(e: KeyboardEvent) {
  if (
    e.key !== '/' ||
    mode.value !== 'catalog' ||
    e.isComposing ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    (e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')
  )
    return
  e.preventDefault()
  detail.value = large.value = false
  void nextTick(() => find.value?.focus())
}
watch(
  [filters, q],
  () => {
    detail.value = large.value = false
    hover.value = ''
    list.value?.scrollTo?.(0, 0)
  },
  { deep: true, flush: 'sync' },
)
watch(item, () => {
  position.value = 0
  paused.value = reduced.value
})
watch(reduced, (v) => {
  if (v) {
    hover.value = ''
    paused.value = true
  }
})
watch(session, () => {
  removed.value = undefined
  catalog.value = undefined
  reset()
  void load()
})
onMounted(() => {
  workspace.stopAudition()
  workspace.state.playing = false
  void load()
})
onBeforeUnmount(() => {
  generation++
  dispose()
})
</script>
<template>
  <ResourceLibraryPanel
    v-if="mode === 'media'"
    :locate="locateMedia"
    :initial-id="mediaId"
    @close="returnFromMedia"
  />
  <MotionStylePicker
    v-else-if="series"
    v-model:open="series"
    hide-trigger
    :selected-ids="styles"
    @update:selected-ids="setSelectedMotionStyleIds(session, $event)"
    @handoff="emit('handoff')"
  />
  <CatalogDialog
    v-else
    v-model="q"
    title="创作库"
    catalog-class="cr-creative"
    placeholder="搜索创作库"
    detail-label="预览"
    :expanded="large || mode === 'memory' || (detail && narrow)"
    @collapse="back"
    @close="emit('close')"
  >
    <template #content>
      <main :class="{ detail, large }" class="window" @keydown="keyboard">
        <div class="head">
          <h1 v-if="mode === 'catalog'">创作库</h1>
          <Button v-else @click="back"><ArrowLeft />返回创作库</Button>
          <nav v-if="mode === 'catalog'" aria-label="分类">
            <Button
              v-for="k in kinds"
              :key="k"
              @click="reset(k)"
              :aria-pressed="filters.kind === k"
            >
              {{ k }}
            </Button>
          </nav>
          <div class="space"></div>
          <Button v-if="mode === 'catalog'" class="memory" @click="openMemory">
            <Brain />创作记忆
          </Button>
          <Button class="ico" aria-label="关闭目录" @click="emit('close')">
            <X />
          </Button>
        </div>
        <template v-if="mode === 'catalog'">
          <div v-if="error" class="alert" role="alert">
            {{ error }} <Button @click="load">刷新</Button>
          </div>
          <div v-if="removed" class="alert" role="status">
            已从创作库移除「{{ removed.label }}」<Button
              @click="visibility(removed, true)"
            >
              <RotateCcw />撤销
            </Button>
          </div>
          <div
            v-if="catalog?.degradedSources.length"
            class="alert"
            role="status"
          >
            部分来源暂时不可用 <Button @click="load">重试</Button>
          </div>
          <div class="panes">
            <section class="browse">
              <div class="searchrow">
                <SearchField
                  ref="find"
                  class="search"
                  v-model="q"
                  placeholder="搜索作品、镜头、动效、素材…"
                  aria-label="搜索创作库"
                  maxlength="512"
                >
                  <template #trailing><kbd v-if="!q">/</kbd></template>
                </SearchField>
                <Select
                  class="filter"
                  v-model="filters.cat"
                  aria-label="来源"
                  :options="sources"
                />
              </div>
              <div class="strip">
                <Select
                  v-if="goals.length"
                  size="sm"
                  class="filter"
                  v-model="filters.goal"
                  aria-label="表达目的"
                  :options="options(['全部目的', ...goals])"
                />
                <Select
                  v-if="methods.length"
                  size="sm"
                  class="filter"
                  v-model="filters.method"
                  aria-label="手法"
                  :options="options(['全部手法', ...methods])"
                />
                <Select
                  size="sm"
                  class="filter"
                  v-model="filters.media"
                  aria-label="载体"
                  :options="options(['全部载体', ...medias])"
                />
                <span class="space"></span>
                <Button
                  v-if="filters.kind === '素材'"
                  class="manage"
                  @click="manage()"
                >
                  管理素材
                </Button>
                <Button
                  v-if="filters.kind === '动效'"
                  class="manage"
                  @click="series = true"
                >
                  浏览系列
                </Button>
                <small>{{ results.length }} 项</small>
              </div>
              <div ref="list" class="scroll">
                <div v-if="results.length" class="grid">
                  <Button
                    class="card"
                    v-for="e in results"
                    :key="keyOf(e)"
                    :data-id="e.ref.id"
                    :aria-pressed="item === e"
                    @click="pick(e)"
                    @mouseenter="hover = reduced || e === item ? '' : keyOf(e)"
                    @mouseleave="hover = ''"
                  >
                    <div class="thumb">
                      <CreativeCase
                        v-if="e.caseStudy"
                        :item="e"
                        :play="hover === keyOf(e)"
                      />
                      <template v-else-if="e.ref.kind === 'shot'">
                        <img
                          :src="'/shot-library/' + e.ref.id + '.jpg'"
                          loading="lazy"
                          alt=""
                        />
                        <video
                          v-if="hover === keyOf(e)"
                          :src="'/shot-library/' + e.ref.id + '.mp4'"
                          autoplay
                          loop
                          muted
                          playsinline
                        />
                      </template>
                      <template v-else-if="e.ref.kind === 'recipe'">
                        <canvas
                          v-thumbnail="{ id: e.ref.id }"
                          width="0"
                          height="270"
                        />
                        <MotionHover
                          v-if="hover === keyOf(e)"
                          :engine="engine()"
                          :id="e.ref.id"
                          :ratio="null"
                          @failed="hover = ''"
                        />
                      </template>
                      <ResourceMediaPreview
                        v-else-if="asset(e) || resource(e)"
                        :resource="resource(e)"
                        :asset="asset(e)"
                        :session-id="session"
                        mode="thumbnail"
                      />
                      <span v-else class="fallback"
                        ><Layers />{{ e.label }}</span
                      >
                      <span class="marker" v-if="item === e"><Check /></span>
                      <span class="kind">{{ kindOf(e) }}</span>
                    </div>
                    <div class="caption">
                      <strong>{{ e.label }}</strong
                      ><small>{{
                        e.ref.scope === 'builtin' ? e.ref.id : sourceOf(e)
                      }}</small>
                    </div>
                  </Button>
                </div>
                <div v-else-if="loading" class="empty" role="status">
                  正在读取创作库…
                </div>
                <div v-else class="empty">
                  <Search /><b>没有匹配结果</b
                  ><Button @click="reset()">清除筛选</Button>
                </div>
              </div>
            </section>
            <aside v-if="item" :key="keyOf(item)">
              <div class="detail-head">
                <Button class="back" @click="back"><ChevronLeft />列表</Button>
                <small
                  >{{ kindOf(item) }} <span> / </span
                  >{{
                    original
                      ? '原版案例'
                      : item.caseStudy?.approval === 'creator'
                        ? '创作者认可的原版'
                        : item.technique || item.category || mediumOf(item)
                  }}</small
                >
                <span class="space"></span>
                <Button
                  v-if="!shot && (item.ref.kind !== 'recipe' || original)"
                  class="ico"
                  @click="large = !large"
                  :aria-label="large ? '缩小' : '放大'"
                >
                  <Minimize v-if="large" /><Maximize v-else />
                </Button>
              </div>
              <div v-if="item.caseStudy || original" class="stage">
                <CreativeCase
                  :item="original || item"
                  :play="!reduced && !hover"
                  detail
                />
              </div>
              <ShotViewer
                v-else-if="shot"
                :shot="shot"
                :active="!hover"
                v-model:expanded="large"
              />
              <MotionViewer
                v-else-if="item.ref.kind === 'recipe'"
                :engine="engine()"
                :id="item.ref.id"
                :name="item.label"
                :full="large"
                v-model:frame="position"
                v-model:paused="paused"
                v-model:muted="muted"
                :suspended="!!hover"
                @expand="large = !large"
              />
              <ResourceMediaPreview
                v-else-if="asset(item) || resource(item)"
                :resource="resource(item)"
                :asset="asset(item)"
                :session-id="session"
                mode="detail"
              />
              <div v-else class="stage">
                <div class="fallback"><Layers />在所属工程中查看可编辑内容</div>
              </div>
              <div class="desc">
                <div class="title">
                  <h2>{{ item.label }}</h2>
                  <small v-if="item.ref.scope === 'builtin'">{{
                    item.ref.id
                  }}</small>
                </div>
                <div class="tags">
                  <span v-if="item.purpose">{{ item.purpose }}</span
                  ><span>{{ mediumOf(item) }}</span
                  ><span>{{ sourceOf(item) }}</span>
                  <span v-if="item.access === 'reference_only'">仅供改写</span>
                  <span v-else-if="item.ref.scope === 'project'"
                    >工程内使用</span
                  >
                  <span v-if="item.caseStudy?.sourceId">可回到制作源</span>
                </div>
                <p v-if="item.desc || item.fit">
                  {{ item.desc }} {{ item.fit }}
                </p>
                <p v-if="item.useHint" class="muted">{{ item.useHint }}</p>
                <p v-if="item.caseStudy" class="muted">
                  {{
                    item.caseStudy.approval === 'creator'
                      ? '创作者认可'
                      : '独立复核'
                  }}
                  · 版本 {{ item.caseStudy.sourceVersion.slice(0, 8) }} ·
                  无声预览
                </p>
                <div class="links">
                  <Button
                    class="ref"
                    v-for="e in related.slice(0, 5)"
                    :key="keyOf(e)"
                    @click="jump(e)"
                  >
                    {{
                      e.caseStudy?.approval === 'creator'
                        ? '查看原版'
                        : '相关' + kindOf(e)
                    }}
                    · {{ e.label }}<ArrowUpRight />
                  </Button>
                  <Button
                    v-if="item.caseStudy"
                    class="ref"
                    @click="visibility(item, false)"
                  >
                    <Trash2 />移出创作库
                  </Button>
                  <Button
                    v-if="resource(item)"
                    class="ref"
                    @click="manage(resource(item)?.id)"
                  >
                    {{
                      item.ref.kind === 'voice'
                        ? '音色与试听'
                        : '素材详情与定位'
                    }}<ArrowUpRight />
                  </Button>
                </div>
              </div>
              <footer>
                <Button class="soft" @click="toggle">
                  <Check v-if="isChosen" /><Plus v-else />{{
                    isChosen ? '取消暂选' : '暂选'
                  }}
                </Button>
                <Button variant="primary" class="primary" @click="send">
                  {{
                    kindOf(item) === '素材'
                      ? '交给 Agent 使用'
                      : '交给 Agent 改写'
                  }}<ArrowUpRight />
                </Button>
              </footer>
            </aside>
            <aside v-else class="empty">
              <Layers />
              <p>选择一项查看预览</p>
            </aside>
          </div>
        </template>
        <section v-else class="mem">
          <div class="between">
            <h2>创作记忆</h2>
            <Button
              v-if="memory"
              class="soft"
              :disabled="busy"
              @click="change({ action: 'pause', paused: !memory.paused })"
            >
              <Play v-if="memory.paused" /><Pause v-else />{{
                memory.paused ? '恢复学习' : '暂停学习'
              }}
            </Button>
          </div>
          <p v-if="memory">
            {{
              memory.paused
                ? '已暂停学习，已有记忆仍可使用'
                : '正在本机学习创作偏好'
            }}。获得工程编辑授权的 Agent 只会收到与任务相关的摘要。
          </p>
          <div v-if="memoryError" role="alert">
            {{ memoryError }} <Button @click="read">刷新</Button>
          </div>
          <article v-for="m of memory?.items" :key="m.id">
            <div class="between">
              <small>{{ m.scopeLabel }}</small>
              <div>
                <Button
                  class="ico"
                  aria-label="更正"
                  :disabled="busy"
                  @click="editMemory(m.id, m.text)"
                >
                  <Pencil /></Button
                ><Button
                  class="ico"
                  aria-label="遗忘"
                  :disabled="busy"
                  @click="
                    change({ action: 'forget', id: m.id, revision: m.revision })
                  "
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
            <div v-if="edit === m.id" class="row">
              <TextField
                class="edit-text"
                v-model="newText"
                aria-label="记忆内容"
                maxlength="220"
                @keyup.enter="save(m)"
                @keydown.esc.prevent.stop="edit = ''"
              /><Button @click="edit = ''">取消</Button
              ><Button
                variant="primary"
                class="primary"
                :disabled="busy || !newText.trim()"
                @click="save(m)"
              >
                保存
              </Button>
            </div>
            <h3 v-else>{{ m.text }}</h3>
            <small
              >{{ sourceLabel[m.source] }} ·
              {{ new Date(m.updatedAt).toLocaleDateString() }}</small
            >
            <Button v-if="source(m)" class="ref" @click="jump(source(m)!)">
              查看依据<ArrowUpRight />
            </Button>
          </article>
          <div v-if="undoToken" class="row" role="status">
            已遗忘<Button
              :disabled="busy"
              @click="change({ action: 'restore', undoToken })"
            >
              <RotateCcw />撤销
            </Button>
          </div>
          <p v-else-if="memory && !memory.items.length">暂无创作记忆</p>
        </section>
      </main>
    </template>
  </CatalogDialog>
</template>
<style scoped src="./creativeLibrary.css"></style>
