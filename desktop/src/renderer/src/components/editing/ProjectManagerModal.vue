<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  FolderOpen,
  FolderSearch,
  LayoutGrid,
  List,
  MoreHorizontal,
  Package,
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
import { useTheme } from '../../composables/useTheme'
import emptyCoverDark from '../../assets/project-empty-cover-dark.webp'
import emptyCoverLight from '../../assets/project-empty-cover-light.webp'
import type { RecentVideoProject } from './editingStore'
import {
  PROJECT_SORT_OPTIONS,
  projectDurationBadge,
  projectDurationTooltip,
  projectFullDateTitle,
  projectPrimaryMeta,
  projectResolutionLabel,
  projectSmartDateLabel,
  projectsSummaryText,
  sortRecentProjects,
  type ProjectSortKey,
  type ProjectViewMode,
} from './projectCardFormatting'

const VIEW_STORAGE_KEY = 'cutroom:home-view-mode'

const props = withDefaults(
  defineProps<{
    open: boolean
    projects?: readonly RecentVideoProject[]
    activeProjectPath?: string
    loading?: boolean
    error?: string
  }>(),
  { projects: () => [], activeProjectPath: '', loading: false, error: '' },
)

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: []
  openFolder: []
  openRecent: [project: RecentVideoProject]
  archiveRecent: [project: RecentVideoProject]
  renameRecent: [payload: { project: RecentVideoProject; name: string }]
  revealRecent: [project: RecentVideoProject]
  removeRecent: [project: RecentVideoProject]
  deleteRecent: [project: RecentVideoProject]
}>()

function readInitialView(): ProjectViewMode {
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
const emptyCoverSrc = computed(() =>
  theme.value === 'light' ? emptyCoverLight : emptyCoverDark,
)

const viewMode = ref<ProjectViewMode>(readInitialView())
const sortKey = ref<ProjectSortKey>('recent')
const searchQuery = ref('')
const sortOpen = ref(false)
const sortAnchor = ref<HTMLElement | null>(null)
const activeMenuPath = ref<string | null>(null)
const menuAnchor = ref<HTMLElement | null>(null)
const renamingProject = ref<RecentVideoProject | null>(null)
const renameDraft = ref('')
const renameInput = ref<InstanceType<typeof TextField> | null>(null)
const failedCovers = reactive(new Set<string>())

const modalOpen = computed({
  get: () => props.open,
  set: (next: boolean) => emit('update:open', next),
})

const renameModalOpen = computed({
  get: () => Boolean(renamingProject.value),
  set: (next: boolean) => {
    if (!next) renamingProject.value = null
  },
})

function setViewMode(mode: ProjectViewMode): void {
  viewMode.value = mode
  try {
    if (typeof localStorage !== 'undefined')
      localStorage.setItem(VIEW_STORAGE_KEY, mode)
  } catch {
    // Ignore storage issues.
  }
}

function selectSort(key: ProjectSortKey): void {
  sortKey.value = key
  sortOpen.value = false
}

const sortLabel = computed(
  () =>
    PROJECT_SORT_OPTIONS.find((option) => option.key === sortKey.value)
      ?.label ?? '最近打开',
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
  return sortRecentProjects(filtered, sortKey.value)
})

const activeMenuProject = computed(
  () =>
    props.projects.find((item) => item.projectPath === activeMenuPath.value) ??
    null,
)

const summary = computed(() => projectsSummaryText(props.projects))

function hasUsableCover(project: RecentVideoProject): boolean {
  return Boolean(project.coverUrl) && !failedCovers.has(project.coverUrl!)
}

function markCoverFailed(coverUrl: string | undefined): void {
  if (coverUrl) failedCovers.add(coverUrl)
}

function isCurrentProject(project: RecentVideoProject): boolean {
  return (
    Boolean(props.activeProjectPath) &&
    props.activeProjectPath === project.projectPath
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

function selectProject(project: RecentVideoProject): void {
  closeCardMenu()
  modalOpen.value = false
  emit('openRecent', project)
}

function handleCreate(): void {
  modalOpen.value = false
  emit('create')
}

function handleOpenFolder(): void {
  modalOpen.value = false
  emit('openFolder')
}

function openFromMenu(): void {
  const project = activeMenuProject.value
  if (project) selectProject(project)
}

function archiveFromMenu() {
  const item = activeMenuProject.value
  closeCardMenu()
  if (!item || item.missing) return
  modalOpen.value = false
  emit('archiveRecent', item)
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
    emit('renameRecent', { project, name: trimmed })
  }
}

function revealFromMenu(): void {
  const project = activeMenuProject.value
  closeCardMenu()
  if (project) emit('revealRecent', project)
}

function deleteFromMenu(): void {
  const project = activeMenuProject.value
  closeCardMenu()
  if (!project) return
  if (project.missing) emit('removeRecent', project)
  else emit('deleteRecent', project)
}
</script>

<template>
  <Modal v-model:open="modalOpen" title="本地项目" :width="920">
    <div class="pm-shell" data-testid="project-manager-modal">
      <div class="pm-top-bar">
        <span class="pm-summary" data-testid="pm-summary">{{ summary }}</span>
        <div class="pm-top-actions">
          <Button
            size="sm"
            variant="secondary"
            data-testid="pm-open-folder"
            :disabled="loading"
            @click="handleOpenFolder"
          >
            <FolderOpen :size="14" aria-hidden="true" />
            打开文件夹
          </Button>
          <Button
            size="sm"
            variant="primary"
            data-testid="pm-new-project"
            :disabled="loading"
            @click="handleCreate"
          >
            <Plus :size="14" aria-hidden="true" />
            新建项目
          </Button>
        </div>
      </div>

      <p v-if="error" class="pm-error" role="alert">{{ error }}</p>

      <div
        v-if="projects.length"
        class="pm-toolbar"
        data-testid="pm-projects-toolbar"
      >
        <SearchField
          v-model="searchQuery"
          size="sm"
          class="pm-search"
          placeholder="搜索项目名称或路径"
          aria-label="搜索本地项目"
          data-testid="pm-search-input"
          :disabled="loading"
        />

        <div class="pm-controls">
          <Button
            :ref="(component) => (sortAnchor = elementOf(component))"
            type="button"
            variant="ghost"
            size="sm"
            class="toolbar-btn"
            data-testid="pm-sort-trigger"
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
              data-testid="pm-view-grid"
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
              data-testid="pm-view-list"
              :disabled="loading"
              @click="setViewMode('list')"
            >
              <List :size="14" aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      </div>

      <div class="pm-scroll">
        <ul
          v-if="displayedProjects.length && viewMode === 'grid'"
          class="project-grid"
          data-testid="pm-project-grid"
        >
          <li
            v-for="project in displayedProjects"
            :key="project.projectPath"
            class="project-tile"
            :class="{
              'is-current': isCurrentProject(project),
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
              @click="selectProject(project)"
            >
              <span class="card-cover">
                <img
                  class="cover-image"
                  :src="
                    hasUsableCover(project) ? project.coverUrl : emptyCoverSrc
                  "
                  :alt="project.name"
                  loading="lazy"
                  @error="markCoverFailed(project.coverUrl)"
                />

                <span
                  v-if="project.missing"
                  class="cover-tag cover-tag-missing"
                >
                  <AlertCircle :size="12" aria-hidden="true" />路径失效
                </span>
                <span
                  v-else-if="isCurrentProject(project)"
                  class="cover-tag cover-tag-current"
                >
                  当前打开
                </span>
                <span
                  v-else-if="project.offlineSourceCount"
                  class="cover-tag cover-tag-offline"
                >
                  <Unlink2 :size="12" aria-hidden="true" />
                  {{ project.offlineSourceCount }} 个原片离线
                </span>
                <span
                  v-else-if="projectResolutionLabel(project)"
                  class="cover-tag"
                >
                  {{ projectResolutionLabel(project) }}
                </span>

                <span
                  v-if="projectDurationBadge(project)"
                  class="cover-duration"
                  :title="projectDurationTooltip(project)"
                >
                  {{ projectDurationBadge(project) }}
                </span>
              </span>

              <span class="card-body">
                <strong class="card-title">{{ project.name }}</strong>
                <span class="card-meta">
                  <span class="card-stats">{{
                    projectPrimaryMeta(project)
                  }}</span>
                  <time
                    v-if="projectSmartDateLabel(project)"
                    class="card-time"
                    :datetime="project.openedAt"
                    :title="projectFullDateTitle(project)"
                    >{{ projectSmartDateLabel(project) }}</time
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
          data-testid="pm-project-list"
        >
          <li
            v-for="project in displayedProjects"
            :key="project.projectPath"
            class="project-row"
            :class="{
              'is-current': isCurrentProject(project),
              'menu-open': activeMenuPath === project.projectPath,
            }"
          >
            <Button
              variant="ghost"
              class="project-card"
              :disabled="loading"
              :title="project.projectPath"
              :data-testid="`recent-project-${project.sessionId || project.projectPath}`"
              @click="selectProject(project)"
            >
              <span class="row-thumb">
                <img
                  class="cover-image"
                  :src="
                    hasUsableCover(project) ? project.coverUrl : emptyCoverSrc
                  "
                  :alt="project.name"
                  loading="lazy"
                  @error="markCoverFailed(project.coverUrl)"
                />
              </span>
              <span class="project-copy">
                <span class="row-name">
                  <strong>{{ project.name }}</strong>
                  <span
                    v-if="isCurrentProject(project)"
                    class="row-current-pill"
                  >
                    当前打开
                  </span>
                  <span
                    v-else-if="!project.missing && project.offlineSourceCount"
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
                  {{ projectPrimaryMeta(project) }}
                  <template v-if="projectDurationBadge(project)">
                    · {{ projectDurationBadge(project) }}
                  </template>
                </span>
                <time
                  v-if="projectSmartDateLabel(project)"
                  :datetime="project.openedAt"
                  :title="projectFullDateTitle(project)"
                  >{{ projectSmartDateLabel(project) }}</time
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
          class="pm-empty"
          data-testid="pm-search-empty"
        >
          <Search :size="20" aria-hidden="true" />
          <strong>没有匹配「{{ searchQuery.trim() }}」的项目</strong>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            @click="searchQuery = ''"
            >清空搜索</Button
          >
        </div>

        <div v-else class="pm-empty" data-testid="pm-empty">
          <FolderOpen :size="20" aria-hidden="true" />
          <strong>还没有本地项目</strong>
          <p>在工作台导入素材或点击「新建项目」后会以卡片呈现在这里。</p>
        </div>
      </div>
    </div>

    <Popover
      v-model:open="sortOpen"
      :anchor="sortAnchor"
      label="项目排序"
      :width="156"
      align="end"
      :padded="false"
      data-testid="pm-sort-popover"
    >
      <MenuItem
        v-for="option in PROJECT_SORT_OPTIONS"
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
      data-testid="pm-project-menu-popover"
      @update:open="(value) => !value && closeCardMenu()"
    >
      <MenuItem v-if="activeMenuProject" @select="openFromMenu">
        <template #icon>
          <FolderOpen :size="14" aria-hidden="true" />
        </template>
        打开项目
      </MenuItem>
      <MenuItem
        v-if="activeMenuProject && !activeMenuProject.missing"
        data-testid="project-menu-rename"
        @select="renameFromMenu"
      >
        <template #icon>
          <Pencil :size="14" aria-hidden="true" />
        </template>
        重命名
      </MenuItem>
      <MenuItem
        v-if="activeMenuProject && !activeMenuProject.missing"
        data-testid="project-menu-archive"
        @select="archiveFromMenu"
      >
        <template #icon><Package :size="14" aria-hidden="true" /></template>
        打包与恢复
      </MenuItem>
      <MenuItem
        v-if="activeMenuProject?.sessionId && !activeMenuProject.missing"
        data-testid="project-menu-reveal"
        @select="revealFromMenu"
      >
        <template #icon>
          <FolderSearch :size="14" aria-hidden="true" />
        </template>
        在访达中显示
      </MenuItem>
      <MenuItem
        v-if="activeMenuProject"
        tone="danger"
        data-testid="project-menu-delete"
        @select="deleteFromMenu"
      >
        <template #icon>
          <Trash2 :size="14" aria-hidden="true" />
        </template>
        {{ activeMenuProject.missing ? '从列表移除' : '删除项目' }}
      </MenuItem>
    </Popover>

    <Modal v-model:open="renameModalOpen" title="重命名项目" :width="400">
      <form
        class="rename-form"
        data-testid="pm-rename-modal"
        @submit.prevent="submitRename"
      >
        <TextField
          ref="renameInput"
          v-model="renameDraft"
          placeholder="输入项目名称"
          aria-label="项目名称"
          data-testid="pm-rename-input"
        />
        <div class="rename-actions">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            @click="renameModalOpen = false"
            >取消</Button
          >
          <Button
            type="submit"
            size="sm"
            variant="primary"
            :disabled="!renameDraft.trim()"
            data-testid="pm-rename-submit"
            >保存</Button
          >
        </div>
      </form>
    </Modal>
  </Modal>
</template>

<style scoped>
.pm-shell {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-height: 70dvh;
}

.pm-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.pm-summary {
  color: rgb(var(--text-3));
  font-size: var(--fs-xs);
}

.pm-top-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.pm-error {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--r-sm);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  font-size: var(--fs-xs);
}

.pm-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2-5);
  flex-wrap: wrap;
}

.pm-search {
  width: min(260px, 100%);
}

.pm-controls {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.toolbar-btn {
  gap: var(--space-1-5);
  border-radius: var(--r-sm);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.view-switch {
  display: inline-flex;
  align-items: center;
  gap: var(--space-0-5);
  padding: var(--space-0-5);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.pm-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-0-5);
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(244px, 1fr));
  gap: var(--space-3-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.project-tile {
  position: relative;
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  overflow: hidden;
  transition:
    transform var(--motion-fast) var(--ease-standard),
    box-shadow var(--motion-fast) var(--ease-standard);
}

.project-tile:hover {
  transform: translateY(-1px);
  box-shadow: var(--elev-1);
}

.project-tile.is-current {
  box-shadow: inset 0 0 0 1.5px rgb(var(--editor-accent));
}

.project-tile.missing {
  opacity: 0.72;
}

.project-tile .project-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  height: auto;
  padding: 0;
  border-radius: 0;
  text-align: left;
}

.card-cover {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: rgb(var(--surface-sunken));
  overflow: hidden;
}

.cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cover-tag {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: var(--home-card-badge-bg);
  color: rgb(var(--home-card-badge-fg));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  backdrop-filter: blur(var(--backdrop-blur));
}

.cover-tag-current {
  background: rgb(var(--editor-accent));
  color: rgb(var(--text-on-accent));
}

.cover-tag-offline {
  background: rgb(var(--warn));
  color: rgb(var(--home-card-badge-fg));
}

.cover-tag-missing {
  background: rgb(var(--error));
  color: rgb(var(--home-card-badge-fg));
}

.cover-duration {
  position: absolute;
  right: var(--space-2);
  bottom: var(--space-2);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: var(--home-card-badge-bg);
  color: rgb(var(--home-card-badge-fg));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-2-5) var(--space-3);
}

.card-title {
  padding-right: var(--space-6);
  color: rgb(var(--text-1));
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
}

.card-stats,
.card-time {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-menu-btn {
  position: absolute;
  right: var(--space-1-5);
  bottom: var(--space-6);
  z-index: var(--z-raised);
}

.project-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.project-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.project-row.is-current {
  box-shadow: inset 0 0 0 1px rgb(var(--editor-accent));
}

.project-row .project-card {
  flex: 1;
  min-width: 0;
  height: auto;
  justify-content: flex-start;
  gap: var(--space-3);
  padding: var(--space-1);
  text-align: left;
}

.row-thumb {
  flex: none;
  width: 72px;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-xs);
  overflow: hidden;
  background: rgb(var(--surface-sunken));
}

.project-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
}

.row-name {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  min-width: 0;
}

.row-name strong {
  color: rgb(var(--text-1));
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-current-pill {
  flex: none;
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent));
  color: rgb(var(--text-on-accent));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.row-offline {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: rgb(var(--warn));
  font-size: var(--fs-xxxs);
}

.project-copy small {
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-meta {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-0-5);
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.pm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-4);
  color: rgb(var(--text-3));
  text-align: center;
}

.pm-empty strong {
  color: rgb(var(--text-1));
  font-size: var(--fs-s);
}

.pm-empty p {
  margin: 0;
  font-size: var(--fs-xs);
}

.rename-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.rename-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}
</style>
