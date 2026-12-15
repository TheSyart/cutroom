<script setup lang="ts">
/**
 * 开发态全量液态玻璃复核与改版审核页（?liquid-glass-preview，生产构建自动 Tree-shake 剥离）。
 *
 * 包含两大交互审核视图（均支持浅色 / 深色双主题切换）：
 * 1. 视图 A（catalog）：完整实机渲染 @thegw/liquidglass-vue（bilalgursen/liquid-glass）全部
 *    20 个官方组件 + 3 项光学原语/扫幕转场，逐项标注 Cutroom 当前接入方式、误用项与改进建议。
 * 2. 视图 B（workspace）：Cutroom 五大界面问题修复交互原型（极简三胶囊单顶栏 + 左下连体 HUD、
 *    导出成片弹窗三档卡片修复、内部官方 ACP 联动 vs 未知外部 MCP 标识、树状图画布错误卡片净化）。
 */
import '@thegw/liquidglass-vue/style.css'
import {
  GlassAccordion,
  GlassActionButton,
  GlassBadge,
  GlassButton,
  GlassButtonGroup,
  GlassCard,
  GlassCheckbox,
  GlassDateReel,
  GlassDialog,
  GlassDropdownMenu,
  GlassInput,
  GlassLayer,
  GlassMenu,
  GlassPopover,
  GlassSearch,
  GlassSelect,
  GlassSlideToConfirm,
  GlassSlider,
  GlassSwitch,
  GlassTabs,
  GlassToaster,
  sweepFrom,
  sweepPage,
  toast,
  type GlassMenuEntry,
} from '@thegw/liquidglass-vue'
import {
  AlertTriangle,
  Archive,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  Film,
  FolderOpen,
  GitCompare,
  Headphones,
  MessageSquareText,
  Moon,
  Play,
  Plug,
  Plus,
  Redo2,
  Send,
  Settings,
  Sparkles,
  Subtitles,
  Sun,
  Target,
  Undo2,
  Upload,
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { providerIconAsset } from '../../model/providerIcons'

type PreviewTheme = 'light' | 'dark'
type ReviewTab = 'catalog' | 'workspace'
type BackdropMode = 'bands' | 'canvas'
type AuditStatus = 'verbatim' | 'bridge' | 'upgrade' | 'misuse' | 'unused'
type FilterKey = 'all' | 'verbatim' | 'bridge' | 'upgrade' | 'excluded'
type AgentMode =
  'acp_antigravity' | 'acp_codex' | 'unknown_cursor' | 'local_gpt'
type DeliveryTierId = 'recommended' | '4k' | 'audio_only'
type TopbarSize = 'lg' | 'md'
type TopbarGroupLayout = 'split' | 'unified'

const theme = ref<PreviewTheme>('light')
const activeTab = ref<ReviewTab>('catalog')
const backdropMode = ref<BackdropMode>('bands')
const catalogFilter = ref<FilterKey>('all')

// ── Tab 1: 20 Official Component Interactive States ─────────────────────────
const demoTabs = ref<string | null>('motion')
const demoAccordion = ref<string[]>(['item-1'])
const demoInput = ref('谷歌反重力保姆级教程-2.5D+3D')
const demoInputError = ref('')
const demoSearch = ref('')
const demoSelect = ref<string | null>('1080p')
const demoSlider = ref(72)
const demoSwitch = ref(true)
const demoCheckbox = ref(true)
const demoDate = ref<string | null>('2026-12-11')
const demoPopoverOpen = ref(false)
const demoDialogOpen = ref(false)
const demoGroupSelected = ref('100%')

const demoMenuItems: GlassMenuEntry[] = [
  { value: 'rename', label: '重命名当前工程' },
  { value: 'duplicate', label: '创建工程副本' },
  { value: 'reveal', label: '在访达中定位工程' },
  { value: 'delete', label: '移除最近记录' },
]

const demoSearchItems = [
  {
    value: 'scene-1',
    label: '第 1 幕 · 开场与路线图',
    description: '00:00–00:34 · 含 3D 动效',
  },
  {
    value: 'scene-2',
    label: '第 2 幕 · 3D 手机与香港环境',
    description: '00:34–01:06 · 字幕 15 条',
  },
  {
    value: 'asset-1',
    label: '主口播原片（已转写）',
    description: '1920×1080 · 06:07',
  },
  {
    value: 'preset-1',
    label: '字幕预设 · 重点词高亮',
    description: '当前工程默认样式',
  },
]

const demoAccordionItems = [
  {
    value: 'item-1',
    title: 'DisclosureRow 折叠行玻璃态升级说明',
    content:
      '正式工程中为可展开的 DisclosureRow 补齐轻量胶囊玻璃态，同时保持 jsdom 单测兼容。',
  },
  {
    value: 'item-2',
    title: '严守宿主滚动隔离铁律',
    content:
      '带有液态玻璃画布的宿主节点绝不直接设置内部滚动，滚动一律下沉到内层独立容器。',
  },
]

const demoSelectOptions = [
  { value: '1080p', label: '推荐成片 · 1080P MP4' },
  { value: '4k', label: '4K 超清 · 2160P MP4' },
  { value: 'audio', label: '仅导出音频 · MP3 320 kbps' },
]

const demoButtonGroupOptions = [
  { value: 'zoom-out', label: '缩小' },
  { value: 'zoom-fit', label: '100%' },
  { value: 'zoom-in', label: '放大' },
]

interface AuditMeta {
  id: string
  name: string
  category: string
  status: AuditStatus
  statusText: string
  mapping: string
  advice: string
}

const AUDIT_ITEMS: readonly AuditMeta[] = [
  {
    id: 'GlassButton',
    name: 'GlassButton',
    category: '操作 · 1/7',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'Button.vue / IconButton.vue / Chip.vue',
    advice:
      '保留 Cutroom 语义按钮与焦点栈兼容；顶栏与弹窗统一采用干净单胶囊，不再使用双液滴按钮。',
  },
  {
    id: 'GlassActionButton',
    name: 'GlassActionButton',
    category: '操作 · 2/7',
    status: 'misuse',
    statusText: '误用已剔除',
    mapping: '原 EditorTopBar.vue 右上角导出按钮',
    advice:
      '原版自带右侧独立圆形箭头液滴，用于异步提交态融合；拿来打开弹窗会导致右上角多出冗余圆钮，阶段二彻底剔除。',
  },
  {
    id: 'GlassButtonGroup',
    name: 'GlassButtonGroup',
    category: '操作 · 3/7',
    status: 'upgrade',
    statusText: '本次正式补齐',
    mapping: 'FilmStructureTree.vue 左下角缩放 HUD',
    advice:
      '已导出尚未挂载，阶段二接入左下角画布缩放控制组（缩小 / 百分比 / 放大），提供物理连体胶囊手感。',
  },
  {
    id: 'GlassTabs',
    name: 'GlassTabs',
    category: '操作 · 4/7',
    status: 'verbatim',
    statusText: '原版直连',
    mapping: 'Tabs.vue / Segmented.vue',
    advice:
      '已原版直连游走透镜滑块；外层轨道固定使用不透明语义底色，杜绝深浅色调反转。',
  },
  {
    id: 'GlassDropdownMenu',
    name: 'GlassDropdownMenu',
    category: '操作 · 5/7',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'Menu.vue / MenuItem.vue',
    advice:
      '保持语义桥接并拆出内层滚动容器，已修复菜单滚动越界与灰色滚动条问题。',
  },
  {
    id: 'GlassMenu',
    name: 'GlassMenu',
    category: '操作 · 6/7',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'Menu.vue（由下拉菜单统一承载）',
    advice:
      '与 GlassDropdownMenu 共用菜单体系，保持键盘上下导航与无障碍焦点测试全部绿灯。',
  },
  {
    id: 'GlassSlideToConfirm',
    name: 'GlassSlideToConfirm',
    category: '操作 · 7/7',
    status: 'unused',
    statusText: '剪辑场景不适用',
    mapping: '未接入正式主界面',
    advice:
      '滑动解锁交互偏重，仅适合高风险支付场景，不适合高频剪辑操作，建议仅留作图鉴参考。',
  },
  {
    id: 'GlassCard',
    name: 'GlassCard',
    category: '展示 · 1/4',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'ComposerCard / 5 类决策卡 / 引导卡 / 回复气泡',
    advice:
      '复用原版斜面折射光学参数；严守设计红线，画布内的 16:9 审片视口与结构树内容卡保持不透明。',
  },
  {
    id: 'GlassBadge',
    name: 'GlassBadge',
    category: '展示 · 2/4',
    status: 'upgrade',
    statusText: '本次正式补齐',
    mapping: 'ComposerCard.vue（未知外部 MCP 标识）',
    advice:
      '阶段二导出 AsyncGlassBadge，仅在接入未知第三方外部 MCP（如 Cursor）时于底部模型位特殊展示。',
  },
  {
    id: 'GlassPopover',
    name: 'GlassPopover',
    category: '展示 · 3/4',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'Popover.vue（模型选择 / 工程切换 / 灵动岛 / 样式微调）',
    advice:
      '已拆离内层滚动容器并隐藏紧凑浮层滚动条，彻底杜绝阴影画布撑出空白滚动区域。',
  },
  {
    id: 'GlassAccordion',
    name: 'GlassAccordion',
    category: '展示 · 4/4',
    status: 'upgrade',
    statusText: '本次正式补齐',
    mapping: 'DisclosureRow.vue 可展开折叠行',
    advice:
      '原 DisclosureRow 尚无玻璃材质，阶段二为可展开行补齐轻量胶囊玻璃态。',
  },
  {
    id: 'GlassInput',
    name: 'GlassInput',
    category: '表单 · 1/7',
    status: 'upgrade',
    statusText: '桥接 + 补齐 TextArea',
    mapping: 'TextField.vue（已接入） + TextArea.vue（本次补齐）',
    advice:
      '单行输入框已接入玻璃宿主；阶段二同步为多行 TextArea 补齐玻璃容器并保持单元测试快照零破坏。',
  },
  {
    id: 'GlassSearch',
    name: 'GlassSearch',
    category: '表单 · 2/7',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'SearchField.vue（资源库 / 模型检索）',
    advice: '已覆盖全局资源库与模型搜索框，保持统一输入高度与焦点环。',
  },
  {
    id: 'GlassSelect',
    name: 'GlassSelect',
    category: '表单 · 3/7',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'Select.vue',
    advice: '已修正紧凑尺寸右侧箭头间距，下拉面板复用液态玻璃菜单。',
  },
  {
    id: 'GlassSlider',
    name: 'GlassSlider',
    category: '表单 · 4/7',
    status: 'verbatim',
    statusText: '原版直连',
    mapping: 'RangeInput.vue（声音独奏滑块已启用）',
    advice: '已原版接入放大镜液滴滑块，拖动具备实时物理折射拉伸反馈。',
  },
  {
    id: 'GlassSwitch',
    name: 'GlassSwitch',
    category: '表单 · 5/7',
    status: 'verbatim',
    statusText: '原版直连',
    mapping: 'Switch.vue（设置与开关项全量生效）',
    advice: '已原版接入 3D 液滴拉伸开关，兼顾深浅主题对比度。',
  },
  {
    id: 'GlassCheckbox',
    name: 'GlassCheckbox',
    category: '表单 · 6/7',
    status: 'verbatim',
    statusText: '原版直连',
    mapping: 'Checkbox.vue（导出选项等全量生效）',
    advice: '非半选态直连原版液态复选框，半选态自动平滑回退原生语义复选框。',
  },
  {
    id: 'GlassDateReel',
    name: 'GlassDateReel',
    category: '表单 · 7/7',
    status: 'unused',
    statusText: '剪辑场景不适用',
    mapping: '未接入正式主界面',
    advice:
      '3D 滚轮日期选择器与视频剪辑业务无关，不打入生产包以保护包体积预算。',
  },
  {
    id: 'GlassDialog',
    name: 'GlassDialog',
    category: '反馈 · 1/2',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'Modal.vue / SettingsModal.vue / ResourceLibraryPanel.vue',
    advice: '保持桥接以复用 Cutroom 多层弹窗焦点栈与键盘 ESC 退出管理。',
  },
  {
    id: 'GlassToaster',
    name: 'GlassToaster',
    category: '反馈 · 2/2',
    status: 'bridge',
    statusText: 'GlassLayer 桥接',
    mapping: 'Toast.vue / ToastStack.vue',
    advice: '已接入液态玻璃提示条；此处同步提供原版收拢堆叠通知交互对照。',
  },
  {
    id: 'Primitives',
    name: 'GlassLayer / GlassLens / sweepPage',
    category: '光学原语与扫幕转场 · 3 项',
    status: 'upgrade',
    statusText: '本次正式接入扫幕',
    mapping: 'LiquidGlassLayer.vue + 主题切换 + 导出完成扫幕',
    advice:
      'GlassLayer 支撑全站悬浮折射；sweepFrom / sweepPage 正式接入「明暗主题切换」与「视频导出完成（含外部 Agent 导出完成）」高光时刻。',
  },
] as const

const auditMap = computed(
  () => new Map(AUDIT_ITEMS.map((item) => [item.id, item])),
)

function isCardVisible(id: string): boolean {
  if (catalogFilter.value === 'all') return true
  const item = auditMap.value.get(id)
  if (!item) return true
  if (catalogFilter.value === 'excluded') {
    return item.status === 'misuse' || item.status === 'unused'
  }
  return item.status === catalogFilter.value
}

async function runDemoAction(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 650))
}

function triggerDemoToast(): void {
  toast('成片已导出：谷歌反重力保姆级教程.mp4')
}

function toggleThemeFromElement(target: Element | null): void {
  const nextTheme: PreviewTheme = theme.value === 'dark' ? 'light' : 'dark'
  if (!target) {
    theme.value = nextTheme
    return
  }
  const played = sweepPage({
    ...sweepFrom(target, 'center'),
    under: null,
    work: Promise.resolve(),
    change: () => {
      theme.value = nextTheme
    },
  })
  if (!played) theme.value = nextTheme
}

function toggleThemeWithSweep(event: MouseEvent): void {
  toggleThemeFromElement(event.currentTarget as Element | null)
}

const previewExporting = ref(false)

function handlePreviewExportConfirm(event: MouseEvent): void {
  if (previewExporting.value) return
  const anchor =
    (event.currentTarget as Element | null) ??
    document.querySelector('[data-testid="workspace-single-export"]')
  previewExporting.value = true
  const finish = () => {
    previewExporting.value = false
    exportModalOpen.value = false
    toast(
      '导出已完成：' +
        exportTitle.value +
        (deliveryTier.value === 'audio_only' ? '.mp3' : '.mp4'),
    )
  }
  const work = new Promise<void>((resolve) => {
    window.setTimeout(resolve, 450)
  })
  if (!anchor) {
    void work.then(finish)
    return
  }
  const played = sweepPage({
    ...sweepFrom(anchor, 'center'),
    under: null,
    work,
    change: finish,
  })
  if (!played) {
    void work.then(finish)
  }
}

function toggleInputValidation(): void {
  demoInputError.value = demoInputError.value
    ? ''
    : '成片标题不能为空，请输入导出文件名'
}

// ── Tab 2: Interactive Cutroom 5-Point UI Fix Prototype ─────────────────────
const layoutMode = ref<'after' | 'before'>('after')
const topbarSize = ref<TopbarSize>('lg')
const topbarGroupLayout = ref<TopbarGroupLayout>('split')
const topbarThemeAnchor = ref<HTMLElement | null>(null)
const topbarUnifiedAnchor = ref<HTMLElement | null>(null)
const treeMode = ref<'clean' | 'legacy'>('clean')
const agentMode = ref<AgentMode>('acp_antigravity')

const topbarUtilityOptions = [
  { value: 'library', label: '资源库', reveal: '资源库' },
  { value: 'settings', label: '设置', reveal: '设置' },
]

const topbarThemeOptions = computed(() => [
  {
    value: 'theme',
    label: theme.value === 'dark' ? '切换浅色主题' : '切换深色主题',
    reveal: theme.value === 'dark' ? '浅色' : '深色',
  },
])

const topbarUnifiedOptions = computed(() => [
  { value: 'library', label: '资源库', reveal: '资源库' },
  {
    value: 'theme',
    label: theme.value === 'dark' ? '切换浅色主题' : '切换深色主题',
    reveal: theme.value === 'dark' ? '浅色' : '深色',
  },
  { value: 'settings', label: '设置', reveal: '设置' },
])

function onTopbarToolSelect(value: string): void {
  if (value === 'library') {
    toast('已打开全局资源库')
  } else if (value === 'settings') {
    toast('已打开工程与模型设置')
  } else if (value === 'theme') {
    const btn =
      topbarGroupLayout.value === 'split'
        ? (topbarThemeAnchor.value?.querySelector('button') ?? null)
        : (topbarUnifiedAnchor.value?.querySelectorAll('button')[1] ?? null)
    toggleThemeFromElement(btn)
  }
}
const exportModalOpen = ref(false)
const islandPopoverOpen = ref(false)
const deliveryTier = ref<DeliveryTierId>('recommended')
const exportSrt = ref(true)
const brandOutro = ref(true)
const exportTitle = ref('谷歌反重力保姆级教程-2.5D+3D 成片')
const zoomPct = ref(100)
const followAgent = ref(true)
const expandAllActs = ref(false)
const xrayMode = ref(false)
const composerDraft = ref('')

const DELIVERY_TIERS: readonly {
  id: DeliveryTierId
  title: string
  spec: string
  hint: string
}[] = [
  {
    id: 'recommended',
    title: '推荐成片',
    spec: '1080P · MP4',
    hint: '画质与体积均衡，适合抖音 / B 站 / 微信视频号等主流平台',
  },
  {
    id: '4k',
    title: '4K 超清',
    spec: '2160P · MP4',
    hint: '高动态细节更稳，适合大屏演示、归档与高码率发布',
  },
  {
    id: 'audio_only',
    title: '仅导出音频',
    spec: 'MP3 · 320 kbps',
    hint: '提取完整混音音轨，适合播客、配音复核或二次剪辑',
  },
] as const

const activeAgentProfile = computed(() => {
  switch (agentMode.value) {
    case 'acp_antigravity':
      return {
        kind: 'acp' as const,
        islandOrigin: 'Antigravity',
        islandRawLegacy: 'antigravity-client v1.0.0',
        islandAction: '正在编排第 1 幕 3D 动效…',
        cursorLabel: 'Antigravity',
        modelLabel: 'Gemini 3.1 Pro · ACP',
        iconUrl: providerIconAsset('antigravity_cli'),
        effort: '超高 · 高',
        placeholder: '告诉 Antigravity 怎么调整画面或继续剪辑…',
      }
    case 'acp_codex':
      return {
        kind: 'acp' as const,
        islandOrigin: 'Codex',
        islandRawLegacy: 'codex-mcp-client v0.16',
        islandAction: '正在核对第 2 幕口播字幕…',
        cursorLabel: 'Codex',
        modelLabel: 'Codex 官方模型 · ACP',
        iconUrl: providerIconAsset('codex_cli'),
        effort: '高 · 中',
        placeholder: '告诉 Codex 怎么精剪或微调节奏…',
      }
    case 'unknown_cursor':
      return {
        kind: 'unknown' as const,
        islandOrigin: 'Cursor',
        islandRawLegacy: 'cursor-mcp 0.49',
        islandAction: '正在通过外部 MCP 导入素材…',
        cursorLabel: '外部 Cursor',
        modelLabel: 'Cursor · 外部 MCP',
        iconUrl: null,
        effort: '',
        placeholder:
          '外部 Cursor 正在操控画布，也可点击右侧切换应用内模型接力…',
      }
    case 'local_gpt':
    default:
      return {
        kind: 'local' as const,
        islandOrigin: '',
        islandRawLegacy: '',
        islandAction: '已保存 · r112',
        cursorLabel: 'Cutroom Agent',
        modelLabel: '默认内置模型',
        iconUrl: providerIconAsset('codex_cli'),
        effort: '超高 · 高',
        placeholder: '告诉 Agent 怎么剪…',
      }
  }
})

const workspaceZoomOptions = computed(() => [
  { value: 'out', label: '−' },
  { value: 'fit', label: `${zoomPct.value}%` },
  { value: 'in', label: '+' },
])

function handleWorkspaceZoom(val: string): void {
  if (val === 'out') zoomPct.value = Math.max(50, zoomPct.value - 15)
  else if (val === 'in') zoomPct.value = Math.min(160, zoomPct.value + 15)
  else zoomPct.value = 100
}

function syncThemeClasses(next: PreviewTheme): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = next
  document.documentElement.classList.toggle('dark', next === 'dark')
}

watch(theme, syncThemeClasses, { immediate: true })

onMounted(() => {
  const params = new URLSearchParams(location.search)
  const initialTheme = params.get('theme')
  if (initialTheme === 'dark' || initialTheme === 'light') {
    theme.value = initialTheme
  }
  const initialTab = params.get('tab')
  if (initialTab === 'catalog' || initialTab === 'workspace') {
    activeTab.value = initialTab
  }
  syncThemeClasses(theme.value)
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.remove('dark')
  }
})
</script>

<template>
  <div
    class="review-shell"
    :data-theme="theme"
    :data-backdrop="backdropMode"
    :data-tab="activeTab"
  >
    <!-- Backdrop Layer for Refraction Inspection -->
    <div class="backdrop-canvas" aria-hidden="true">
      <div v-if="backdropMode === 'bands'" class="refraction-bands">
        <span class="band band-1" />
        <span class="band band-2" />
        <span class="band band-3" />
        <span class="band band-4" />
      </div>
    </div>

    <!-- Top Review Control Bar -->
    <header class="review-header" data-sweep-above>
      <div class="review-brand" data-glass-host="">
        <GlassLayer material="clear" :swell="false" />
        <Sparkles :size="16" class="brand-icon" />
        <strong>Cutroom 液态玻璃全量复核与改版审核</strong>
      </div>

      <div class="review-tab-track">
        <GlassTabs
          v-model="activeTab"
          label="审核视图切换"
          size="sm"
          :options="[
            { value: 'catalog', label: '① 全部 20 组件实机盘点与建议' },
            { value: 'workspace', label: '② 五大 UI 修复交互工作台原型' },
          ]"
        />
      </div>

      <div class="review-controls">
        <GlassButton
          v-if="activeTab === 'catalog'"
          size="sm"
          @click="backdropMode = backdropMode === 'bands' ? 'canvas' : 'bands'"
        >
          {{
            backdropMode === 'bands' ? '切至纯净点阵底' : '切至高对比折射色带'
          }}
        </GlassButton>
        <GlassButton
          size="sm"
          data-testid="review-theme-toggle"
          @click="toggleThemeWithSweep"
        >
          <template #icon>
            <Sun v-if="theme === 'dark'" :size="14" />
            <Moon v-else :size="14" />
          </template>
          {{ theme === 'dark' ? '浅色主题' : '深色主题' }}
        </GlassButton>
      </div>
    </header>

    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <!-- TAB 1: ALL 20 OFFICIAL LIQUID GLASS COMPONENTS + 3 PRIMITIVES AUDIT -->
    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <main
      v-if="activeTab === 'catalog'"
      class="catalog-main"
      data-testid="catalog-view"
    >
      <section class="catalog-summary">
        <div class="summary-head">
          <div>
            <h1>
              @thegw/liquidglass-vue（bilalgursen/liquid-glass）全种类实机盘点
            </h1>
            <p>
              真实 WebGL2 斯涅尔折射实机渲染全部 20 个官方组件与 3
              项光学原语/转场，逐一对照 Cutroom 工程现状与改进策略。
            </p>
          </div>
          <div class="summary-stats">
            <span class="stat-pill" data-status="verbatim">原版直连 · 4</span>
            <span class="stat-pill" data-status="bridge"
              >GlassLayer 桥接 · 9</span
            >
            <span class="stat-pill" data-status="upgrade">本次补齐 · 5</span>
            <span class="stat-pill" data-status="misuse">误用剔除 · 1</span>
            <span class="stat-pill" data-status="unused">场景不适用 · 2</span>
          </div>
        </div>

        <div class="filter-bar">
          <div class="filter-tabs-track">
            <GlassTabs
              v-model="catalogFilter"
              label="组件接入状态筛选"
              size="sm"
              :options="[
                { value: 'all', label: '全部 (21)' },
                { value: 'verbatim', label: '原版直连 (4)' },
                { value: 'bridge', label: 'GlassLayer 桥接 (9)' },
                { value: 'upgrade', label: '本次补齐 (5)' },
                { value: 'excluded', label: '误用与不适用 (3)' },
              ]"
            />
          </div>
        </div>
      </section>

      <section class="catalog-grid">
        <!-- 1. GlassButton -->
        <article
          v-show="isCardVisible('GlassButton')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassButton')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassButton')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassButton')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassButton size="sm" @click="toast('触发清透胶囊按钮')"
              >清透胶囊</GlassButton
            >
            <GlassButton
              size="sm"
              material="tinted"
              class="bg-blue-600 text-white"
              @click="toast('触发主操作单胶囊导出')"
            >
              <template #icon><Download :size="14" /></template>
              导出成片
            </GlassButton>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassButton')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassButton')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 2. GlassActionButton (MISUSE HIGHLIGHT) -->
        <article
          v-show="isCardVisible('GlassActionButton')"
          class="audit-card"
          data-status="misuse"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassActionButton')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassActionButton')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="misuse">{{
              auditMap.get('GlassActionButton')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassActionButton
              label="导出"
              pending-label="处理中…"
              success-label="完成"
              material="tinted"
              size="sm"
              class="bg-blue-600 text-white"
              :reset-after="1200"
              :action="runDemoAction"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassActionButton')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassActionButton')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 3. GlassButtonGroup (UPGRADE) -->
        <article
          v-show="isCardVisible('GlassButtonGroup')"
          class="audit-card"
          data-status="upgrade"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassButtonGroup')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassButtonGroup')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="upgrade">{{
              auditMap.get('GlassButtonGroup')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassButtonGroup
              label="画布缩放按钮组"
              size="sm"
              :options="demoButtonGroupOptions"
              @select="(v) => (demoGroupSelected = v)"
            />
            <span class="stage-meta">已点击：{{ demoGroupSelected }}</span>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassButtonGroup')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassButtonGroup')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 4. GlassTabs -->
        <article
          v-show="isCardVisible('GlassTabs')"
          class="audit-card"
          data-status="verbatim"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassTabs')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassTabs')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="verbatim">{{
              auditMap.get('GlassTabs')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <div class="opaque-track">
              <GlassTabs
                v-model="demoTabs"
                label="画面比例"
                size="sm"
                :options="[
                  { value: 'none', label: '16:9 横屏' },
                  { value: 'motion', label: '9:16 竖屏' },
                  { value: 'high', label: '1:1 方屏' },
                ]"
              />
            </div>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassTabs')!.mapping }}
            </div>
            <p class="audit-advice">{{ auditMap.get('GlassTabs')!.advice }}</p>
          </footer>
        </article>

        <!-- 5. GlassDropdownMenu -->
        <article
          v-show="isCardVisible('GlassDropdownMenu')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassDropdownMenu')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassDropdownMenu')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassDropdownMenu')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassDropdownMenu
              label="工程操作菜单"
              :items="demoMenuItems"
              @select="(v) => toast('选择菜单项：' + v)"
            >
              <template #trigger>打开下拉菜单</template>
            </GlassDropdownMenu>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassDropdownMenu')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassDropdownMenu')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 6. GlassMenu -->
        <article
          v-show="isCardVisible('GlassMenu')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassMenu')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassMenu')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassMenu')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassMenu
              label="展开菜单示例"
              mode="grow"
              :items="demoMenuItems"
              @select="(v) => toast('选择展开项：' + v)"
            >
              <template #trigger>原生变形展开菜单</template>
            </GlassMenu>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassMenu')!.mapping }}
            </div>
            <p class="audit-advice">{{ auditMap.get('GlassMenu')!.advice }}</p>
          </footer>
        </article>

        <!-- 7. GlassSlideToConfirm -->
        <article
          v-show="isCardVisible('GlassSlideToConfirm')"
          class="audit-card"
          data-status="unused"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassSlideToConfirm')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassSlideToConfirm')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="unused">{{
              auditMap.get('GlassSlideToConfirm')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassSlideToConfirm
              label="右滑确认归档"
              pending-label="正在归档…"
              success-label="已归档"
              size="sm"
              :reset-after="1500"
              :on-confirm="runDemoAction"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassSlideToConfirm')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassSlideToConfirm')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 8. GlassCard -->
        <article
          v-show="isCardVisible('GlassCard')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassCard')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassCard')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassCard')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassCard class="mini-glass-card">
              <strong>悬浮决策卡片 / 对话输入座</strong>
              <span>斜面折射边缘 + 高对比可读内容</span>
            </GlassCard>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassCard')!.mapping }}
            </div>
            <p class="audit-advice">{{ auditMap.get('GlassCard')!.advice }}</p>
          </footer>
        </article>

        <!-- 9. GlassBadge (UPGRADE) -->
        <article
          v-show="isCardVisible('GlassBadge')"
          class="audit-card"
          data-status="upgrade"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassBadge')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassBadge')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="upgrade">{{
              auditMap.get('GlassBadge')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassBadge
              text="Cursor · 外部 MCP"
              class="badge-wide"
              dot-color="rgb(99 102 241)"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassBadge')!.mapping }}
            </div>
            <p class="audit-advice">{{ auditMap.get('GlassBadge')!.advice }}</p>
          </footer>
        </article>

        <!-- 10. GlassPopover -->
        <article
          v-show="isCardVisible('GlassPopover')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassPopover')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassPopover')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassPopover')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassPopover
              v-model="demoPopoverOpen"
              label="悬浮信息面板"
              trigger="展开浮层"
            >
              <div class="demo-pop-body">
                <strong>内层独立滚动浮层</strong>
                <p>外层液态宿主保持透明无滚动，避免阴影画布撑出空白滚动条。</p>
              </div>
            </GlassPopover>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassPopover')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassPopover')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 11. GlassAccordion (UPGRADE) -->
        <article
          v-show="isCardVisible('GlassAccordion')"
          class="audit-card"
          data-status="upgrade"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassAccordion')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassAccordion')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="upgrade">{{
              auditMap.get('GlassAccordion')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassAccordion
              v-model="demoAccordion"
              variant="pills"
              :items="demoAccordionItems"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassAccordion')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassAccordion')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 12. GlassInput (UPGRADE TextArea) -->
        <article
          v-show="isCardVisible('GlassInput')"
          class="audit-card"
          data-status="upgrade"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassInput')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassInput')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="upgrade">{{
              auditMap.get('GlassInput')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassInput
              v-model="demoInput"
              label="成片标题"
              placeholder="输入导出文件名"
              size="sm"
              clearable
              :error="demoInputError"
              :shake="Boolean(demoInputError)"
            />
            <GlassButton size="sm" @click="toggleInputValidation">
              {{ demoInputError ? '清除校验报错' : '测试抖动报错态' }}
            </GlassButton>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassInput')!.mapping }}
            </div>
            <p class="audit-advice">{{ auditMap.get('GlassInput')!.advice }}</p>
          </footer>
        </article>

        <!-- 13. GlassSearch -->
        <article
          v-show="isCardVisible('GlassSearch')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassSearch')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassSearch')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassSearch')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassSearch
              v-model="demoSearch"
              label="检索工程素材与场景"
              placeholder="搜索场景、素材或字幕预设…"
              :items="demoSearchItems"
              @select="(v) => toast('定位条目：' + v)"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassSearch')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassSearch')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 14. GlassSelect -->
        <article
          v-show="isCardVisible('GlassSelect')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassSelect')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassSelect')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassSelect')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassSelect
              v-model="demoSelect"
              label="交付规格"
              :options="demoSelectOptions"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassSelect')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassSelect')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 15. GlassSlider -->
        <article
          v-show="isCardVisible('GlassSlider')"
          class="audit-card"
          data-status="verbatim"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassSlider')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassSlider')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="verbatim">{{
              auditMap.get('GlassSlider')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassSlider
              v-model="demoSlider"
              label="人声音量"
              :min="0"
              :max="100"
              show-value
              size="sm"
              :theme="theme"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassSlider')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassSlider')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 16. GlassSwitch -->
        <article
          v-show="isCardVisible('GlassSwitch')"
          class="audit-card"
          data-status="verbatim"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassSwitch')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassSwitch')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="verbatim">{{
              auditMap.get('GlassSwitch')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassSwitch
              v-model="demoSwitch"
              label="自动跟随 Agent 视角"
              size="sm"
              :theme="theme"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassSwitch')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassSwitch')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 17. GlassCheckbox -->
        <article
          v-show="isCardVisible('GlassCheckbox')"
          class="audit-card"
          data-status="verbatim"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassCheckbox')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassCheckbox')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="verbatim">{{
              auditMap.get('GlassCheckbox')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassCheckbox
              v-model="demoCheckbox"
              label="同时导出字幕文件"
              size="sm"
              :theme="theme"
            />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassCheckbox')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassCheckbox')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 18. GlassDateReel -->
        <article
          v-show="isCardVisible('GlassDateReel')"
          class="audit-card"
          data-status="unused"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassDateReel')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassDateReel')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="unused">{{
              auditMap.get('GlassDateReel')!.statusText
            }}</span>
          </header>
          <div class="demo-stage demo-stage-col">
            <GlassDateReel v-model="demoDate" label="发布排期" locale="zh-CN" />
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassDateReel')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassDateReel')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 19. GlassDialog -->
        <article
          v-show="isCardVisible('GlassDialog')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassDialog')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassDialog')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassDialog')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassButton size="sm" @click="demoDialogOpen = true"
              >打开原版液态弹窗</GlassButton
            >
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassDialog')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassDialog')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 20. GlassToaster -->
        <article
          v-show="isCardVisible('GlassToaster')"
          class="audit-card"
          data-status="bridge"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('GlassToaster')!.category
              }}</span>
              <h2>{{ auditMap.get('GlassToaster')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="bridge">{{
              auditMap.get('GlassToaster')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <GlassButton size="sm" @click="triggerDemoToast"
              >弹出液态堆叠通知</GlassButton
            >
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('GlassToaster')!.mapping }}
            </div>
            <p class="audit-advice">
              {{ auditMap.get('GlassToaster')!.advice }}
            </p>
          </footer>
        </article>

        <!-- 21. Core Primitives & Sweep Transition -->
        <article
          v-show="isCardVisible('Primitives')"
          class="audit-card audit-card-wide"
          data-status="upgrade"
        >
          <header class="audit-head">
            <div>
              <span class="audit-cat">{{
                auditMap.get('Primitives')!.category
              }}</span>
              <h2>{{ auditMap.get('Primitives')!.name }}</h2>
            </div>
            <span class="status-tag" data-status="upgrade">{{
              auditMap.get('Primitives')!.statusText
            }}</span>
          </header>
          <div class="demo-stage">
            <div class="preset-chip" data-glass-host="">
              <GlassLayer material="clear" />
              <span>GlassLayer 透明胶囊</span>
            </div>
            <div class="preset-chip bg-blue-600 text-white" data-glass-host="">
              <GlassLayer material="tinted" />
              <span>GlassLayer 着色主操作</span>
            </div>
            <GlassButton size="sm" @click="toggleThemeWithSweep">
              体验 sweepFrom 扫幕切主题
            </GlassButton>
          </div>
          <footer class="audit-foot">
            <div class="audit-map">
              <strong>Cutroom 位置：</strong
              >{{ auditMap.get('Primitives')!.mapping }}
            </div>
            <p class="audit-advice">{{ auditMap.get('Primitives')!.advice }}</p>
          </footer>
        </article>
      </section>
    </main>

    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <!-- TAB 2: CUTROOM 5-POINT UI FIX INTERACTIVE WORKSPACE PROTOTYPE       -->
    <!-- ═══════════════════════════════════════════════════════════════════ -->
    <main v-else class="workspace-main" data-testid="workspace-view">
      <!-- Interactive Scenario Switcher Strip -->
      <div class="scenario-bar" data-glass-host="">
        <GlassLayer material="clear" :swell="false" />
        <div class="scenario-group">
          <span class="scenario-label">顶栏布局</span>
          <div class="opaque-track">
            <GlassTabs
              v-model="layoutMode"
              label="顶栏布局对比"
              size="sm"
              :options="[
                { value: 'after', label: '改版后：精简放大液滴顶栏' },
                { value: 'before', label: '改版前：双排重复 + 偏小按钮' },
              ]"
            />
          </div>
        </div>
        <div v-if="layoutMode === 'after'" class="scenario-group">
          <span class="scenario-label">顶栏尺寸</span>
          <div class="opaque-track">
            <GlassTabs
              v-model="topbarSize"
              label="顶栏按钮尺寸"
              size="sm"
              :options="[
                { value: 'lg', label: '48px 大号（推荐）' },
                { value: 'md', label: '40px 标准放大' },
              ]"
            />
          </div>
        </div>
        <div v-if="layoutMode === 'after'" class="scenario-group">
          <span class="scenario-label">右上液滴编排</span>
          <div class="opaque-track">
            <GlassTabs
              v-model="topbarGroupLayout"
              label="右上液滴编排模式"
              size="sm"
              :options="[
                { value: 'split', label: '官网同款混排液滴（推荐）' },
                { value: 'unified', label: '三键一体清透液滴' },
              ]"
            />
          </div>
        </div>
        <div class="scenario-group">
          <span class="scenario-label">Agent 联动</span>
          <div class="opaque-track">
            <GlassTabs
              v-model="agentMode"
              label="Agent 身份联动"
              size="sm"
              :options="[
                { value: 'acp_antigravity', label: '官方 ACP · Antigravity' },
                { value: 'acp_codex', label: '官方 ACP · Codex' },
                { value: 'unknown_cursor', label: '未知外部 · Cursor' },
                { value: 'local_gpt', label: '内置默认' },
              ]"
            />
          </div>
        </div>
        <div class="scenario-group">
          <span class="scenario-label">树状图画布</span>
          <div class="opaque-track">
            <GlassTabs
              v-model="treeMode"
              label="画布错误卡片对比"
              size="sm"
              :options="[
                { value: 'clean', label: '净化后' },
                { value: 'legacy', label: '净化前（图 3 原状）' },
              ]"
            />
          </div>
        </div>
        <GlassButton
          size="sm"
          material="tinted"
          class="bg-blue-600 text-white"
          data-testid="open-export-preview"
          @click="exportModalOpen = true"
        >
          预览修复后导出弹窗
        </GlassButton>
      </div>

      <!-- Simulated Cutroom Desktop Window -->
      <section class="mock-window">
        <!-- Mock EditorTopBar -->
        <div
          class="mock-topbar"
          :data-topbar-size="layoutMode === 'after' ? topbarSize : 'sm'"
        >
          <!-- Left Capsule -->
          <div class="glass-capsule topbar-project-capsule" data-glass-host="">
            <GlassLayer material="clear" :swell="false" />
            <span class="proj-logo">C</span>
            <span class="proj-name">谷歌反重力保姆级教程-2.5D+3D</span>
            <ChevronDown :size="16" class="muted-icon" />
            <!-- Duplicate status only visible in 'before' comparison -->
            <span v-if="layoutMode === 'before'" class="dup-pill">
              {{
                agentMode === 'local_gpt' ? '已保存 · r112' : '正在导入素材…'
              }}
            </span>
          </div>

          <!-- Center Activity Island -->
          <div class="mock-island-wrap">
            <button
              type="button"
              class="glass-island"
              data-glass-host=""
              :data-live="agentMode !== 'local_gpt' || undefined"
              @click="islandPopoverOpen = !islandPopoverOpen"
            >
              <GlassLayer material="clear" :live="agentMode !== 'local_gpt'" />
              <span
                class="island-dot"
                :data-live="agentMode !== 'local_gpt' || undefined"
              />
              <span
                v-if="activeAgentProfile.islandOrigin"
                class="island-origin"
              >
                {{
                  layoutMode === 'before'
                    ? activeAgentProfile.islandRawLegacy
                    : activeAgentProfile.islandOrigin
                }}
              </span>
              <span class="island-text">{{
                activeAgentProfile.islandAction
              }}</span>
              <ChevronDown :size="14" class="muted-icon" />
            </button>

            <div
              v-if="islandPopoverOpen"
              class="island-dropdown"
              data-glass-host=""
            >
              <GlassLayer material="clear" :swell="false" />
              <div class="island-drop-head">
                <strong>实时演播与历史操作轨迹</strong>
                <button
                  type="button"
                  class="mini-text-btn"
                  @click="islandPopoverOpen = false"
                >
                  关闭
                </button>
              </div>
              <ul class="island-feed">
                <li>
                  <span class="feed-badge ok">已完成</span>
                  <span>第 1 幕 3D 动效已写入工程 · r112</span>
                </li>
                <li>
                  <span class="feed-badge muted">历史回执</span>
                  <span>早先 4 条旧版本放置回执已自动归档（不再污染画布）</span>
                </li>
                <li>
                  <span class="feed-badge warn">已自动修正</span>
                  <span>轨道片段重叠冲突已由 Agent 自动换轨解决</span>
                </li>
              </ul>
            </div>
          </div>

          <!-- Right Liquid Glass Droplets + Export Action -->
          <div class="mock-topbar-right">
            <!-- Before Comparison: Crowded Small Capsule + Dual-Droplet Export -->
            <template v-if="layoutMode === 'before'">
              <div class="glass-capsule" data-glass-host="">
                <GlassLayer material="clear" :swell="false" />
                <button type="button" class="icon-btn" aria-label="撤销">
                  <Undo2 :size="16" />
                </button>
                <button type="button" class="icon-btn" aria-label="重做">
                  <Redo2 :size="16" />
                </button>
                <span class="sep" />
                <button
                  type="button"
                  class="icon-btn is-active"
                  aria-label="对话面板"
                >
                  <MessageSquareText :size="16" />
                </button>
                <button type="button" class="pill-text-btn">
                  <Upload :size="14" />导入素材
                </button>
                <span class="sep" />
                <button type="button" class="pill-text-btn">
                  <Archive :size="14" />资源库
                </button>
                <button
                  type="button"
                  class="icon-btn"
                  aria-label="切换主题"
                  @click="toggleThemeWithSweep"
                >
                  <Sun v-if="theme === 'dark'" :size="16" />
                  <Moon v-else :size="16" />
                </button>
                <button type="button" class="icon-btn" aria-label="设置">
                  <Settings :size="16" />
                </button>
                <button type="button" class="icon-btn" aria-label="通知">
                  <Bell :size="16" />
                </button>
              </div>

              <GlassActionButton
                label="导出"
                pending-label="准备中…"
                success-label="导出"
                material="tinted"
                size="sm"
                class="bg-blue-600 text-white"
                :reset-after="600"
                :action="
                  () => {
                    exportModalOpen = true
                  }
                "
              />
            </template>

            <!-- After: Trimmed to ONLY 资源库 / 明暗切换 / 设置 + 导出, Enlarged Official GlassButtonGroup -->
            <template v-else>
              <template v-if="topbarGroupLayout === 'split'">
                <GlassButtonGroup
                  :size="topbarSize"
                  material="tinted"
                  class="topbar-tinted-group"
                  label="工作台工具"
                  :options="topbarUtilityOptions"
                  data-testid="topbar-utility-group"
                  @select="onTopbarToolSelect"
                >
                  <template #icon="{ option }">
                    <Archive v-if="option.value === 'library'" :size="16" />
                    <Settings v-else :size="16" />
                  </template>
                </GlassButtonGroup>

                <span ref="topbarThemeAnchor" class="inline-glass-wrap">
                  <GlassButtonGroup
                    :size="topbarSize"
                    material="clear"
                    label="切换主题"
                    :options="topbarThemeOptions"
                    data-testid="topbar-theme-group"
                    @select="onTopbarToolSelect"
                  >
                    <template #icon>
                      <Sun v-if="theme === 'dark'" :size="16" />
                      <Moon v-else :size="16" />
                    </template>
                  </GlassButtonGroup>
                </span>
              </template>

              <span v-else ref="topbarUnifiedAnchor" class="inline-glass-wrap">
                <GlassButtonGroup
                  :size="topbarSize"
                  material="clear"
                  label="工作台工具组"
                  :options="topbarUnifiedOptions"
                  data-testid="topbar-unified-group"
                  @select="onTopbarToolSelect"
                >
                  <template #icon="{ option }">
                    <Archive v-if="option.value === 'library'" :size="16" />
                    <Sun
                      v-else-if="option.value === 'theme' && theme === 'dark'"
                      :size="16"
                    />
                    <Moon v-else-if="option.value === 'theme'" :size="16" />
                    <Settings v-else :size="16" />
                  </template>
                </GlassButtonGroup>
              </span>

              <GlassButton
                :size="topbarSize"
                material="tinted"
                class="bg-blue-600 text-white"
                data-testid="workspace-single-export"
                @click="exportModalOpen = true"
              >
                <template #icon><Download :size="16" /></template>
                导出
              </GlassButton>
            </template>
          </div>
        </div>

        <!-- Legacy Second Row Toolbar (ONLY in 'before' comparison) -->
        <div v-if="layoutMode === 'before'" class="legacy-second-toolbar">
          <div class="glass-capsule" data-glass-host="">
            <GlassLayer material="clear" :swell="false" />
            <span class="dup-text"
              >双向工作流图 · 8 幕 / 8 场景（与灵动岛重复）</span
            >
          </div>
          <div class="glass-capsule" data-glass-host="">
            <GlassLayer material="clear" :swell="false" />
            <span class="dup-text"
              >样式微调 · 改动对比 · 跟随视角 · 展开全部幕</span
            >
          </div>
        </div>

        <!-- 4-Column Director Structure Tree Canvas (Opaque Cards) -->
        <div
          class="mock-tree-stage"
          :data-legacy-bar="layoutMode === 'before' || undefined"
          :data-topbar-size="layoutMode === 'after' ? topbarSize : 'sm'"
        >
          <!-- Col 1: Inputs -->
          <div class="tree-col">
            <div class="col-title">输入与全局思路 <small>INPUTS</small></div>
            <div class="opaque-card">
              <div class="card-head">
                <strong>素材 · 78 项</strong>
                <span class="mini-chip">导入素材</span>
              </div>
              <div class="mini-media-row">
                <span class="media-box">01-开场与路线图</span>
                <span class="media-box">02-3D 手机演示</span>
              </div>
            </div>
            <div v-if="treeMode === 'legacy'" class="legacy-noise-card">
              <small>已停止</small>
              <strong>生成回执已到</strong>
              <p>回执未提供可核对的产物 ID</p>
            </div>
            <div class="opaque-card">
              <div class="card-head">
                <strong>✦ 全局大纲与剪辑思路</strong>
                <span class="ok-chip">已确认</span>
              </div>
              <p class="card-desc">
                六分钟纯干货，实机丝滑运镜 + 2.5D/3D 动效闭环拆解。
              </p>
            </div>
          </div>

          <!-- Col 2: Hub -->
          <div class="tree-col">
            <div class="col-title">成片总览（起点） <small>HUB</small></div>
            <div class="opaque-card video-card">
              <div class="video-thumb">
                <span class="play-badge"><Play :size="16" /></span>
                <span class="tc-badge">06:07.00</span>
              </div>
              <div class="card-head">
                <strong>谷歌反重力保姆级教程</strong>
                <span class="mono-meta">1080P</span>
              </div>
            </div>
            <div v-if="treeMode === 'legacy'" class="legacy-noise-card">
              <small>已完成</small>
              <strong>字幕已写入</strong>
              <p>制作记录（冗余终态卡）</p>
            </div>
          </div>

          <!-- Col 3: Acts & Scene -->
          <div class="tree-col">
            <div class="col-title">场景思考与剪辑 <small>01</small></div>
            <div
              class="opaque-card"
              :data-ai-live="agentMode !== 'local_gpt' || undefined"
            >
              <div class="video-thumb thumb-alt">
                <span class="play-badge"><Play :size="16" /></span>
                <span class="tc-badge">34.4s</span>
                <span v-if="agentMode !== 'local_gpt'" class="cursor-tag">
                  {{ activeAgentProfile.cursorLabel }}
                </span>
              </div>
              <div class="card-head">
                <strong>S1 · 01-开场与路线图</strong>
                <ChevronRight :size="14" class="muted-icon" />
              </div>
              <div class="tag-row">
                <span class="mini-chip">字幕 17</span>
                <span class="mini-chip">动效 1</span>
                <span class="mini-chip">音效 3</span>
              </div>
            </div>
          </div>

          <!-- Col 4: Scene Content (Clean vs Legacy Noise) -->
          <div class="tree-col">
            <div class="col-title">场景内容 <small>MOTION</small></div>
            <template v-if="treeMode === 'clean'">
              <div class="opaque-card">
                <div class="card-head">
                  <strong>场景合成 · 2.5D/3D 路线图</strong>
                  <span class="ok-chip">生效中</span>
                </div>
                <p class="card-desc">15 个可编辑视觉对象 · 00:00.00–00:34.40</p>
              </div>
              <div
                v-if="agentMode !== 'local_gpt'"
                class="opaque-card working-card"
              >
                <small class="live-kicker">进行中</small>
                <strong>正在绘制第 1 幕视觉部件</strong>
                <p class="card-desc">
                  仅保留当前活跃任务卡，历史停止与旧报错归入顶部灵动岛轨迹。
                </p>
              </div>
            </template>

            <template v-else>
              <div class="legacy-noise-card">
                <small>已停止</small>
                <strong>产物未在当前版本中找到</strong>
                <p>保留操作记录，可回读当前工程核对</p>
              </div>
              <div class="legacy-noise-card">
                <small>已停止</small>
                <strong>产物未在当前版本中找到</strong>
                <p>保留操作记录，可回读当前工程核对</p>
              </div>
              <div class="legacy-dual-err">
                <div class="legacy-noise-card">
                  <small class="warn-txt">待修正</small>
                  <strong>正在放置素材</strong>
                  <p>同一轨道的片段不能重叠，请换一条轨道或移动位置。</p>
                </div>
                <div class="legacy-noise-card err-side">
                  <strong class="warn-txt"
                    ><AlertTriangle :size="12" /> 待修问题</strong
                  >
                  <p>同一轨道的片段不能重叠，请换一条轨道或移动位置。</p>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- Bottom-Left Consolidated Canvas HUD (After: GlassButtonGroup + View Controls) -->
        <div class="mock-bottom-hud">
          <GlassButtonGroup
            label="画布缩放"
            size="sm"
            :options="workspaceZoomOptions"
            @select="handleWorkspaceZoom"
          />
          <div class="glass-capsule hud-controls" data-glass-host="">
            <GlassLayer material="clear" :swell="false" />
            <button
              type="button"
              class="pill-text-btn"
              :class="{ 'is-active': followAgent }"
              @click="followAgent = !followAgent"
            >
              <Target :size="14" />{{ followAgent ? '跟随' : '自由' }}
            </button>
            <button
              type="button"
              class="pill-text-btn"
              :class="{ 'is-active': expandAllActs }"
              @click="expandAllActs = !expandAllActs"
            >
              {{ expandAllActs ? '单幕' : '全部' }}
            </button>
            <button type="button" class="pill-text-btn">
              <GitCompare :size="14" />对比
            </button>
            <button
              type="button"
              class="pill-text-btn"
              :class="{ 'is-active': xrayMode }"
              @click="xrayMode = !xrayMode"
            >
              <Eye :size="14" />透视
            </button>
          </div>
        </div>

        <!-- Bottom Center Composer Dock (ACP Standard vs Unknown External MCP) -->
        <div class="mock-composer" data-glass-host="">
          <GlassLayer material="clear" :swell="false" />
          <input
            v-model="composerDraft"
            type="text"
            class="mock-composer-input"
            :placeholder="activeAgentProfile.placeholder"
            aria-label="剪辑对话输入"
          />
          <div class="mock-composer-bar">
            <div class="composer-left-pills">
              <button type="button" class="icon-btn" aria-label="添加附件">
                <Plus :size="16" />
              </button>
              <span class="mini-chip">完全权限</span>
            </div>

            <div class="composer-right-model" data-testid="composer-model-slot">
              <!-- Unknown external MCP uses GlassBadge -->
              <template v-if="activeAgentProfile.kind === 'unknown'">
                <GlassBadge
                  :text="activeAgentProfile.modelLabel"
                  class="badge-wide"
                  dot-color="rgb(99 102 241)"
                />
                <button
                  type="button"
                  class="mini-text-btn"
                  @click="agentMode = 'local_gpt'"
                >
                  <Plug :size="12" />切回内置
                </button>
              </template>

              <!-- Internal official ACP standard (Antigravity / Codex) displays normally with official icon -->
              <template v-else>
                <div class="model-chip-normal">
                  <img
                    v-if="activeAgentProfile.iconUrl"
                    :src="activeAgentProfile.iconUrl"
                    :alt="activeAgentProfile.modelLabel"
                    class="provider-logo"
                  />
                  <span class="model-name">{{
                    activeAgentProfile.modelLabel
                  }}</span>
                  <span class="model-effort">{{
                    activeAgentProfile.effort
                  }}</span>
                </div>
              </template>

              <GlassButton
                size="sm"
                material="tinted"
                class="bg-blue-600 text-white"
                @click="toast('已发送指令')"
              >
                <template #icon><Send :size="14" /></template>
              </GlassButton>
            </div>
          </div>
        </div>

        <!-- Fixed Export 成片 Modal Overlay (Screenshot 1 Fix Verification) -->
        <div
          v-if="exportModalOpen"
          class="export-scrim"
          role="dialog"
          aria-modal="true"
          aria-label="导出成片"
          @click.self="exportModalOpen = false"
        >
          <div
            class="export-modal"
            data-glass-host=""
            data-testid="preview-export-modal"
          >
            <GlassLayer
              material="clear"
              :swell="false"
              :tint="0.78"
              :blur="10"
            />
            <header class="export-head">
              <strong>导出成片</strong>
              <button
                type="button"
                class="icon-btn"
                aria-label="关闭弹窗"
                @click="exportModalOpen = false"
              >
                ×
              </button>
            </header>

            <div class="export-grid">
              <aside class="export-left">
                <div class="export-cover">
                  <span class="cover-title">谷歌反重力</span>
                  <span class="cover-spec">{{
                    deliveryTier === '4k'
                      ? '3840×2160'
                      : deliveryTier === 'audio_only'
                        ? 'MP3 音频'
                        : '1920×1080'
                  }}</span>
                </div>
                <div class="manifest-card">
                  <strong>本次交付清单</strong>
                  <code
                    >{{ exportTitle }}.{{
                      deliveryTier === 'audio_only' ? 'mp3' : 'mp4'
                    }}</code
                  >
                  <code v-if="exportSrt">{{ exportTitle }}.srt</code>
                  <p>已按素材原生规格自动匹配最优编码与帧率，无需手动调参。</p>
                </div>
              </aside>

              <div class="export-right">
                <div class="field-block">
                  <label>成片标题</label>
                  <GlassInput
                    v-model="exportTitle"
                    size="sm"
                    placeholder="输入导出文件名"
                  />
                </div>

                <div class="field-block">
                  <label>导出位置</label>
                  <div class="dir-box">
                    <span>/Users/demo/CutroomProjects/20261210</span>
                    <GlassButton size="sm" @click="toast('选择导出目录')">
                      <template #icon><FolderOpen :size="14" /></template>
                      更改
                    </GlassButton>
                  </div>
                </div>

                <div class="field-block">
                  <label
                    >交付规格（已修复：高度自适应单选卡，彻底消除 28px
                    黑框横切）</label
                  >
                  <div
                    class="tier-list"
                    role="radiogroup"
                    aria-label="交付规格"
                  >
                    <button
                      v-for="tier in DELIVERY_TIERS"
                      :key="tier.id"
                      type="button"
                      class="tier-card"
                      :class="{ 'is-selected': deliveryTier === tier.id }"
                      role="radio"
                      :aria-checked="deliveryTier === tier.id"
                      @click="deliveryTier = tier.id"
                    >
                      <span class="tier-head">
                        <span class="tier-name">
                          <Headphones
                            v-if="tier.id === 'audio_only'"
                            :size="14"
                          />
                          <Film v-else :size="14" />
                          <span>{{ tier.title }}</span>
                          <span class="tier-spec">{{ tier.spec }}</span>
                        </span>
                        <Check
                          v-if="deliveryTier === tier.id"
                          :size="14"
                          class="tier-check"
                        />
                      </span>
                      <span class="tier-hint">{{ tier.hint }}</span>
                    </button>
                  </div>
                </div>

                <div class="export-toggles">
                  <div class="toggle-line">
                    <GlassCheckbox
                      v-model="exportSrt"
                      label="同时导出 .srt 字幕文件"
                      size="sm"
                      :theme="theme"
                    />
                    <span class="mono-meta"
                      ><Subtitles :size="12" /> 165 条字幕</span
                    >
                  </div>
                  <div class="toggle-line">
                    <GlassCheckbox
                      v-model="brandOutro"
                      label="添加 Cutroom 品牌片尾（2 秒 · 静音）"
                      size="sm"
                      :disabled="deliveryTier === 'audio_only'"
                      :theme="theme"
                    />
                  </div>
                </div>
              </div>
            </div>

            <footer class="export-foot">
              <span class="mono-meta"
                >成片 6 分 9 秒 ·
                {{
                  deliveryTier === '4k'
                    ? '3840×2160 · 约 1.12 GB'
                    : deliveryTier === 'audio_only'
                      ? 'MP3 · 约 14 MB'
                      : '1920×1080 · 约 448 MB'
                }}</span
              >
              <div class="export-foot-actions">
                <GlassButton
                  size="sm"
                  :disabled="previewExporting"
                  @click="exportModalOpen = false"
                  >取消</GlassButton
                >
                <GlassButton
                  size="sm"
                  material="tinted"
                  class="bg-blue-600 text-white"
                  :disabled="previewExporting"
                  @click="handlePreviewExportConfirm"
                >
                  {{
                    previewExporting
                      ? '正在导出…'
                      : deliveryTier === 'audio_only'
                        ? '导出音频'
                        : '立即导出'
                  }}
                </GlassButton>
              </div>
            </footer>
          </div>
        </div>
      </section>
    </main>

    <!-- Demo GlassDialog (Component #19) -->
    <GlassDialog
      v-model="demoDialogOpen"
      title="原版液态玻璃弹窗示例"
      description="Cutroom 正式弹窗通过 LiquidGlassLayer 复用相同光学参数与多层无障碍焦点栈。"
      confirm-label="确认"
      cancel-label="关闭"
    />

    <!-- Demo GlassToaster (Component #20) -->
    <GlassToaster side="bottom" align="end" />
  </div>
</template>

<style scoped>
.review-shell {
  position: relative;
  min-height: 100dvh;
  background: rgb(var(--editor-canvas));
  color: rgb(var(--text-1));
  font-family: var(--font-sans);
  overflow-x: hidden;
}

.backdrop-canvas {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: var(--z-base);
  background-image: radial-gradient(
    rgb(var(--text-3) / 0.18) 1px,
    transparent 1px
  );
  background-size: 24px 24px;
}

.refraction-bands {
  position: absolute;
  inset: 0;
  overflow: hidden;
  opacity: 0.48;
}

.review-shell[data-theme='dark'] .refraction-bands {
  opacity: 0.34;
}

.band {
  position: absolute;
  border-radius: var(--r-full);
}

.band-1 {
  width: 520px;
  height: 320px;
  top: 6%;
  left: 8%;
  background: radial-gradient(
    circle,
    rgb(var(--editor-accent) / 0.72),
    transparent 72%
  );
}

.band-2 {
  width: 480px;
  height: 300px;
  top: 28%;
  right: 6%;
  background: radial-gradient(
    circle,
    rgb(var(--tone-violet) / 0.65),
    transparent 72%
  );
}

.band-3 {
  width: 540px;
  height: 300px;
  bottom: 12%;
  left: 24%;
  background: radial-gradient(
    circle,
    rgb(var(--tone-cyan) / 0.6),
    transparent 72%
  );
}

.band-4 {
  width: 420px;
  height: 260px;
  bottom: 6%;
  right: 18%;
  background: radial-gradient(
    circle,
    rgb(var(--ai-live-rose) / 0.55),
    transparent 72%
  );
}

/* ── Top Review Header ─────────────────────────────────────────────── */
.review-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-5);
}

.review-brand {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1-5) var(--space-3);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.76);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  font-size: var(--fs-xs);
}

.brand-icon {
  color: rgb(var(--ai-live));
}

.review-tab-track,
.filter-tabs-track,
.opaque-track {
  display: inline-flex;
  padding: var(--space-0-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-sunken));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.review-controls {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

/* ── Tab 1: Catalog ────────────────────────────────────────────────── */
.catalog-main {
  position: relative;
  z-index: var(--z-raised);
  max-width: 1380px;
  margin: 0 auto;
  padding: var(--space-2) var(--space-5) var(--space-8);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.catalog-summary {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  border-radius: var(--r-xl);
  background: rgb(var(--surface-base) / 0.86);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.summary-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.summary-head h1 {
  margin: 0 0 var(--space-1);
  font-size: var(--fs-md);
  font-weight: var(--weight-semibold);
}

.summary-head p {
  margin: 0;
  font-size: var(--fs-xs);
  color: rgb(var(--text-2));
}

.summary-stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5);
}

.stat-pill,
.status-tag {
  display: inline-flex;
  align-items: center;
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
}

[data-status='verbatim'].stat-pill,
[data-status='verbatim'].status-tag {
  background: rgb(var(--status-ok) / 0.14);
  color: rgb(var(--status-ok));
}

[data-status='bridge'].stat-pill,
[data-status='bridge'].status-tag {
  background: rgb(var(--editor-accent) / 0.14);
  color: rgb(var(--editor-accent));
}

[data-status='upgrade'].stat-pill,
[data-status='upgrade'].status-tag {
  background: rgb(var(--ai-live) / 0.16);
  color: rgb(var(--ai-live));
}

[data-status='misuse'].stat-pill,
[data-status='misuse'].status-tag {
  background: rgb(var(--error) / 0.14);
  color: rgb(var(--error));
}

[data-status='unused'].stat-pill,
[data-status='unused'].status-tag {
  background: rgb(var(--surface-sunken));
  color: rgb(var(--text-3));
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: var(--space-4);
}

.audit-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--r-xl);
  background: rgb(var(--surface-base) / 0.72);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.audit-card[data-status='misuse'] {
  box-shadow: inset 0 0 0 1px rgb(var(--error) / 0.42);
}

.audit-card[data-status='upgrade'] {
  box-shadow: inset 0 0 0 1px rgb(var(--ai-live) / 0.42);
}

.audit-card-wide {
  grid-column: 1 / -1;
}

.audit-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.audit-cat {
  display: block;
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  margin-bottom: var(--space-0-5);
}

.audit-head h2 {
  margin: 0;
  font-size: var(--fs-base);
  font-weight: var(--weight-semibold);
}

.demo-stage {
  min-height: 88px;
  padding: var(--space-3);
  border-radius: var(--r-lg);
  background: linear-gradient(
    125deg,
    rgb(var(--editor-accent) / 0.12),
    rgb(var(--tone-violet) / 0.1),
    rgb(var(--tone-cyan) / 0.12)
  );
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
}

.demo-stage-col {
  flex-direction: column;
  align-items: stretch;
}

.stage-meta {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  font-family: var(--font-mono);
}

.mini-glass-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
  font-size: var(--fs-xs);
}

.mini-glass-card span {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}

.demo-pop-body {
  max-width: 240px;
  padding: var(--space-2);
  font-size: var(--fs-xxs);
}

.demo-pop-body p {
  margin: var(--space-1) 0 0;
  color: rgb(var(--text-2));
}

.badge-wide {
  min-width: 156px;
}

.preset-chip {
  position: relative;
  padding: var(--space-2) var(--space-3-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.72);
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
}

.audit-foot {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding-top: var(--space-2);
  border-top: 0.5px solid var(--stroke-1);
  font-size: var(--fs-xxs);
}

.audit-map {
  color: rgb(var(--text-1));
}

.audit-advice {
  margin: 0;
  color: rgb(var(--text-2));
  line-height: 1.5;
}

/* ── Tab 2: Interactive Workspace Prototype ────────────────────────── */
.workspace-main {
  position: relative;
  z-index: var(--z-raised);
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 var(--space-5) var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.scenario-bar {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--r-xl);
  background: rgb(var(--surface-raised) / 0.78);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.scenario-group {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.scenario-label {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-2));
  white-space: nowrap;
}

.mock-window {
  position: relative;
  min-height: 680px;
  border-radius: var(--r-xl);
  background: rgb(var(--editor-canvas));
  background-image: radial-gradient(
    rgb(var(--text-3) / 0.18) 1px,
    transparent 1px
  );
  background-size: 24px 24px;
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.mock-topbar {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  right: var(--space-3);
  z-index: var(--z-sticky);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.glass-capsule {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.76);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  min-width: 0;
  flex: none;
}

.proj-logo {
  width: 20px;
  height: 20px;
  border-radius: var(--r-full);
  background: rgb(var(--text-1));
  color: rgb(var(--surface-base));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  flex: none;
}

.proj-name {
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 170px;
}

.dup-pill {
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--error) / 0.12);
  color: rgb(var(--error));
  font-size: var(--fs-xxxs);
  white-space: nowrap;
}

.dup-text {
  font-size: var(--fs-xxs);
  color: rgb(var(--error));
}

.mock-island-wrap {
  position: relative;
  display: flex;
  justify-content: center;
}

.glass-island {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  height: 34px;
  padding: 0 var(--space-3);
  border: none;
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.82);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  color: rgb(var(--text-1));
  font-size: var(--fs-xxs);
  cursor: pointer;
}

.glass-island[data-live] {
  box-shadow:
    inset 0 0 0 0.75px rgb(var(--ai-live) / 0.55),
    0 0 18px rgb(var(--ai-live) / 0.18);
}

.island-dot {
  width: 7px;
  height: 7px;
  border-radius: var(--r-full);
  background: rgb(var(--text-3));
}

.island-dot[data-live] {
  background: rgb(var(--ai-live));
  box-shadow: 0 0 0 3px rgb(var(--ai-live) / 0.24);
}

.island-origin {
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--ai-live) / 0.14);
  color: rgb(var(--ai-live));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.island-text {
  font-weight: var(--weight-medium);
  white-space: nowrap;
}

.island-dropdown {
  position: absolute;
  top: calc(100% + var(--space-2));
  left: 50%;
  transform: translateX(-50%);
  width: 340px;
  padding: var(--space-3);
  border-radius: var(--r-lg);
  background: rgb(var(--surface-raised) / 0.92);
  box-shadow: var(--elev-2);
  z-index: var(--z-popover);
}

.island-drop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--fs-xs);
  margin-bottom: var(--space-2);
}

.island-feed {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  font-size: var(--fs-xxs);
}

.island-feed li {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  padding: var(--space-1-5);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-base) / 0.78);
}

.feed-badge {
  flex: none;
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-full);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.feed-badge.ok {
  background: rgb(var(--status-ok) / 0.14);
  color: rgb(var(--status-ok));
}

.feed-badge.muted {
  background: rgb(var(--surface-sunken));
  color: rgb(var(--text-3));
}

.feed-badge.warn {
  background: rgb(var(--warn) / 0.16);
  color: rgb(var(--warn));
}

.mock-topbar-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-2-5);
}

.inline-glass-wrap {
  display: inline-flex;
  align-items: center;
  flex: none;
}

/* Unified Enlarged TopBar Scale: 48px (lg) / 40px (md) */
.mock-topbar[data-topbar-size='lg'] .topbar-project-capsule {
  height: 48px;
  padding: 0 var(--space-3-5) 0 var(--space-2-5);
  gap: var(--space-2);
}

.mock-topbar[data-topbar-size='lg'] .proj-logo {
  width: 28px;
  height: 28px;
  font-size: var(--fs-xs);
}

.mock-topbar[data-topbar-size='lg'] .proj-name {
  font-size: var(--fs-s);
  max-width: 220px;
}

.mock-topbar[data-topbar-size='lg'] .glass-island {
  height: 48px;
  padding: 0 var(--space-4);
  gap: var(--space-2);
  font-size: var(--fs-s);
}

.mock-topbar[data-topbar-size='lg'] .island-dot {
  width: 8px;
  height: 8px;
}

.mock-topbar[data-topbar-size='lg'] .island-origin {
  padding: var(--space-0-5) var(--space-2);
  font-size: var(--fs-xxs);
}

.mock-topbar[data-topbar-size='md'] .topbar-project-capsule {
  height: 40px;
  padding: 0 var(--space-3) 0 var(--space-2);
  gap: var(--space-1-5);
}

.mock-topbar[data-topbar-size='md'] .proj-logo {
  width: 24px;
  height: 24px;
  font-size: var(--fs-xxs);
}

.mock-topbar[data-topbar-size='md'] .proj-name {
  font-size: var(--fs-xs);
  max-width: 196px;
}

.mock-topbar[data-topbar-size='md'] .glass-island {
  height: 40px;
  padding: 0 var(--space-3-5);
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
}

.icon-btn,
.pill-text-btn,
.mini-text-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  flex: none;
  white-space: nowrap;
  border: none;
  border-radius: var(--r-full);
  background: transparent;
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
  cursor: pointer;
  padding: var(--space-1) var(--space-1-5);
}

.icon-btn:hover,
.pill-text-btn:hover,
.mini-text-btn:hover {
  background: var(--surface-hover);
  color: rgb(var(--text-1));
}

.icon-btn.is-active,
.pill-text-btn.is-active {
  background: rgb(var(--accent-soft));
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
}

.sep {
  width: 0.5px;
  height: 14px;
  background: var(--hairline);
}

.muted-icon {
  color: rgb(var(--text-3));
  flex: none;
}

.legacy-second-toolbar {
  position: absolute;
  top: calc(var(--editor-topbar-h) + var(--space-4));
  left: var(--space-3);
  right: var(--space-3);
  z-index: var(--z-raised);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* ── Structure Tree Canvas ─────────────────────────────────────────── */
.mock-tree-stage {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
  padding: calc(var(--editor-topbar-h) + var(--space-8)) var(--space-5)
    calc(var(--space-8) * 4);
  align-items: start;
}

.mock-tree-stage[data-topbar-size='md'] {
  padding-top: calc(var(--editor-topbar-h) + var(--space-8) + var(--space-2));
}

.mock-tree-stage[data-topbar-size='lg'] {
  padding-top: calc(var(--editor-topbar-h) + var(--space-8) + var(--space-4));
}

.mock-tree-stage[data-legacy-bar] {
  padding-top: calc(var(--editor-topbar-h) + var(--space-8) * 2);
}

.tree-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.col-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  font-weight: var(--weight-semibold);
}

.col-title small {
  font-family: var(--font-mono);
  color: rgb(var(--text-3));
}

.opaque-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--r-lg);
  background: rgb(var(--surface-base));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.opaque-card[data-ai-live],
.working-card {
  box-shadow:
    inset 0 0 0 1px rgb(var(--ai-live) / 0.55),
    0 0 22px rgb(var(--ai-live) / 0.22);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--fs-xs);
}

.card-desc {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  line-height: 1.45;
}

.mini-media-row,
.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5);
}

.media-box {
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
}

.mini-chip {
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised));
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  white-space: nowrap;
  flex: none;
}

.ok-chip {
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--status-ok) / 0.14);
  color: rgb(var(--status-ok));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.live-kicker {
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--ai-live));
}

.video-thumb {
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md);
  background: linear-gradient(135deg, rgb(32 45 72), rgb(64 40 94));
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgb(255 255 255);
}

.thumb-alt {
  background: linear-gradient(135deg, rgb(34 62 76), rgb(90 54 68));
}

.play-badge {
  width: 34px;
  height: 34px;
  border-radius: var(--r-full);
  background: rgb(0 0 0 / 0.45);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.tc-badge {
  position: absolute;
  right: var(--space-2);
  bottom: var(--space-2);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(0 0 0 / 0.62);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.cursor-tag {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--ai-live));
  color: rgb(255 255 255);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.legacy-noise-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-2-5);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  border: 0.5px dashed var(--stroke-2);
  font-size: var(--fs-xxs);
}

.legacy-noise-card small {
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
}

.legacy-noise-card p {
  margin: 0;
  color: rgb(var(--text-2));
}

.legacy-dual-err {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}

.err-side {
  border-style: solid;
  border-color: rgb(var(--warn) / 0.65);
}

.warn-txt {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: rgb(var(--warn));
}

/* ── Bottom-Left Consolidated HUD ──────────────────────────────────── */
.mock-bottom-hud {
  position: absolute;
  left: var(--space-3);
  bottom: var(--space-3);
  z-index: var(--z-sticky);
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.hud-controls {
  padding: var(--space-1) var(--space-2);
}

/* ── Bottom Center Composer ────────────────────────────────────────── */
.mock-composer {
  position: absolute;
  right: var(--space-4);
  bottom: var(--space-3);
  width: min(520px, calc(100% - 450px));
  min-width: 360px;
  z-index: var(--z-sticky);
  padding: var(--space-3);
  border-radius: var(--r-xl);
  background: rgb(var(--surface-raised) / 0.84);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-2-5);
}

.mock-composer-input {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: rgb(var(--text-1));
  font-size: var(--fs-s);
}

.mock-composer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.composer-left-pills,
.composer-right-model {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.model-chip-normal {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  padding: var(--space-1) var(--space-2-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-base) / 0.72);
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  font-size: var(--fs-xxs);
}

.provider-logo {
  width: 15px;
  height: 15px;
  object-fit: contain;
}

.review-shell[data-theme='dark'] .provider-logo {
  filter: invert(1);
}

.model-name {
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
}

.model-effort {
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  white-space: nowrap;
}

/* ── Fixed Export Modal Preview ────────────────────────────────────── */
.export-scrim {
  position: absolute;
  inset: 0;
  z-index: var(--z-modal);
  background: rgb(var(--surface-base) / 0.58);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
}

.review-shell[data-theme='dark'] .export-scrim {
  background: rgb(0 0 0 / 0.52);
}

.export-modal {
  position: relative;
  width: min(720px, 100%);
  border-radius: var(--r-xl);
  background: rgb(var(--surface-base) / 0.92);
  box-shadow: var(--elev-3);
  padding: var(--space-4) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-3-5);
}

.export-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--fs-base);
}

.export-grid {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.export-left {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.export-cover {
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md);
  background: linear-gradient(135deg, rgb(32 45 72), rgb(96 60 120));
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgb(255 255 255);
  font-weight: var(--weight-semibold);
}

.cover-spec {
  position: absolute;
  right: var(--space-1-5);
  bottom: var(--space-1-5);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(0 0 0 / 0.65);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.manifest-card {
  padding: var(--space-3);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  font-size: var(--fs-xxxs);
}

.manifest-card code {
  font-family: var(--font-mono);
  color: rgb(var(--text-1));
  word-break: break-all;
}

.manifest-card p {
  margin: 0;
  color: rgb(var(--text-3));
  line-height: 1.45;
}

.export-right {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.field-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.field-block label {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-2));
}

.dir-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2-5);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}

.tier-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.tier-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-1);
  width: 100%;
  height: auto;
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--r-md);
  border: 0.5px solid var(--stroke-1);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-1));
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--motion-fast) ease,
    background-color var(--motion-fast) ease;
}

.tier-card:hover {
  border-color: var(--stroke-2);
}

.tier-card.is-selected {
  border-color: rgb(var(--editor-accent));
  background: rgb(var(--accent-soft));
}

.tier-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.tier-name {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
}

.tier-spec {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-overlay));
}

.tier-check {
  color: rgb(var(--editor-accent));
}

.tier-hint {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  line-height: 1.4;
}

.export-toggles {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-top: var(--space-2);
  border-top: 0.5px solid var(--stroke-1);
}

.toggle-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.mono-meta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.export-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-top: var(--space-2-5);
  border-top: 0.5px solid var(--stroke-1);
}

.export-foot-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
</style>
