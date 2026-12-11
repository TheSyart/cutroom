<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import {
  Check,
  ChevronDown,
  FolderOpen,
  LayoutGrid,
  Pencil,
  Plus,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import Popover from '../ui/Popover.vue'
import TextField from '../ui/TextField.vue'
import { elementOf } from '../ui/elementOf'
import { useTheme } from '../../composables/useTheme'
import emptyCoverDark from '../../assets/project-empty-cover-dark.webp'
import emptyCoverLight from '../../assets/project-empty-cover-light.webp'
import BrandMark from '../brand/BrandMark.vue'
import type { RecentVideoProject } from './editingStore'
import {
  projectDurationBadge,
  projectPrimaryMeta,
  projectSmartDateLabel,
  sortRecentProjects,
} from './projectCardFormatting'

const props = defineProps<{
  hasProject: boolean
  projectName: string
  projectPath: string
  readOnly: boolean
  projects: readonly RecentVideoProject[]
  loading?: boolean
}>()

const emit = defineEmits<{
  create: []
  openFolder: []
  openRecent: [project: RecentVideoProject]
  openManager: []
  rename: [name: string]
}>()

const { theme } = useTheme()
const emptyCoverSrc = computed(() =>
  theme.value === 'light' ? emptyCoverLight : emptyCoverDark,
)

const open = ref(false)
const anchor = ref<HTMLElement | null>(null)
const renaming = ref(false)
const draftName = ref('')
const renameField = ref<InstanceType<typeof TextField> | null>(null)
const failedCovers = reactive(new Set<string>())

watch(
  () => props.hasProject,
  (has) => {
    if (!has) renaming.value = false
  },
)

const recentItems = computed(() =>
  sortRecentProjects(props.projects, 'recent').slice(0, 6),
)

const displayTitle = computed(() =>
  props.hasProject ? props.projectName : '未命名新项目',
)

function hasUsableCover(project: RecentVideoProject): boolean {
  return Boolean(project.coverUrl) && !failedCovers.has(project.coverUrl!)
}

function markCoverFailed(url?: string): void {
  if (url) failedCovers.add(url)
}

function startRename(): void {
  if (!props.hasProject || props.readOnly) return
  open.value = false
  draftName.value = props.projectName
  renaming.value = true
  void nextTick(() => {
    renameField.value?.focus()
    renameField.value?.select()
  })
}

function cancelRename(): void {
  renaming.value = false
  draftName.value = ''
}

function commitRename(): void {
  if (!renaming.value) return
  const trimmed = draftName.value.trim()
  renaming.value = false
  if (trimmed && trimmed !== props.projectName) {
    emit('rename', trimmed)
  }
}

function handleCreate(): void {
  open.value = false
  emit('create')
}

function handleOpenFolder(): void {
  open.value = false
  emit('openFolder')
}

function handleOpenRecent(project: RecentVideoProject): void {
  open.value = false
  emit('openRecent', project)
}

function handleOpenManager(): void {
  open.value = false
  emit('openManager')
}
</script>

<template>
  <div class="project-switcher">
    <BrandMark :size="24" />

    <template v-if="!renaming">
      <Button
        :ref="(component) => (anchor = elementOf(component))"
        type="button"
        variant="ghost"
        size="sm"
        class="switcher-trigger"
        data-testid="project-switcher-trigger"
        aria-haspopup="dialog"
        :aria-expanded="open"
        :title="projectPath || displayTitle"
        @click="open = !open"
      >
        <span class="switcher-title" data-testid="editor-project-name">{{
          displayTitle
        }}</span>
        <ChevronDown
          :size="16"
          class="switcher-chevron"
          :data-open="open || undefined"
          aria-hidden="true"
        />
      </Button>
      <IconButton
        v-if="hasProject && !readOnly"
        size="sm"
        class="rename-trigger"
        label="重命名项目"
        data-testid="editor-project-rename"
        @click="startRename"
      >
        <Pencil :size="14" aria-hidden="true" />
      </IconButton>
    </template>

    <TextField
      v-else
      ref="renameField"
      v-model="draftName"
      size="sm"
      class="project-name-input"
      aria-label="重命名项目"
      data-testid="editor-project-name-input"
      @keydown.enter.prevent="commitRename"
      @keydown.esc.prevent="cancelRename"
      @blur="commitRename"
    />

    <Popover
      v-model:open="open"
      :anchor="anchor"
      label="切换与管理项目"
      :width="336"
      placement="bottom"
      align="start"
      :padded="false"
      data-testid="project-switcher-popover"
    >
      <div class="switcher-panel">
        <div class="switcher-quick-actions">
          <Button
            size="sm"
            variant="secondary"
            class="quick-action-btn"
            data-testid="switcher-new-project"
            :disabled="loading"
            @click="handleCreate"
          >
            <Plus :size="14" aria-hidden="true" />
            <span>新建项目</span>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            class="quick-action-btn"
            data-testid="switcher-open-folder"
            :disabled="loading"
            @click="handleOpenFolder"
          >
            <FolderOpen :size="14" aria-hidden="true" />
            <span>打开文件夹</span>
          </Button>
        </div>

        <div class="switcher-section-head">
          <span>最近项目</span>
        </div>

        <div v-if="recentItems.length" class="switcher-list">
          <Button
            v-for="item in recentItems"
            :key="item.projectPath"
            type="button"
            variant="ghost"
            class="switcher-row"
            :class="{
              'is-current': hasProject && item.projectPath === projectPath,
            }"
            :disabled="loading"
            :data-testid="`switcher-recent-${item.sessionId || item.projectPath}`"
            @click="handleOpenRecent(item)"
          >
            <span class="row-thumb">
              <img
                class="row-thumb-img"
                :src="hasUsableCover(item) ? item.coverUrl : emptyCoverSrc"
                :alt="item.name"
                @error="markCoverFailed(item.coverUrl)"
              />
            </span>
            <span class="row-copy">
              <strong class="row-title">{{ item.name }}</strong>
              <span class="row-meta">
                <span>{{ projectPrimaryMeta(item) }}</span>
                <template v-if="projectDurationBadge(item)">
                  · {{ projectDurationBadge(item) }}
                </template>
                <template v-if="projectSmartDateLabel(item)">
                  · {{ projectSmartDateLabel(item) }}
                </template>
              </span>
            </span>
            <Check
              v-if="hasProject && item.projectPath === projectPath"
              :size="14"
              class="row-check"
              aria-hidden="true"
            />
          </Button>
        </div>

        <div v-else class="switcher-empty">
          <span>暂无本地项目 · 导入素材或新建后将显示在这里</span>
        </div>

        <div class="switcher-footer">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            class="manage-all-btn"
            data-testid="switcher-manage-all"
            @click="handleOpenManager"
          >
            <span class="manage-all-left">
              <LayoutGrid :size="14" aria-hidden="true" />
              <span>管理全部项目…</span>
            </span>
            <span class="manage-all-count">共 {{ projects.length }} 个</span>
          </Button>
        </div>
      </div>
    </Popover>
  </div>
</template>

<style scoped>
.project-switcher {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  min-width: 0;
}

.brand-mark {
  flex: none;
  color: rgb(var(--editor-text));
}

.switcher-trigger {
  flex: 0 1 auto;
  gap: var(--space-2);
  max-width: 260px;
  height: 36px;
  padding-inline: var(--space-2-5);
  border-radius: var(--r-full);
  color: rgb(var(--editor-text));
  font-size: var(--fs-s);
  font-weight: var(--weight-semibold);
}

.switcher-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.switcher-chevron {
  flex: none;
  color: rgb(var(--text-3));
  transition: transform var(--motion-fast) var(--ease-standard);
}

.switcher-chevron[data-open] {
  transform: rotate(180deg);
}

.rename-trigger {
  color: rgb(var(--text-3));
  opacity: 0.7;
}

.rename-trigger:hover {
  opacity: 1;
  color: rgb(var(--editor-text));
}

.project-name-input {
  width: 200px;
  flex: none;
}

.switcher-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  padding: var(--space-2);
}

.switcher-quick-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-1-5);
}

.quick-action-btn {
  width: 100%;
  justify-content: center;
  gap: var(--space-1-5);
  border-radius: var(--r-sm);
}

.switcher-section-head {
  padding: var(--space-1) var(--space-2) 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.switcher-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  max-height: 296px;
  overflow-y: auto;
  scrollbar-width: none;
}

.switcher-list::-webkit-scrollbar {
  display: none;
}

.switcher-row {
  justify-content: flex-start;
  width: 100%;
  height: auto;
  gap: var(--space-2-5);
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-sm);
  text-align: left;
}

.switcher-row.is-current {
  background: rgb(var(--surface-selected));
}

.row-thumb {
  flex: none;
  width: 48px;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-xs);
  overflow: hidden;
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.row-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.row-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
}

.row-title {
  color: rgb(var(--text-1));
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-meta {
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-check {
  flex: none;
  color: rgb(var(--editor-accent));
}

.switcher-empty {
  padding: var(--space-4) var(--space-2);
  text-align: center;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
}

.switcher-footer {
  padding-top: var(--space-1-5);
  border-top: 0.5px solid var(--stroke-1);
}

.manage-all-btn {
  width: 100%;
  justify-content: space-between;
  padding-inline: var(--space-2);
  border-radius: var(--r-sm);
  color: rgb(var(--text-1));
  font-weight: var(--weight-medium);
}

.manage-all-left {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
}

.manage-all-count {
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
</style>
