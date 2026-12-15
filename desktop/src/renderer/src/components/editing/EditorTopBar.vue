<script setup lang="ts">
/** Full-width editor top bar: home navigation inside a project, clean chrome on start page. */
import { computed, ref, watch } from 'vue'
import {
  Archive,
  Download,
  Clapperboard,
  MonitorPlay,
  Package,
  Moon,
  Palette,
  Settings,
  Sun,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import {
  AsyncGlassButtonGroup,
  triggerLiquidGlassSweep,
  useLiquidGlassEnabled,
} from '../ui/liquidGlassKit'
import { editorExport, cancelEditorExport } from './exportState'
import { useSettingsRoute } from '../settings/useSettingsRoute'
import { useTheme } from '../../composables/useTheme'
import EditorExportModal from './EditorExportModal.vue'
import MotionStylePicker from './MotionStylePicker.vue'
import ProjectSwitcherPopover from './ProjectSwitcherPopover.vue'
import { useEditingWorkspace, type RecentVideoProject } from './editingStore'
import {
  selectedMotionStyleIdsFor,
  setSelectedMotionStyleIds,
} from './motionStyleSelection'

const props = defineProps<{
  directorOpen?: boolean
  directorBusy?: boolean
  hasProject: boolean
  projectName: string
  projectPath?: string
  recentProjects?: readonly RecentVideoProject[]
  loading?: boolean
  saveLabel: string
  canUndo?: boolean
  canRedo?: boolean
  inspectorOpen?: boolean
  agentOpen?: boolean
  assetsToggleVisible?: boolean
  assetsOpen?: boolean
}>()
const emit = defineEmits<{
  'open-library': []
  'open-director': []
  'studio-action': [action: 'pack' | 'delivery' | 'review']
  'cover-chat': []
  'create-project': []
  'open-folder': []
  'open-recent': [project: RecentVideoProject]
  'open-manager': []
  import: []
  rename: [name: string]
}>()

const workspace = useEditingWorkspace()
const snapshot = computed(() => workspace.state.readOnlySnapshot)
const settings = useSettingsRoute()
const { theme, toggle } = useTheme()
const glassEnabled = useLiquidGlassEnabled()
const themeGroupAnchor = ref<HTMLElement | null>(null)
const motionLibraryOpen = ref(false)
const selectedMotionIds = computed(() =>
  selectedMotionStyleIdsFor(workspace.state.sessionId),
)
function updateSelectedMotionIds(ids: string[]): void {
  setSelectedMotionStyleIds(workspace.state.sessionId, ids)
}
const motionRevealLabel = computed(() => {
  const ids = selectedMotionIds.value
  if (ids.length === 0) return '动效库'
  if (ids.length === 1) return `动效库 · ${ids[0]}`
  return `动效库 · ${ids[0]} +${ids.length - 1}`
})
const themeLabel = computed(() =>
  theme.value === 'dark' ? '切换浅色' : '切换深色',
)
const topbarLibraryOptions = computed(() => [
  { value: 'motion', label: '动效风格库', reveal: motionRevealLabel.value },
  { value: 'library', label: '全局资源库', reveal: '资源库' },
])
const topbarSettingsOptions = [
  { value: 'settings', label: '设置', reveal: '设置' },
]
const topbarThemeOptions = computed(() => [
  {
    value: 'theme',
    label: themeLabel.value,
    reveal: theme.value === 'dark' ? '浅色' : '深色',
  },
])
function handleThemeToggle(event: MouseEvent): void {
  triggerLiquidGlassSweep(event.currentTarget as Element | null, () => toggle())
}
function handleTopbarToolSelect(value: string): void {
  if (value === 'motion') {
    motionLibraryOpen.value = !motionLibraryOpen.value
    return
  }
  if (value === 'library') {
    emit('open-library')
    return
  }
  if (value === 'settings') {
    void settings.openSettings('acp')
    return
  }
  if (value === 'theme') {
    const origin =
      themeGroupAnchor.value?.querySelector('button') ?? themeGroupAnchor.value
    triggerLiquidGlassSweep(origin, () => toggle())
  }
}
const currentExport = computed(() => {
  const job = editorExport.value
  return job?.owner.projectId === workspace.state.project?.projectId &&
    job?.owner.sessionId === workspace.state.sessionId
    ? job
    : null
})
const exporting = computed(() =>
  Boolean(currentExport.value && !currentExport.value.result),
)
const otherExport = computed(() =>
  Boolean(
    editorExport.value && !editorExport.value.result && !currentExport.value,
  ),
)
const exportBlock = computed(() => {
  if (otherExport.value) return '另一工程正在导出'
  if (workspace.readOnly.value) return '请切回可编辑时间线后导出'
  if (workspace.state.saving) return '正在保存工程'
  const project = workspace.state.project
  return project?.clips.length ||
    project?.motionScenes?.some((scene) => scene.anchor?.status !== 'lost')
    ? ''
    : '时间线中还没有可导出的内容'
})
const exportStatus = computed(() => {
  if (otherExport.value) return '另一工程正在导出'
  const job = currentExport.value
  if (!job) return ''
  if (job.result?.kind === 'done') return 'MP4 已导出'
  if (job.result?.kind === 'failed') return '导出失败'
  if (job.result?.kind === 'cancelled') return '导出已取消'
  if (job.cancelling) return '正在取消导出…'
  return job.percent === null ? '准备导出…' : `正在导出 ${job.percent}%`
})
const exportDetail = computed(() => {
  const result = currentExport.value?.result
  if (result?.kind === 'done') return result.path
  if (result?.kind === 'failed') return result.message
  return exportStatus.value || props.saveLabel
})

const showExport = ref(false)
watch(
  () => workspace.state.project?.projectId,
  () => {
    showExport.value = false
  },
)
function openExportModal(): void {
  const project = workspace.state.project
  if (!project || (exportBlock.value && !exporting.value)) return
  showExport.value = true
}

async function cancelExport(): Promise<void> {
  const job = currentExport.value
  if (!job || !exporting.value) return
  try {
    await cancelEditorExport(job.owner)
  } catch (error) {
    if (currentExport.value === job)
      workspace.state.error =
        error instanceof Error ? error.message : String(error)
  }
}
defineExpose({ openExportModal })
</script>

<template>
  <header class="editor-topbar" :data-project-open="hasProject || undefined">
    <div class="topbar-left" data-glass-host="">
      <LiquidGlassLayer preset="pill" :swell="false" />
      <ProjectSwitcherPopover
        :has-project="hasProject || Boolean(snapshot)"
        :project-name="snapshot?.project.name ?? projectName"
        :project-path="
          snapshot?.projectPath ?? projectPath ?? workspace.state.projectPath
        "
        :read-only="Boolean(snapshot) || workspace.readOnly.value"
        :projects="recentProjects ?? workspace.state.recentProjects"
        :loading="loading"
        @create="emit('create-project')"
        @open-folder="emit('open-folder')"
        @open-recent="emit('open-recent', $event)"
        @open-manager="emit('open-manager')"
        @rename="emit('rename', $event)"
      />
      <div
        v-if="currentExport || otherExport"
        class="project-title"
        :data-export-state="exportStatus ? true : undefined"
      >
        <Button
          size="sm"
          variant="ghost"
          v-if="currentExport"
          class="export-status"
          type="button"
          :title="exportDetail"
          :class="{ failed: currentExport.result?.kind === 'failed' }"
          @click="showExport = true"
          >{{ exportStatus }}</Button
        >
        <span v-else role="status" :title="exportDetail">{{
          exportStatus
        }}</span>
      </div>
    </div>

    <div class="topbar-center">
      <slot name="center" />
    </div>

    <div class="topbar-actions">
      <template v-if="directorOpen">
        <div class="topbar-fallback-pill" data-glass-host="">
          <LiquidGlassLayer preset="pill" />
          <IconButton
            :label="themeLabel"
            data-testid="director-theme"
            @click="handleThemeToggle"
          >
            <Sun v-if="theme === 'dark'" :size="16" /><Moon v-else :size="16" />
          </IconButton>
          <IconButton
            label="工程打包与恢复"
            data-testid="director-pack"
            :disabled="directorBusy"
            @click="emit('studio-action', 'pack')"
            ><Package :size="16"
          /></IconButton>
        </div>
        <Button
          size="lg"
          class="review-button"
          variant="secondary"
          data-testid="director-review"
          :disabled="directorBusy"
          @click="emit('studio-action', 'review')"
          ><MonitorPlay :size="16" /><span>审片</span></Button
        >
        <Button
          size="lg"
          variant="primary"
          data-testid="director-deliver"
          :disabled="directorBusy"
          @click="emit('studio-action', 'delivery')"
          >交付</Button
        >
      </template>
      <template v-else>
        <div class="topbar-tools" data-testid="topbar-tools-group">
          <IconButton
            v-if="hasProject"
            label="导演工作台"
            size="lg"
            shape="circle"
            :glass="true"
            data-testid="editor-director"
            :disabled="loading"
            @click="emit('open-director')"
            ><Clapperboard :size="16"
          /></IconButton>
          <template v-if="glassEnabled">
            <span
              class="topbar-theme-anchor"
              data-testid="topbar-utility-group"
            >
              <AsyncGlassButtonGroup
                size="lg"
                material="tinted"
                label="创作库"
                :options="topbarLibraryOptions"
                @select="handleTopbarToolSelect"
              >
                <template #icon="{ option }">
                  <Palette v-if="option.value === 'motion'" :size="16" />
                  <Archive v-else :size="16" />
                </template>
              </AsyncGlassButtonGroup>
            </span>
            <span
              class="topbar-theme-anchor"
              data-testid="editor-settings-button"
            >
              <AsyncGlassButtonGroup
                size="lg"
                material="clear"
                label="设置"
                :options="topbarSettingsOptions"
                @select="handleTopbarToolSelect"
              >
                <template #icon>
                  <Settings :size="16" />
                </template>
              </AsyncGlassButtonGroup>
            </span>
            <span
              ref="themeGroupAnchor"
              class="topbar-theme-anchor"
              data-testid="editor-theme-toggle"
            >
              <AsyncGlassButtonGroup
                size="lg"
                material="clear"
                label="切换主题"
                :options="topbarThemeOptions"
                @select="handleTopbarToolSelect"
              >
                <template #icon>
                  <Sun v-if="theme === 'dark'" :size="16" />
                  <Moon v-else :size="16" />
                </template>
              </AsyncGlassButtonGroup>
            </span>
          </template>
          <template v-else>
            <div
              class="topbar-fallback-pill topbar-fallback-tinted"
              data-testid="topbar-utility-group"
            >
              <IconButton
                :label="motionRevealLabel"
                :active="motionLibraryOpen || selectedMotionIds.length > 0"
                data-testid="motion-style-trigger"
                @click="motionLibraryOpen = !motionLibraryOpen"
              >
                <Palette :size="16" />
              </IconButton>
              <IconButton
                label="全局资源库"
                data-testid="editor-library-button"
                @click="emit('open-library')"
              >
                <Archive :size="16" />
              </IconButton>
            </div>
            <div class="topbar-fallback-pill">
              <IconButton
                label="设置"
                data-testid="editor-settings-button"
                @click="settings.openSettings('acp')"
              >
                <Settings :size="16" />
              </IconButton>
            </div>
            <div class="topbar-fallback-pill">
              <IconButton
                :label="themeLabel"
                data-testid="editor-theme-toggle"
                @click="handleThemeToggle"
              >
                <Sun v-if="theme === 'dark'" :size="16" />
                <Moon v-else :size="16" />
              </IconButton>
            </div>
          </template>
        </div>
        <Button
          v-if="exporting"
          type="button"
          variant="ghost"
          size="lg"
          class="export-cancel-pill"
          data-glass-host=""
          data-testid="editor-export-cancel"
          :disabled="currentExport?.cancelling"
          @click="cancelExport"
          ><LiquidGlassLayer preset="pill" />取消导出</Button
        >
        <Button
          v-else
          type="button"
          class="export-button"
          size="lg"
          :glass="false"
          data-glass-host=""
          data-testid="editor-export"
          :aria-label="
            currentExport?.result?.kind === 'failed' ? '重新导出' : '导出视频'
          "
          :title="
            hasProject ? exportBlock || exportDetail : '导入素材并剪辑后可导出'
          "
          :disabled="!hasProject || Boolean(exportBlock)"
          @click="openExportModal"
        >
          <LiquidGlassLayer
            preset="tinted"
            :disabled="!hasProject || Boolean(exportBlock)"
          />
          <Download :size="16" /><span>{{
            currentExport?.result?.kind === 'failed' ? '重新导出' : '导出'
          }}</span>
        </Button>
      </template>
    </div>
  </header>
  <MotionStylePicker
    v-model:open="motionLibraryOpen"
    hide-trigger
    :selected-ids="selectedMotionIds"
    @update:selected-ids="updateSelectedMotionIds"
  />
  <EditorExportModal
    v-model:open="showExport"
    :project-name="projectName"
    :export-block="exportBlock"
    @cover-chat="emit('cover-chat')"
  />
</template>

<style scoped>
.editor-topbar {
  position: absolute;
  top: var(--space-2-5);
  left: var(--space-3);
  right: var(--space-3);
  z-index: var(--z-sticky);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  flex: none;
  align-items: center;
  gap: var(--space-2);
  height: var(--editor-topbar-h);
  padding: 0;
  border-bottom: 0;
  background: transparent;
  color: rgb(var(--editor-text));
  pointer-events: none;
}
.topbar-left,
.topbar-center,
.topbar-actions {
  pointer-events: auto;
}
.topbar-left,
.topbar-actions,
.topbar-tools {
  display: flex;
  align-items: center;
  min-width: 0;
}
.topbar-left {
  position: relative;
  justify-self: start;
  height: 48px;
  gap: var(--space-1-5);
  padding: 0 var(--space-3) 0 var(--space-2-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.76);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.topbar-actions,
.topbar-tools {
  gap: var(--space-2-5);
}
.topbar-theme-anchor {
  display: inline-flex;
  align-items: center;
  flex: none;
}
.topbar-fallback-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: 48px;
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.78);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.topbar-fallback-tinted {
  background: rgb(var(--surface-base));
}
.export-cancel-pill {
  position: relative;
  height: 48px;
  padding: 0 var(--space-5);
  border-radius: var(--r-full);
  font-size: var(--fs-s);
}
.topbar-center {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}
.project-title {
  display: flex;
  flex: none;
  align-items: center;
  min-width: 0;
  margin-left: var(--space-1);
}
.project-title .failed {
  border-color: rgb(var(--error) / 0.35);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
}
.project-title span,
.project-title .export-status {
  overflow: hidden;
  padding: var(--space-0-5) var(--space-2);
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-full);
  background: rgb(var(--editor-panel-raised));
  text-overflow: ellipsis;
  color: rgb(var(--editor-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.export-status {
  cursor: pointer;
}
.export-progress {
  display: grid;
  gap: var(--space-3);
  color: rgb(var(--editor-text));
}
.export-progress progress {
  appearance: none;
  width: 100%;
  height: var(--space-1-5);
  overflow: hidden;
  border: 0;
  border-radius: var(--r-full);
  background: rgb(var(--editor-line));
}
.export-progress progress::-webkit-progress-bar {
  background: rgb(var(--editor-line));
}
.export-progress progress::-webkit-progress-value {
  background: rgb(var(--editor-accent));
  border-radius: var(--r-full);
}
.export-progress progress::-moz-progress-bar {
  background: rgb(var(--editor-accent));
  border-radius: var(--r-full);
}
.export-progress p {
  margin: 0;
  overflow-wrap: anywhere;
  font-size: var(--fs-xs);
  color: rgb(var(--editor-muted));
}
.topbar-actions {
  flex: none;
  margin-left: auto;
  justify-content: flex-end;
}
.export-button {
  height: 48px;
  padding: 0 var(--space-5);
  gap: var(--space-2);
  border-radius: var(--r-full);
  font-size: var(--fs-s);
}
.export-button:not(:disabled) {
  background: rgb(var(--editor-accent));
  color: rgb(var(--text-on-accent));
  font-weight: var(--weight-semibold);
}
.export-button:hover:not(:disabled) {
  background: rgb(var(--accent-hover));
  color: rgb(var(--text-on-accent));
}
@media (max-width: 899px) {
  .project-title span {
    max-width: 14em;
  }
}
@media (max-width: 760px) {
  .editor-topbar {
    padding-inline: var(--space-1);
    gap: var(--space-1);
  }
  .topbar-left {
    flex: 1;
  }
  .project-title:not([data-export-state]) {
    display: none;
  }
  .project-title[data-export-state] {
    min-width: 0;
    flex: 0 1 auto;
  }
  .project-title .export-status {
    max-width: 7em;
  }
  .topbar-actions,
  .topbar-tools {
    gap: var(--space-1-5);
  }
  .review-button span,
  .export-button span {
    display: none;
  }
  .export-button {
    width: 48px;
    padding: 0;
  }
}
</style>
