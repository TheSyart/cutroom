<script setup lang="ts">
import type { TimelineChip } from '@emperor/core/editing'
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { Captions, Sparkles, Unlink, X, SlidersHorizontal, Image as ImageIcon } from 'lucide-vue-next'
import { EDITING_AGENT_NAME } from '../../../../shared/app-brand'
import Button from '../ui/Button.vue'
import { elementOf } from '../ui/elementOf'
import IconButton from '../ui/IconButton.vue'
import EditorTopBar from './EditorTopBar.vue'
import EditorDraftBar from './EditorDraftBar.vue'
import EditorOfflineRelinkDialog from './EditorOfflineRelinkDialog.vue'
import DisclosureRow from '../ui/DisclosureRow.vue'
import { formatTimecode } from './editingViewModel'
import ProjectHome from './ProjectHome.vue'
import AssetLibraryPanel from './AssetLibraryPanel.vue'
import EditorPreview from './EditorPreview.vue'
import SubtitleDetailPanel from './SubtitleDetailPanel.vue'
import EditorInspector from './EditorInspector.vue'
import EditorTimeline from './EditorTimeline.vue'
import { onCoreEvent, openPath } from '../../api/backend'
import {
  useEditingWorkspace,
  type MotionWork,
  type RecentVideoProject,
} from './editingStore'
import { useEditorLayout } from './useEditorLayout'
import { handTimelineReferenceTo } from './editorTimelineHandoff'
import { isEditableTarget } from '../../composables/useShortcuts'
import {
  clearEditorAgentFocus,
  editorAgentFocus,
  requestEditorAgentFocus,
} from './editorAgentFocus'

const EditorAgentDock = defineAsyncComponent(
  () => import('./EditorAgentDock.vue'),
)
const EditorCoverGallery = defineAsyncComponent(() => import('./EditorCoverGallery.vue'))
const workspace = useEditingWorkspace()
const preview = ref<InstanceType<typeof EditorPreview> | null>(null)
function captureFrame() {
  if (!preview.value) throw new Error('播放器尚未就绪。')
  return preview.value.captureFrame()
}
const body = ref<HTMLElement | null>(null)
const {
  layout,
  drawer,
  assetsOpen,
  rightOpen,
  assetsDocked,
  sideDocked,
  setAssetsOpen,
  setRightOpen,
  leftPanelWidth,
  rightPanelWidth,
  timelineHeight,
  leftPanelResize,
  rightPanelResize,
  timelineResize,
} = useEditorLayout(body)
const rightTabs = ['agent', 'params', 'subtitles', 'cover'] as const
const rightTab = ref<(typeof rightTabs)[number]>('agent')
const subtitlesTab = ref<HTMLElement | null>(null)
watch(() => workspace.state.subtitleRevealRequest, () => {
  showRightTab('subtitles')
})
watch(() => workspace.state.sessionId, (id) => {
  if (id) void workspace.setPreviewQuality().catch(() => undefined)
}, { immediate: true })
const coverTab = ref<HTMLElement | null>(null)
const coverRevision = ref(0)
const coverRequest = ref<{ setId: string } | null>(null)
const coverVisited = ref(false)
watch([() => workspace.state.sessionId, () => workspace.state.project?.projectId], () => {
  coverRequest.value = null
  coverVisited.value = rightTab.value === 'cover'
})
function viewCover(setId: string) {
  coverRequest.value = { setId }
  showRightTab('cover')
  void nextTick(() => coverTab.value?.focus())
}
function startCoverChat() {
  showRightTab('agent')
  requestEditorAgentFocus('composer', workspace.state.sessionId)
}
const agentTab = ref<HTMLElement | null>(null)
const paramsTab = ref<HTMLElement | null>(null)
const landing = ref<HTMLElement | null>(null)
const page = ref<HTMLElement | null>(null)
let sideOpener: 'agent' | 'inspector' = 'agent'

const project = computed(() => workspace.state.project)
const saveLabel = computed(() => {
  const job = workspace.state.importJob
  if (job) {
    if (job.phase === 'copying' || job.phase === 'finalizing') {
      const done = Math.min(job.completed + 1, Math.max(1, job.total))
      return job.total > 1 ? `正在导入 ${done}/${job.total}…` : '正在导入素材…'
    }
    if (job.phase === 'probing') {
      const done = Math.min(job.completed + 1, Math.max(1, job.total))
      return `读取信息 ${done}/${job.total}…`
    }
    if (job.phase === 'transcribing') {
      const done = Math.min(job.completed + 1, Math.max(1, job.total))
      return `自动转写 ${done}/${job.total}…`
    }
  }
  return workspace.state.saving
    ? '正在保存…'
    : project.value
      ? `已保存 · r${project.value.revision}`
      : ''
})

let unsubscribe: (() => void) | undefined
let focusRequest = 0
async function focusAgentTarget(data: Record<string, unknown>): Promise<void> {
  const quality = data.previewQuality
  if (quality === 'auto' || quality === 540 || quality === 720 || quality === 1080) {
    workspace.applyPreviewQuality(quality)
    if (data.time == null && !data.clipId && !data.subtitleId && !data.cameraId && !data.panel) return
  }
  const request = ++focusRequest
  const sessionId = workspace.state.sessionId
  if (typeof data.runId === 'string' && typeof data.generation === 'number' && data.generation > 0) {
    await workspace.refreshDraft(sessionId, { runId: data.runId, generation: data.generation })
    const draft = workspace.state.draft
    if (request !== focusRequest || workspace.state.sessionId !== sessionId ||
        draft?.runId !== data.runId || draft.generation < data.generation) return
    if (workspace.draftAvailable.value) workspace.selectView('draft')
  }
  if (typeof data.cameraId === 'string') {
    if (!data.runId) {
      await workspace.refreshFromDisk(sessionId)
      if (request !== focusRequest || workspace.state.sessionId !== sessionId) return
      workspace.selectView('live')
    }
    workspace.selectEffect({ kind: 'camera', id: data.cameraId })
    if (typeof data.time === 'number') workspace.setPlayhead(data.time)
    showRightTab('agent')
    return
  }
  if (data.panel === 'subtitles' || data.panel === 'params') showRightTab(data.panel)
  if (typeof data.subtitleId === 'string') {
    workspace.selectSubtitle(data.subtitleId, true)
    if (data.panel !== 'params') workspace.openSubtitleModal()
    if (typeof data.auditionEnd === 'number' && typeof data.time === 'number') workspace.auditionRange(data.time, data.auditionEnd)
  } else if (typeof data.runId === 'string') {
    if (typeof data.clipId === 'string') workspace.selectClip(data.clipId, true)
    if (typeof data.time === 'number') workspace.setPlayhead(data.time)
  } else {
    workspace.applyAgentFocus({
      ...(typeof data.clipId === 'string' ? { clipId: data.clipId } : {}),
      ...(typeof data.time === 'number' ? { time: data.time } : {}),
    })
  }
}
function handleCoreEvent(event: unknown): void {
  if (!event || typeof event !== 'object') return
  const data = event as Record<string, unknown>
  if (
    !workspace.state.sessionId ||
    data.session_id !== workspace.state.sessionId
  )
    return
  if (
    data.event === 'video_edit_draft_changed' &&
    typeof data.run_id === 'string' &&
    typeof data.generation === 'number'
  ) {
    void workspace
      .refreshDraft(workspace.state.sessionId, {
        runId: data.run_id,
        generation: data.generation,
      })
      .catch(() => undefined)
  } else if (
    data.event === 'video_motion_work' &&
    data.work &&
    typeof data.work === 'object'
  ) {
    workspace.applyMotionWork(data.work as MotionWork)
  } else if (data.event === 'video_cover_changed' && data.project_id === project.value?.projectId) {
    coverRevision.value++
  } else if (data.event === 'video_project_changed') {
    void workspace
      .refreshFromDisk(workspace.state.sessionId)
      .catch(() => undefined)
    void workspace
      .refreshDraft(workspace.state.sessionId)
      .catch(() => undefined)
  } else if (data.event === 'video_project_focus') {
    void focusAgentTarget(data).catch(() => undefined)
  } else if (
    data.event === 'video_project_import_progress' &&
    (data.phase === 'copying' || data.phase === 'finalizing') &&
    typeof data.total === 'number'
  ) {
    workspace.applyImportProgress({
      phase: data.phase,
      completed: typeof data.completed === 'number' ? data.completed : 0,
      total: data.total,
      currentFile:
        typeof data.current_file === 'string' ? data.current_file : '',
      copiedBytes:
        typeof data.copied_bytes === 'number' ? data.copied_bytes : 0,
      totalBytes: typeof data.total_bytes === 'number' ? data.total_bytes : 0,
    })
  } else if (
    data.event === 'video_project_analysis' &&
    typeof data.asset_id === 'string' &&
    typeof data.progress === 'number'
  ) {
    workspace.applyAnalysisProgress({
      assetId: data.asset_id,
      stage: typeof data.stage === 'string' ? data.stage : 'transcribe',
      progress: data.progress,
    })
  }
}
function openAssetLibrary() { setAssetsOpen(true) }
function refreshLinkedMediaOnFocus(): void {
  if (workspace.state.loading || workspace.state.saving || workspace.state.offlineRelink) return
  const project = workspace.state.project
  if (!project) {
    void workspace.refreshRecentProjects().catch(() => undefined)
  } else if (project.assets.some((asset) => asset.linkedSource)) {
    void workspace.refreshFromDisk(workspace.state.sessionId).catch(() => undefined)
  }
}
onMounted(() => {
  window.addEventListener('cutroom:open-asset-library', openAssetLibrary)
  window.addEventListener('focus', refreshLinkedMediaOnFocus)
  unsubscribe = onCoreEvent(handleCoreEvent)
  void workspace.refreshRecentProjects()
  window.addEventListener('keydown', onKeydown)
})
watch(
  () => workspace.state.importJob?.phase,
  (phase) => {
    if (phase === 'copying' && !assetsOpen.value) setAssetsOpen(true)
  },
)
watch(
  () => workspace.state.project,
  (next, previous) => {
    if (!next && previous) void workspace.refreshRecentProjects()
  },
)
const readonlyAssetsOpen = ref(true)
const inspectedProject = computed(
  () => workspace.state.readOnlySnapshot?.project,
)
const readOnlyAssetNames = computed(
  () =>
    new Map(
      inspectedProject.value?.assets.map((asset) => [
        asset.id,
        asset.displayName,
      ]),
    ),
)
const readOnlyTrackNames = computed(
  () =>
    new Map(
      inspectedProject.value?.tracks.map((track) => [track.id, track.name]),
    ),
)
function revealRecentProject(entry: RecentVideoProject): void {
  if (!entry.sessionId) return
  void openPath({
    kind: 'diagnostic',
    rowId: 'active-project-path',
    sessionId: entry.sessionId,
  }).catch(() => undefined)
}
onBeforeUnmount(() => {
  unsubscribe?.()
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('cutroom:open-asset-library', openAssetLibrary)
  window.removeEventListener('focus', refreshLinkedMediaOnFocus)
})

async function importMedia(): Promise<void> {
  if (workspace.readOnly.value) return
  if (!workspace.state.project && !(await workspace.pickWorkspace())) return
  const origin = workspace.captureProject()
  try {
    const assets = await workspace.importAssets()
    if (workspace.isCurrent(origin))
      await workspace.probeAssets(assets, origin, true)
  } catch {
    /* workspace reports the error */
  }
}

watch(
  [
    () => workspace.state.sessionId,
    () => workspace.state.project?.projectId,
    () => workspace.state.loading,
  ],
  () => {
    const project = workspace.state.project
    if (!project || workspace.state.loading) return
    void workspace.refreshDraft().catch(() => undefined)
    void workspace.refreshMotion().catch((cause) => {
      if (workspace.state.project?.projectId === project.projectId)
        workspace.state.error =
          cause instanceof Error ? cause.message : String(cause)
    })
    const missing = new Set(workspace.state.missingAssetIds)
    const unfinished = project.assets.filter(
      (asset) =>
        !missing.has(asset.id) &&
        (!asset.width ||
          !asset.height ||
          (asset.kind === 'video' && !asset.duration)),
    )
    if (unfinished.length)
      void workspace.probeAssets(unfinished, workspace.captureProject())
  },
  { immediate: true },
)
function addTimelineReference(reference: TimelineChip): void {
  const sessionId = workspace.state.sessionId
  if (!sessionId) return
  showRightTab('agent')
  handTimelineReferenceTo(sessionId, reference)
  requestEditorAgentFocus('composer')
}

function showRightTab(tab: typeof rightTab.value): void {
  if (tab === 'cover') coverVisited.value = true
  if (tab !== 'subtitles' && (rightTab.value === 'subtitles' || workspace.state.subtitleModalOpen)) workspace.closeSubtitleModal()
  rightTab.value = tab
  if (!rightOpen.value || drawer.value === 'assets') setRightOpen(true)
}

function focusToggle(name: 'assets' | 'agent' | 'inspector'): void {
  void nextTick(() =>
    page.value
      ?.querySelector<HTMLButtonElement>(
        `[data-testid="editor-${name}-toggle"]`,
      )
      ?.focus(),
  )
}

function closeSide(): void {
  if (rightTab.value === 'subtitles' || workspace.state.subtitleModalOpen) workspace.closeSubtitleModal()
  setRightOpen(false)
  focusToggle(sideOpener)
}

function closeAssets(): void {
  setAssetsOpen(false)
  focusToggle('assets')
}

function toggleSideTab(tab: typeof rightTab.value): void {
  sideOpener = tab === 'agent' ? 'agent' : 'inspector'
  if (rightOpen.value && rightTab.value === tab && drawer.value !== 'assets') {
    closeSide()
    return
  }
  showRightTab(tab)
  if (tab === 'agent') requestEditorAgentFocus('composer')
  else void nextTick(() => paramsTab.value?.focus())
}

function toggleAssets(): void {
  if (assetsOpen.value) {
    closeAssets()
    return
  }
  setAssetsOpen(true)
  if (drawer.value === 'assets')
    void nextTick(() =>
      page.value
        ?.querySelector<HTMLInputElement>('#editor-assets-panel input')
        ?.focus(),
    )
}

function closeDrawer(): void {
  if (drawer.value === 'assets') closeAssets()
  else if (drawer.value === 'side') closeSide()
}

// When shrinking turns a focused dock into a closed drawer, keep focus in the workbench.
watch(layout, () => {
  const focused = document.activeElement
  if (!assetsOpen.value && focused?.closest('#editor-assets-panel'))
    focusToggle('assets')
  if (!rightOpen.value && focused?.closest('#editor-side-panel'))
    focusToggle(sideOpener)
})

function onTabKeydown(event: KeyboardEvent): void {
  const { key } = event
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return
  event.preventDefault()
  const last = rightTabs.length - 1
  const index = rightTabs.indexOf(rightTab.value)
  const step = key === 'ArrowLeft' ? -1 : 1
  const next = key === 'Home' ? 0 : key === 'End' ? last : (index + step + rightTabs.length) % rightTabs.length
  const tab = rightTabs[next]!
  showRightTab(tab)
  void nextTick(() => ({ agent: agentTab, params: paramsTab, subtitles: subtitlesTab, cover: coverTab })[tab].value?.focus())
}

async function reloadProject(): Promise<void> {
  if (!workspace.state.sessionId) return
  try {
    await workspace.openProject({ sessionId: workspace.state.sessionId })
  } catch {
    /* inline error */
  }
}

const spaceControls = [
  'button',
  'input',
  'textarea',
  'select',
  'a[href]',
  'summary',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
  '#editor-side-panel',
  '#editor-assets-panel',
  ...[
    'button',
    'switch',
    'menu',
    'menubar',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'checkbox',
    'combobox',
    'link',
    'listbox',
    'option',
    'radio',
    'separator',
    'slider',
    'spinbutton',
    'tab',
    'textbox',
    'treeitem',
  ].map((role) => `[role="${role}"]`),
].join(',')

function focusTimelineSurface(event: PointerEvent): void {
  const panel = event.currentTarget
  if (
    panel instanceof HTMLElement &&
    event.target instanceof Element &&
    !event.target.closest(
      'button,input,select,textarea,[tabindex]:not([tabindex="-1"]),[contenteditable]',
    )
  )
    panel.focus({ preventScroll: true })
}

function onKeydown(event: KeyboardEvent): void {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    !project.value ||
    document.querySelector('[aria-modal="true"], dialog[open], [role="menu"]')
  )
    return
  if (event.key === 'Escape') {
    if (workspace.state.previewSourceAssetId) {
      event.preventDefault()
      workspace.closeSourcePreview()
      return
    }
    if (preview.value?.isFullscreen?.()) {
      event.preventDefault()
      preview.value.exitFullscreen()
      return
    }
    if (drawer.value) {
      event.preventDefault()
      closeDrawer()
      return
    }
  }
  const target =
    event.target instanceof Element ? event.target : document.activeElement
  if (
    isEditableTarget(target) ||
    target?.closest('[contenteditable]:not([contenteditable="false"])')
  )
    return
  if (
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === 'f'
  ) {
    if (target?.closest('#editor-side-panel, #editor-assets-panel')) return
    event.preventDefault()
    if (!event.repeat) preview.value?.toggleFullscreen?.()
    return
  }
  if (
    event.code === 'Space' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  ) {
    if (target?.closest(spaceControls) || drawer.value) return
    event.preventDefault()
    if (!event.repeat) void preview.value?.togglePlayback()
    return
  }
  if (
    preview.value?.isFullscreen?.() &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey
  ) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      preview.value.stepFrame(-1)
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      preview.value.stepFrame(1)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      workspace.setPlayhead(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      preview.value.jumpToEnd()
      return
    }
  }
  if (
    workspace.readOnly.value ||
    !target?.closest('#editor-timeline-panel') ||
    target.closest('[role="slider"], [role="combobox"], [data-keyboard-owner]')
  )
    return
  if (
    (event.key === 'Delete' || event.key === 'Backspace') &&
    workspace.canDelete.value && !workspace.state.selectedMotionSceneId
  ) {
    event.preventDefault()
    if (!event.repeat) void workspace.deleteSelection().catch(() => undefined)
    return
  }
  if (event.key.toLowerCase() === 's' && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
    event.preventDefault()
    if (!event.repeat) void workspace.splitAtPlayhead().catch(() => undefined)
    return
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    void (event.shiftKey ? workspace.redo() : workspace.undo()).catch(
      () => undefined,
    )
  }
}

watch(
  editorAgentFocus,
  (request) => {
    if (!request || request.target !== 'setup' || project.value) return
    void nextTick(() => {
      landing.value
        ?.querySelector<HTMLElement>('[data-testid="new-project"]')
        ?.focus()
      clearEditorAgentFocus(request.id)
    })
  },
  { flush: 'post' },
)
</script>

<template>
  <main ref="page" class="editor-page" aria-label="剪辑工作区">
    <EditorTopBar
      :has-project="Boolean(project)"
      :project-name="project?.name ?? ''"
      :save-label="saveLabel"
      :can-undo="workspace.state.canUndo"
      :can-redo="workspace.state.canRedo"
      :inspector-open="rightOpen && rightTab === 'params'"
      :agent-open="rightOpen && rightTab === 'agent'"
      assets-toggle-visible
      :assets-open="assetsOpen"
      @undo="workspace.undo"
      @redo="workspace.redo"
      @toggle-inspector="toggleSideTab('params')"
      @toggle-agent="toggleSideTab('agent')"
      @cover-chat="startCoverChat"
      @toggle-assets="toggleAssets"
      @home="workspace.closeProject"
      @import="importMedia"
      @rename="(name) => void workspace.renameProject({ name })"
    />

    <section
      v-if="workspace.state.readOnlySnapshot"
      class="readonly-inspection"
    >
      <h2>{{ workspace.state.readOnlySnapshot.project.name }} · 只读查看</h2>
      <p role="alert">{{ workspace.state.readOnlySnapshot.readOnlyReason }}</p>
      <p>
        时间线版本 {{ workspace.state.readOnlySnapshot.project.revision }} ·
        {{ workspace.state.readOnlySnapshot.project.clips.length }} 个片段 ·
        {{ workspace.state.readOnlySnapshot.project.subtitles.length }} 条字幕
      </p>
      <DisclosureRow v-model:open="readonlyAssetsOpen" title="工程素材">
        <ul>
          <li
            v-for="asset in workspace.state.readOnlySnapshot.project.assets"
            :key="asset.id"
          >
            {{ asset.displayName }} · {{ asset.path }}
          </li>
        </ul>
      </DisclosureRow>
      <DisclosureRow title="时间线片段">
        <ol>
          <li
            v-for="clip in workspace.state.readOnlySnapshot.project.clips"
            :key="clip.id"
          >
            {{ readOnlyTrackNames.get(clip.trackId) ?? '画面轨' }} ·
            {{ formatTimecode(clip.timelineStart) }} ·
            {{ readOnlyAssetNames.get(clip.assetId) ?? '离线素材' }}
          </li>
        </ol>
      </DisclosureRow>
      <DisclosureRow title="工程字幕">
        <ol>
          <li
            v-for="cue in workspace.state.readOnlySnapshot.project.subtitles"
            :key="cue.id"
          >
            {{ formatTimecode(cue.start) }} · {{ cue.text }}
          </li>
        </ol>
      </DisclosureRow>
      <Button
        @click="
          workspace
            .openProject({
              projectPath: workspace.state.readOnlySnapshot.projectPath,
            })
            .catch(() => {})
        "
        >重新打开</Button
      >
      <Button @click="workspace.closeProject">返回首页</Button>
      <p v-if="workspace.state.error" role="alert">
        {{ workspace.state.error }}
      </p>
    </section>

    <div v-else-if="!project" ref="landing" class="home-slot">
      <ProjectHome
        :projects="workspace.state.recentProjects"
        :loading="workspace.state.loading"
        :error="workspace.state.error"
        @create="() => workspace.createProject()"
        @open="workspace.openFolder"
        @open-recent="workspace.openRecent"
        @rename-recent="
          ({ project: item, name }) =>
            void workspace.renameProject({
              ...(item.sessionId ? { sessionId: item.sessionId } : {}),
              projectPath: item.projectPath,
              name,
            })
        "
        @reveal-recent="revealRecentProject"
        @remove-recent="workspace.removeRecentProject($event.projectPath)"
        @delete-recent="workspace.deleteRecentProject($event.projectPath)"
      />
    </div>

    <div
      v-else
      :key="`${workspace.state.sessionId}:${project.projectId}`"
      class="editor-workspace"
    >
      <div v-if="workspace.state.error" class="editor-error" role="alert">
        <span>{{ workspace.state.error }}</span>
        <Button type="button" @click="reloadProject">重新加载</Button>
        <Button
          type="button"
          aria-label="关闭错误"
          @click="workspace.state.error = ''"
        >
          ×
        </Button>
      </div>

      <div
        v-if="!workspace.readOnly.value && workspace.offlineLinkedAssets.value.length"
        class="editor-offline-bar"
      >
        <div class="editor-offline-message" role="status">
          <Unlink :size="15" aria-hidden="true" />
          还有 {{ workspace.offlineLinkedAssets.value.length }} 个原片离线
        </div>
        <Button size="sm" @click="workspace.openOfflineRelink()">重新链接</Button>
      </div>
      <EditorOfflineRelinkDialog v-if="workspace.state.offlineRelink" />

      <div
        ref="body"
        class="editor-body"
        :data-layout="layout"
        :data-assets-docked="assetsDocked || undefined"
        :data-side-docked="sideDocked || undefined"
        :style="{
          '--editor-library-width': `${leftPanelWidth}px`,
          '--editor-side-width': `${rightPanelWidth}px`,
          '--editor-timeline-height': `${timelineHeight}px`,
        }"
      >
        <div class="editor-stage" data-testid="editor-stage">
          <div class="editor-upper" data-testid="editor-upper">
            <div
              v-show="assetsOpen"
              id="editor-assets-panel"
              class="workbench-panel left-panel"
              :class="{ drawer: drawer === 'assets' }"
            >
              <IconButton
                v-if="drawer === 'assets'"
                class="drawer-close"
                label="关闭素材库"
                @click="closeAssets"
                ><X :size="16"
              /></IconButton>
              <AssetLibraryPanel @inspect-clip="showRightTab('params')" @import="importMedia" />
            </div>
            <div
              v-if="assetsDocked"
              class="vertical-resizer left-resizer"
              aria-label="调整素材库宽度"
              aria-controls="editor-assets-panel"
              v-bind="leftPanelResize.separatorProps"
            />
            <div
              class="workbench-panel monitor-panel"
              :inert="drawer ? true : undefined"
            >
              <EditorPreview ref="preview" />
            </div>
          </div>
          <div
            class="horizontal-resizer"
            :inert="drawer ? true : undefined"
            aria-label="调整时间线高度"
            aria-controls="editor-timeline-panel"
            v-bind="timelineResize.separatorProps"
          />
          <div
            id="editor-timeline-panel"
            class="workbench-panel timeline-column"
            :inert="drawer ? true : undefined"
            tabindex="-1"
            data-testid="editor-timeline-region"
            @pointerdown="focusTimelineSurface"
          >
            <EditorTimeline
              @inspect-clip="showRightTab('params')"
              @inspect-agent="showRightTab('agent')"
              @inspect-canvas="showRightTab('params')"
              @import="importMedia"
              @add-reference="addTimelineReference"
            >
              <template #versions
                ><EditorDraftBar v-if="workspace.state.draft"
              /></template>
            </EditorTimeline>
          </div>
        </div>
        <div
          v-if="sideDocked"
          class="vertical-resizer right-resizer"
          :inert="drawer ? true : undefined"
          aria-label="调整右侧面板宽度"
          aria-controls="editor-side-panel"
          v-bind="rightPanelResize.separatorProps"
        />
        <section
          v-show="rightOpen"
          id="editor-side-panel"
          class="workbench-panel editor-side"
          :inert="drawer === 'assets' || undefined"
          :class="{ drawer: drawer === 'side' }"
          aria-label="剪辑侧栏"
        >
          <div class="side-heading">
            <div
              class="editor-tabs"
              role="tablist"
              aria-label="右侧面板"
              @keydown="onTabKeydown"
            >
              <Button
                id="editor-chat-tab"
                :ref="(node) => (agentTab = elementOf(node))"
                size="sm"
                type="button"
                role="tab"
                aria-controls="editor-chat-panel"
                :aria-selected="rightTab === 'agent'"
                :tabindex="rightTab === 'agent' ? 0 : -1"
                @click="showRightTab('agent')"
              >
                <Sparkles :size="14" class="agent-tab-icon" />{{
                  EDITING_AGENT_NAME
                }}
              </Button>
              <Button
                id="editor-properties-tab"
                :ref="(node) => (paramsTab = elementOf(node))"
                size="sm"
                type="button"
                role="tab"
                aria-controls="editor-properties-panel"
                :aria-selected="rightTab === 'params'"
                :tabindex="rightTab === 'params' ? 0 : -1"
                @click="showRightTab('params')"
              >
                <SlidersHorizontal :size="14" />参数
              </Button>
              <Button id="editor-subtitles-tab" :ref="(node) => (subtitlesTab = elementOf(node))"
                size="sm" type="button" role="tab" aria-controls="editor-subtitles-panel"
                :aria-selected="rightTab === 'subtitles'" :tabindex="rightTab === 'subtitles' ? 0 : -1"
                @click="showRightTab('subtitles')"><Captions :size="14" />字幕详情</Button>
              <Button id="editor-cover-tab" :ref="(node) => (coverTab = elementOf(node))"
                size="sm" type="button" role="tab" aria-controls="editor-cover-panel"
                :aria-selected="rightTab === 'cover'" :tabindex="rightTab === 'cover' ? 0 : -1"
                @click="showRightTab('cover')"><ImageIcon :size="14" />封面</Button>
            </div>
            <IconButton
              class="side-close"
              label="关闭剪辑侧栏"
              @click="closeSide"
            >
              <X :size="16" />
            </IconButton>
          </div>
          <div
            v-show="rightTab === 'agent'"
            id="editor-chat-panel"
            class="side-panel"
            role="tabpanel"
            aria-labelledby="editor-chat-tab"
          >
            <EditorAgentDock
              @view-cover="viewCover"
              @inspect-timeline="drawer === 'side' && closeSide()"
              :capture-frame="captureFrame"
              :session-id="workspace.state.sessionId"
            />
          </div>
          <div
            v-show="rightTab === 'params'"
            id="editor-properties-panel"
            class="side-panel"
            role="tabpanel"
            aria-labelledby="editor-properties-tab"
          >
            <EditorInspector :visible="rightOpen && rightTab === 'params'" />
          </div>
          <div v-if="rightTab === 'subtitles'" id="editor-subtitles-panel" class="side-panel" role="tabpanel" aria-labelledby="editor-subtitles-tab"><SubtitleDetailPanel /></div>
          <div v-show="rightTab === 'cover'" id="editor-cover-panel" class="side-panel"
            role="tabpanel" aria-labelledby="editor-cover-tab">
            <EditorCoverGallery v-if="coverVisited" :session-id="workspace.state.sessionId"
              :project-id="project.projectId" :visible="rightOpen && rightTab === 'cover'"
              :revision="coverRevision" :request="coverRequest" />
          </div>
        </section>
        <div
          v-if="drawer"
          class="drawer-scrim"
          aria-hidden="true"
          @click="closeDrawer"
        />
      </div>
    </div>
  </main>
</template>

<style scoped>
.readonly-inspection {
  padding: var(--space-6);
  overflow: auto;
}
.readonly-inspection :deep(.ds-disclosure) {
  margin: var(--space-3) 0;
}
.editor-page {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  background: rgb(var(--editor-canvas));
  color: rgb(var(--editor-text));
}
.home-slot {
  display: flex;
  flex: 1;
  min-height: 0;
}
.editor-workspace {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}
.editor-offline-bar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-3-5);
  margin: 0 var(--space-1-5) var(--space-1-5);
  border: 1px solid rgb(var(--editor-accent) / 0.2);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-accent-soft));
  font: var(--font-xs);
}
.editor-offline-message {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.editor-offline-message svg,
.editor-offline-bar :deep(.ds-button) {
  color: rgb(var(--editor-accent));
}
.editor-body {
  display: grid;
  flex: 1;
  position: relative;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
  min-width: 0;
  margin: 0 var(--space-1-5) var(--space-1-5);
}
.editor-error {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-2-5);
  min-height: 34px;
  padding: var(--space-1) var(--space-3-5);
  border-bottom: 0.5px solid rgb(var(--error) / 0.25);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  font-size: var(--fs-xxxs);
}
.editor-error span {
  flex: 1;
}
.editor-error button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: var(--fs-xxxs);
  cursor: pointer;
}
.editor-body[data-side-docked] {
  grid-template-columns: minmax(0, 1fr) 6px var(--editor-side-width);
}
.editor-stage {
  display: grid;
  grid-template-rows: minmax(0, 1fr) 6px var(--editor-timeline-height);
  min-width: 0;
  min-height: 0;
}
.editor-upper {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
}
.editor-body[data-assets-docked] .editor-upper {
  grid-template-columns: var(--editor-library-width) 6px minmax(0, 1fr);
}
.workbench-panel {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel));
}
.timeline-column {
  position: relative;
}
.left-panel {
  position: relative;
}
.left-panel > :deep(.asset-library) {
  height: 100%;
}
.monitor-panel {
  display: flex;
}
.monitor-panel :deep(.program-monitor) {
  flex: 1;
}
.editor-side {
  display: flex;
  flex-direction: column;
}
.side-heading {
  display: flex;
  flex: none;
  justify-content: space-between;
  align-items: center;
  height: var(--editor-pane-header-h);
  padding-inline: var(--space-2);
  border-bottom: 0.5px solid rgb(var(--editor-line));
  background: rgb(var(--editor-panel-raised));
}
.editor-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--editor-canvas));
}
.editor-tabs .ds-button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  height: 24px;
  padding-inline: var(--space-2);
  border: 0;
  border-radius: var(--r-xs);
  background: transparent;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  white-space: nowrap;
  cursor: pointer;
}
.editor-tabs .ds-button:hover {
  color: rgb(var(--editor-text));
}
.editor-tabs .ds-button[aria-selected='true'] {
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
  box-shadow: inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.35);
}
.editor-tabs .ds-button:focus-visible {
  outline: 2px solid rgb(var(--editor-accent));
  outline-offset: 1px;
}
.agent-tab-icon {
  flex: none;
}
.side-panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
.vertical-resizer,
.horizontal-resizer {
  z-index: var(--z-raised);
  touch-action: none;
}
.vertical-resizer {
  cursor: col-resize;
}
.horizontal-resizer {
  cursor: row-resize;
}
.vertical-resizer:hover,
.horizontal-resizer:hover,
.vertical-resizer:focus-visible,
.horizontal-resizer:focus-visible {
  background: rgb(var(--editor-accent) / 0.45);
}
.drawer-scrim {
  position: absolute;
  z-index: var(--z-overlay);
  inset: 0;
  background: var(--scrim-soft);
}
.workbench-panel.drawer {
  position: absolute;
  z-index: var(--z-drawer);
  inset-block: 0;
  box-shadow: var(--elev-2);
}
.left-panel.drawer {
  left: 0;
  width: min(320px, 92%);
}
.editor-side.drawer {
  right: 0;
  width: min(400px, 92%);
}
.drawer-close {
  position: absolute;
  z-index: var(--z-raised);
  right: var(--space-2);
  top: var(--space-2);
}
.left-panel.drawer :deep(.library-header) {
  padding-right: var(--space-8);
}
</style>
