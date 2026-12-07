<script setup lang="ts">
/** Full-width editor top bar: home navigation inside a project, clean chrome on start page. */
import { computed, ref, watch } from 'vue'
import { EDITING_AGENT_NAME } from '../../../../shared/app-brand'
import {
  Archive,
  Download,
  Import,
  Loader2,
  MessageSquareText,
  Moon,
  Redo2,
  Settings,
  Sun,
  Undo2,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import SidebarBell from '../sidebar/SidebarBell.vue'
import { editorExport, cancelEditorExport } from './exportState'
import { useSettingsRoute } from '../settings/useSettingsRoute'
import { useTheme } from '../../composables/useTheme'
import EditorExportModal from './EditorExportModal.vue'
import ProjectSwitcherPopover from './ProjectSwitcherPopover.vue'
import { useEditingWorkspace, type RecentVideoProject } from './editingStore'

const props = defineProps<{
  hasProject: boolean
  projectName: string
  projectPath?: string
  recentProjects?: readonly RecentVideoProject[]
  loading?: boolean
  saveLabel: string
  canUndo: boolean
  canRedo: boolean
  inspectorOpen?: boolean
  /** The Agent dock is visible; the top-bar button toggles it. */
  agentOpen?: boolean
  assetsToggleVisible?: boolean
  assetsOpen?: boolean
}>()
const emit = defineEmits<{
  undo: []
  redo: []
  'toggle-inspector': []
  'toggle-agent': []
  'open-library': []
  'cover-chat': []
  'toggle-assets': []
  'create-project': []
  'open-folder': []
  'open-recent': [project: RecentVideoProject]
  'open-manager': []
  import: []
  rename: [name: string]
}>()

const workspace = useEditingWorkspace()
const settings = useSettingsRoute()
const { theme, toggle } = useTheme()
const themeLabel = computed(() =>
  theme.value === 'dark' ? '切换浅色' : '切换深色',
)
const agentOpen = computed(() => props.agentOpen !== false)
const agentLabel = computed(() =>
  agentOpen.value ? `隐藏 ${EDITING_AGENT_NAME}` : `显示 ${EDITING_AGENT_NAME}`,
)
const importing = computed(
  () =>
    workspace.state.importJob?.phase === 'copying' ||
    workspace.state.importJob?.phase === 'finalizing',
)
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
</script>

<template>
  <header class="editor-topbar" :data-project-open="hasProject || undefined">
    <div class="topbar-left">
      <ProjectSwitcherPopover
        :has-project="hasProject"
        :project-name="projectName"
        :project-path="projectPath ?? workspace.state.projectPath"
        :read-only="workspace.readOnly.value"
        :projects="recentProjects ?? workspace.state.recentProjects"
        :loading="loading"
        @create="emit('create-project')"
        @open-folder="emit('open-folder')"
        @open-recent="emit('open-recent', $event)"
        @open-manager="emit('open-manager')"
        @rename="emit('rename', $event)"
      />
      <div
        v-if="hasProject || saveLabel"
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
          exportStatus || saveLabel
        }}</span>
      </div>
    </div>

    <div class="topbar-center">
      <slot name="center" />
    </div>

    <div class="topbar-actions">
      <IconButton
        label="撤销"
        :disabled="!hasProject || !canUndo || workspace.readOnly.value"
        @click="emit('undo')"
      >
        <Undo2 :size="16" />
      </IconButton>
      <IconButton
        label="重做"
        :disabled="!hasProject || !canRedo || workspace.readOnly.value"
        @click="emit('redo')"
      >
        <Redo2 :size="16" />
      </IconButton>
      <span class="separator" />
      <IconButton
        :label="agentLabel"
        aria-controls="editor-chat-panel"
        :active="agentOpen"
        :aria-pressed="agentOpen"
        data-testid="editor-agent-toggle"
        @click="emit('toggle-agent')"
      >
        <MessageSquareText :size="16" />
      </IconButton>
      <Button
        type="button"
        class="import-button"
        aria-label="导入素材"
        variant="secondary"
        size="sm"
        :disabled="workspace.readOnly.value || importing"
        @click="emit('import')"
      >
        <Loader2
          v-if="importing"
          :size="16"
          class="spin-icon"
          aria-hidden="true"
        />
        <Import v-else :size="16" aria-hidden="true" />
        <span>{{ importing ? '导入中…' : '导入素材' }}</span>
      </Button>
      <Button
        v-if="exporting"
        type="button"
        variant="ghost"
        size="sm"
        data-testid="editor-export-cancel"
        :disabled="currentExport?.cancelling"
        @click="cancelExport"
        >取消导出</Button
      >
      <Button
        v-else
        type="button"
        class="export-button"
        size="sm"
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
        <Download :size="16" /><span>{{
          currentExport?.result?.kind === 'failed' ? '重新导出' : '导出'
        }}</span>
      </Button>
      <span class="separator" />
      <div class="topbar-tools" data-testid="topbar-tools-group">
        <Button
          class="library-entry"
          size="sm"
          variant="ghost"
          aria-label="全局资源库"
          title="全局资源库"
          aria-haspopup="dialog"
          @click="emit('open-library')"
        >
          <Archive :size="16" /><span>全局资源库</span>
        </Button>
        <IconButton
          :label="themeLabel"
          data-testid="editor-theme-toggle"
          @click="toggle()"
        >
          <Sun v-if="theme === 'dark'" :size="16" />
          <Moon v-else :size="16" />
        </IconButton>
        <IconButton label="设置" @click="settings.openSettings('acp')">
          <Settings :size="16" />
        </IconButton>
        <SidebarBell />
      </div>
    </div>
  </header>
  <EditorExportModal
    v-model:open="showExport"
    :project-name="projectName"
    :export-block="exportBlock"
    @cover-chat="emit('cover-chat')"
  />
</template>

<style scoped>
.editor-topbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  flex: none;
  align-items: center;
  gap: var(--space-2);
  height: var(--editor-topbar-h);
  padding: 0 var(--space-3);
  border-bottom: 0;
  background: rgb(var(--editor-canvas));
  color: rgb(var(--editor-text));
}
.topbar-left,
.topbar-actions,
.topbar-tools {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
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
.import-button {
  margin: 0 var(--space-1);
  border-radius: var(--r-full);
  color: rgb(var(--editor-text));
}
.spin-icon {
  animation: topbar-spin 1s linear infinite;
}
@keyframes topbar-spin {
  to {
    transform: rotate(360deg);
  }
}
.export-button {
  border-radius: var(--r-full);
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
.separator {
  width: 0.5px;
  height: 16px;
  margin: 0 var(--space-1);
  background: var(--hairline);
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
  .project-title:not([data-export-state]),
  .separator {
    display: none;
  }
  .project-title[data-export-state] {
    min-width: 0;
    flex: 0 1 auto;
  }
  .project-title .export-status {
    max-width: 7em;
  }
  .topbar-actions {
    gap: var(--space-0-5);
  }
  .library-entry span,
  .import-button span,
  .export-button span {
    display: none;
  }
  .library-entry,
  .import-button,
  .export-button {
    width: 30px;
    padding: 0;
  }
}
</style>
