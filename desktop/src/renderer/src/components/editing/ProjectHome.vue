<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  Check,
  Clapperboard,
  Film,
  FolderOpen,
  FolderSearch,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlink2,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import MenuItem from '../ui/MenuItem.vue'
import Modal from '../ui/Modal.vue'
import Popover from '../ui/Popover.vue'
import SearchField from '../ui/SearchField.vue'
import TextField from '../ui/TextField.vue'
import { elementOf } from '../ui/elementOf'
import { APP_NAME } from '../../../../shared/app-brand'
import brandMark from '../../../../../../assets/brand/cutroom-mark.svg'
import consoleWideDark from '../../assets/cutroom-console-wide-dark.webp'
import consoleWideLight from '../../assets/cutroom-console-wide-light.webp'
import consoleCompactDark from '../../assets/cutroom-console-compact-dark.webp'
import consoleCompactLight from '../../assets/cutroom-console-compact-light.webp'
import wordmarkHeroDark from '../../assets/cutroom-wordmark-hero-dark.svg'
import wordmarkHeroLight from '../../assets/cutroom-wordmark-hero-light.svg'
import { useTheme } from '../../composables/useTheme'
import type { RecentVideoProject } from './editingStore'

type HomeViewMode = 'grid' | 'list'
type HomeSortKey = 'recent' | 'size' | 'duration' | 'name'

const VIEW_STORAGE_KEY = 'cutroom:home-view-mode'

const props = withDefaults(
  defineProps<{
    projects?: readonly RecentVideoProject[]
    loading?: boolean
    error?: string
  }>(),
  { projects: () => [], loading: false, error: '' },
)
const emit = defineEmits<{
  create: []
  open: []
  'open-recent': [project: RecentVideoProject]
  'rename-recent': [payload: { project: RecentVideoProject; name: string }]
  'reveal-recent': [project: RecentVideoProject]
  'remove-recent': [project: RecentVideoProject]
  'delete-recent': [project: RecentVideoProject]
}>()

function readInitialView(): HomeViewMode {
  try {
    return typeof localStorage !== 'undefined' &&
      localStorage.getItem(VIEW_STORAGE_KEY) === 'list'
      ? 'list'
      : 'grid'
  } catch {
    return 'grid'
  }
}

const { theme } = useTheme()
const heroWideSrc = computed(() =>
  theme.value === 'light' ? consoleWideLight : consoleWideDark,
)
const heroCompactSrc = computed(() =>
  theme.value === 'light' ? consoleCompactLight : consoleCompactDark,
)
const heroWordmarkSrc = computed(() =>
  theme.value === 'light' ? wordmarkHeroLight : wordmarkHeroDark,
)

const viewMode = ref<HomeViewMode>(readInitialView())
const sortKey = ref<HomeSortKey>('recent')
const searchQuery = ref('')
const sortOpen = ref(false)
const sortAnchor = ref<HTMLElement | null>(null)
const activeMenuPath = ref<string | null>(null)
const menuAnchor = ref<HTMLElement | null>(null)
const renamingProject = ref<RecentVideoProject | null>(null)
const renameDraft = ref('')
const renameInput = ref<InstanceType<typeof TextField> | null>(null)
const renameModalOpen = computed({
  get: () => Boolean(renamingProject.value),
  set: (open: boolean) => {
    if (!open) renamingProject.value = null
  },
})
const failedCovers = reactive(new Set<string>())

const sortOptions: ReadonlyArray<{ key: HomeSortKey; label: string }> = [
  { key: 'recent', label: '最近打开' },
  { key: 'size', label: '项目大小' },
  { key: 'duration', label: '成片时长' },
  { key: 'name', label: '项目名称' },
]

const fullDateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
const shortDateFormat = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric',
  day: 'numeric',
})
const yearDateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const timeOnlyFormat = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function setViewMode(mode: HomeViewMode): void {
  viewMode.value = mode
  try {
    if (typeof localStorage !== 'undefined')
      localStorage.setItem(VIEW_STORAGE_KEY, mode)
  } catch {
    // Ignore storage quota / sandbox issues.
  }
}

function selectSort(key: HomeSortKey): void {
  sortKey.value = key
  sortOpen.value = false
}

const sortLabel = computed(
  () =>
    sortOptions.find((option) => option.key === sortKey.value)?.label ??
    '最近打开',
)

const byOpenedAt = computed(() =>
  [...props.projects].sort(
    (a, b) => (Date.parse(b.openedAt) || 0) - (Date.parse(a.openedAt) || 0),
  ),
)

// Discovery supplies a modification date, but only a real opening supplies a session.
const lastOpened = computed(() =>
  byOpenedAt.value.find((project) => project.sessionId && !project.missing),
)

const displayedProjects = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const filtered = query
    ? props.projects.filter(
        (project) =>
          project.name.toLowerCase().includes(query) ||
          project.projectPath.toLowerCase().includes(query),
      )
    : [...props.projects]

  return filtered.sort((a, b) => {
    switch (sortKey.value) {
      case 'size':
        return (
          (b.sizeBytes ?? -1) - (a.sizeBytes ?? -1) ||
          (Date.parse(b.openedAt) || 0) - (Date.parse(a.openedAt) || 0)
        )
      case 'duration':
        return (
          (b.durationSeconds ?? -1) - (a.durationSeconds ?? -1) ||
          (Date.parse(b.openedAt) || 0) - (Date.parse(a.openedAt) || 0)
        )
      case 'name':
        return a.name.localeCompare(b.name, 'zh-CN')
      default:
        return (Date.parse(b.openedAt) || 0) - (Date.parse(a.openedAt) || 0)
    }
  })
})

const activeMenuProject = computed(
  () =>
    props.projects.find((item) => item.projectPath === activeMenuPath.value) ??
    null,
)

const summary = computed(() => {
  const parts: string[] = [`${props.projects.length} 个项目`]
  if (
    props.projects.length &&
    props.projects.every((project) => typeof project.assetCount === 'number')
  ) {
    const assets = props.projects.reduce(
      (sum, project) => sum + (project.assetCount ?? 0),
      0,
    )
    parts.push(`${assets} 个素材`)
  }
  const knownSizes = props.projects.filter(
    (project) => typeof project.sizeBytes === 'number',
  )
  if (knownSizes.length > 0) {
    const totalBytes = knownSizes.reduce(
      (sum, project) => sum + (project.sizeBytes ?? 0),
      0,
    )
    parts.push(`共 ${formatSize(totalBytes)}`)
  }
  return parts.join(' · ')
})

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  const digits = value >= 100 || unit === 0 ? 0 : 1
  return `${value.toFixed(digits)} ${units[unit]}`
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00'
  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(secs)}`
    : `${pad(minutes)}:${pad(secs)}`
}

function durationBadge(project: RecentVideoProject): string {
  if (typeof project.durationSeconds === 'number')
    return formatDuration(project.durationSeconds)
  return ''
}

function durationTooltip(project: RecentVideoProject): string {
  if (typeof project.durationSeconds !== 'number') return ''
  if (
    project.durationSeconds === 0 &&
    typeof project.sourceDurationSeconds === 'number' &&
    project.sourceDurationSeconds > 0
  ) {
    return `成片 00:00 · 源素材总计 ${formatDuration(project.sourceDurationSeconds)}`
  }
  return `成片时长 ${formatDuration(project.durationSeconds)}`
}

function resolutionLabel(project: RecentVideoProject): string {
  const width = project.width
  const height = project.height
  if (!width || !height) return ''
  const longEdge = Math.max(width, height)
  const shortEdge = Math.min(width, height)
  const tier =
    longEdge >= 3840 || shortEdge >= 2160
      ? '4K'
      : longEdge >= 2560 || shortEdge >= 1440
        ? '2K'
        : shortEdge >= 1080
          ? '1080p'
          : shortEdge >= 720
            ? '720p'
            : ''
  if (!tier) return ''
  return height > width ? `${tier} 竖屏` : tier
}

function primaryMeta(project: RecentVideoProject): string {
  if (typeof project.sizeBytes === 'number') {
    const size = formatSize(project.sizeBytes)
    if (typeof project.clipCount === 'number' && project.clipCount > 0)
      return `${size} · ${project.clipCount} 片段`
    if (typeof project.assetCount === 'number')
      return `${size} · ${project.assetCount} 素材`
    return size
  }
  const counts: string[] = []
  if (typeof project.assetCount === 'number')
    counts.push(`${project.assetCount} 个素材`)
  if (typeof project.clipCount === 'number')
    counts.push(`${project.clipCount} 个片段`)
  return counts.join(' · ') || '本地工程'
}

function smartDateLabel(project: RecentVideoProject): string {
  const time = Date.parse(project.openedAt)
  if (!Number.isFinite(time)) return ''
  const now = new Date()
  const target = new Date(time)
  const diffMs = now.getTime() - time
  const prefix = project.sessionId ? '' : '更新于 '
  if (diffMs >= 0 && diffMs < 60_000) return `${prefix}刚刚`
  if (diffMs >= 0 && diffMs < 3_600_000)
    return `${prefix}${Math.floor(diffMs / 60_000)} 分钟前`
  const sameDay =
    now.getFullYear() === target.getFullYear() &&
    now.getMonth() === target.getMonth() &&
    now.getDate() === target.getDate()
  if (sameDay) return `${prefix}今天 ${timeOnlyFormat.format(target)}`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (
    yesterday.getFullYear() === target.getFullYear() &&
    yesterday.getMonth() === target.getMonth() &&
    yesterday.getDate() === target.getDate()
  )
    return `${prefix}昨天`
  if (now.getFullYear() === target.getFullYear())
    return `${prefix}${shortDateFormat.format(target)}`
  return `${prefix}${yearDateFormat.format(target)}`
}

function fullDateTitle(project: RecentVideoProject): string {
  const time = Date.parse(project.openedAt)
  if (!Number.isFinite(time)) return ''
  return `${project.sessionId ? '上次打开' : '更新于'} ${fullDateFormat.format(time)}`
}

function hasUsableCover(project: RecentVideoProject): boolean {
  return Boolean(project.coverUrl) && !failedCovers.has(project.coverUrl!)
}

function markCoverFailed(coverUrl: string | undefined): void {
  if (coverUrl) failedCovers.add(coverUrl)
}

function isLastOpened(project: RecentVideoProject): boolean {
  return (
    Boolean(lastOpened.value) &&
    lastOpened.value?.projectPath === project.projectPath
  )
}

function openCardMenu(project: RecentVideoProject, event: MouseEvent): void {
  const target = event.currentTarget as HTMLElement | null
  if (activeMenuPath.value === project.projectPath) {
    activeMenuPath.value = null
    return
  }
  menuAnchor.value = target
  activeMenuPath.value = project.projectPath
}

function closeCardMenu(): void {
  activeMenuPath.value = null
}

function openFromMenu(): void {
  const project = activeMenuProject.value
  closeCardMenu()
  if (project) emit('open-recent', project)
}

function renameFromMenu(): void {
  const project = activeMenuProject.value
  closeCardMenu()
  if (!project || project.missing) return
  renamingProject.value = project
  renameDraft.value = project.name
  void nextTick(() => {
    renameInput.value?.focus()
    renameInput.value?.select()
  })
}

function submitRename(): void {
  const project = renamingProject.value
  const trimmed = renameDraft.value.trim()
  if (!project || !trimmed) return
  renamingProject.value = null
  if (trimmed !== project.name) {
    emit('rename-recent', { project, name: trimmed })
  }
}

function revealFromMenu(): void {
  const project = activeMenuProject.value
  closeCardMenu()
  if (project) emit('reveal-recent', project)
}

function deleteFromMenu(): void {
  const project = activeMenuProject.value
  closeCardMenu()
  if (!project) return
  if (project.missing) emit('remove-recent', project)
  else emit('delete-recent', project)
}
</script>

<template>
  <section class="project-home" aria-label="项目首页">
    <div class="home-inner">
      <header class="hero">
        <picture class="hero-picture" aria-hidden="true">
          <source media="(max-width: 720px)" :srcset="heroCompactSrc" />
          <img
            class="hero-art"
            data-testid="hero-art"
            :src="heroWideSrc"
            width="2172"
            height="724"
            alt=""
          />
        </picture>
        <div class="hero-copy">
          <div class="hero-brand">
            <img
              class="hero-logo"
              :src="brandMark"
              width="52"
              height="52"
              alt=""
            />
            <div class="hero-brand-text">
              <img
                class="hero-wordmark"
                data-testid="hero-wordmark"
                :src="heroWordmarkSrc"
                width="175"
                height="38"
                :alt="APP_NAME"
              />
              <h1>剪辑工作台</h1>
            </div>
          </div>
          <p v-if="lastOpened" class="hero-context">
            <span>上次打开</span
            ><strong :title="lastOpened.name">{{ lastOpened.name }}</strong>
          </p>
          <p v-else class="hero-context">在本机整理素材、剪辑视频。</p>
          <div class="home-actions">
            <Button
              v-if="lastOpened"
              class="hero-action hero-primary"
              data-testid="continue-project"
              :disabled="loading"
              @click="emit('open-recent', lastOpened)"
            >
              继续剪辑<ArrowRight :size="16" aria-hidden="true" />
            </Button>
            <Button
              class="hero-action"
              :class="{ 'hero-primary': !lastOpened }"
              data-testid="new-project"
              :disabled="loading"
              @click="emit('create')"
            >
              <Plus :size="16" aria-hidden="true" />新建项目
            </Button>
            <Button
              class="hero-action"
              data-testid="open-folder"
              :disabled="loading"
              @click="emit('open')"
            >
              <FolderOpen :size="16" aria-hidden="true" />打开文件夹
            </Button>
          </div>
        </div>
      </header>

      <p v-if="error" class="home-error" role="alert">{{ error }}</p>

      <section class="local-projects" aria-labelledby="home-projects-title">
        <header class="recent-header">
          <div class="recent-heading">
            <h2 id="home-projects-title">本地项目</h2>
            <span class="home-summary">{{ summary }}</span>
          </div>

          <div
            v-if="projects.length"
            class="recent-controls"
            data-testid="home-projects-toolbar"
          >
            <SearchField
              v-model="searchQuery"
              size="sm"
              class="home-search"
              placeholder="搜索项目"
              aria-label="搜索本地项目"
              data-testid="home-search-input"
              :disabled="loading"
            />

            <Button
              :ref="(component) => (sortAnchor = elementOf(component))"
              type="button"
              variant="ghost"
              size="sm"
              class="toolbar-btn"
              data-testid="home-sort-trigger"
              aria-haspopup="menu"
              :aria-expanded="sortOpen"
              :disabled="loading"
              @click="sortOpen = !sortOpen"
            >
              <ArrowUpDown :size="14" aria-hidden="true" />
              <span>{{ sortLabel }}</span>
            </Button>

            <div class="view-switch" role="group" aria-label="视图切换">
              <IconButton
                class="view-btn"
                size="sm"
                label="网格视图"
                :active="viewMode === 'grid'"
                :aria-pressed="viewMode === 'grid'"
                data-testid="home-view-grid"
                :disabled="loading"
                @click="setViewMode('grid')"
              >
                <LayoutGrid :size="14" aria-hidden="true" />
              </IconButton>
              <IconButton
                class="view-btn"
                size="sm"
                label="列表视图"
                :active="viewMode === 'list'"
                :aria-pressed="viewMode === 'list'"
                data-testid="home-view-list"
                :disabled="loading"
                @click="setViewMode('list')"
              >
                <List :size="14" aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        </header>

        <ul
          v-if="displayedProjects.length && viewMode === 'grid'"
          class="project-grid"
          data-testid="home-project-grid"
        >
          <li
            v-for="project in displayedProjects"
            :key="project.projectPath"
            class="project-tile"
            :class="{
              'menu-open': activeMenuPath === project.projectPath,
              missing: project.missing,
            }"
          >
            <Button
              variant="ghost"
              class="project-card"
              :disabled="loading"
              :title="project.projectPath"
              :data-testid="`recent-project-${project.sessionId || project.projectPath}`"
              @click="emit('open-recent', project)"
            >
              <span class="card-cover">
                <img
                  v-if="hasUsableCover(project)"
                  class="cover-image"
                  :src="project.coverUrl"
                  :alt="project.name"
                  loading="lazy"
                  @error="markCoverFailed(project.coverUrl)"
                />
                <span v-else class="cover-placeholder" aria-hidden="true">
                  <Clapperboard
                    v-if="(project.clipCount ?? 0) > 0"
                    :size="20"
                  />
                  <Film v-else :size="20" />
                  <small>{{
                    project.missing
                      ? '目录已移动或离线'
                      : (project.assetCount ?? 0) > 0
                        ? '暂无预览帧'
                        : '空剪辑工程'
                  }}</small>
                </span>

                <span
                  v-if="project.missing"
                  class="cover-tag cover-tag-missing"
                >
                  <AlertCircle :size="12" aria-hidden="true" />路径失效
                </span>
                <span
                  v-else-if="project.offlineSourceCount"
                  class="cover-tag cover-tag-offline"
                >
                  <Unlink2 :size="12" aria-hidden="true" />
                  {{ project.offlineSourceCount }} 个原片离线
                </span>
                <span
                  v-else-if="isLastOpened(project)"
                  class="cover-tag cover-tag-recent"
                >
                  上次编辑
                </span>
                <span
                  v-else-if="resolutionLabel(project)"
                  class="cover-tag cover-tag-spec"
                >
                  {{ resolutionLabel(project) }}
                </span>

                <span
                  v-if="durationBadge(project)"
                  class="cover-duration"
                  :title="durationTooltip(project)"
                >
                  {{ durationBadge(project) }}
                </span>
              </span>

              <span class="card-body">
                <strong class="card-title">{{ project.name }}</strong>
                <span class="card-meta">
                  <span class="card-stats">{{ primaryMeta(project) }}</span>
                  <time
                    v-if="smartDateLabel(project)"
                    class="card-time"
                    :datetime="project.openedAt"
                    :title="fullDateTitle(project)"
                    >{{ smartDateLabel(project) }}</time
                  >
                </span>
              </span>
            </Button>

            <IconButton
              class="card-menu-btn"
              size="sm"
              label="项目操作"
              aria-haspopup="menu"
              :aria-expanded="activeMenuPath === project.projectPath"
              :data-testid="`project-menu-${project.sessionId || project.projectPath}`"
              :disabled="loading"
              @click.stop="openCardMenu(project, $event)"
            >
              <MoreHorizontal :size="14" aria-hidden="true" />
            </IconButton>
          </li>
        </ul>

        <ul
          v-else-if="displayedProjects.length && viewMode === 'list'"
          class="project-list"
          data-testid="home-project-list"
        >
          <li
            v-for="project in displayedProjects"
            :key="project.projectPath"
            class="project-row"
            :class="{ 'menu-open': activeMenuPath === project.projectPath }"
          >
            <Button
              variant="ghost"
              class="project-card"
              :disabled="loading"
              :title="project.projectPath"
              :data-testid="`recent-project-${project.sessionId || project.projectPath}`"
              @click="emit('open-recent', project)"
            >
              <span class="row-thumb">
                <img
                  v-if="hasUsableCover(project)"
                  class="cover-image"
                  :src="project.coverUrl"
                  :alt="project.name"
                  loading="lazy"
                  @error="markCoverFailed(project.coverUrl)"
                />
                <span v-else class="cover-placeholder" aria-hidden="true">
                  <Film :size="16" />
                </span>
              </span>
              <span class="project-copy">
                <span class="row-name">
                  <strong>{{ project.name }}</strong>
                  <span
                    v-if="!project.missing && project.offlineSourceCount"
                    class="row-offline"
                  >
                    <Unlink2 :size="12" aria-hidden="true" />
                    {{ project.offlineSourceCount }} 个原片离线
                  </span>
                </span>
                <small>{{ project.projectPath }}</small>
              </span>
              <span class="project-meta">
                <span>
                  {{ primaryMeta(project)
                  }}<template v-if="durationBadge(project)">
                    · {{ durationBadge(project) }}</template
                  >
                </span>
                <time
                  v-if="smartDateLabel(project)"
                  :datetime="project.openedAt"
                  :title="fullDateTitle(project)"
                  >{{ smartDateLabel(project) }}</time
                >
              </span>
            </Button>
            <IconButton
              class="row-menu-btn"
              size="sm"
              label="项目操作"
              aria-haspopup="menu"
              :aria-expanded="activeMenuPath === project.projectPath"
              :data-testid="`project-menu-${project.sessionId || project.projectPath}`"
              :disabled="loading"
              @click.stop="openCardMenu(project, $event)"
            >
              <MoreHorizontal :size="14" aria-hidden="true" />
            </IconButton>
          </li>
        </ul>

        <div
          v-else-if="projects.length && searchQuery.trim()"
          class="recent-empty"
          data-testid="home-search-empty"
        >
          <span class="empty-symbol"
            ><Search :size="20" aria-hidden="true"
          /></span>
          <div class="empty-copy">
            <strong>没有匹配「{{ searchQuery.trim() }}」的项目</strong>
            <p>尝试换个关键词，或清空搜索条件查看全部本地项目。</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            :disabled="loading"
            @click="searchQuery = ''"
            >清空搜索</Button
          >
        </div>

        <div v-else class="recent-empty">
          <span class="empty-symbol"
            ><FolderOpen :size="20" aria-hidden="true"
          /></span>
          <div class="empty-copy">
            <strong>还没有本地项目</strong>
            <p>新建或打开的项目会以缩略图卡片呈现在这里。</p>
          </div>
        </div>
      </section>
    </div>

    <Popover
      v-model:open="sortOpen"
      :anchor="sortAnchor"
      label="项目排序"
      :width="156"
      align="end"
      :padded="false"
      data-testid="home-sort-popover"
    >
      <MenuItem
        v-for="option in sortOptions"
        :key="option.key"
        @select="selectSort(option.key)"
      >
        <template #icon>
          <Check v-if="sortKey === option.key" :size="14" aria-hidden="true" />
        </template>
        {{ option.label }}
      </MenuItem>
    </Popover>

    <Popover
      :open="Boolean(activeMenuProject)"
      :anchor="menuAnchor"
      label="项目操作菜单"
      :width="176"
      align="end"
      :padded="false"
      data-testid="home-project-menu-popover"
      @update:open="(value) => !value && closeCardMenu()"
    >
      <MenuItem @select="openFromMenu">
        <template #icon><FolderOpen :size="14" aria-hidden="true" /></template>
        打开项目
      </MenuItem>
      <MenuItem
        v-if="activeMenuProject && !activeMenuProject.missing"
        data-testid="home-menu-rename"
        @select="renameFromMenu"
      >
        <template #icon><Pencil :size="14" aria-hidden="true" /></template>
        重命名
      </MenuItem>
      <MenuItem v-if="activeMenuProject?.sessionId" @select="revealFromMenu">
        <template #icon
          ><FolderSearch :size="14" aria-hidden="true"
        /></template>
        在访达中显示
      </MenuItem>
      <MenuItem variant="separator" />
      <MenuItem danger @select="deleteFromMenu">
        <template #icon><Trash2 :size="14" aria-hidden="true" /></template>
        {{ activeMenuProject?.missing ? '从最近列表移除' : '删除项目' }}
      </MenuItem>
    </Popover>

    <Modal
      v-model:open="renameModalOpen"
      title="重命名项目"
      description="仅更新项目显示名称，不会移动磁盘上的工程文件夹。"
      :width="380"
    >
      <TextField
        ref="renameInput"
        v-model="renameDraft"
        placeholder="输入新的项目名称"
        aria-label="项目名称"
        data-autofocus
        data-testid="home-rename-input"
        @keydown.enter.prevent="submitRename"
      />
      <template #footer>
        <Button
          type="button"
          variant="secondary"
          @click="renameModalOpen = false"
        >
          取消
        </Button>
        <Button
          type="button"
          :disabled="!renameDraft.trim()"
          data-testid="home-rename-confirm"
          @click="submitRename"
        >
          保存
        </Button>
      </template>
    </Modal>
  </section>
</template>

<style scoped>
.project-home {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  color: rgb(var(--editor-text));
  background: rgb(var(--editor-canvas));
}
.home-inner {
  width: min(1320px, 100%);
  padding: var(--space-3) clamp(20px, 3.2vw, 44px) clamp(28px, 4vw, 56px);
  margin-inline: auto;
  box-sizing: border-box;
}
.hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: center;
  min-height: clamp(176px, 17vw, 200px);
  padding: clamp(22px, 2.5vw, 28px) clamp(24px, 3vw, 36px);
  box-sizing: border-box;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-lg);
  background: rgb(var(--hero-bg));
  color: rgb(var(--hero-fg));
  box-shadow: var(--elev-1);
}
.hero-picture,
.hero::before {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.hero-picture {
  z-index: var(--z-base);
  pointer-events: none;
}
.hero-art {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 74% center;
}
.hero::before {
  z-index: var(--z-raised);
  content: '';
  pointer-events: none;
  background: linear-gradient(
    90deg,
    var(--hero-scrim-from),
    var(--hero-scrim-mid) 44%,
    var(--hero-scrim-to) 78%
  );
}
.hero-copy {
  position: relative;
  z-index: var(--z-raised);
  display: grid;
  justify-items: start;
  min-width: 0;
  max-width: 62%;
}
.hero-brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3-5);
}
.hero-logo {
  display: block;
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: var(--r-md);
  filter: var(--hero-logo-shadow);
}
.hero-brand-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-0-5);
  min-width: 0;
}
.hero-wordmark {
  display: block;
  height: 38px;
  width: auto;
  max-width: 100%;
  filter: var(--hero-wordmark-shadow);
}
.hero h1 {
  margin: 0;
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  line-height: 1.3;
  font-weight: var(--weight-medium);
  letter-spacing: 0.12em;
  color: rgb(var(--hero-muted));
}
.hero-context {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  width: 100%;
  min-width: 0;
  margin: var(--space-3-5) 0 0;
  color: rgb(var(--hero-muted));
  font-size: var(--fs-xxs);
  line-height: 1.5;
}
.hero-context > span {
  flex: none;
}
.hero-context strong {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: rgb(var(--hero-fg));
  font-weight: var(--weight-medium);
}
.home-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3-5);
}
.home-actions .hero-action {
  height: 32px;
  padding: 0 var(--space-3-5);
  border: 0.5px solid var(--hero-action-border);
  border-radius: var(--r-full);
  background: var(--hero-action-bg);
  color: rgb(var(--hero-action-fg));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}
.home-actions .hero-action:hover:not(:disabled) {
  background: var(--hero-action-hover);
  color: rgb(var(--hero-action-fg));
}
.home-actions .hero-primary {
  border-color: transparent;
  background: rgb(var(--accent));
  color: rgb(var(--text-on-accent));
  font-weight: var(--weight-semibold);
}
.home-actions .hero-primary:hover:not(:disabled) {
  background: rgb(var(--accent-hover));
  color: rgb(var(--text-on-accent));
}
.local-projects {
  margin-top: clamp(20px, 2.4vw, 32px);
}
.recent-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}
.recent-heading {
  display: flex;
  align-items: baseline;
  gap: var(--space-2-5);
  min-width: 0;
}
.recent-header h2 {
  margin: 0;
  font-size: var(--fs-md);
  line-height: 1.3;
  font-weight: var(--weight-semibold);
  letter-spacing: var(--tracking-tight);
}
.home-summary {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  font-variant-numeric: tabular-nums;
}
.recent-controls {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.home-search {
  width: 184px;
  border-radius: var(--r-full);
}
.toolbar-btn {
  height: 28px;
  padding: 0 var(--space-2-5);
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-full);
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}
.toolbar-btn:hover:not(:disabled) {
  background: rgb(var(--editor-panel-raised));
  color: rgb(var(--editor-text));
}
.view-switch {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-full);
  background: rgb(var(--editor-panel));
}
.view-switch .view-btn {
  width: 26px;
  height: 24px;
  border-radius: var(--r-full);
}

/* ── Visual Grid View (default) ─────────────────────────────────────────── */
.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(224px, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.project-tile {
  position: relative;
  min-width: 0;
}
.project-grid .project-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: 0;
  width: 100%;
  height: auto;
  padding: 0;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--radius-card);
  overflow: hidden;
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-text));
  text-align: left;
  transition:
    border-color 180ms var(--ease-out),
    box-shadow 180ms var(--ease-out),
    transform 180ms var(--ease-out);
}
.project-grid .project-card:hover:not(:disabled) {
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-text));
}
.project-tile:hover .project-card:not(:disabled),
.project-tile.menu-open .project-card:not(:disabled) {
  border-color: var(--home-card-hover-border);
  box-shadow: var(--elev-2);
  transform: translateY(-2px);
}
.project-grid .project-card:focus-visible {
  outline: 2px solid rgb(var(--editor-accent));
  outline-offset: 2px;
}
.card-cover {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: rgb(var(--home-card-stage));
}
.cover-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 240ms var(--ease-out);
}
.project-tile:hover .cover-image {
  transform: scale(1.03);
}
.cover-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1-5);
  width: 100%;
  height: 100%;
  background: radial-gradient(
    circle at 50% 42%,
    var(--home-card-stage-glow),
    rgb(var(--home-card-stage)) 72%
  );
  color: rgb(var(--editor-muted));
}
.cover-placeholder small {
  font-size: var(--fs-xxxs);
  letter-spacing: 0.02em;
}
.cover-tag {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: var(--z-raised);
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 2px var(--space-2);
  border: 0.5px solid var(--home-card-badge-border);
  border-radius: var(--r-full);
  background: var(--home-card-badge-bg);
  color: rgb(var(--home-card-badge-fg));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  line-height: 1.3;
}
.cover-tag-recent {
  border-color: rgb(var(--editor-accent) / 0.45);
  color: rgb(var(--editor-accent));
}
.cover-tag-missing {
  border-color: rgb(var(--error) / 0.45);
  color: rgb(var(--error));
}
.cover-tag-offline {
  top: auto;
  bottom: var(--space-2);
  border-color: rgb(var(--error) / 0.43);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
}
.cover-tag-spec {
  opacity: 0;
  font-family: var(--font-mono);
  transition: opacity 160ms var(--ease-out);
}
.project-tile:hover .cover-tag-spec,
.project-tile:focus-within .cover-tag-spec {
  opacity: 1;
}
.cover-duration {
  position: absolute;
  right: var(--space-2);
  bottom: var(--space-2);
  z-index: var(--z-raised);
  padding: 2px var(--space-1-5);
  border: 0.5px solid var(--home-card-badge-border);
  border-radius: var(--r-sm);
  background: var(--home-card-badge-bg);
  color: rgb(var(--home-card-badge-fg));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
}
.card-menu-btn {
  position: absolute;
  top: var(--space-2);
  right: var(--space-2);
  z-index: var(--z-raised);
  width: 26px;
  height: 26px;
  border: 0.5px solid var(--home-card-badge-border);
  border-radius: var(--r-full);
  background: var(--home-card-badge-bg);
  color: rgb(var(--home-card-badge-fg));
  opacity: 0;
  transition:
    opacity 150ms var(--ease-out),
    border-color 150ms var(--ease-out);
}
.project-tile:hover .card-menu-btn,
.project-tile:focus-within .card-menu-btn,
.project-tile.menu-open .card-menu-btn {
  opacity: 1;
}
.card-menu-btn:hover:not(:disabled) {
  border-color: rgb(var(--editor-accent) / 0.6);
  background: var(--home-card-badge-bg);
  color: rgb(var(--home-card-badge-fg));
}
.card-body {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-2-5) var(--space-3) var(--space-3);
  min-width: 0;
}
.card-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
  line-height: 1.35;
}
.card-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
  min-width: 0;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-regular);
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
}
.card-stats {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-time {
  flex: none;
}

/* ── Compact List View (optional toggle) ────────────────────────────────── */
.project-list {
  overflow: hidden;
  margin: 0;
  padding: 0;
  list-style: none;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--radius-card);
  background: rgb(var(--editor-panel));
}
.project-row {
  position: relative;
  display: flex;
  align-items: center;
}
.project-row + .project-row {
  border-top: 0.5px solid rgb(var(--editor-line));
}
.project-list .project-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  justify-content: stretch;
  align-items: center;
  gap: var(--space-3-5);
  flex: 1;
  min-width: 0;
  height: auto;
  padding: var(--space-2-5) var(--space-4);
  border-radius: 0;
  color: rgb(var(--editor-text));
  text-align: left;
}
.project-list .project-card:hover:not(:disabled) {
  background: transparent;
  color: rgb(var(--editor-text));
}
.project-row:hover {
  background: rgb(var(--editor-panel-raised));
}
.project-list .project-card:focus-visible {
  outline: 2px solid rgb(var(--editor-accent));
  outline-offset: -2px;
}
.row-thumb {
  display: block;
  width: 78px;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--home-card-stage));
}
.project-copy,
.project-meta {
  display: grid;
  min-width: 0;
  gap: var(--space-0-5);
}
.project-copy strong,
.project-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.row-name,
.row-offline {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  min-width: 0;
}
.row-offline {
  flex: none;
  color: rgb(var(--error));
  font-size: var(--fs-xxxs);
  white-space: nowrap;
}
.project-copy strong,
.empty-copy strong {
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
}
.project-copy small {
  color: rgb(var(--editor-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
.project-meta {
  justify-items: end;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-regular);
  font-variant-numeric: tabular-nums;
}
.project-meta time {
  font-size: var(--fs-xxxs);
}
.row-menu-btn {
  flex: none;
  margin-right: var(--space-3);
}

/* ── Empty / Error States ───────────────────────────────────────────────── */
.recent-empty {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-6);
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--radius-card);
  background: rgb(var(--editor-panel));
}
.empty-symbol {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-row);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}
.empty-copy {
  flex: 1;
  min-width: 0;
}
.empty-copy p {
  margin: var(--space-1) 0 0;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
}
.home-error {
  margin: var(--space-3) 0 0;
  color: rgb(var(--error));
  font-size: var(--fs-xs);
}
@media (max-width: 720px) {
  .home-inner {
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .hero-art {
    object-position: right center;
  }
  .hero-copy {
    max-width: 100%;
  }
  .hero-brand {
    gap: var(--space-3);
  }
  .hero-logo {
    width: 44px;
    height: 44px;
    border-radius: var(--r-sm);
  }
  .hero-wordmark {
    height: 31px;
  }
  .hero::before {
    background: linear-gradient(
      90deg,
      var(--hero-scrim-from),
      var(--hero-scrim-mid) 62%,
      var(--hero-scrim-to) 92%
    );
  }
  .recent-controls {
    width: 100%;
    justify-content: space-between;
  }
  .home-search {
    flex: 1;
  }
}
@media (max-height: 590px) and (max-width: 720px) {
  .hero {
    min-height: 0;
    padding: var(--space-4) var(--space-5);
  }
  .hero-brand {
    margin-block: 0;
  }
  .home-inner {
    padding-top: var(--space-2);
  }
  .project-grid {
    grid-template-columns: repeat(auto-fill, minmax(172px, 1fr));
  }
}
@media (max-width: 460px) {
  .home-inner {
    padding: var(--space-3);
  }
  .hero {
    padding: var(--space-4);
  }
  .home-actions {
    width: 100%;
  }
  .project-grid {
    grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
    gap: var(--space-3);
  }
}
</style>
