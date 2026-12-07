<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArrowUpRight,
  AudioLines,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  Mic,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-vue-next'
import type {
  GeneratedResource,
  ResourcePlacement,
  ResourceSource,
} from '@emperor/core/api'
import { core } from '../../api/http'
import { onCoreEvent, selectFile } from '../../api/backend'
import { useTheme } from '../../composables/useTheme'
import brandMark from '../../../../../../assets/brand/cutroom-mark-small.svg'
import { useEditingWorkspace } from './editingStore'
import { activeSoundAudition } from './soundAudition'
import { formatTimecode } from './editingViewModel'
import ResourceMediaPreview from './ResourceMediaPreview.vue'
import Button from '../ui/Button.vue'
import SearchField from '../ui/SearchField.vue'

const props = defineProps<{
  standalone?: boolean
  locate: (placement: ResourcePlacement) => Promise<void>
}>()
const emit = defineEmits<{ close: [] }>()
const workspace = useEditingWorkspace()
const { theme, toggle } = useTheme()
const dialog = ref<HTMLDialogElement>()
const searchInput = ref<InstanceType<typeof SearchField>>()
const rows = ref<GeneratedResource[]>([])
const selectedId = ref('')
const loading = ref(true)
const error = ref('')
const query = ref('')
const kind = ref<'all' | GeneratedResource['kind']>('all')
const view = ref<'list' | 'detail'>('list')
const sourceOpen = ref(false)
const placements = ref<ResourcePlacement[]>([])
const locationError = ref('')
const locating = ref(false)
const durations = ref<Record<string, number>>({})
const sizes = ref<Record<string, { width: number; height: number }>>({})
const importingVoice = ref(false)
const filters = [
  { key: 'all', label: '全部', icon: LayoutGrid },
  { key: 'voice', label: '角色音色', icon: Mic },
  { key: 'audio', label: '声音', icon: AudioLines },
  { key: 'image', label: '图片', icon: ImageIcon },
  { key: 'video', label: '视频', icon: Film },
] as const
const categories = {
  voice: '角色音色',
  audio: '声音',
  image: '图片',
  video: '视频',
}
const icons = {
  voice: Mic,
  audio: AudioLines,
  image: ImageIcon,
  video: Film,
}
const sourceFields = [
  ['projectName', '原工程'],
  ['sceneName', '场景'],
  ['usage', '原工程用法'],
  ['provider', '生成厂商'],
  ['model', '模型名'],
  ['voiceName', '角色音色'],
  ['generatedAt', '生成时间'],
  ['prompt', '原始提示词'],
] as const

const providerNames: Record<string, string> = {
  gpt_subscription: 'OpenAI（Codex）',
  gemini_subscription: 'Google（Antigravity）',
  grok_subscription: 'xAI（Grok）',
  aliyun_image: '阿里云百炼',
  aliyun_wan: '阿里云百炼',
  aliyun_dashscope_tts: '阿里云百炼',
  'aliyun-qwen-tts': '阿里云百炼',
  aliyun: '阿里云百炼',
  volcengine_image: '火山引擎',
  volcengine_seed_audio: '火山引擎',
  volcengine_seedance: '火山引擎',
  volcengine_doubao_tts: '火山引擎',
  volcengine: '火山引擎',
  minimax_image: 'MiniMax',
  minimax_h3: 'MiniMax',
  minimax_speech: 'MiniMax',
  minimax: 'MiniMax',
  'qwen-local-tts': '本机离线 Qwen3',
  'macos-say': 'macOS 系统语音',
  project_extract: '原工程提取',
  local_upload: '本地导入样本',
}
function providerName(id?: string) {
  return id ? (providerNames[id] ?? id) : '未记录'
}
function providerModelBadge(r: GeneratedResource): string {
  const s = r.sources[0]
  const p = providerName(s?.provider)
  return s?.model ? `${p} · ${s.model}` : p
}
function displaySource(
  source: ResourceSource,
  key: (typeof sourceFields)[number][0],
) {
  const value = source[key]
  if (!value) return '未记录'
  if (key === 'provider') return providerName(value)
  if (key === 'generatedAt' && Number.isFinite(Date.parse(value)))
    return new Date(value).toLocaleString('zh-CN', { hour12: false })
  return value
}
const matching = computed(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/u).filter(Boolean)
  if (!terms.length) return rows.value
  return rows.value.filter((r) => {
    const text = [
      r.name,
      r.purpose,
      r.extension,
      categories[r.kind],
      ...r.sources.map((s) => providerName(s.provider)),
      ...r.sources.flatMap((s) => sourceFields.map(([key]) => s[key])),
    ]
      .join(' ')
      .toLowerCase()
    return terms.every((term) => text.includes(term))
  })
})
const visible = computed(() =>
  kind.value === 'all'
    ? matching.value
    : matching.value.filter((r) => r.kind === kind.value),
)
const visuals = computed(() =>
  visible.value.filter((r) => r.kind === 'image' || r.kind === 'video'),
)
const voices = computed(() => visible.value.filter((r) => r.kind === 'voice'))
const sounds = computed(() => visible.value.filter((r) => r.kind === 'audio'))
const selected = computed(() =>
  visible.value.find((r) => r.id === selectedId.value),
)
const firstSource = computed(() => selected.value?.sources[0])
const covers = computed(
  () =>
    new Map(
      workspace.state.recentProjects.map((p) => [p.projectPath, p.coverUrl]),
    ),
)
const failedCovers = ref(new Set<string>())
let request = 0
let placementRequest = 0
let unsubscribe: (() => void) | undefined
let refreshTimer: ReturnType<typeof setTimeout> | undefined

async function readPlacements() {
  const id = selectedId.value
  const version = ++placementRequest
  locationError.value = ''
  placements.value = []
  if (!id) return
  try {
    const values = await core('resourceLibrary.placements', { resourceId: id })
    if (version === placementRequest) placements.value = values
  } catch (cause) {
    if (version === placementRequest) locationError.value = String(cause)
  }
}
async function refresh() {
  const version = ++request
  error.value = ''
  try {
    const result = await core('resourceLibrary.search', {
      availability: 'listed',
    })
    if (version !== request) return
    const previousId = selectedId.value
    rows.value = result
    if (previousId && previousId === selectedId.value) void readPlacements()
  } catch (cause) {
    if (version === request) error.value = String(cause)
  } finally {
    if (version === request) loading.value = false
  }
}
watch(
  visible,
  (results) => {
    if (!results.some((r) => r.id === selectedId.value)) {
      activeSoundAudition.value = null
      selectedId.value = results[0]?.id ?? ''
    }
  },
  { immediate: true, flush: 'sync' },
)
watch(selectedId, () => {
  sourceOpen.value = false
  void readPlacements()
})
watch([query, kind], () => {
  activeSoundAudition.value = null
  view.value = 'list'
  if (dialog.value) dialog.value.querySelector('.cr-results')?.scrollTo?.(0, 0)
})
function select(id: string, audition = false) {
  if (!audition && selectedId.value !== id) activeSoundAudition.value = null
  selectedId.value = id
  if (audition) return
  view.value = 'detail'
  if (window.matchMedia('(max-width:820px)').matches)
    void nextTick(() =>
      dialog.value?.querySelector<HTMLButtonElement>('.cr-back')?.focus(),
    )
}
function resetSearch() {
  kind.value = 'all'
  query.value = ''
  searchInput.value?.focus()
}
function back() {
  activeSoundAudition.value = null
  view.value = 'list'
  void nextTick(() =>
    dialog.value
      ?.querySelector<HTMLButtonElement>('.cr-select[aria-pressed="true"]')
      ?.focus(),
  )
}
function keyboard(e: KeyboardEvent) {
  if (
    e.key !== '/' ||
    e.metaKey ||
    e.altKey ||
    e.ctrlKey ||
    !(e.target instanceof HTMLElement) ||
    e.target.closest('input,textarea,[contenteditable],dialog.original-dialog')
  )
    return
  e.preventDefault()
  view.value = 'list'
  void nextTick(() => searchInput.value?.focus())
}
async function importVoiceFromFile() {
  if (importingVoice.value) return
  importingVoice.value = true
  error.value = ''
  try {
    const filePath = await selectFile({
      title: '选择角色参考音频（2–30 秒清晰人声）',
      filters: [
        { name: '音频文件', extensions: ['wav', 'mp3', 'm4a', 'flac'] },
      ],
    })
    if (!filePath) return
    const baseName =
      filePath
        .split(/[\\/]/)
        .pop()
        ?.replace(/\.[^.]+$/, '') || '角色音色'
    const saved = await core('resourceLibrary.saveVoice', {
      name: baseName,
      filePath,
      purpose: '本地导入的可复用角色参考音色',
    })
    await refresh()
    kind.value = 'voice'
    selectedId.value = saved.id
    view.value = 'detail'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    importingVoice.value = false
  }
}

async function openPlacement(row: ResourcePlacement) {
  if (locating.value) return
  locating.value = true
  activeSoundAudition.value = null
  try {
    await props.locate(row)
    dialog.value?.close()
  } catch (cause) {
    locationError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    locating.value = false
  }
}
function placementDetail(row: ResourcePlacement) {
  if (!row.use) return '工程素材'
  const range =
    formatTimecode(row.sceneEntryStart ?? row.use.start) +
    ' – ' +
    formatTimecode(row.sceneEntryEnd ?? row.use.end)
  return [row.sceneName, range].filter(Boolean).join(' · ')
}
onMounted(() => {
  workspace.stopAudition()
  workspace.state.playing = false
  activeSoundAudition.value = null
  dialog.value?.showModal()
  void refresh()
  unsubscribe = onCoreEvent((data) => {
    if (
      !data ||
      typeof data !== 'object' ||
      !('event' in data) ||
      data.event !== 'video_project_changed'
    )
      return
    clearTimeout(refreshTimer)
    refreshTimer = setTimeout(refresh, 180)
  })
})
onBeforeUnmount(() => {
  request++
  placementRequest++
  unsubscribe?.()
  clearTimeout(refreshTimer)
  activeSoundAudition.value = null
})
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="cr-catalog"
      :class="{ 'cr-page': standalone }"
      :data-view="view"
      aria-labelledby="resource-library-heading"
      @close="emit('close')"
      @keydown="keyboard"
    >
      <div v-if="standalone" class="cr-appbar">
        <div class="cr-brand">
          <img :src="brandMark" alt="" width="26" height="26" /><strong
            >Cutroom</strong
          ><span>资源库</span>
        </div>
        <Button
          class="cr-icon"
          type="button"
          :aria-label="theme === 'dark' ? '切换浅色主题' : '切换深色主题'"
          @click="toggle()"
        >
          <Sun v-if="theme === 'dark'" /><Moon v-else />
        </Button>
      </div>
      <header class="cr-head">
        <div class="cr-title-group">
          <h1 id="resource-library-heading">全局资源库</h1>
          <span v-if="!loading" class="cr-total">{{ rows.length }} 项素材</span>
        </div>
        <div class="cr-head-actions">
          <SearchField
            ref="searchInput"
            v-model="query"
            class="cr-search"
            maxlength="1000"
            placeholder="搜索名称、用途或来源"
            aria-label="搜索名称、用途或来源"
          >
            <template #trailing><kbd v-if="!query">/</kbd></template>
          </SearchField>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            data-testid="import-voice-btn"
            :disabled="importingVoice"
            @click="importVoiceFromFile"
          >
            <Plus :size="14" aria-hidden="true" />
            {{ importingVoice ? '导入中…' : '导入角色音色' }}
          </Button>
          <Button
            type="button"
            class="cr-icon cr-close"
            aria-label="关闭资源库"
            @click="dialog?.close()"
          >
            <X />
          </Button>
        </div>
      </header>
      <div class="cr-body">
        <section class="cr-browser" aria-label="素材浏览">
          <div class="cr-types" role="group" aria-label="按素材类型筛选">
            <Button
              v-for="f in filters"
              :key="f.key"
              type="button"
              class="cr-filter"
              :data-kind="f.key"
              :aria-pressed="kind === f.key"
              @click="kind = f.key"
            >
              <component :is="f.icon" />{{ f.label
              }}<span class="cr-count">{{
                f.key === 'all'
                  ? matching.length
                  : matching.filter((r) => r.kind === f.key).length
              }}</span>
            </Button>
          </div>
          <div class="cr-results" :aria-busy="loading">
            <p v-if="error" role="alert" class="cr-notice">
              {{ error }}
              <Button type="button" class="cr-reset" @click="refresh">
                重试
              </Button>
            </p>
            <p v-else-if="loading" class="cr-notice" role="status">
              正在读取资源库…
            </p>
            <section v-if="visuals.length" class="cr-block">
              <header class="cr-section-heading">
                <h2>画面素材</h2>
                <span class="cr-section-count">{{ visuals.length }}</span>
              </header>
              <div class="cr-visual-grid">
                <article
                  v-for="r in visuals"
                  :key="r.id"
                  class="cr-visual-card"
                  :data-resource="r.id"
                  :data-selected="selectedId === r.id"
                >
                  <Button
                    type="button"
                    class="cr-select"
                    :aria-label="r.name"
                    :aria-pressed="selectedId === r.id"
                    @click="select(r.id)"
                  >
                    <ResourceMediaPreview
                      mode="catalog-visual"
                      :resource="r"
                      @dimensions="sizes[r.id] = $event"
                    />
                    <span class="cr-card-title"
                      ><component :is="icons[r.kind]" /><strong>{{
                        r.name
                      }}</strong></span
                    >
                    <span class="cr-card-meta"
                      ><span :title="providerModelBadge(r)">{{
                        providerModelBadge(r)
                      }}</span
                      ><span v-if="sizes[r.id]" class="cr-tech"
                        >{{ sizes[r.id]?.width }} ×
                        {{ sizes[r.id]?.height }}</span
                      ></span
                    >
                  </Button>
                </article>
              </div>
            </section>
            <section v-if="voices.length" class="cr-block">
              <header class="cr-section-heading">
                <h2>角色音色</h2>
                <span class="cr-section-count">{{ voices.length }}</span>
              </header>
              <div class="cr-sound-list">
                <article
                  v-for="r in voices"
                  :key="r.id"
                  class="cr-sound-row"
                  :data-resource="r.id"
                  :data-selected="selectedId === r.id"
                >
                  <ResourceMediaPreview
                    mode="catalog-audio"
                    :resource="r"
                    @audition="select(r.id, true)"
                    @metadata="durations[r.id] = $event"
                  />
                  <Button
                    type="button"
                    class="cr-select"
                    :aria-label="r.name"
                    :aria-pressed="selectedId === r.id"
                    @click="select(r.id)"
                  >
                    <span class="cr-row-copy"
                      ><strong>{{ r.name }}</strong
                      ><span>{{ providerModelBadge(r) }}</span></span
                    >
                    <span class="cr-duration">{{
                      durations[r.id] ? durations[r.id]!.toFixed(2) + ' s' : ''
                    }}</span
                    ><ChevronRight />
                  </Button>
                </article>
              </div>
            </section>
            <section v-if="sounds.length" class="cr-block">
              <header class="cr-section-heading">
                <h2>声音素材</h2>
                <span class="cr-section-count">{{ sounds.length }}</span>
              </header>
              <div class="cr-sound-list">
                <article
                  v-for="r in sounds"
                  :key="r.id"
                  class="cr-sound-row"
                  :data-resource="r.id"
                  :data-selected="selectedId === r.id"
                >
                  <ResourceMediaPreview
                    mode="catalog-audio"
                    :resource="r"
                    @audition="select(r.id, true)"
                    @metadata="durations[r.id] = $event"
                  />
                  <Button
                    type="button"
                    class="cr-select"
                    :aria-label="r.name"
                    :aria-pressed="selectedId === r.id"
                    @click="select(r.id)"
                  >
                    <span class="cr-row-copy"
                      ><strong>{{ r.name }}</strong
                      ><span
                        >{{ providerModelBadge(r) }} · {{ r.purpose }}</span
                      ></span
                    >
                    <span class="cr-duration">{{
                      durations[r.id] ? durations[r.id]!.toFixed(2) + ' s' : ''
                    }}</span
                    ><ChevronRight />
                  </Button>
                </article>
              </div>
            </section>
            <div v-if="!loading && !visible.length && !error" class="cr-empty">
              <Search />
              <h2>{{ rows.length ? '没有匹配的素材' : '资源库暂无素材' }}</h2>
              <p>
                {{
                  rows.length
                    ? '试试素材名称、用途或生成平台。'
                    : 'Agent 采用的 AI 原文件会出现在这里。'
                }}
              </p>
              <Button
                v-if="query || kind !== 'all'"
                type="button"
                class="cr-reset"
                @click="resetSearch"
              >
                重置筛选
              </Button>
            </div>
          </div>
        </section>
        <aside v-if="selected" class="cr-inspector" aria-label="素材详情">
          <div class="cr-inspector-top">
            <Button type="button" class="cr-back" @click="back">
              <ChevronLeft />素材列表</Button
            ><span class="cr-detail-label">素材详情</span>
          </div>
          <div :key="selected.id" class="cr-detail-scroll">
            <div class="cr-category">
              <component :is="icons[selected.kind]" />{{
                categories[selected.kind]
              }}
            </div>
            <h2 class="cr-resource-name">{{ selected.name }}</h2>
            <p class="cr-purpose">{{ selected.purpose }}</p>
            <ResourceMediaPreview mode="detail" :resource="selected" />
            <section v-if="placements.length" class="cr-placements">
              <header class="cr-section-heading">
                <h2>工程使用位置</h2>
                <span class="cr-section-count">{{ placements.length }}</span>
              </header>
              <Button
                v-for="row in placements"
                :key="
                  JSON.stringify([
                    row.projectPath,
                    row.assetId,
                    row.use?.id,
                    row.sceneId,
                  ])
                "
                type="button"
                class="cr-use"
                :title="row.projectPath"
                :disabled="locating"
                @click="openPlacement(row)"
              >
                <img
                  v-if="
                    covers.get(row.projectPath) &&
                    !failedCovers.has(covers.get(row.projectPath)!)
                  "
                  :src="covers.get(row.projectPath)"
                  alt=""
                  @error="failedCovers.add(covers.get(row.projectPath)!)"
                />
                <span v-else class="cr-project-icon"><Clapperboard /></span>
                <span class="cr-use-lines"
                  ><strong>{{ row.projectName }}</strong
                  ><small>{{ placementDetail(row) }}</small></span
                ><ArrowUpRight />
              </Button>
            </section>
            <p v-if="locationError" class="cr-notice" role="alert">
              {{ locationError }}
            </p>
            <section v-if="selected.kind === 'voice'" class="cr-provenance">
              <header class="cr-section-heading">
                <h2>跨厂商音色复用</h2>
              </header>
              <dl class="cr-facts">
                <dt>火山 Seed Audio 1.5</dt>
                <dd>零样本直用（@音频1 · 0 槽位费）</dd>
                <template
                  v-for="b in selected.voiceProfile?.bindings ?? []"
                  :key="`${b.provider}:${b.model}`"
                >
                  <dt>{{ providerName(b.provider) }}</dt>
                  <dd>{{ b.model }} · {{ b.externalVoiceId }}</dd>
                </template>
                <template v-if="!selected.voiceProfile?.bindings?.length">
                  <dt>阿里云 / MiniMax</dt>
                  <dd>切换至该厂商配音时自动按需复刻</dd>
                </template>
              </dl>
            </section>
            <section class="cr-provenance">
              <header class="cr-section-heading"><h2>来源</h2></header>
              <template v-if="firstSource">
                <dl class="cr-facts">
                  <dt>生成厂商</dt>
                  <dd>{{ providerName(firstSource.provider) }}</dd>
                  <dt>模型名</dt>
                  <dd>{{ firstSource.model || '未记录' }}</dd>
                </dl>
                <Button
                  type="button"
                  class="cr-disclosure"
                  :aria-expanded="sourceOpen"
                  @click="sourceOpen = !sourceOpen"
                >
                  来源详情<ChevronDown />
                </Button>
                <template v-if="sourceOpen"
                  ><dl
                    v-for="(source, i) in selected.sources"
                    :key="i"
                    class="cr-extra"
                  >
                    <template v-for="[key, label] in sourceFields" :key="key"
                      ><template
                        v-if="i > 0 || (key !== 'provider' && key !== 'model')"
                        ><dt>{{ label }}</dt>
                        <dd>{{ displaySource(source, key) }}</dd></template
                      ></template
                    >
                  </dl></template
                >
              </template>
              <p v-else class="cr-purpose">来源未记录</p>
            </section>
          </div>
        </aside>
      </div>
    </dialog>
  </Teleport>
</template>

<style src="./resourceCatalog.css"></style>
