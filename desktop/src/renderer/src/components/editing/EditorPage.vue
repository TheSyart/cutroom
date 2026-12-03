<script setup lang="ts">
import {
  resolveFilmStructureTree,
  type ResolvedStructureScene,
  type TimelineChip,
  type TimelineReferenceTarget,
  type VideoAgentActivityEvent,
} from '@emperor/core/editing'
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { AtSign, Maximize2, Minimize2, Sparkles, Unlink, X } from 'lucide-vue-next'
import { EDITING_AGENT_NAME } from '../../../../shared/app-brand'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import EditorTopBar from './EditorTopBar.vue'
import EditorDraftBar from './EditorDraftBar.vue'
import EditorOfflineRelinkDialog from './EditorOfflineRelinkDialog.vue'
import DisclosureRow from '../ui/DisclosureRow.vue'
import { formatTimecode } from './editingViewModel'
import ProjectHome from './ProjectHome.vue'
import EditorPreview from './EditorPreview.vue'
import EditorTimeline from './EditorTimeline.vue'
import FilmStructureTree, {
  type ActivePlayerSlotRect,
} from './FilmStructureTree.vue'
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
  rightOpen,
  sideDocked,
  setRightOpen,
  rightPanelWidth,
  timelineHeight,
  rightPanelResize,
  timelineResize,
} = useEditorLayout(body)

watch(
  () => workspace.state.sessionId,
  (id) => {
    if (id) void workspace.setPreviewQuality().catch(() => undefined)
  },
  { immediate: true },
)

const coverRevision = ref(0)
const cinemaOpen = ref(false)
const theaterMode = ref(false)
const debugTimelineOpen = ref(false)
const activePlayerNodeId = ref<string | null>(null)
const activeSlotRect = ref<ActivePlayerSlotRect | null>(null)
const agentActivity = ref<VideoAgentActivityEvent | null>(null)
let activityClearTimer: ReturnType<typeof setTimeout> | null = null

const landing = ref<HTMLElement | null>(null)
const page = ref<HTMLElement | null>(null)

const project = computed(() => workspace.state.project)

const playerMode = computed<'hidden' | 'in-node' | 'cinema'>(() => {
  if (cinemaOpen.value) return 'cinema'
  if (activePlayerNodeId.value && activeSlotRect.value) return 'in-node'
  return 'hidden'
})

const inNodePlayerStyle = computed<Record<string, string>>(() => {
  if (playerMode.value !== 'in-node' || !activeSlotRect.value) {
    return {} as Record<string, string>
  }
  const rect = activeSlotRect.value
  return {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.w}px`,
    height: `${rect.h}px`,
  }
})

watch(
  [() => workspace.state.sessionId, () => workspace.state.project?.projectId],
  () => {
    cinemaOpen.value = false
    activePlayerNodeId.value = null
    activeSlotRect.value = null
    agentActivity.value = null
  },
)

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

const cinemaScenes = computed<ResolvedStructureScene[]>(() => {
  const current = workspace.displayProject.value
  if (!current) return []
  const resolved = resolveFilmStructureTree(current)
  return resolved.chapters.flatMap((ch) =>
    ch.scenes.filter((sc) => sc.status === 'active'),
  )
})

const activeCinemaScene = computed<ResolvedStructureScene | null>(() => {
  const t = workspace.state.playhead
  return (
    cinemaScenes.value.find((sc) => t >= sc.start - 0.05 && t <= sc.end + 0.05) ??
    cinemaScenes.value[0] ??
    null
  )
})

function openCinema(time?: number, theater = false): void {
  if (typeof time === 'number') workspace.setPlayhead(time)
  cinemaOpen.value = true
  theaterMode.value = theater
}

function closeCinema(): void {
  cinemaOpen.value = false
  theaterMode.value = false
}

function toggleTheaterMode(): void {
  if (!cinemaOpen.value) {
    openCinema(undefined, true)
    return
  }
  theaterMode.value = !theaterMode.value
}

function jumpToCinemaScene(scene: ResolvedStructureScene): void {
  workspace.auditionRange(scene.start, scene.end)
}

function referenceCurrentCinemaScene(): void {
  const current = activeCinemaScene.value
  closeCinema()
  if (current) {
    addTreeReference({ kind: 'scene', id: current.id })
  } else {
    addTreeReference({
      kind: 'range',
      start: Math.max(0, workspace.state.playhead - 2),
      end: workspace.state.playhead + 2,
    })
  }
}

function refreshSceneRationale(scene: ResolvedStructureScene): void {
  addTreeReference({ kind: 'scene', id: scene.id })
}

function playTreeRoot(seekTime?: number): void {
  cinemaOpen.value = false
  theaterMode.value = false
  if (typeof seekTime === 'number') {
    workspace.setPlayhead(seekTime)
  }
  if (activePlayerNodeId.value === 'root' && typeof seekTime !== 'number') {
    void preview.value?.togglePlayback()
    return
  }
  activePlayerNodeId.value = 'root'
  void nextTick(() => {
    if (!workspace.state.playing) void preview.value?.togglePlayback()
  })
}

function playTreeScene(scene: ResolvedStructureScene, seekTime?: number): void {
  if (scene.status === 'empty') return
  cinemaOpen.value = false
  theaterMode.value = false
  if (activePlayerNodeId.value === scene.id && typeof seekTime !== 'number') {
    void preview.value?.togglePlayback()
    return
  }
  activePlayerNodeId.value = scene.id
  const startAt =
    typeof seekTime === 'number'
      ? Math.max(scene.start, Math.min(scene.end - 0.1, seekTime))
      : scene.start
  workspace.auditionRange(startAt, scene.end)
}

function handleSlotRectChange(rect: ActivePlayerSlotRect | null): void {
  activeSlotRect.value = rect
}

function startCoverChat(): void {
  if (!rightOpen.value) setRightOpen(true)
  requestEditorAgentFocus('composer', workspace.state.sessionId)
}

function viewCoverFromChat(setId: string): void {
  addTreeReference({ kind: 'cover', id: setId })
}

function addTreeReference(target: TimelineReferenceTarget): void {
  const chip = workspace.timelineReference(target)
  if (chip) addTimelineReference(chip)
}

function addTimelineReference(reference: TimelineChip): void {
  const sessionId = workspace.state.sessionId
  if (!sessionId) return
  if (!rightOpen.value) setRightOpen(true)
  handTimelineReferenceTo(sessionId, reference)
  requestEditorAgentFocus('composer')
}

let unsubscribe: (() => void) | undefined
let focusRequest = 0

async function focusAgentTarget(data: Record<string, unknown>): Promise<void> {
  const quality = data.previewQuality
  if (quality === 'auto' || quality === 540 || quality === 720 || quality === 1080) {
    workspace.applyPreviewQuality(quality)
    if (
      data.time == null &&
      !data.clipId &&
      !data.subtitleId &&
      !data.cameraId &&
      !data.sceneId
    )
      return
  }
  const request = ++focusRequest
  const sessionId = workspace.state.sessionId
  if (
    typeof data.runId === 'string' &&
    typeof data.generation === 'number' &&
    data.generation > 0
  ) {
    await workspace.refreshDraft(sessionId, {
      runId: data.runId,
      generation: data.generation,
    })
    const draft = workspace.state.draft
    if (
      request !== focusRequest ||
      workspace.state.sessionId !== sessionId ||
      draft?.runId !== data.runId ||
      draft.generation < data.generation
    )
      return
    if (workspace.draftAvailable.value) workspace.selectView('draft')
  }
  if (typeof data.sceneId === 'string') {
    activePlayerNodeId.value = data.sceneId
    if (typeof data.auditionEnd === 'number' && typeof data.time === 'number') {
      workspace.auditionRange(data.time, data.auditionEnd)
    } else if (typeof data.time === 'number') {
      workspace.setPlayhead(data.time)
    }
    return
  }
  if (typeof data.cameraId === 'string') {
    if (!data.runId) {
      await workspace.refreshFromDisk(sessionId)
      if (request !== focusRequest || workspace.state.sessionId !== sessionId)
        return
      workspace.selectView('live')
    }
    workspace.selectEffect({ kind: 'camera', id: data.cameraId })
    if (typeof data.time === 'number') workspace.setPlayhead(data.time)
    return
  }
  if (typeof data.subtitleId === 'string') {
    workspace.selectSubtitle(data.subtitleId, true)
    if (typeof data.auditionEnd === 'number' && typeof data.time === 'number')
      workspace.auditionRange(data.time, data.auditionEnd)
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
  if (data.event === 'video_agent_activity') {
    const act = data as unknown as VideoAgentActivityEvent
    agentActivity.value = act
    if (activityClearTimer) clearTimeout(activityClearTimer)
    if (act.phase === 'done') {
      activityClearTimer = setTimeout(() => {
        if (agentActivity.value?.timestamp === act.timestamp) {
          agentActivity.value = null
        }
      }, 1800)
    }
    return
  }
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
  } else if (
    data.event === 'video_cover_changed' &&
    data.project_id === project.value?.projectId
  ) {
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

function refreshLinkedMediaOnFocus(): void {
  if (
    workspace.state.loading ||
    workspace.state.saving ||
    workspace.state.offlineRelink
  )
    return
  const current = workspace.state.project
  if (!current) {
    void workspace.refreshRecentProjects().catch(() => undefined)
  } else if (current.assets.some((asset) => asset.linkedSource)) {
    void workspace
      .refreshFromDisk(workspace.state.sessionId)
      .catch(() => undefined)
  }
}

onMounted(() => {
  window.addEventListener('focus', refreshLinkedMediaOnFocus)
  unsubscribe = onCoreEvent(handleCoreEvent)
  void workspace.refreshRecentProjects()
  window.addEventListener('keydown', onKeydown)
})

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
  if (activityClearTimer) clearTimeout(activityClearTimer)
  window.removeEventListener('keydown', onKeydown)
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
    const current = workspace.state.project
    if (!current || workspace.state.loading) return
    void workspace.refreshDraft().catch(() => undefined)
    void workspace.refreshMotion().catch((cause) => {
      if (workspace.state.project?.projectId === current.projectId)
        workspace.state.error =
          cause instanceof Error ? cause.message : String(cause)
    })
    const missing = new Set(workspace.state.missingAssetIds)
    const unfinished = current.assets.filter(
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

function toggleAgentDock(): void {
  if (rightOpen.value) {
    setRightOpen(false)
    void nextTick(() =>
      page.value
        ?.querySelector<HTMLButtonElement>('[data-testid="editor-agent-toggle"]')
        ?.focus(),
    )
    return
  }
  setRightOpen(true)
  requestEditorAgentFocus('composer')
}

function closeSide(): void {
  const hadFocus = Boolean(document.activeElement?.closest('#editor-side-panel'))
  setRightOpen(false)
  if (hadFocus) {
    void nextTick(() => {
      page.value
        ?.querySelector<HTMLButtonElement>('[data-testid="editor-agent-toggle"]')
        ?.focus()
    })
  }
}

watch(layout, () => {
  const focused = document.activeElement
  if (!rightOpen.value && focused?.closest('#editor-side-panel')) {
    page.value
      ?.querySelector<HTMLButtonElement>('[data-testid="editor-agent-toggle"]')
      ?.focus()
  }
})

async function reloadProject(): Promise<void> {
  if (!workspace.state.sessionId) return
  try {
    await workspace.openProject({ sessionId: workspace.state.sessionId })
  } catch {
    /* inline error */
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing || !project.value) return
  if (event.key === 'Escape') {
    if (cinemaOpen.value) {
      event.preventDefault()
      closeCinema()
      return
    }
    if (preview.value?.isFullscreen?.()) {
      event.preventDefault()
      preview.value.exitFullscreen()
      return
    }
    if (drawer.value === 'side') {
      event.preventDefault()
      closeSide()
      return
    }
  }
  if (document.querySelector('[aria-modal="true"], dialog[open], [role="menu"]'))
    return

  const target =
    event.target instanceof Element ? event.target : document.activeElement
  if (
    isEditableTarget(target) ||
    target?.closest('[contenteditable]:not([contenteditable="false"])')
  )
    return

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    if (!workspace.readOnly.value) {
      void (event.shiftKey ? workspace.redo() : workspace.undo()).catch(
        () => undefined,
      )
    }
    return
  }

  if (
    cinemaOpen.value &&
    event.key.toLowerCase() === 't' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey
  ) {
    event.preventDefault()
    toggleTheaterMode()
    return
  }

  if (
    event.code === 'Space' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  ) {
    if (target?.closest('button, input, textarea, select, #editor-side-panel'))
      return
    event.preventDefault()
    if (!event.repeat) {
      if (!activePlayerNodeId.value && !cinemaOpen.value) {
        activePlayerNodeId.value = 'root'
      }
      void preview.value?.togglePlayback()
    }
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
      :agent-open="rightOpen"
      :cinema-open="cinemaOpen"
      :theater-open="cinemaOpen && theaterMode"
      :debug-timeline-open="debugTimelineOpen"
      @undo="workspace.undo"
      @redo="workspace.redo"
      @toggle-agent="toggleAgentDock"
      @open-cinema="openCinema(undefined, false)"
      @open-theater="openCinema(undefined, true)"
      @toggle-debug-timeline="debugTimelineOpen = !debugTimelineOpen"
      @cover-chat="startCoverChat"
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
      >
        重新打开
      </Button>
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
        <Button type="button" size="sm" variant="ghost" @click="reloadProject">
          重新加载
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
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
          <Unlink :size="14" aria-hidden="true" />
          还有 {{ workspace.offlineLinkedAssets.value.length }} 个原片离线
        </div>
        <Button size="sm" @click="workspace.openOfflineRelink()">重新链接</Button>
      </div>
      <EditorOfflineRelinkDialog v-if="workspace.state.offlineRelink" />

      <div
        ref="body"
        class="editor-body"
        :data-layout="layout"
        :data-side-docked="sideDocked || undefined"
        :style="{
          '--editor-side-width': `${rightPanelWidth}px`,
          '--editor-timeline-height': `${timelineHeight}px`,
        }"
      >
        <!-- Left/Main Full-Canvas Film Structure Tree + Optional Read-Only Debug Timeline Drawer -->
        <div
          class="editor-stage"
          :data-debug-open="debugTimelineOpen || undefined"
          data-testid="editor-stage"
        >
          <div
            v-if="workspace.state.draft"
            class="draft-banner"
            data-testid="editor-draft-banner"
          >
            <EditorDraftBar />
          </div>

          <div
            class="workbench-panel tree-panel"
            :inert="drawer === 'side' ? true : undefined"
          >
            <FilmStructureTree
              :activity="agentActivity"
              :active-player-node-id="cinemaOpen ? null : activePlayerNodeId"
              :cover-revision="coverRevision"
              @play-root="playTreeRoot"
              @play-scene="playTreeScene"
              @open-cinema="(t) => openCinema(t, false)"
              @add-reference="addTreeReference"
              @refresh-rationale="refreshSceneRationale"
              @undo-diff="() => void workspace.undo().catch(() => undefined)"
              @import-media="importMedia"
              @slot-rect-change="handleSlotRectChange"
            >
              <template #in-node-player>
                <!-- Single Zero-Remount EditorPreview across hidden / in-node / cinema (+ theater mode) -->
                <div
                  class="single-player-host"
                  :data-mode="playerMode"
                  :data-theater="(playerMode === 'cinema' && theaterMode) || undefined"
                  :style="inNodePlayerStyle"
                  data-testid="single-player-host"
                  @click.self="playerMode === 'cinema' && closeCinema()"
                >
                  <div class="single-player-frame">
                    <header
                      v-if="playerMode === 'cinema'"
                      class="cinema-header"
                      data-testid="cinema-modal-header"
                    >
                      <div class="cinema-header-left">
                        <strong>{{
                          theaterMode
                            ? `演播模式 · ${activeCinemaScene ? `${activeCinemaScene.code} ${activeCinemaScene.title}` : project.name}`
                            : `影院大屏放映 · ${project.name}`
                        }}</strong>
                        <EditorDraftBar v-if="workspace.state.draft" />
                      </div>
                      <div class="cinema-header-actions">
                        <Button
                          size="sm"
                          variant="ghost"
                          data-testid="cinema-ref-scene"
                          @click="referenceCurrentCinemaScene"
                        >
                          <AtSign :size="12" aria-hidden="true" />
                          引用当前场景
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          data-testid="cinema-theater-toggle"
                          @click="toggleTheaterMode"
                        >
                          <Minimize2 v-if="theaterMode" :size="12" aria-hidden="true" />
                          <Maximize2 v-else :size="12" aria-hidden="true" />
                          {{ theaterMode ? '退出全屏演播' : '全屏演播 (T)' }}
                        </Button>
                        <IconButton label="关闭影院大屏" @click="closeCinema">
                          <X :size="16" />
                        </IconButton>
                      </div>
                    </header>
                    <div class="single-player-body">
                      <EditorPreview
                        ref="preview"
                        :compact="playerMode === 'in-node'"
                        @open-cinema="openCinema(undefined, false)"
                      />
                    </div>
                    <footer
                      v-if="playerMode === 'cinema' && cinemaScenes.length > 0"
                      class="theater-scene-rail"
                      data-testid="theater-scene-rail"
                    >
                      <div class="theater-jump-pills" role="group" aria-label="场景快速跳转">
                        <Button
                          v-for="sc in cinemaScenes"
                          :key="sc.id"
                          size="sm"
                          :variant="activeCinemaScene?.id === sc.id ? 'primary' : 'ghost'"
                          :data-testid="`theater-jump-${sc.id}`"
                          @click="jumpToCinemaScene(sc)"
                        >
                          {{ sc.code }} · {{ sc.title }}
                        </Button>
                      </div>
                    </footer>
                  </div>
                </div>
              </template>
            </FilmStructureTree>
          </div>

          <template v-if="debugTimelineOpen">
            <div
              class="horizontal-resizer"
              aria-label="调整调试时间线高度"
              aria-controls="editor-timeline-panel"
              v-bind="timelineResize.separatorProps"
            />
            <div
              id="editor-timeline-panel"
              class="workbench-panel debug-timeline-drawer"
              data-testid="editor-debug-timeline"
            >
              <div class="debug-drawer-head">
                <span>只读时间线调试视图（仅排查 AI 真实轨道状态）</span>
                <IconButton
                  size="sm"
                  label="收起只读时间线"
                  @click="debugTimelineOpen = false"
                >
                  <X :size="14" />
                </IconButton>
              </div>
              <div class="debug-drawer-body" inert>
                <EditorTimeline
                  @import="importMedia"
                  @add-reference="addTimelineReference"
                />
              </div>
            </div>
          </template>
        </div>

        <div
          v-if="sideDocked"
          class="vertical-resizer right-resizer"
          aria-label="调整右侧面板宽度"
          aria-controls="editor-side-panel"
          v-bind="rightPanelResize.separatorProps"
        />

        <!-- Right Dock: Cutroom Agent ONLY (Zero Manual Inspector/Subtitle/Cover Tabs) -->
        <section
          v-show="rightOpen"
          id="editor-side-panel"
          class="workbench-panel editor-side"
          :class="{ drawer: drawer === 'side' }"
          aria-label="剪辑对话"
          data-testid="editor-agent-only-dock"
        >
          <div class="side-heading">
            <div class="agent-dock-title">
              <Sparkles :size="14" class="agent-tab-icon" aria-hidden="true" />
              <strong>{{ EDITING_AGENT_NAME }}</strong>
            </div>
            <IconButton
              class="side-close"
              label="关闭对话栏"
              @click="closeSide"
            >
              <X :size="16" />
            </IconButton>
          </div>
          <div id="editor-chat-panel" class="side-panel">
            <EditorAgentDock
              :capture-frame="captureFrame"
              :session-id="workspace.state.sessionId"
              @view-cover="viewCoverFromChat"
              @inspect-timeline="debugTimelineOpen = true"
              @import-media="importMedia"
            />
          </div>
        </section>

        <div
          v-if="drawer === 'side'"
          class="drawer-scrim"
          aria-hidden="true"
          @click="closeSide"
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
  box-shadow: inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.25);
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
  box-shadow: inset 0 -0.5px 0 rgb(var(--error) / 0.25);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  font-size: var(--fs-xxxs);
}
.editor-error span {
  flex: 1;
}
.editor-body[data-side-docked] {
  grid-template-columns: minmax(0, 1fr) 6px var(--editor-side-width);
}
.editor-stage {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.draft-banner {
  flex: none;
  margin-bottom: var(--space-1-5);
}
.workbench-panel {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel));
}
.tree-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* ── Single Zero-Remount Player Host across hidden / in-node / cinema ── */
.single-player-host {
  position: absolute;
  z-index: var(--z-sticky);
  pointer-events: auto;
}
.single-player-host[data-mode='hidden'] {
  position: fixed;
  left: 0;
  top: 0;
  transform: translate3d(-100vw, 0, 0);
  width: 320px;
  height: 180px;
  opacity: 0;
  pointer-events: none;
}
.single-player-host[data-mode='in-node'] {
  border-radius: var(--r-md) var(--r-md) 0 0;
  overflow: hidden;
}
.single-player-host[data-mode='cinema'] {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  background: var(--scrim);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
}
.single-player-host[data-mode='cinema'][data-theater] {
  padding: 0;
  background: rgb(var(--editor-stage));
}
.single-player-frame {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.single-player-host[data-mode='cinema'] .single-player-frame {
  width: min(960px, 100%);
  height: min(680px, 88vh);
  border-radius: var(--r-lg);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-3);
  overflow: hidden;
}
.single-player-host[data-mode='cinema'][data-theater] .single-player-frame {
  width: 100vw;
  height: 100vh;
  border-radius: 0;
  background: rgb(var(--editor-stage));
  box-shadow: none;
}
.cinema-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2-5) var(--space-4);
  box-shadow: inset 0 -0.5px 0 var(--stroke-2);
  flex: none;
}
.cinema-header-left,
.cinema-header-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.cinema-header-left strong {
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
}
.theater-scene-rail {
  flex: none;
  padding: var(--space-2) var(--space-4);
  box-shadow: inset 0 0.5px 0 var(--stroke-1);
  background: rgb(var(--surface-base));
  overflow-x: auto;
}
.theater-jump-pills {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
}
.single-player-body {
  flex: 1;
  min-height: 0;
  display: flex;
}
.single-player-body :deep(.program-monitor) {
  flex: 1;
}

/* ── Read-Only Debug Timeline Drawer (Hidden by Default) ── */
.debug-timeline-drawer {
  height: var(--editor-timeline-height);
  flex: none;
  display: flex;
  flex-direction: column;
}
.debug-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 30px;
  padding: 0 var(--space-3);
  box-shadow: inset 0 -0.5px 0 var(--stroke-1);
  background: rgb(var(--editor-panel-raised));
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  flex: none;
}
.debug-drawer-body {
  flex: 1;
  min-height: 0;
  opacity: 0.92;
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
  padding-inline: var(--space-3);
  box-shadow: inset 0 -0.5px 0 var(--stroke-1);
  background: rgb(var(--editor-panel-raised));
}
.agent-dock-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
  color: rgb(var(--text-1));
}
.agent-tab-icon {
  color: rgb(var(--editor-accent));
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
  height: 6px;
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
.editor-side.drawer {
  right: 0;
  width: min(400px, 92%);
}
</style>
