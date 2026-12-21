<script setup lang="ts">
import type {
  ResolvedStructureChapter,
  ResolvedStructureScene,
  TimelineChip,
  TimelineReferenceTarget,
  VideoAgentActivityEvent,
} from '@emperor/core/editing'
import { resolveCanvasSize } from '@emperor/core/editing'
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import type { ResourcePlacement } from '@emperor/core/api'
import { Send, Unlink } from 'lucide-vue-next'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import { triggerLiquidGlassSweep } from '../ui/liquidGlassKit'
import Modal from '../ui/Modal.vue'
import TextField from '../ui/TextField.vue'
import { useEditingProcessTree } from './useEditingProcessTree'
import type { TodoBoardPayload } from '@emperor/core/runtime-contract'
import type { BridgeContinuitySummary } from '../../conversation/types'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import Button from '../ui/Button.vue'
import {
  EXTERNAL_MCP_STALE_RESET_MS,
  matchesActiveEditorEvent,
} from './editorEventFilter'
import EditorTopBar from './EditorTopBar.vue'
import LibraryChips from './LibraryChips.vue'
import { captureLibraryReferences } from './shotSelection'
import {
  subjects,
  contextFor,
  type DirectorContext,
  type Subject,
} from './director/directorModel'
import AgentActivityIsland, {
  type ActivityFeedEntry,
} from './AgentActivityIsland.vue'
import EditorOfflineRelinkDialog from './EditorOfflineRelinkDialog.vue'
import DisclosureRow from '../ui/DisclosureRow.vue'
import { useSettingsRoute } from '../settings/useSettingsRoute'
import { formatTimecode } from './editingViewModel'
import ProjectManagerModal from './ProjectManagerModal.vue'
import WorkspaceReadinessCard from './WorkspaceReadinessCard.vue'
import WorkspaceOnboardingTour, {
  ONBOARDING_TOUR_STORAGE_KEY,
} from './WorkspaceOnboardingTour.vue'
import { useWorkspaceReadiness } from './useWorkspaceReadiness'
import { sortRecentProjects } from './projectCardFormatting'
import EditorPreview from './EditorPreview.vue'
import FullscreenPlayerHost from './FullscreenPlayerHost.vue'
import FilmStructureTree, {
  type ActivePlayerSlotRect,
  type FullscreenTargetPayload,
} from './FilmStructureTree.vue'
import { pushToast } from '../ui/toasts'
import { onCoreEvent, openPath } from '../../api/backend'
import {
  useEditingWorkspace,
  type MotionWork,
  type RecentVideoProject,
} from './editingStore'
import { handTimelineReferenceTo } from './editorTimelineHandoff'
import { isEditableTarget } from '../../composables/useShortcuts'
import {
  clearEditorAgentFocus,
  editorAgentFocus,
  requestEditorAgentFocus,
} from './editorAgentFocus'

const ProjectArchiveDialog = defineAsyncComponent(
  () => import('./director/ProjectArchiveDialog.vue'),
)
const ObjectReferenceDialog = defineAsyncComponent(
  () => import('./director/ObjectReferenceDialog.vue'),
)
const archiveOpen = ref(false)
const directorContext = ref<DirectorContext>()
const objectWindow = ref<{ start: number; end: number }>()
const objectOptions = computed(() =>
  project.value && objectWindow.value
    ? subjects(project.value, objectWindow.value)
    : [],
)
async function archiveProject(item: RecentVideoProject) {
  if (item.missing || workspace.state.saving || workspace.state.loading) return
  try {
    if (
      workspace.state.projectPath !== item.projectPath &&
      !(await workspace.openProject({ projectPath: item.projectPath }))
    )
      return
    if (
      workspace.state.projectPath !== item.projectPath ||
      workspace.readOnly.value ||
      !workspace.state.project
    )
      throw Error('无法核实所选工程，请重新打开。')
    archiveOpen.value = true
  } catch (cause) {
    pushToast(cause instanceof Error ? cause.message : String(cause), {
      tone: 'error',
    })
  }
}
function openObjects(start: number, end: number) {
  workspace.state.playing = false
  objectWindow.value = { start, end }
}
function chooseObject(subject: Subject) {
  const session = workspace.state.sessionId,
    window = objectWindow.value
  if (
    !session ||
    !window ||
    !project.value ||
    !objectOptions.value.some((o) => o === subject)
  )
    return
  directorContext.value = contextFor(
    session,
    project.value.revision,
    subject,
    window,
  )
  objectWindow.value = undefined
  fullscreenOpen.value = false
  chatOpen.value = true
  requestEditorAgentFocus('composer', session)
}
const EditorAgentDock = defineAsyncComponent(
  () => import('./EditorAgentDock.vue'),
)
const ExternalAgentAuthModal = defineAsyncComponent(
  () => import('./ExternalAgentAuthModal.vue'),
)

const workspace = useEditingWorkspace()
const settingsRoute = useSettingsRoute()
const {
  readiness,
  externalPluginsOverview,
  refresh: refreshReadiness,
  changeWorkspaceDir,
} = useWorkspaceReadiness()
const filmTree = ref<InstanceType<typeof FilmStructureTree> | null>(null)
const CreativeLibrary = defineAsyncComponent(
  () => import('./CreativeLibrary.vue'),
)
const libraryOpen = ref(false)
const managerOpen = ref(false)
const tourOpen = ref(false)
const externalAuthOpen = ref(false)
let promptedExternalAuth = false

watch(
  () =>
    [
      externalPluginsOverview.value?.shouldPromptFirstRunAuth,
      tourOpen.value,
    ] as const,
  ([shouldPrompt, isTourOpen]) => {
    if (shouldPrompt && !isTourOpen && !promptedExternalAuth) {
      promptedExternalAuth = true
      externalAuthOpen.value = true
    }
  },
  { immediate: true },
)
const blankPrompt = ref('')
const blankSubmitting = ref(false)

async function locateLibraryPlacement(row: ResourcePlacement) {
  if (
    workspace.state.project?.projectId !== row.projectId ||
    workspace.state.projectPath !== row.projectPath
  ) {
    const opened = await workspace.openProject({ projectPath: row.projectPath })
    if (!opened) throw new Error('未能打开素材所在的工程。')
  }
  if (workspace.state.readOnlySnapshot) {
    if (workspace.state.readOnlySnapshot.project.projectId === row.projectId)
      return
    throw new Error('此路径对应的工程已更换。')
  }
  if (workspace.state.project?.projectId !== row.projectId)
    throw new Error('此路径对应的工程已更换。')
  workspace.selectView('live')
  await nextTick()
  if (
    !filmTree.value ||
    !workspace.displayProject.value?.assets.some(
      (asset) => asset.id === row.assetId,
    )
  ) {
    throw new Error('工程里的素材位置已变化，请重新打开资源库。')
  }
  if (row.use) {
    const found = await filmTree.value.focusAssetUse(row.use.id, row.sceneId)
    if (!found) throw new Error('该使用位置已变更，请重新打开资源库查看。')
    return
  }
  await filmTree.value.showMediaFile(row.assetId)
}
const preview = ref<InstanceType<typeof EditorPreview> | null>(null)
function captureFrame() {
  if (!preview.value) throw new Error('播放器尚未就绪。')
  return preview.value.captureFrame()
}

const body = ref<HTMLElement | null>(null)
const chatOpen = ref(true)
const chatPanel = ref<HTMLElement | null>(null)
watch(
  chatPanel,
  (panel, _, onCleanup) => {
    const container = body.value
    if (!panel || !container || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      container.style.setProperty(
        '--editor-chat-height',
        panel.offsetHeight + 'px',
      )
    })
    observer.observe(panel)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' },
)
const agentDock = ref<InstanceType<typeof EditorAgentDock> | null>(null)
const selectedTarget = ref<TimelineReferenceTarget | null>(null)
const taskBoard = ref<TodoBoardPayload | null>(null)
function receiveTodo(sessionId: string, board: TodoBoardPayload | null) {
  if (sessionId === workspace.state.sessionId) taskBoard.value = board
}
const bridgeContinuity = ref<BridgeContinuitySummary | null>(null)
function receiveContinuity(
  sessionId: string,
  summary: BridgeContinuitySummary | null,
) {
  if (sessionId === workspace.state.sessionId) bridgeContinuity.value = summary
}
const delivery = ref<{
  runId: string
  exportPath: string
  revision?: number
} | null>(null)
const deliveryOpen = ref(false)
const deliveryUrl = useMediaAddress(() =>
  delivery.value
    ? editingMediaTarget(workspace.state.sessionId, delivery.value.exportPath)
    : null,
)
watch(
  () => delivery.value?.runId,
  (id) => {
    deliveryOpen.value = Boolean(id)
    if (id) workspace.state.playing = false
  },
)
const analysisProgress = ref<{ assetId: string; percent: number } | null>(null)
const processTree = useEditingProcessTree(
  () => workspace.state.sessionId,
  () => workspace.state.project?.projectId,
  () => workspace.state.view,
  () =>
    workspace.state.view === 'draft' ? workspace.state.draft?.runId : undefined,
  () =>
    workspace.state.view === 'draft'
      ? workspace.state.draft?.generation
      : workspace.state.project?.revision,
)
const seenActivity = new Set<string>()

watch(
  () => workspace.state.sessionId,
  (id) => {
    analysisProgress.value = null
    if (id) void workspace.setPreviewQuality().catch(() => undefined)
  },
  { immediate: true },
)

const coverRevision = ref(0)
const fullscreenOpen = ref(false)
const fullscreenTarget = ref<FullscreenTargetPayload | null>(null)
const activePlayerNodeId = ref<string | null>(null)
const activeSlotRect = ref<ActivePlayerSlotRect | null>(null)
const agentActivity = ref<VideoAgentActivityEvent | null>(null)
const activityFeed = ref<ActivityFeedEntry[]>([])
let activityClearTimer: ReturnType<typeof setTimeout> | null = null

const page = ref<HTMLElement | null>(null)

const project = computed(() => workspace.state.project)

const playerMode = computed<'hidden' | 'in-node' | 'fullscreen'>(() => {
  if (fullscreenOpen.value) return 'fullscreen'
  if (activePlayerNodeId.value && activeSlotRect.value) return 'in-node'
  return 'hidden'
})

const fullscreenTitle = computed(() => {
  if (fullscreenTarget.value?.title) return fullscreenTarget.value.title
  return project.value?.name ?? '成片总览'
})

const fullscreenSpec = computed(() => {
  const size = resolveCanvasSize(workspace.displayProject.value?.canvas)
  return `${size.aspectRatio} · ${size.height}P`
})

watch(
  [() => workspace.state.sessionId, () => workspace.state.project?.projectId],
  () => {
    directorContext.value = undefined
    objectWindow.value = undefined
    archiveOpen.value = false
    fullscreenOpen.value = false
    fullscreenTarget.value = null
    activePlayerNodeId.value = null
    activeSlotRect.value = null
    agentActivity.value = null
    activityFeed.value = []
    selectedTarget.value = null
    taskBoard.value = null
    bridgeContinuity.value = null
    delivery.value = null
    seenActivity.clear()
  },
)
watch(
  () => workspace.state.view,
  () => {
    selectedTarget.value = null
  },
)

const saveLabel = computed(() => {
  if (workspace.state.readOnlySnapshot) return '只读查看'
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
      : '空白工作台 · 导入后自动建项'
})

function openFullscreen(target: FullscreenTargetPayload): void {
  selectedTarget.value = null
  fullscreenTarget.value = target
  fullscreenOpen.value = true
  activePlayerNodeId.value = null
  if (typeof target.end === 'number' && target.end > target.start) {
    workspace.auditionRange(target.start, target.end)
  } else {
    workspace.setPlayhead(target.start)
    void nextTick(() => {
      if (!workspace.state.playing) void preview.value?.togglePlayback()
    })
  }
}

function openFullscreenFromCurrentNode(): void {
  openFullscreen({
    id: activePlayerNodeId.value ?? 'root',
    title: project.value?.name ?? '成片总览',
    start: workspace.state.playhead,
  })
}

function closeFullscreen(): void {
  fullscreenOpen.value = false
}

function referenceCurrentFullscreenTarget(): void {
  const cur = fullscreenTarget.value
  if (cur?.id && cur.id !== 'root') {
    if (cur.end !== undefined && cur.end > cur.start) {
      addTreeReference({ kind: 'range', start: cur.start, end: cur.end })
      fullscreenOpen.value = false
      return
    }
  }
  const duration = workspace.layout.value.totalDuration
  if (duration <= 0) return
  const playhead = Math.max(0, Math.min(workspace.state.playhead, duration))
  addTreeReference({
    kind: 'range',
    start: Math.max(0, playhead - 2),
    end: Math.min(duration, playhead + 2),
  })
  fullscreenOpen.value = false
}

function refreshSceneRationale(scene: ResolvedStructureScene): void {
  addTreeReference({ kind: 'scene', id: scene.id })
}

function playTreeRoot(seekTime?: number): void {
  selectedTarget.value = null
  if (delivery.value && seekTime === undefined) {
    deliveryOpen.value = true
    return
  }
  if (fullscreenOpen.value) {
    openFullscreen({
      id: 'root',
      title: project.value?.name ?? '成片总览',
      start: typeof seekTime === 'number' ? seekTime : 0,
    })
    return
  }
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

function playTreeChapter(
  chapter: ResolvedStructureChapter,
  seekTime?: number,
): void {
  selectedTarget.value = null
  const startAt =
    typeof seekTime === 'number'
      ? Math.max(chapter.start, Math.min(chapter.end - 0.1, seekTime))
      : chapter.start
  if (fullscreenOpen.value) {
    openFullscreen({
      id: chapter.id,
      title: `${chapter.code} · ${chapter.title}`,
      start: startAt,
      end: chapter.end,
    })
    return
  }
  if (activePlayerNodeId.value === chapter.id && typeof seekTime !== 'number') {
    void preview.value?.togglePlayback()
    return
  }
  activePlayerNodeId.value = chapter.id
  workspace.auditionRange(startAt, chapter.end)
}

function playTreeScene(scene: ResolvedStructureScene, seekTime?: number): void {
  selectedTarget.value = null
  if (scene.status === 'empty') return
  const startAt =
    typeof seekTime === 'number'
      ? Math.max(scene.start, Math.min(scene.end - 0.1, seekTime))
      : scene.start
  if (fullscreenOpen.value) {
    openFullscreen({
      id: scene.id,
      title: `${scene.code} · ${scene.title}`,
      start: startAt,
      end: scene.end,
    })
    return
  }
  if (activePlayerNodeId.value === scene.id && typeof seekTime !== 'number') {
    void preview.value?.togglePlayback()
    return
  }
  activePlayerNodeId.value = scene.id
  workspace.auditionRange(startAt, scene.end)
}

function playTreeRange(
  id: string,
  title: string,
  start: number,
  end: number,
): void {
  selectedTarget.value = null
  if (fullscreenOpen.value) {
    openFullscreen({ id, title, start, end })
    return
  }
  activePlayerNodeId.value = id
  workspace.auditionRange(start, end)
}

function handleSlotRectChange(rect: ActivePlayerSlotRect | null): void {
  activeSlotRect.value = rect
}

function startCoverChat(): void {
  if (!chatOpen.value) chatOpen.value = true
  requestEditorAgentFocus('composer', workspace.state.sessionId)
}

function viewCoverFromChat(setId: string): void {
  addTreeReference({ kind: 'cover', id: setId })
}

function addTreeReference(target: TimelineReferenceTarget): void {
  selectedTarget.value = null
  const chip = workspace.timelineReference(target)
  if (chip) addTimelineReference(chip)
}

function addTimelineReference(reference: TimelineChip): void {
  const sessionId = workspace.state.sessionId
  if (!sessionId) return
  if (!chatOpen.value) chatOpen.value = true
  handTimelineReferenceTo(sessionId, reference)
  requestEditorAgentFocus('composer')
}

let unsubscribe: (() => void) | undefined
let focusRequest = 0

async function focusAgentTarget(data: Record<string, unknown>): Promise<void> {
  const quality = data.previewQuality
  if (
    quality === 'auto' ||
    quality === 540 ||
    quality === 720 ||
    quality === 1080
  ) {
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
  if (typeof data.useId === 'string') {
    if (
      typeof data.projectId !== 'string' ||
      data.projectId !== project.value?.projectId
    )
      return
    if (typeof data.runId === 'string' && typeof data.generation === 'number') {
      await workspace.refreshDraft(sessionId, {
        runId: data.runId,
        generation: data.generation,
      })
      if (
        request !== focusRequest ||
        workspace.state.sessionId !== sessionId ||
        !workspace.focusDraftGeneration(data.runId, data.generation)
      )
        return
    } else {
      await workspace.refreshFromDisk(sessionId)
      if (
        request !== focusRequest ||
        workspace.state.sessionId !== sessionId ||
        workspace.state.project?.revision !== data.revision
      )
        return
      workspace.selectView('live')
    }
    await nextTick()
    if (request === focusRequest && workspace.state.sessionId === sessionId)
      await filmTree.value?.focusAssetUse(data.useId)
    return
  }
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
    !matchesActiveEditorEvent(
      data,
      workspace.state.sessionId,
      project.value?.projectId,
    )
  )
    return
  if (data.event === 'video_agent_activity') {
    const act = data as unknown as VideoAgentActivityEvent
    if (act.projectId && act.projectId !== project.value?.projectId) return
    if (act.callId) {
      const key = JSON.stringify([
        act.source,
        act.turnId ?? act.turn,
        act.callId,
        act.phase,
      ])
      if (seenActivity.has(key)) return
      seenActivity.add(key)
      if (seenActivity.size > 1024)
        seenActivity.delete(seenActivity.values().next().value!)
    }
    if (act.phase === 'start' && act.toolName === 'video_transcribe')
      analysisProgress.value = null
    agentActivity.value = act
    const origin: 'in_app' | 'external_mcp' =
      act.origin === 'external_mcp' || act.source === 'external_mcp'
        ? 'external_mcp'
        : 'in_app'
    const entryId = act.callId || `${act.toolName}:${act.timestamp}`
    const nextEntry: ActivityFeedEntry = {
      id: entryId,
      agentLabel: act.agentLabel,
      origin,
      actionLabel: act.actionLabel,
      visualEffect: act.visualEffect,
      phase: act.phase,
      isError: act.isError,
      time: act.time,
      revisionAfter: act.revisionAfter,
      timestamp: act.timestamp,
    }
    const existingIdx = activityFeed.value.findIndex((e) => e.id === entryId)
    if (existingIdx >= 0) {
      const updated = [...activityFeed.value]
      updated[existingIdx] = nextEntry
      activityFeed.value = updated
    } else {
      activityFeed.value = [nextEntry, ...activityFeed.value].slice(0, 16)
    }
    if (activityClearTimer) clearTimeout(activityClearTimer)
    if (act.phase === 'done') {
      activityClearTimer = setTimeout(() => {
        if (agentActivity.value?.timestamp === act.timestamp) {
          agentActivity.value = null
        }
      }, 1800)
    } else if (act.phase === 'start' && origin === 'external_mcp') {
      // U3 safety fallback: if an external stdio client is hard-killed (SIGKILL) and
      // misses its end event, auto-reset Activity Island instead of spinning forever.
      activityClearTimer = setTimeout(() => {
        if (
          agentActivity.value?.timestamp === act.timestamp &&
          agentActivity.value?.phase === 'start'
        ) {
          agentActivity.value = null
        }
      }, EXTERNAL_MCP_STALE_RESET_MS)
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
  } else if (data.event === 'video_export_job') {
    if (data.status === 'succeeded') {
      const outputSuffix =
        typeof data.output_path === 'string'
          ? ' · ' + data.output_path.split(/[\\/]/).at(-1)
          : ''
      const sweepOrigin =
        page.value?.querySelector('[data-testid="editor-export"]') ??
        page.value?.querySelector('[data-testid="activity-island-trigger"]')
      triggerLiquidGlassSweep(sweepOrigin, () => {
        pushToast('外部 Agent 已导出成片' + outputSuffix, { tone: 'ok' })
      })
    } else if (data.status === 'failed' || data.status === 'interrupted')
      pushToast('外部 Agent 导出失败', { tone: 'error' })
  } else if (
    data.event === 'video_project_analysis' &&
    typeof data.asset_id === 'string' &&
    typeof data.progress === 'number'
  ) {
    analysisProgress.value = {
      assetId: data.asset_id,
      percent: Math.round(Math.max(0, Math.min(100, data.progress))),
    }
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

function shouldShowOnboardingTour(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false
    return localStorage.getItem(ONBOARDING_TOUR_STORAGE_KEY) !== 'done'
  } catch {
    return false
  }
}

async function bootstrapInitialProject(): Promise<void> {
  await workspace.refreshRecentProjects().catch(() => undefined)
  if (
    workspace.state.project ||
    workspace.state.readOnlySnapshot ||
    workspace.state.loading
  ) {
    return
  }
  const candidates = sortRecentProjects(
    workspace.state.recentProjects,
    'recent',
  ).filter((entry) => !entry.missing)
  for (const candidate of candidates) {
    if (workspace.state.project || workspace.state.readOnlySnapshot) return
    const opened = await workspace.openRecent(candidate).catch(() => false)
    if (opened) return
  }
}

async function handleDeleteRecent(projectPath: string): Promise<void> {
  const deletingActive = workspace.state.projectPath === projectPath
  await workspace.deleteRecentProject(projectPath)
  if (!deletingActive) return
  const remaining = sortRecentProjects(
    workspace.state.recentProjects,
    'recent',
  ).filter((entry) => !entry.missing && entry.projectPath !== projectPath)
  for (const next of remaining) {
    const opened = await workspace.openRecent(next).catch(() => false)
    if (opened) return
  }
  workspace.closeProject()
}

function focusLibraryPrompt() {
  libraryOpen.value = false
  chatOpen.value = true
  if (project.value)
    requestEditorAgentFocus('composer', undefined, {
      sessionId: workspace.state.sessionId,
    })
  else requestEditorAgentFocus('setup')
}

async function submitBlankPrompt(): Promise<void> {
  const prompt = blankPrompt.value.trim()
  if (!prompt || blankSubmitting.value) return
  const pending = captureLibraryReferences(undefined)
  blankSubmitting.value = true
  try {
    const created = await workspace.createProject()
    if (!created || !workspace.state.sessionId) return
    pending.moveTo(workspace.state.sessionId)
    blankPrompt.value = ''
    if (!chatOpen.value) chatOpen.value = true
    requestEditorAgentFocus('composer', undefined, {
      sessionId: workspace.state.sessionId,
      prompt,
      autoSend: true,
    })
  } finally {
    blankSubmitting.value = false
  }
}

onMounted(() => {
  window.addEventListener('focus', refreshLinkedMediaOnFocus)
  unsubscribe = onCoreEvent(handleCoreEvent)
  if (shouldShowOnboardingTour()) tourOpen.value = true
  void bootstrapInitialProject()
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
  if (!workspace.state.project && !(await workspace.createProject())) return
  const hadStructure = Boolean(workspace.state.project?.structure)
  const origin = workspace.captureProject()
  try {
    const assets = await workspace.importAssets()
    if (workspace.isCurrent(origin)) {
      await workspace.probeAssets(assets, origin, true)
      if (!hadStructure && assets.length > 0 && workspace.state.sessionId) {
        if (!chatOpen.value) chatOpen.value = true
        const names = assets
          .slice(0, 4)
          .map((a) => a.displayName)
          .join('、')
        const extraCount =
          assets.length > 4 ? `等共 ${assets.length} 个素材` : ''
        requestEditorAgentFocus('composer', undefined, {
          sessionId: workspace.state.sessionId,
          prompt: `我刚导入了素材（${names}${extraCount}）。请先阅读素材内容，向我总结视频要点并给出 2~3 个剪辑方向选项让我确认，确认后再落盘全局大纲与思路并按幕推进。`,
          autoSend: true,
        })
      }
    }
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
  if (objectWindow.value || archiveOpen.value) return
  if (event.key === 'Escape') {
    if (fullscreenOpen.value) {
      event.preventDefault()
      closeFullscreen()
      return
    }
    if (preview.value?.isFullscreen?.()) {
      event.preventDefault()
      preview.value.exitFullscreen()
      return
    }
  }
  if (
    document.querySelector('[aria-modal="true"], dialog[open], [role="menu"]')
  )
    return

  const target =
    event.target instanceof Element ? event.target : document.activeElement
  if (
    isEditableTarget(target) ||
    target?.closest('[contenteditable]:not([contenteditable="false"])')
  )
    return

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
    if (chatPanel.value?.contains(target)) return
    event.preventDefault()
    if (!workspace.readOnly.value) {
      void (event.shiftKey ? workspace.redo() : workspace.undo()).catch(
        () => undefined,
      )
    }
    return
  }

  if (
    event.code === 'Space' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  ) {
    if (target?.closest('button, input, textarea, select, #editor-chat-panel'))
      return
    event.preventDefault()
    if (!event.repeat) {
      if (delivery.value && !fullscreenOpen.value) {
        deliveryOpen.value = true
        return
      }
      if (!activePlayerNodeId.value && !fullscreenOpen.value) {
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
      page.value
        ?.querySelector<HTMLElement>('[data-testid="blank-workspace-input"]')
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
      :project-path="workspace.state.projectPath"
      :recent-projects="workspace.state.recentProjects"
      :loading="workspace.state.loading"
      :save-label="saveLabel"
      @cover-chat="startCoverChat"
      @open-library="libraryOpen = true"
      @create-project="() => void workspace.createProject()"
      @open-folder="workspace.openFolder"
      @open-recent="workspace.openRecent"
      @open-manager="managerOpen = true"
      @import="importMedia"
      @rename="(name) => void workspace.renameProject({ name })"
    >
      <template #center>
        <AgentActivityIsland
          :activity="agentActivity"
          :feed="activityFeed"
          :todo-board="taskBoard"
          :continuity="bridgeContinuity"
          :save-label="saveLabel"
          :can-undo="
            Boolean(project) &&
            workspace.state.canUndo &&
            !workspace.readOnly.value
          "
          :has-draft="Boolean(workspace.state.draft)"
          :draft-view="workspace.state.view === 'draft'"
          @seek="(time) => workspace.applyAgentFocus({ time })"
          @toggle-view="(view) => workspace.selectView(view)"
          @open-mcp="settingsRoute.openSettings('acp')"
        />
      </template>
    </EditorTopBar>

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
      <DisclosureRow
        :glass="false"
        v-model:open="readonlyAssetsOpen"
        title="工程素材"
      >
        <ul>
          <li
            v-for="asset in workspace.state.readOnlySnapshot.project.assets"
            :key="asset.id"
          >
            {{ asset.displayName }} · {{ asset.path }}
          </li>
        </ul>
      </DisclosureRow>
      <DisclosureRow :glass="false" title="时间线片段">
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
      <DisclosureRow :glass="false" title="工程字幕">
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
      <Button @click="managerOpen = true">切换其他项目</Button>
      <p v-if="workspace.state.error" role="alert">
        {{ workspace.state.error }}
      </p>
    </section>

    <div
      v-else
      :key="
        project ? `${workspace.state.sessionId}:${project.projectId}` : 'blank'
      "
      class="editor-workspace"
    >
      <div v-if="workspace.state.error" class="editor-error" role="alert">
        <span>{{ workspace.state.error }}</span>
        <Button
          v-if="project"
          type="button"
          size="sm"
          variant="ghost"
          @click="reloadProject"
        >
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
        v-if="
          project &&
          !workspace.readOnly.value &&
          workspace.offlineLinkedAssets.value.length
        "
        class="editor-offline-bar"
      >
        <div class="editor-offline-message" role="status">
          <Unlink :size="14" aria-hidden="true" />
          还有 {{ workspace.offlineLinkedAssets.value.length }} 个原片离线
        </div>
        <Button size="sm" @click="workspace.openOfflineRelink()"
          >重新链接</Button
        >
      </div>
      <EditorOfflineRelinkDialog v-if="workspace.state.offlineRelink" />

      <div ref="body" class="editor-body">
        <div class="editor-stage" data-testid="editor-stage">
          <div class="workbench-panel tree-panel">
            <WorkspaceReadinessCard
              v-if="!project"
              :readiness="readiness"
              :loading="workspace.state.loading"
              blank-workspace
              @import-media="importMedia"
              @open-folder="workspace.openFolder"
              @open-settings="(sec) => void settingsRoute.openSettings(sec)"
              @authorize-external-agents="externalAuthOpen = true"
              @change-workspace-dir="() => void changeWorkspaceDir()"
              @replay-tour="tourOpen = true"
            />
            <FilmStructureTree
              v-else
              ref="filmTree"
              :activity="agentActivity"
              :process="processTree"
              :analysis-progress="analysisProgress"
              :active-player-node-id="
                fullscreenOpen ? null : activePlayerNodeId
              "
              :fullscreen-active-node-id="
                fullscreenOpen ? (fullscreenTarget?.id ?? 'root') : null
              "
              :cover-revision="coverRevision"
              @play-root="playTreeRoot"
              @play-chapter="playTreeChapter"
              @play-scene="playTreeScene"
              @play-range="playTreeRange"
              @select-motion="selectedTarget = $event"
              @open-fullscreen="openFullscreen"
              @reference-objects="openObjects"
              @add-reference="addTreeReference"
              @refresh-rationale="refreshSceneRationale"
              @undo-diff="() => void workspace.undo().catch(() => undefined)"
              @import-media="importMedia"
              @cover-chat="startCoverChat"
              @slot-rect-change="handleSlotRectChange"
            >
              <template #empty-state>
                <WorkspaceReadinessCard
                  :readiness="readiness"
                  :loading="workspace.state.loading"
                  @import-media="importMedia"
                  @open-folder="workspace.openFolder"
                  @open-settings="(sec) => void settingsRoute.openSettings(sec)"
                  @authorize-external-agents="externalAuthOpen = true"
                  @change-workspace-dir="() => void changeWorkspaceDir()"
                  @replay-tour="tourOpen = true"
                />
              </template>
              <template #in-node-player>
                <!-- Single Zero-Remount EditorPreview across hidden / in-node / fullscreen cinema -->
                <FullscreenPlayerHost
                  :mode="playerMode"
                  :slot-rect="activeSlotRect"
                  :title="fullscreenTitle"
                  :spec="fullscreenSpec"
                  :playing="workspace.state.playing"
                  @close="closeFullscreen"
                  @objects="
                    openObjects(
                      workspace.state.playhead,
                      workspace.state.playhead + 0.001,
                    )
                  "
                  @reference="referenceCurrentFullscreenTarget"
                >
                  <EditorPreview
                    ref="preview"
                    :compact="playerMode === 'in-node'"
                    :cinema-hosted="playerMode === 'fullscreen'"
                    @open-cinema="openFullscreenFromCurrentNode"
                  />
                </FullscreenPlayerHost>
              </template>
            </FilmStructureTree>
          </div>
        </div>

        <section
          ref="chatPanel"
          v-show="chatOpen"
          id="editor-chat-panel"
          class="editor-chat"
          aria-label="剪辑对话"
          data-testid="editor-agent-only-dock"
        >
          <EditorAgentDock
            v-if="project"
            ref="agentDock"
            :director-context="directorContext"
            @remove-context="directorContext = undefined"
            :capture-frame="captureFrame"
            :session-id="workspace.state.sessionId"
            :selected-target="selectedTarget"
            :external-activity="agentActivity"
            :latest-feed-entry="activityFeed[0] ?? null"
            @todo="receiveTodo"
            @continuity="receiveContinuity"
            @delivery="delivery = $event"
            @ask-pending="chatOpen = true"
            @view-cover="viewCoverFromChat"
            @import-media="importMedia"
          />
          <form
            v-else
            class="blank-composer"
            data-glass-host=""
            data-testid="blank-workspace-composer"
            @submit.prevent="submitBlankPrompt"
          >
            <LiquidGlassLayer preset="card" />
            <div class="blank-chips">
              <LibraryChips :disabled="blankSubmitting" />
            </div>
            <TextField
              v-model="blankPrompt"
              embedded
              class="blank-composer-field"
              placeholder="告诉 Cutroom Agent 你想剪什么，发送后自动新建项目…"
              aria-label="剪辑指令"
              data-testid="blank-workspace-input"
              :disabled="blankSubmitting || workspace.state.loading"
            />
            <Button
              type="submit"
              size="sm"
              variant="primary"
              data-testid="blank-workspace-send"
              :disabled="
                !blankPrompt.trim() ||
                blankSubmitting ||
                workspace.state.loading
              "
            >
              <Send :size="14" aria-hidden="true" />
              发送
            </Button>
          </form>
        </section>
      </div>
    </div>
    <ProjectArchiveDialog v-if="archiveOpen" v-model:open="archiveOpen" />
    <ObjectReferenceDialog
      v-if="objectWindow"
      :items="objectOptions"
      @pick="chooseObject"
      @close="objectWindow = undefined"
    />
    <ProjectManagerModal
      @archive-recent="archiveProject"
      v-model:open="managerOpen"
      :projects="workspace.state.recentProjects"
      :active-project-path="workspace.state.projectPath"
      :loading="workspace.state.loading"
      :error="workspace.state.error"
      @create="() => void workspace.createProject()"
      @open-folder="workspace.openFolder"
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
      @delete-recent="(item) => void handleDeleteRecent(item.projectPath)"
    />
    <WorkspaceOnboardingTour v-model:open="tourOpen" />
    <ExternalAgentAuthModal
      v-model:open="externalAuthOpen"
      :overview="externalPluginsOverview"
      @installed="void refreshReadiness()"
      @dismissed="void refreshReadiness()"
    />
    <CreativeLibrary
      v-if="libraryOpen"
      :session-id="project ? workspace.state.sessionId : undefined"
      @handoff="focusLibraryPrompt"
      :locate="locateLibraryPlacement"
      @close="libraryOpen = false"
    />
    <Modal
      v-if="delivery"
      v-model:open="deliveryOpen"
      title="新成片"
      :width="960"
    >
      <template v-if="deliveryOpen">
        <video
          v-if="deliveryUrl.url.value"
          class="delivered-film"
          :src="deliveryUrl.url.value"
          controls
          autoplay
          playsinline
          @error="deliveryUrl.failed"
          @loadeddata="deliveryUrl.loaded"
        />
        <p v-else role="status">
          {{ deliveryUrl.failure.value || '正在读取新成片…' }}
        </p>
      </template>
      <template #footer
        ><Button size="sm" @click="agentDock?.restoreFilm(delivery.runId)"
          >恢复开工前版本</Button
        ></template
      >
    </Modal>
  </main>
</template>

<style scoped>
.readonly-inspection {
  margin-top: calc(var(--editor-topbar-h) + var(--space-3));
  padding: var(--space-6);
  overflow: auto;
}
.readonly-inspection h2 {
  font: var(--weight-semibold) var(--type-title) var(--font-sans);
  margin-bottom: var(--space-2);
}
.readonly-inspection :deep(.ds-disclosure) {
  margin: var(--space-3) 0;
}
.editor-page {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  background: rgb(var(--editor-canvas));
  background-image:
    radial-gradient(
      620px 360px at 16% 10%,
      rgb(var(--editor-accent) / 0.1),
      transparent 72%
    ),
    radial-gradient(
      560px 340px at 86% 14%,
      rgb(var(--tone-violet) / 0.09),
      transparent 72%
    ),
    radial-gradient(
      640px 320px at 50% 96%,
      rgb(var(--tone-cyan) / 0.08),
      transparent 74%
    ),
    radial-gradient(rgb(var(--text-3) / 0.18) 1px, transparent 1px);
  background-size:
    100% 100%,
    100% 100%,
    100% 100%,
    24px 24px;
  color: rgb(var(--editor-text));
}
.editor-workspace {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}
.editor-offline-bar {
  position: relative;
  z-index: var(--z-raised);
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-3-5);
  margin: calc(var(--editor-topbar-h) + var(--space-3)) var(--space-3)
    var(--space-1-5);
  box-shadow: inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.25);
  border-radius: var(--r-full);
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
  margin: 0;
}
.editor-error {
  position: relative;
  z-index: var(--z-raised);
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-2-5);
  min-height: 34px;
  margin: calc(var(--editor-topbar-h) + var(--space-3)) var(--space-3) 0;
  padding: var(--space-1) var(--space-3-5);
  border-radius: var(--r-full);
  box-shadow: inset 0 0 0 0.5px rgb(var(--error) / 0.25);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  font-size: var(--fs-xxxs);
}
.editor-error span {
  flex: 1;
}
.editor-stage {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.workbench-panel {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  box-shadow: none;
  border-radius: 0;
  background: transparent;
}
.tree-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.editor-chat {
  position: absolute;
  z-index: var(--z-raised);
  bottom: var(--space-2);
  left: 50%;
  transform: translateX(-50%);
  width: min(670px, calc(100% - var(--space-4)));
  min-width: 0;
  max-height: min(43dvh, 360px);
  display: flex;
  flex-direction: column;
}
.blank-composer {
  flex-wrap: wrap;
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--r-xl);
  background: rgb(var(--composer-fill));
  box-shadow: var(--composer-edge);
}
.blank-chips {
  display: flex;
  gap: var(--space-1);
  flex-wrap: wrap;
  flex-basis: 100%;
}
.blank-chips:empty {
  display: none;
}
.blank-composer:focus-within {
  outline: 2px solid rgb(var(--focus-ring) / 0.6);
}
.blank-composer-field {
  flex: 1;
  min-width: 0;
}
.delivered-film {
  width: 100%;
  max-height: 68vh;
  object-fit: contain;
  background: rgb(var(--editor-stage));
}
</style>
