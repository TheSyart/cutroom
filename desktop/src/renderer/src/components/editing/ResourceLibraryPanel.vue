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
  Trash2,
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
import BrandMark from '../brand/BrandMark.vue'
import { useEditingWorkspace } from './editingStore'
import { activeSoundAudition } from './soundAudition'
import { formatTimecode } from './editingViewModel'
import ResourceMediaPreview from './ResourceMediaPreview.vue'
import Button from '../ui/Button.vue'
import Badge from '../ui/Badge.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import { triggerLiquidGlassSweep } from '../ui/liquidGlassKit'
import SearchField from '../ui/SearchField.vue'
import TextArea from '../ui/TextArea.vue'
import TextField from '../ui/TextField.vue'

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
const defaultVoiceId = ref('')
const feedback = ref('')
const audioSubFilter = ref<'all' | 'sfx' | 'bgm'>('all')
const batchMode = ref(false)
const batchSelected = ref<Set<string>>(new Set())
const batchBusy = ref(false)
const importingToProject = ref(false)
const bindVolcIdInput = ref('')
const voiceActionBusy = ref('')
const auditionText = ref(
  '这两年用 AI 干活，大家应该都有一个特别真实的体会：真正卡住效率的，从来不是模型不够强。',
)
const auditionStyle = ref('自然聊天口播，节奏轻快清晰')
const auditionAudioUrl = ref('')
const addVoiceDrawerOpen = ref(false)
const addVoiceName = ref('')
const addVoiceVolcId = ref('')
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
function audioSubtypeOf(r: GeneratedResource): 'sfx' | 'bgm' {
  const src = r.sources[0]
  const text =
    `${r.name} ${r.purpose} ${src?.subtype ?? ''} ${src?.usage ?? ''}`.toLowerCase()
  if (text.includes('bgm') || text.includes('配乐') || text.includes('音乐'))
    return 'bgm'
  return 'sfx'
}
const sounds = computed(() => {
  const list = visible.value.filter((r) => r.kind === 'audio')
  if (kind.value !== 'audio' || audioSubFilter.value === 'all') return list
  return list.filter((r) => audioSubtypeOf(r) === audioSubFilter.value)
})
const selectedVolcBinding = computed(() =>
  selected.value?.voiceProfile?.bindings.find(
    (b) => b.provider === 'volcengine',
  ),
)
const selectedAliyunBinding = computed(() =>
  selected.value?.voiceProfile?.bindings.find((b) => b.provider === 'aliyun'),
)
function voiceHasProvider(
  r: GeneratedResource,
  provider: 'volcengine' | 'aliyun',
): boolean {
  return Boolean(r.voiceProfile?.bindings.some((b) => b.provider === provider))
}
const hasActiveProject = computed(() => Boolean(workspace.state.project))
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
    const [result, suiteCfg] = await Promise.all([
      core('resourceLibrary.search', {
        availability: 'listed',
      }),
      core('mediaSuite.getConfig').catch(() => null),
    ])
    if (version !== request) return
    const previousId = selectedId.value
    rows.value = result
    if (suiteCfg && typeof suiteCfg.defaultVoiceResourceId === 'string') {
      defaultVoiceId.value = suiteCfg.defaultVoiceResourceId
    }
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
  auditionAudioUrl.value = ''
  feedback.value = ''
  bindVolcIdInput.value = selectedVolcBinding.value?.externalVoiceId ?? ''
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

async function bindConsoleVolcVoice() {
  const speakerId = addVoiceVolcId.value.trim()
  const name = addVoiceName.value.trim() || `豆包音色 ${speakerId}`
  if (!speakerId) {
    error.value = '请先输入火山控制台 S_ 开头的音色 ID。'
    return
  }
  importingVoice.value = true
  error.value = ''
  feedback.value = ''
  try {
    const saved = await core('resourceLibrary.saveVoice', {
      name,
      volcSpeakerId: speakerId,
      purpose: `火山豆包声音复刻 2.0 控制台音色（${speakerId}）`,
    })
    addVoiceDrawerOpen.value = false
    addVoiceName.value = ''
    addVoiceVolcId.value = ''
    await refresh()
    kind.value = 'voice'
    selectedId.value = saved.id
    view.value = 'detail'
    feedback.value = `已添加并绑定火山音色 ${speakerId}。`
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    importingVoice.value = false
  }
}

async function setDefaultVoice(resourceId: string) {
  voiceActionBusy.value = 'default'
  error.value = ''
  feedback.value = ''
  try {
    const next = await core('mediaSuite.saveConfig', {
      defaultVoiceResourceId: resourceId,
    })
    defaultVoiceId.value = next.defaultVoiceResourceId
    feedback.value = '已设为全局默认口播音色，设置与内外 Agent 已同步。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    voiceActionBusy.value = ''
  }
}

async function saveVolcBindingForSelected() {
  if (!selected.value) return
  const extId = bindVolcIdInput.value.trim()
  if (!extId) {
    error.value = '请输入火山豆包声音复刻 2.0 的音色 ID（如 S_xxxxxxxx）。'
    return
  }
  voiceActionBusy.value = 'bind_volc'
  error.value = ''
  feedback.value = ''
  try {
    await core('resourceLibrary.bindVoice', {
      resourceId: selected.value.id,
      provider: 'volcengine',
      externalVoiceId: extId,
      model: 'seed-icl-2.0',
    })
    await refresh()
    feedback.value = `已绑定火山音色 ${extId}。`
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    voiceActionBusy.value = ''
  }
}

async function cloneVoiceOnCloud(provider: 'volcengine' | 'aliyun') {
  if (!selected.value) return
  voiceActionBusy.value = `clone_${provider}`
  error.value = ''
  feedback.value = ''
  try {
    const res = await core('resourceLibrary.cloneVoice', {
      resourceId: selected.value.id,
      provider,
      ...(provider === 'volcengine'
        ? { demoText: auditionText.value.trim().slice(0, 120) || undefined }
        : {}),
    })
    await refresh()
    feedback.value =
      provider === 'volcengine'
        ? `火山复刻 2.0 已完成注册：${res.externalVoiceId}`
        : `阿里云 Qwen-Audio 3.1 Plus 复刻完成：${res.externalVoiceId}`
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    voiceActionBusy.value = ''
  }
}

async function auditionVoiceOnCloud(provider: 'volcengine' | 'aliyun') {
  if (!selected.value) return
  const text = auditionText.value.trim()
  if (!text) return
  voiceActionBusy.value = `audition_${provider}`
  error.value = ''
  feedback.value = ''
  try {
    const res = await core('resourceLibrary.auditionVoice', {
      resourceId: selected.value.id,
      provider,
      text,
      styleHint: auditionStyle.value.trim() || undefined,
    })
    auditionAudioUrl.value = res.url
    feedback.value = `试听合成完成（${provider === 'volcengine' ? '火山复刻 2.0' : '阿里云 3.1 Plus'} · ${res.model}）。`
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    voiceActionBusy.value = ''
  }
}

async function importSelectedToProject() {
  if (!selected.value || !workspace.state.project || importingToProject.value)
    return
  importingToProject.value = true
  error.value = ''
  feedback.value = ''
  try {
    await core('resourceLibrary.importToProject', {
      sessionId: workspace.state.sessionId,
      resourceId: selected.value.id,
    })
    feedback.value = `已将「${selected.value.name}」加入当前工程素材库。`
    void readPlacements()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    importingToProject.value = false
  }
}

function toggleBatchMode() {
  batchMode.value = !batchMode.value
  batchSelected.value = new Set()
}

function toggleBatchItem(id: string) {
  const next = new Set(batchSelected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  batchSelected.value = next
}

async function deleteResources(ids: string[]) {
  if (!ids.length || batchBusy.value) return
  batchBusy.value = true
  error.value = ''
  feedback.value = ''
  try {
    const res = await core('resourceLibrary.deleteUnused', { resourceIds: ids })
    batchSelected.value = new Set()
    await refresh()
    const freedMb = (res.freedBytes / (1024 * 1024)).toFixed(2)
    feedback.value = res.skipped.length
      ? `已清理 ${res.deleted.length} 项（释放 ${freedMb} MB），跳过 ${res.skipped.length} 项被工程引用的素材。`
      : `已清理 ${res.deleted.length} 项未使用素材，释放 ${freedMb} MB。`
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    batchBusy.value = false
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
      data-glass-host=""
      :class="{ 'cr-page': standalone }"
      :data-view="view"
      aria-labelledby="resource-library-heading"
      @close="emit('close')"
      @keydown="keyboard"
    >
      <LiquidGlassLayer preset="modal" />
      <div v-if="standalone" class="cr-appbar">
        <div class="cr-brand">
          <BrandMark :size="24" /><strong>Cutroom</strong><span>资源库</span>
        </div>
        <Button
          class="cr-icon"
          type="button"
          :aria-label="theme === 'dark' ? '切换浅色主题' : '切换深色主题'"
          @click="
            (event: MouseEvent) =>
              triggerLiquidGlassSweep(
                event.currentTarget as Element | null,
                () => toggle(),
              )
          "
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
            :variant="batchMode ? 'primary' : 'ghost'"
            data-testid="batch-cleanup-btn"
            @click="toggleBatchMode"
          >
            <Trash2 :size="14" aria-hidden="true" />
            {{ batchMode ? '退出清理' : '批量清理' }}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            data-testid="import-voice-btn"
            :disabled="importingVoice"
            @click="addVoiceDrawerOpen = !addVoiceDrawerOpen"
          >
            <Plus :size="14" aria-hidden="true" />
            {{ importingVoice ? '导入中…' : '新增角色音色' }}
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
      <div v-if="addVoiceDrawerOpen" class="cr-voice-drawer">
        <div class="cr-voice-drawer-row">
          <Button
            type="button"
            size="sm"
            variant="primary"
            :disabled="importingVoice"
            @click="
              () => {
                addVoiceDrawerOpen = false
                void importVoiceFromFile()
              }
            "
          >
            上传本地参考干声（2–30 秒 WAV/MP3）
          </Button>
          <span class="cr-voice-or">或直接绑定豆包控制台音色 ID：</span>
          <TextField
            v-model="addVoiceName"
            placeholder="音色名称（如：主讲人自然口播）"
            class="cr-drawer-input"
          />
          <TextField
            v-model="addVoiceVolcId"
            placeholder="火山 S_xxxx ID"
            class="cr-drawer-input"
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            :loading="importingVoice"
            @click="bindConsoleVolcVoice"
          >
            绑定入库
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            @click="addVoiceDrawerOpen = false"
          >
            收起
          </Button>
        </div>
      </div>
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
            <p v-if="feedback" role="status" class="cr-feedback">
              {{ feedback }}
            </p>
            <div v-if="kind === 'audio'" class="cr-subchips">
              <Button
                v-for="[subKey, subLabel] in [
                  ['all', '全部声音'],
                  ['sfx', '音效 SFX'],
                  ['bgm', '背景音乐 BGM'],
                ] as const"
                :key="subKey"
                type="button"
                size="sm"
                :variant="audioSubFilter === subKey ? 'primary' : 'ghost'"
                @click="audioSubFilter = subKey"
              >
                {{ subLabel }}
              </Button>
            </div>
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
                    v-if="batchMode"
                    type="button"
                    size="sm"
                    :variant="batchSelected.has(r.id) ? 'primary' : 'secondary'"
                    class="cr-batch-toggle"
                    @click.stop="toggleBatchItem(r.id)"
                  >
                    {{ batchSelected.has(r.id) ? '已选' : '选择' }}
                  </Button>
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
                  <Button
                    v-if="batchMode"
                    type="button"
                    size="sm"
                    :variant="batchSelected.has(r.id) ? 'primary' : 'secondary'"
                    @click.stop="toggleBatchItem(r.id)"
                  >
                    {{ batchSelected.has(r.id) ? '✓' : '选' }}
                  </Button>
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
                      ><span class="cr-voice-badges"
                        ><Badge v-if="defaultVoiceId === r.id" tone="ok"
                          >默认口播</Badge
                        ><Badge
                          :tone="
                            voiceHasProvider(r, 'volcengine') ? 'ok' : 'neutral'
                          "
                          >火山复刻 2.0</Badge
                        ><Badge
                          :tone="
                            voiceHasProvider(r, 'aliyun') ? 'ok' : 'neutral'
                          "
                          >阿里 3.1 Plus</Badge
                        ></span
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
                  <Button
                    v-if="batchMode"
                    type="button"
                    size="sm"
                    :variant="batchSelected.has(r.id) ? 'primary' : 'secondary'"
                    @click.stop="toggleBatchItem(r.id)"
                  >
                    {{ batchSelected.has(r.id) ? '✓' : '选' }}
                  </Button>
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
            <div v-if="batchMode" class="cr-batch-bar">
              <span
                >已选
                {{ batchSelected.size }} 项（被引用的素材将自动跳过保护）</span
              >
              <Button
                type="button"
                size="sm"
                variant="danger"
                :disabled="batchSelected.size === 0"
                :loading="batchBusy"
                @click="deleteResources([...batchSelected])"
              >
                清理所选并释放空间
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
            <div
              v-if="selected.kind !== 'voice' && hasActiveProject"
              class="cr-detail-actions"
            >
              <Button
                type="button"
                size="sm"
                variant="primary"
                :loading="importingToProject"
                @click="importSelectedToProject"
              >
                <Plus :size="14" aria-hidden="true" />
                加入当前工程
              </Button>
            </div>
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
                <h2>双云音色绑定（仅火山 + 阿里）</h2>
              </header>
              <div class="cr-voice-mgmt">
                <div class="cr-voice-mgmt-row">
                  <Badge v-if="defaultVoiceId === selected.id" tone="ok">
                    当前默认口播音色
                  </Badge>
                  <Button
                    v-else
                    type="button"
                    size="sm"
                    variant="primary"
                    :loading="voiceActionBusy === 'default'"
                    @click="setDefaultVoice(selected.id)"
                  >
                    设为默认口播音色
                  </Button>
                </div>

                <div class="cr-cloud-bind-card">
                  <div class="cr-cloud-bind-head">
                    <strong>火山 · 豆包声音复刻 2.0</strong>
                    <Badge :tone="selectedVolcBinding ? 'ok' : 'neutral'">
                      {{ selectedVolcBinding ? '已绑定' : '未绑定' }}
                    </Badge>
                  </div>
                  <div class="cr-cloud-bind-inputs">
                    <TextField
                      v-model="bindVolcIdInput"
                      placeholder="填入控制台 S_xxxx ID"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      :loading="voiceActionBusy === 'bind_volc'"
                      @click="saveVolcBindingForSelected"
                    >
                      {{ selectedVolcBinding ? '更新' : '绑定 ID' }}
                    </Button>
                  </div>
                  <div class="cr-cloud-bind-actions">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      :loading="voiceActionBusy === 'clone_volcengine'"
                      @click="cloneVoiceOnCloud('volcengine')"
                    >
                      API 一键复刻
                    </Button>
                    <Button
                      v-if="selectedVolcBinding"
                      type="button"
                      size="sm"
                      variant="secondary"
                      :loading="voiceActionBusy === 'audition_volcengine'"
                      @click="auditionVoiceOnCloud('volcengine')"
                    >
                      试听火山版
                    </Button>
                  </div>
                </div>

                <div class="cr-cloud-bind-card">
                  <div class="cr-cloud-bind-head">
                    <strong>阿里云 · Qwen-Audio 3.1 TTS Plus</strong>
                    <Badge :tone="selectedAliyunBinding ? 'ok' : 'neutral'">
                      {{ selectedAliyunBinding ? '已复刻就绪' : '未复刻' }}
                    </Badge>
                  </div>
                  <p v-if="selectedAliyunBinding" class="cr-bind-id">
                    {{ selectedAliyunBinding.externalVoiceId }}
                  </p>
                  <div class="cr-cloud-bind-actions">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      :loading="voiceActionBusy === 'clone_aliyun'"
                      @click="cloneVoiceOnCloud('aliyun')"
                    >
                      {{
                        selectedAliyunBinding
                          ? '重新上传复刻'
                          : '一键上传复刻到阿里云'
                      }}
                    </Button>
                    <Button
                      v-if="selectedAliyunBinding"
                      type="button"
                      size="sm"
                      variant="secondary"
                      :loading="voiceActionBusy === 'audition_aliyun'"
                      @click="auditionVoiceOnCloud('aliyun')"
                    >
                      试听阿里版
                    </Button>
                  </div>
                </div>

                <div class="cr-cloud-bind-card">
                  <div class="cr-cloud-bind-head">
                    <strong>在线试听台词</strong>
                  </div>
                  <TextArea v-model="auditionText" :rows="2" />
                  <TextField
                    v-model="auditionStyle"
                    placeholder="可选：语速/情绪指令"
                  />
                  <audio
                    v-if="auditionAudioUrl"
                    :src="auditionAudioUrl"
                    controls
                    autoplay
                    class="cr-audition-player"
                  />
                </div>
              </div>
            </section>
            <div v-if="!placements.length" class="cr-unused-box">
              <span>尚未被任何工程引用，可安全清理。</span>
              <Button
                type="button"
                size="sm"
                variant="danger"
                :loading="batchBusy"
                @click="deleteResources([selected.id])"
              >
                移出资源库并释放文件
              </Button>
            </div>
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
