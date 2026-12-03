<script setup lang="ts">
/** Full-width editor top bar: home navigation inside a project, clean chrome on start page. */
import { computed, nextTick, ref, watch } from 'vue'
import { EDITING_AGENT_NAME } from '../../../../shared/app-brand'
import {
  ChevronLeft,
  Download,
  Film,
  Import,
  Layers,
  Loader2,
  MessageSquareText,
  Moon,
  Pencil,
  Play,
  Redo2,
  Settings,
  Sun,
  Undo2,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import TextField from '../ui/TextField.vue'
import SidebarBell from '../sidebar/SidebarBell.vue'
import {
  editorExport,
  cancelEditorExport,
} from './editorExport'
import { useSettingsRoute } from '../settings/useSettingsRoute'
import { useTheme } from '../../composables/useTheme'
import EditorExportModal from './EditorExportModal.vue'
import { useEditingWorkspace } from './editingStore'

const props = defineProps<{
  hasProject: boolean
  projectName: string
  saveLabel: string
  canUndo: boolean
  canRedo: boolean
  inspectorOpen?: boolean
  /** The Agent dock is visible; the top-bar button toggles it. */
  agentOpen?: boolean
  assetsToggleVisible?: boolean
  assetsOpen?: boolean
  cinemaOpen?: boolean
  theaterOpen?: boolean
  debugTimelineOpen?: boolean
}>()
const emit = defineEmits<{
  undo: []
  redo: []
  'toggle-inspector': []
  'toggle-agent': []
  'open-cinema': []
  'open-theater': []
  'toggle-debug-timeline': []
  'cover-chat': []
  'toggle-assets': []
  home: []
  import: []
  rename: [name: string]
}>()

const workspace = useEditingWorkspace()
const renaming = ref(false)
const draftName = ref('')
const renameField = ref<InstanceType<typeof TextField> | null>(null)

watch(
  () => props.hasProject,
  (open) => {
    if (!open) renaming.value = false
  },
)

function startRename(): void {
  if (!props.hasProject || workspace.readOnly.value) return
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
    <div v-if="hasProject" class="topbar-left">
      <Button
        type="button"
        class="back-home"
        variant="ghost"
        data-testid="editor-back-home"
        aria-label="返回首页"
        title="返回首页"
        @click="emit('home')"
      >
        <ChevronLeft :size="16" aria-hidden="true" />
        <span>首页</span>
      </Button>
      <span class="separator" aria-hidden="true" />
      <Button
        v-if="!renaming"
        type="button"
        variant="ghost"
        class="project-name-trigger"
        data-testid="editor-project-name"
        :disabled="workspace.readOnly.value"
        :title="
          workspace.readOnly.value
            ? workspace.state.projectPath || projectName
            : `${workspace.state.projectPath || projectName} · 点击重命名`
        "
        @click="startRename"
      >
        <span class="project-name">{{ projectName }}</span>
        <Pencil
          v-if="!workspace.readOnly.value"
          :size="12"
          class="rename-icon"
          aria-hidden="true"
        />
      </Button>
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
      <div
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

    <div class="topbar-actions">
      <template v-if="hasProject">
        <IconButton
          label="撤销"
          :disabled="!canUndo || workspace.readOnly.value"
          @click="emit('undo')"
        >
          <Undo2 :size="16" />
        </IconButton>
        <IconButton
          label="重做"
          :disabled="!canRedo || workspace.readOnly.value"
          @click="emit('redo')"
        >
          <Redo2 :size="16" />
        </IconButton>
        <span class="separator" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          :class="{ 'is-active': cinemaOpen && !theaterOpen }"
          data-testid="editor-cinema-toggle"
          @click="emit('open-cinema')"
        >
          <Film :size="14" aria-hidden="true" />
          <span>影院大屏</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          :class="{ 'is-active': theaterOpen }"
          data-testid="editor-theater-toggle"
          @click="emit('open-theater')"
        >
          <Play :size="12" aria-hidden="true" />
          <span>演播模式</span>
        </Button>
        <IconButton
          label="只读时间线调试"
          :active="debugTimelineOpen"
          :aria-pressed="debugTimelineOpen"
          data-testid="editor-debug-timeline-toggle"
          @click="emit('toggle-debug-timeline')"
        >
          <Layers :size="16" />
        </IconButton>
        <IconButton
          :label="agentLabel"
          aria-controls="editor-side-panel"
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
            currentExport?.result?.kind === 'failed'
              ? '重新导出'
              : '导出视频'
          "
          :title="exportBlock || exportDetail"
          :disabled="Boolean(exportBlock)"
          @click="openExportModal"
        >
          <Download :size="16" /><span>{{
            currentExport?.result?.kind === 'failed' ? '重新导出' : '导出'
          }}</span>
        </Button>
        <span class="separator" />
      </template>
      <IconButton
        :label="themeLabel"
        data-testid="editor-theme-toggle"
        @click="toggle()"
      >
        <Sun v-if="theme === 'dark'" :size="16" />
        <Moon v-else :size="16" />
      </IconButton>
      <IconButton label="设置" @click="settings.openSettings('model')">
        <Settings :size="16" />
      </IconButton>
      <SidebarBell />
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
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  height: var(--editor-topbar-h);
  padding: 0 var(--space-3);
  border-bottom: 0;
  background: rgb(var(--editor-canvas));
  color: rgb(var(--editor-text));
}
.topbar-left,
.topbar-actions {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
}
.back-home {
  flex: none;
  gap: var(--space-0-5);
  height: 28px;
  padding: 0 var(--space-2) 0 var(--space-1-5);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}
.back-home:hover:not(:disabled) {
  color: rgb(var(--editor-text));
}
.project-name-trigger {
  flex: none;
  gap: var(--space-1);
  max-width: 240px;
  height: 28px;
  padding: 0 var(--space-1-5);
  color: rgb(var(--editor-text));
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
}
.project-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rename-icon {
  flex: none;
  color: rgb(var(--editor-muted));
  opacity: 0;
  transition: opacity var(--motion-fast) var(--ease-standard);
}
.project-name-trigger:hover:not(:disabled) .rename-icon,
.project-name-trigger:focus-visible .rename-icon {
  opacity: 1;
}
.project-name-input {
  width: 200px;
  flex: none;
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
  .project-name-trigger,
  .project-name-input {
    max-width: 150px;
  }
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
  .project-name-trigger,
  .project-name-input {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 100%;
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
  .back-home span,
  .import-button span,
  .export-button span {
    display: none;
  }
  .import-button,
  .export-button {
    width: 30px;
    padding: 0;
  }
}
</style>
