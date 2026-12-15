<script setup lang="ts">
import {
  referenceMessage,
  type DirectorContext,
} from './director/directorModel'
import { isEmptyDraft } from '../chat/composerDraft'
import { writableReferences } from '../composer/editor/referenceText'
import type { AttachmentRef, MessageReference } from '../../types'
/** Project-scoped editing controls around the shared conversation. */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  watch,
} from 'vue'
import { EDITING_AGENT_NAME } from '../../../../shared/app-brand'
import {
  History,
  FolderPlus,
  MessageSquarePlus,
  Palette,
  X,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import Chip from '../ui/Chip.vue'
import MenuItem from '../ui/MenuItem.vue'
import ChatTimeline from '../conversation/ChatTimeline.vue'
import {
  createLinkStatusSource,
  LINK_STATUS_KEY,
} from '../conversation/parts/linkStatus'
import TakeoverSeat from '../conversation/takeover/TakeoverSeat.vue'
import {
  activeTakeover,
  isTakeoverMinimized,
} from '../conversation/takeover/takeoverModel'
import { invokeCore, onCoreEvent } from '../../api/backend'
import { core } from '../../api/http'
import { useAppContext } from '../../composables/useAppContext'
import { useModelAccess } from '../../composables/useModelAccess'
import { useSessionConversation } from '../../composables/useSessionConversation'
import { useSettingsRoute } from '../settings/useSettingsRoute'
import {
  useEditingWorkspace,
  type TimelineReferenceTarget,
} from './editingStore'
import ComposerCard from '../composer/ComposerCard.vue'
import { activateModelEntry, setModelReasoningEffort } from '../../api/model'
import { applyModelConfig } from '../../model/applyModelConfig'
import EditorPrecisionRun from './EditorPrecisionRun.vue'
import EditorTurnConversation from './EditorTurnConversation.vue'
import EditingPermissionPicker from './EditingPermissionPicker.vue'
import {
  getMotionStyleById,
  prependMotionStyleDirective,
  type MotionStyleItem,
} from './motionStyleCatalog'
import {
  removeSelectedMotionStyle,
  selectedMotionStyleIdsFor,
} from './motionStyleSelection'
import Modal from '../ui/Modal.vue'
import type { TodoBoardPayload } from '@emperor/core/runtime-contract'
import type { VideoAgentActivityEvent } from '@emperor/core/editing'
import type { BridgeContinuitySummary } from '../../conversation/types'
import { resolveExternalMcpIdentity } from '../../model/mcpClientIdentity'
import type { ActivityFeedEntry } from './AgentActivityIsland.vue'
import {
  isEditing,
  type EditRunAction,
  type EditRunStatus,
} from './editorPrecisionRun'
import { confirm } from '../ui/confirm'
import { clearEditorAgentFocus, editorAgentFocus } from './editorAgentFocus'
import {
  editorTimelineHandoff,
  takeTimelineReferences,
} from './editorTimelineHandoff'
import type { CommandInvocationResult } from '@emperor/core/api'
import type {
  ChatSendPayload,
  ControlInteraction,
  ControlPayload,
  SessionContextBreakdown,
} from '../../types'

const emit = defineEmits<{
  delivery: [
    film: { runId: string; exportPath: string; revision?: number } | null,
  ]
  todo: [sessionId: string, board: TodoBoardPayload | null]
  continuity: [sessionId: string, summary: BridgeContinuitySummary | null]
  askPending: []
  'remove-context': []
  viewCover: [setId: string]
  importMedia: []
}>()
const props = defineProps<{
  directorContext?: DirectorContext
  selectedTarget?: TimelineReferenceTarget | null
  captureFrame?: () => Promise<File>
  sessionId: string
  externalActivity?: VideoAgentActivityEvent | null
  latestFeedEntry?: ActivityFeedEntry | null
}>()

const ctx = useAppContext()
const access = useModelAccess()
const settingsRoute = useSettingsRoute()
const workspace = useEditingWorkspace()
const selectedMotionStyleIds = computed(() =>
  selectedMotionStyleIdsFor(props.sessionId),
)
const selectedMotionStyles = computed<MotionStyleItem[]>(() =>
  selectedMotionStyleIds.value
    .map((id) => getMotionStyleById(id))
    .filter((item): item is MotionStyleItem => item !== undefined),
)
function removeMotionStyle(id: string): void {
  removeSelectedMotionStyle(props.sessionId, id)
}
const conversation = useSessionConversation(() => props.sessionId)
const composer = ref<InstanceType<typeof ComposerCard> | null>(null)
const timeline = ref<InstanceType<typeof ChatTimeline> | null>(null)
const links = createLinkStatusSource(
  (href, sourceMessageId = 'markdown') =>
    core('references.resolve', {
      sessionId: props.sessionId,
      sourceMessageId,
      href,
      label: href,
    }),
  async (reference) => {
    if (!reference.id) return null
    const { url } = await core('files.mediaUrl', {
      source: 'reference',
      sessionId: props.sessionId,
      referenceId: reference.id,
    })
    return { src: url, referenceId: reference.id }
  },
)
provide(LINK_STATUS_KEY, links)
watch(
  () => props.sessionId,
  () => links.refresh(),
  { flush: 'sync' },
)
const control = ref<ControlPayload | null>(null)
const hydratedPending = ref<ControlInteraction | null>(null)
const contextBreakdown = ref<SessionContextBreakdown | null>(null)
const compacting = ref(false)
const sending = ref(false)
const imageGenerating = ref(false)
const stopping = ref(false)
const error = ref('')
const editRun = ref<EditRunStatus | null>(null)
const reviewedConflictPair = ref<string | null>(null)
const editAction = ref<EditRunAction | null>(null)
const actionFailure = ref<{
  runId: string
  action: EditRunAction
  message: string
} | null>(null)
let poll: number | undefined
let polling = false
let statusGeneration = 0
let stopGeneration = 0
let pendingGeneration = 0
let breakdownGeneration = 0
let breakdownTimer: number | undefined
let compactPollTimer: number | undefined
let stopCoreEvents: (() => void) | undefined
let awaitingMessage: {
  sessionId: string
  clientMessageId: string
  accepted: boolean
} | null = null

const running = computed(() => conversation.value?.running.value ?? false)
watch(running, (busy, wasBusy) => {
  if (!busy && wasBusy) {
    links.refresh()
    if (model.value?.authMode === 'external_cli') {
      void access.load({ forceRefresh: false, silent: true })
    }
  }
})
const todoBoard = computed(
  () => conversation.value?.snapshot?.value?.todoBoard ?? null,
)
watch(
  [() => props.sessionId, todoBoard],
  ([sessionId, board]) => emit('todo', sessionId, board),
  { immediate: true },
)
const bridgeContinuity = computed(
  () => conversation.value?.snapshot?.value?.bridgeContinuity ?? null,
)
watch(
  [() => props.sessionId, bridgeContinuity],
  ([sessionId, summary]) => emit('continuity', sessionId, summary),
  { immediate: true },
)
const pending = computed(
  () =>
    ctx.pendingInteractionsBySession[props.sessionId] ??
    hydratedPending.value ??
    null,
)
const takeover = computed(() => activeTakeover(pending.value))
const folded = computed(
  () => pending.value && isTakeoverMinimized(pending.value.id),
)
const composerSeat = ref<HTMLElement | null>(null)
watch(
  () =>
    !folded.value && takeover.value?.kind === 'question'
      ? takeover.value.interaction.id
      : null,
  async (id) => {
    if (!id) return
    emit('askPending')
    await nextTick()
    const card = composerSeat.value?.querySelector<HTMLElement>(
      '[data-takeover="question"] .card[tabindex], [data-takeover="question"] [role="radio"]',
    )
    if (
      card &&
      !document.querySelector('[aria-modal="true"]') &&
      !card.contains(document.activeElement)
    )
      card.focus({ preventScroll: true })
  },
  { immediate: true, flush: 'post' },
)
const model = computed(() => ctx.boot.value?.modelConfig?.current ?? null)
const manualModelOverrideAt = ref(0)
const dismissedUnknownExternalAt = ref(0)

const activeExternalSource = computed(() => {
  const live = props.externalActivity
  if (
    live &&
    (live.origin === 'external_mcp' || live.source === 'external_mcp')
  ) {
    return {
      agentLabel: live.agentLabel,
      timestamp: live.timestamp,
      live: live.phase === 'start',
    }
  }
  const latest = props.latestFeedEntry
  if (
    latest &&
    latest.origin === 'external_mcp' &&
    latest.timestamp > manualModelOverrideAt.value &&
    !running.value &&
    !sending.value
  ) {
    return {
      agentLabel: latest.agentLabel,
      timestamp: latest.timestamp,
      live: latest.phase === 'start',
    }
  }
  return null
})

const externalMcpIdentity = computed(() => {
  const src = activeExternalSource.value
  if (!src) return null
  return resolveExternalMcpIdentity({ agentLabel: src.agentLabel })
})

const acpBrandOverride = computed(() => {
  const id = externalMcpIdentity.value
  if (!id || id.kind !== 'acp') return null
  if (model.value?.provider === id.bridgeId) return null
  const matched = modelEntries.value.find(
    (entry) =>
      entry.provider === id.bridgeId || entry.cliBridge?.cli === id.bridgeId,
  )
  const label = matched
    ? matched.effectiveDisplayName ||
      matched.displayName ||
      matched.modelId ||
      id.displayName
    : id.displayName
  return { iconId: id.iconId, label }
})

const unknownExternalAgentLabel = computed(() => {
  const src = activeExternalSource.value
  const id = externalMcpIdentity.value
  if (!src || !id || id.kind !== 'unknown_external') return ''
  if (!src.live && src.timestamp <= dismissedUnknownExternalAt.value) return ''
  return `${id.displayName} · 外部 MCP`
})

function dismissUnknownExternalAgent(): void {
  dismissedUnknownExternalAt.value = Date.now()
  manualModelOverrideAt.value = Date.now()
}
const activeCliBridge = computed(() => {
  const cur = model.value
  if (!cur || cur.authMode !== 'external_cli') return null
  return (
    access.overview.value?.cliBridges.find((b) => b.id === cur.provider) ?? null
  )
})
const vision = computed(
  () => ctx.boot.value?.modelConfig?.current?.capabilities?.vision === true,
)
const modelEntries = computed(() => ctx.boot.value?.modelConfig?.models ?? [])
const providerOptions = computed(
  () => ctx.boot.value?.modelConfig?.providerOptions ?? [],
)
const modelUsable = computed(
  () =>
    Boolean(model.value) &&
    ctx.boot.value?.modelConfig?.availability?.usable !== false,
)
const contextUsed = computed(() => contextBreakdown.value?.usedTokens ?? 0)
const contextMax = computed(
  () =>
    contextBreakdown.value?.contextWindow ||
    model.value?.contextWindowTokens ||
    0,
)
const contextCompacting = computed(
  () => compacting.value || contextBreakdown.value?.isCompacting === true,
)
const disabledReason = computed(() => {
  if (!modelUsable.value)
    return (
      ctx.boot.value?.modelConfig?.availability?.message ||
      '尚未配置剪辑模型或 Agent 套餐，请前往设置连接任意模型或本地 CLI。'
    )
  return ''
})
const workingOnEdit = computed(() => isEditing(editRun.value?.state))
const busy = computed(
  () =>
    running.value ||
    workingOnEdit.value ||
    editRun.value?.state === 'awaiting_approval' ||
    Boolean(editAction.value),
)
const preparationLabels: Record<string, string> = {
  todo_write: '正在更新剪辑进度',
  video_project_read: '正在读取工程时间线',
  video_start_precision_edit: '正在启动整片精剪',
  video_transcribe: '正在转写素材原声',
  video_speech_audit: '正在复检剪后原声',
  video_synthesize_speech: '正在生成语音配音',
  web_search: '正在联网搜索',
  video_inspect_frames: '正在检查素材画面',
  video_motion_propose: '正在整理动效方案建议',
  video_motion_read: '正在读取动效场景',
  video_motion_begin: '正在建立动效场景',
  video_motion_object: '正在绘制动效对象',
  video_motion_inspect: '正在双审片检查动效画面',
  video_motion_finish: '正在检查动效并保存',
  video_motion_cancel: '正在撤回未完成的绘制',
  video_edit_preview: '正在预演时间线修改',
  video_edit_apply: '正在修改时间线',
  video_tree_read: '正在读取成片结构树',
  video_structure_apply: '正在编排成片结构树',
  video_import_assets: '正在引入本地素材',
  video_edit_history: '正在恢复工程版本',
  video_project_focus: '正在定位播放头',
  video_analyze_workspace: '正在分析精剪工程',
  video_read_video: '正在查看视频画面',
  video_read_evidence: '正在核对指定帧',
  video_read_source_notes: '正在读取素材笔记',
  video_record_source_notes: '正在保存素材笔记',
  video_propose_treatment: '正在提交精剪方案',
  video_review_draft: '正在复检精剪草稿',
  video_preview_edit: '正在检查草稿修改',
  video_stage_edit: '正在保存草稿修改',
  video_finish_draft: '正在提交精剪草稿',
}
const preparationCalls = reactive(new Map<string, string>())
const hiddenWorkId = ref('')
let observedWorkId = ''
watch(
  () => workspace.state.motionWork,
  (work) => {
    if (!work) return
    if (work.status === 'preparing' || work.status === 'drawing')
      observedWorkId = work.id
    else if (
      work.id !== observedWorkId &&
      (sending.value || running.value || workingOnEdit.value)
    )
      hiddenWorkId.value = work.id
  },
  { immediate: true, flush: 'sync' },
)
let preparationTurn = ''
function beginPreparation(turn = ''): void {
  preparationTurn = turn
  preparationCalls.clear()
  const work = workspace.state.motionWork
  if (work && !['drawing', 'preparing'].includes(work.status))
    hiddenWorkId.value = work.id
}
const motionStatus = computed(() => {
  if (imageGenerating.value) return null
  const work = workspace.state.motionWork
  if (work && work.id !== hiddenWorkId.value)
    return {
      status: work.status,
      message: (work.target === 'draft' ? '草稿 · ' : '') + work.message,
    }
  if (takeover.value || editRun.value?.state === 'awaiting_approval')
    return null
  const call = [...preparationCalls.values()].at(-1)
  return call ? { status: 'tool', message: call } : null
})
function updatePreparation(data: Record<string, unknown>): void {
  if (data.event === 'turn_phase' && data.phase === 'started') {
    beginPreparation(typeof data.turn_id === 'string' ? data.turn_id : '')
    return
  }
  if (preparationTurn && data.turn_id && data.turn_id !== preparationTurn)
    return
  if (
    (data.event === 'turn_phase' && data.phase === 'interrupted') ||
    data.event === 'assistant_done' ||
    data.event === 'error'
  ) {
    preparationCalls.clear()
    return
  }
  if (typeof data.id !== 'string') return
  if (
    (data.event === 'tool_call' || data.event === 'tool_run_started') &&
    typeof data.name === 'string'
  )
    preparationCalls.set(
      data.id,
      preparationLabels[data.name] ?? '正在执行工具',
    )
  else if (
    [
      'tool_result',
      'tool_error',
      'tool_run_completed',
      'tool_run_failed',
      'tool_run_cancelled',
    ].includes(String(data.event))
  )
    preparationCalls.delete(data.id)
}
async function refreshEditRun(): Promise<void> {
  if (polling || editAction.value || sending.value) return
  const sessionId = props.sessionId
  const generation = statusGeneration
  polling = true
  try {
    const result = await invokeCore('videoProject.editRunStatus', {
      sessionId,
    })
    if (sessionId === props.sessionId && generation === statusGeneration)
      editRun.value = result?.runId ? result : null
  } catch {
    // An unavailable status operation should not interrupt ordinary editing.
  } finally {
    polling = false
    if (sessionId !== props.sessionId && poll !== undefined)
      void refreshEditRun()
  }
}

async function changeEditRun(
  action: EditRunAction,
  expectedRevision?: number,
  restoreRunId?: string,
): Promise<void> {
  if (action === 'adopt' && expectedRevision === undefined) return
  const runId =
    action === 'restore' && restoreRunId ? restoreRunId : editRun.value?.runId
  if (!runId || editAction.value || sending.value) return
  const sessionId = props.sessionId
  const generation = ++statusGeneration
  error.value = ''
  actionFailure.value = null
  if (action === 'adopt') reviewedConflictPair.value = null
  editAction.value = action
  try {
    if (action === 'restore') {
      const accepted = await confirm({
        title: '恢复精剪前的时间线？',
        body: '采用过冲突草稿的工程将恢复到采用前的手动修改版本。',
        confirmLabel: '恢复工程',
      })
      if (!accepted || generation !== statusGeneration) return
    }
    if (action === 'cancel') workspace.interruptMotion()
    const result = await invokeCore('videoProject.editRunAction', {
      sessionId,
      runId,
      action,
      ...(action === 'adopt' ? { expectedRevision } : {}),
    })
    if (generation === statusGeneration) {
      editRun.value = result
      if (action === 'adopt' || action === 'restore')
        await Promise.allSettled([
          workspace.refreshFromDisk(sessionId),
          workspace.refreshDraft(sessionId),
        ])
      if (action === 'cancel') void hydratePending()
    }
  } catch (cause: unknown) {
    if (generation === statusGeneration)
      actionFailure.value = {
        runId,
        action,
        message: cause instanceof Error ? cause.message : String(cause),
      }
    if (generation === statusGeneration && action === 'adopt')
      await Promise.allSettled([
        workspace.refreshFromDisk(sessionId),
        workspace.refreshDraft(sessionId),
      ])
  } finally {
    if (generation === statusGeneration) editAction.value = null
  }
}

const selectedReferenceTarget = computed<TimelineReferenceTarget | null>(() => {
  if (props.selectedTarget) return props.selectedTarget
  const selection = workspace.state
  if (selection.selectedEffect) return selection.selectedEffect
  if (selection.selectedMotionSceneId) {
    return {
      kind: 'motion',
      id: selection.selectedMotionSceneId,
      ...(selection.selectedMotionObjectId
        ? { objectId: selection.selectedMotionObjectId }
        : {}),
      ...(selection.selectedMotionMarkerFrame != null
        ? { markerFrame: selection.selectedMotionMarkerFrame }
        : {}),
    }
  }
  if (selection.selectedSubtitleId)
    return { kind: 'subtitle', id: selection.selectedSubtitleId }
  if (selection.selectedClipId)
    return { kind: 'clip', id: selection.selectedClipId }
  return null
})

function attachSelectedReference(): void {
  const target = selectedReferenceTarget.value
  const reference = target && workspace.timelineReference(target)
  if (reference && reference.timeline.sessionId === props.sessionId)
    composer.value?.insertTimelineReference(reference)
}

function appendTimelineReferences(): void {
  const input = composer.value
  if (!input) return
  for (const reference of takeTimelineReferences(props.sessionId))
    input.insertTimelineReference(reference)
}

function clearConfirmedQuestion(id: string): void {
  if (hydratedPending.value?.id !== id) return
  pendingGeneration++
  hydratedPending.value = null
}

async function hydratePending(): Promise<void> {
  const sessionId = props.sessionId
  const generation = ++pendingGeneration
  hydratedPending.value = null
  try {
    const result = (await core(
      'control.get',
      sessionId,
    )) as unknown as ControlPayload | null
    if (sessionId === props.sessionId && generation === pendingGeneration) {
      control.value = result
      if (result?.pending?.status === 'waiting')
        hydratedPending.value = result.pending
    }
  } catch {
    // The live event stream still delivers a later interaction.
  }
}

function notifyToast(message: string): void {
  ctx.showToast?.(message)
}

function clearCompactPoll(): void {
  if (compactPollTimer !== undefined) {
    window.clearTimeout(compactPollTimer)
    compactPollTimer = undefined
  }
}

function clearBreakdownTimer(): void {
  if (breakdownTimer !== undefined) {
    window.clearTimeout(breakdownTimer)
    breakdownTimer = undefined
  }
}

function isContextBreakdown(value: unknown): value is SessionContextBreakdown {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.contextWindow === 'number' &&
    typeof candidate.usedTokens === 'number' &&
    Array.isArray(candidate.categories)
  )
}

async function refreshContextBreakdown(): Promise<void> {
  const sessionId = props.sessionId
  if (!sessionId) return
  const generation = ++breakdownGeneration
  try {
    const result = await invokeCore('sessions.contextBreakdown', { sessionId })
    if (
      sessionId === props.sessionId &&
      generation === breakdownGeneration &&
      isContextBreakdown(result)
    ) {
      contextBreakdown.value = result
      if (!result.isCompacting && compactPollTimer === undefined) {
        compacting.value = false
      }
    }
  } catch {
    // Unavailable breakdown should not interrupt editing.
  }
}

function scheduleContextBreakdownRefresh(delayMs = 150): void {
  if (breakdownTimer !== undefined) window.clearTimeout(breakdownTimer)
  breakdownTimer = window.setTimeout(() => {
    breakdownTimer = undefined
    void refreshContextBreakdown()
  }, delayMs)
}

function createCompactInvocationId(): string {
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(16).slice(2)}`
  return `desktop_command_${suffix}`
}

function applyCompactResult(
  result: CommandInvocationResult,
  sessionId: string,
): void {
  if (sessionId !== props.sessionId) return
  if (result.status === 'rejected') {
    compacting.value = false
    notifyToast(result.message)
    return
  }
  if (result.status === 'queued') {
    notifyToast('任务执行中，已排队将在本轮结束后压缩。')
    return
  }
  compacting.value = false
  if (result.status === 'completed' && result.receipt) {
    notifyToast(result.receipt.message)
  }
  void refreshContextBreakdown()
}

async function triggerCompact(rawInput = '/compact'): Promise<void> {
  if (contextCompacting.value) return
  if (disabledReason.value) {
    notifyToast(disabledReason.value)
    return
  }
  const disabled = contextBreakdown.value?.compactDisabledReason
  if (disabled === 'external_cli') {
    notifyToast('外部 CLI 托管上下文，暂不支持本地压缩')
    return
  }
  if (disabled === 'empty') {
    notifyToast('当前尚无对话内容，暂无需压缩')
    return
  }
  if (disabled === 'too_short') {
    notifyToast('当前对话较短，暂无需压缩')
    return
  }

  const sessionId = props.sessionId
  if (!sessionId) return
  clearCompactPoll()
  compacting.value = true
  error.value = ''

  const request = {
    sessionId,
    commandId: 'builtin.compact',
    rawInput: rawInput.trim() || '/compact',
    invocationId: createCompactInvocationId(),
    invocationSource: 'desktop' as const,
    attachments: [] as string[],
  }

  const pollQueued = async (): Promise<void> => {
    if (sessionId !== props.sessionId) {
      clearCompactPoll()
      return
    }
    try {
      const next = await core('commands.invoke', request)
      if (sessionId !== props.sessionId) return
      if (next.status === 'queued') {
        compactPollTimer = window.setTimeout(() => {
          compactPollTimer = undefined
          void pollQueued()
        }, 750)
        return
      }
      clearCompactPoll()
      applyCompactResult(next, sessionId)
    } catch (cause: unknown) {
      clearCompactPoll()
      if (sessionId === props.sessionId) {
        compacting.value = false
        if (ctx.showError) ctx.showError(cause, '压缩上下文失败')
        else
          error.value = cause instanceof Error ? cause.message : String(cause)
      }
    }
  }

  try {
    const result = await core('commands.invoke', request)
    if (sessionId !== props.sessionId) return
    applyCompactResult(result, sessionId)
    if (result.status === 'queued') {
      compactPollTimer = window.setTimeout(() => {
        compactPollTimer = undefined
        void pollQueued()
      }, 750)
    }
  } catch (cause: unknown) {
    if (sessionId === props.sessionId) {
      compacting.value = false
      if (ctx.showError) ctx.showError(cause, '压缩上下文失败')
      else error.value = cause instanceof Error ? cause.message : String(cause)
    }
  }
}

function handleCoreEvent(event: unknown): void {
  if (!event || typeof event !== 'object') return
  const data = event as Record<string, unknown>
  if (data.session_id !== props.sessionId) return
  updatePreparation(data)
  if (
    data.event === 'context_usage' ||
    data.event === 'assistant_done' ||
    data.event === 'tool_result'
  ) {
    scheduleContextBreakdownRefresh()
  } else if (data.event === 'agent_thought' && data.stage === 'compaction') {
    scheduleContextBreakdownRefresh(80)
  }
  if (data.event === 'control_mode_update' && data.control) {
    pendingGeneration++
    control.value = data.control as ControlPayload
    return
  }
  if (
    data.event === 'user_message' &&
    awaitingMessage?.sessionId === props.sessionId &&
    data.client_message_id === awaitingMessage.clientMessageId
  ) {
    awaitingMessage.accepted = true
    return
  }
  if (
    data.event === 'video_edit_draft_changed' ||
    data.event === 'video_project_changed' ||
    data.event === 'video_motion_work'
  ) {
    void refreshEditRun()
    return
  }
  if (
    data.event === 'ask_answered' ||
    data.event === 'plan_comment_added' ||
    data.event === 'plan_approved' ||
    data.event === 'interaction_cancelled'
  ) {
    const interactionId = (data.interaction as { id?: string } | undefined)?.id
    if (
      !interactionId ||
      !hydratedPending.value ||
      interactionId === hydratedPending.value.id
    ) {
      pendingGeneration++
      hydratedPending.value = null
    }
    void refreshEditRun()
  }
}

async function send(payload: ChatSendPayload): Promise<boolean> {
  const trimmed = payload.content.trim()
  if (/^\/plan(?:\s|$)/i.test(trimmed)) {
    error.value = '请在剪辑权限菜单中选择完全权限或完全托管。'
    return false
  }
  const hasTimeline = payload.references?.some((ref) => ref.kind === 'timeline')
  if (!hasTimeline && /^\/compact(?:\s|$)/i.test(trimmed)) {
    await triggerCompact(trimmed)
    return true
  }
  if (
    !hasTimeline &&
    trimmed.startsWith('/') &&
    typeof ctx.submitFromComposer === 'function'
  ) {
    const commandName = trimmed.slice(1).split(/\s+/, 1)[0]?.toLowerCase()
    const known = editingCommands.value.some(
      (item) =>
        item.kind === 'command' &&
        (item.name.replace(/^\//, '').toLowerCase() === commandName ||
          item.aliases?.some(
            (alias) => alias.replace(/^\//, '').toLowerCase() === commandName,
          )),
    )
    if (known) {
      const accepted = await ctx.submitFromComposer(payload)
      scheduleContextBreakdownRefresh()
      return accepted
    }
  }
  if (busy.value || sending.value || disabledReason.value) return false
  const attachments = payload.attachments ?? []
  const sessionId = props.sessionId
  const generation = ++statusGeneration
  const receipt = {
    sessionId,
    clientMessageId: `editor-${crypto.randomUUID()}`,
    accepted: false,
  }
  beginPreparation()
  sending.value = true
  error.value = ''
  const reference =
    props.directorContext?.sessionId === sessionId && !trimmed.startsWith('/')
      ? props.directorContext
      : undefined
  const clearSubmittedReference = () => {
    if (reference && props.directorContext === reference) emit('remove-context')
  }
  try {
    awaitingMessage = receipt
    const references = payload.references ?? []
    const baseDisplay = payload.displayContent || payload.content
    const hasPinnedStyles =
      selectedMotionStyleIds.value.length > 0 && !trimmed.startsWith('/')
    if (
      reference &&
      reference.target.revision !== workspace.displayProject.value?.revision
    ) {
      emit('remove-context')
      throw Error('引用的工程版本已变化，请重新选取对象。')
    }
    const outboundContent = hasPinnedStyles
      ? prependMotionStyleDirective(
          payload.content,
          selectedMotionStyleIds.value,
        )
      : payload.content
    const displayContent = hasPinnedStyles
      ? `${selectedMotionStyles.value.map((s) => `[动效风格: ${s.id} ${s.name}]`).join(' ')}\n${baseDisplay}`
      : baseDisplay
    await invokeCore('chat.submit', {
      sessionId,
      content: reference
        ? referenceMessage(reference, outboundContent)
        : outboundContent,
      displayContent: reference
        ? '【' + reference.label + '】' + displayContent
        : displayContent,
      clientMessageId: receipt.clientMessageId,
      ...(attachments.length
        ? { attachments: attachments.map((file) => file.id) }
        : {}),
      ...(payload.requestedSkills?.length
        ? { requestedSkills: payload.requestedSkills }
        : {}),
      ...(references.length
        ? { references: writableReferences(references) }
        : {}),
    })
    clearSubmittedReference()
    return true
  } catch (cause: unknown) {
    if (receipt.accepted) clearSubmittedReference()
    if (generation === statusGeneration && sessionId === props.sessionId)
      error.value = cause instanceof Error ? cause.message : String(cause)
    return receipt.accepted
  } finally {
    if (awaitingMessage === receipt) awaitingMessage = null
    if (generation === statusGeneration && sessionId === props.sessionId) {
      sending.value = false
      void refreshEditRun()
    }
  }
}

function stop(): void {
  if (stopping.value || editAction.value) return
  if (workingOnEdit.value || editRun.value?.state === 'awaiting_approval') {
    void changeEditRun('cancel')
    return
  }
  workspace.interruptMotion()
  stopping.value = true
  const generation = ++stopGeneration
  error.value = ''
  void invokeCore('chat.stopRuntime', { sessionId: props.sessionId })
    .catch((cause: unknown) => {
      if (generation === stopGeneration)
        error.value = cause instanceof Error ? cause.message : String(cause)
    })
    .finally(() => {
      if (generation === stopGeneration) stopping.value = false
    })
}

function openModelSettings(): void {
  if (!ctx.boot.value?.modelConfig?.current) ctx.openModelSetup()
  else void settingsRoute.openSettings('model')
}

function editMessage(
  text: string,
  references?: readonly MessageReference[],
  attachments?: readonly AttachmentRef[],
): void {
  historyOpen.value = false
  composer.value?.restoreDraft({
    content: text,
    references: [...(references ?? [])],
    attachments: [...(attachments ?? [])],
  })
}

const historyOpen = ref(false)
const permission = ref<'full' | 'managed'>('full')
const changingPermission = ref(false)
let permissionSequence = 0
async function editingPermission(mode?: 'full' | 'managed') {
  const sessionId = props.sessionId
  const sequence = ++permissionSequence
  if (!sessionId) return
  changingPermission.value = true
  try {
    const result = await invokeCore('videoProject.editingPermission', {
      sessionId,
      ...(mode ? { mode } : {}),
    })
    if (
      sequence === permissionSequence &&
      (result?.mode === 'full' || result?.mode === 'managed')
    )
      permission.value = result.mode
  } catch (cause) {
    if (sequence === permissionSequence && mode)
      error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    if (sequence === permissionSequence) changingPermission.value = false
  }
}
watch(
  () => props.sessionId,
  () => {
    historyOpen.value = false
    permission.value = 'full'
    void editingPermission()
  },
  { immediate: true },
)
watch(editRun, (run) => {
  if (run?.adoptedFilm) {
    const { runId, revision, path } = run.adoptedFilm
    emit('delivery', { runId, revision, exportPath: path })
    return
  }
  emit(
    'delivery',
    run?.permission === 'managed' && run.exportPath
      ? { runId: run.runId, exportPath: run.exportPath, revision: run.revision }
      : null,
  )
})
const editingCommands = computed(() =>
  (ctx.commands?.value ?? []).filter(
    (item) => item.name.replace(/^\//, '') !== 'plan',
  ),
)
function switchModel(entryId: string): void {
  manualModelOverrideAt.value = Date.now()
  dismissedUnknownExternalAt.value = Date.now()
  if (model.value?.entryId === entryId) return
  void ctx.runSafely(async () => {
    applyModelConfig(ctx.boot.value, await activateModelEntry(entryId))
  })
}

function changeReasoning(level: string | null): void {
  const entryId = model.value?.entryId
  if (!entryId || (model.value?.reasoningEffort ?? null) === level) return
  void ctx.runSafely(async () => {
    applyModelConfig(
      ctx.boot.value,
      await setModelReasoningEffort(entryId, level),
    )
  })
}

function seekConversationLink(event: MouseEvent): void {
  const anchor = (event.target as Element | null)?.closest(
    'a[href^="#ve-cut-"], a[href^="#ve-cover-"]',
  )
  const cover =
    /^#ve-cover-([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.exec(
      anchor?.getAttribute('href') ?? '',
    )
  if (cover) {
    event.preventDefault()
    event.stopPropagation()
    emit('viewCover', cover[1]!)
    return
  }
  const match =
    anchor &&
    /^#ve-cut-(\d+(?:\.\d+)?)$/.exec(anchor.getAttribute('href') ?? '')
  if (!match) return
  const time = Number(match[1])
  if (!Number.isFinite(time)) return
  event.preventDefault()
  event.stopPropagation()
  workspace.applyAgentFocus({ time })
}

function focusComposer(): void {
  const request = editorAgentFocus.value
  if (!request || request.target !== 'composer') return
  void nextTick(() => {
    if (
      !composer.value ||
      (request.coverSessionId && request.coverSessionId !== props.sessionId) ||
      (request.sessionId && request.sessionId !== props.sessionId)
    )
      return
    if (request.prompt) {
      if (
        request.autoSend &&
        modelUsable.value &&
        !running.value &&
        !sending.value
      ) {
        clearEditorAgentFocus(request.id)
        void send({ content: request.prompt })
        return
      }
      if (isEmptyDraft(composer.value.takeSnapshot())) {
        composer.value.setDraft(request.prompt)
      }
    } else if (
      request.coverSessionId &&
      isEmptyDraft(composer.value.takeSnapshot())
    ) {
      composer.value.setDraft('为当前视频生成封面')
    }
    composer.value.focusInput()
    clearEditorAgentFocus(request.id)
  })
}

watch(
  () => props.sessionId,
  () => {
    preparationCalls.clear()
    preparationTurn = ''
    hiddenWorkId.value = ''
    observedWorkId = ''
    statusGeneration++
    awaitingMessage = null
    error.value = ''
    sending.value = false
    editRun.value = null
    reviewedConflictPair.value = null
    editAction.value = null
    stopGeneration++
    stopping.value = false
    actionFailure.value = null
    control.value = null
    hydratedPending.value = null
    breakdownGeneration++
    clearBreakdownTimer()
    clearCompactPoll()
    contextBreakdown.value = null
    compacting.value = false
    void hydratePending()
    void refreshEditRun()
    void refreshContextBreakdown()
  },
)

watch(
  () => [model.value?.entryId, model.value?.contextWindowTokens],
  () => scheduleContextBreakdownRefresh(80),
)

watch([editorAgentFocus, composer], () => focusComposer(), { flush: 'post' })

watch(
  [composer, () => editorTimelineHandoff.get(props.sessionId)],
  () => void nextTick(appendTimelineReferences),
  { flush: 'post' },
)

watch(
  [running, workingOnEdit],
  ([chat, precision]) => {
    if (!chat && !precision) preparationCalls.clear()
  },
  { flush: 'post' },
)
watch([running, pending], () => void refreshEditRun())

onMounted(() => {
  stopCoreEvents = onCoreEvent(handleCoreEvent)
  void hydratePending()
  void refreshEditRun()
  void refreshContextBreakdown()
  poll = window.setInterval(() => void refreshEditRun(), 2_000)
  focusComposer()
})
onBeforeUnmount(() => {
  stopCoreEvents?.()
  pendingGeneration++
  statusGeneration++
  breakdownGeneration++
  clearBreakdownTimer()
  clearCompactPoll()
  window.clearInterval(poll)
  poll = undefined
})
defineExpose({
  restoreFilm: (runId: string) => changeEditRun('restore', undefined, runId),
})
</script>

<template>
  <section class="agent-dock" :aria-label="EDITING_AGENT_NAME">
    <Modal v-model:open="historyOpen" title="剪辑对话历史" :width="700">
      <div v-if="historyOpen" class="editing-history">
        <div
          v-if="motionStatus"
          class="motion-status"
          data-testid="motion-work-status"
          :data-status="motionStatus.status"
          role="status"
        >
          {{ motionStatus.message }}
        </div>
        <div
          v-if="
            editRun &&
            !takeover &&
            (editRun.state !== 'cancelled' || editRun.canRestore)
          "
          class="dock-tasks"
          data-testid="editor-current-tasks"
        >
          <EditorPrecisionRun
            v-model:reviewed-pair="reviewedConflictPair"
            :key="editRun.runId"
            :status="editRun"
            :session-id="sessionId"
            :current-revision="workspace.state.project?.revision"
            :busy="Boolean(editAction) || sending"
            :failure="
              actionFailure?.runId === editRun.runId ? actionFailure : null
            "
            @action="changeEditRun"
            @inspect-structure="historyOpen = false"
            @seek="workspace.applyAgentFocus({ time: $event })"
          />
        </div>
        <div class="dock-body" @click.capture="seekConversationLink">
          <ChatTimeline
            v-if="historyOpen"
            :key="sessionId"
            ref="timeline"
            :session-id="sessionId"
            :root-session-id="sessionId"
            :image-project="
              workspace.state.sessionId === sessionId
                ? workspace.state.project
                : null
            "
            :missing-image-ids="workspace.state.missingAssetIds"
            :edit-run="editRun"
            :edit-task-busy="busy || sending || Boolean(takeover)"
            :image-retry-disabled="busy || sending || !!disabledReason"
            @image-generating="imageGenerating = $event"
            @retry-images="send"
            @inspect="timeline?.revealCall($event)"
            @edit-message="editMessage"
          >
            <template #empty
              ><p class="history-empty">暂无剪辑对话</p></template
            >
          </ChatTimeline>
        </div>
      </div>
    </Modal>
    <EditorTurnConversation
      :key="sessionId"
      :session-id="sessionId"
      :conversation="conversation"
      :asking="!!takeover && !folded"
      @locate="workspace.revealTimelineReference"
      @click.capture="seekConversationLink"
    />
    <div
      ref="composerSeat"
      class="dock-composer"
      :data-open-card="(takeover && !folded) || undefined"
      data-testid="editor-agent-composer"
    >
      <div v-if="disabledReason && !takeover" class="composer-notice">
        <span>{{ disabledReason }}</span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          @click="openModelSettings"
          >配置模型</Button
        >
      </div>
      <p v-if="error" class="composer-error" role="alert">{{ error }}</p>
      <TakeoverSeat
        v-if="takeover"
        :key="sessionId"
        :session-id="sessionId"
        :interaction="takeover.interaction"
        @settled="clearConfirmedQuestion"
      />
      <ComposerCard
        v-show="!takeover || (takeover.kind !== 'question' && folded)"
        :key="sessionId"
        ref="composer"
        :capture-frame="captureFrame"
        :dictation-chat="sessionId"
        :draft-session-id="sessionId"
        :busy="busy || stopping"
        :interaction-blocked="Boolean(takeover)"
        :send-blocked-reason="
          disabledReason || (busy || sending ? '等当前任务结束后再发送。' : '')
        "
        editing
        :commands="editingCommands"
        :context-used="contextUsed"
        :context-max="contextMax"
        :context-breakdown="contextBreakdown"
        :compacting="contextCompacting"
        :control="control"
        :current-model="model"
        :acp-brand-override="acpBrandOverride"
        :external-agent-label="unknownExternalAgentLabel"
        :model-entries="modelEntries"
        :provider-options="providerOptions"
        :cli-bridges="access.overview.value?.cliBridges ?? []"
        :provider-quotas="access.providerQuotas.value"
        :cli-quota="activeCliBridge?.quota ?? null"
        :cli-title="activeCliBridge?.title ?? null"
        :cli-protocol="activeCliBridge?.protocol ?? null"
        :has-context-chips="
          !!directorContext || selectedMotionStyles.length > 0
        "
        :supports-vision="vision"
        :complete-command="ctx.completeSlashCommand"
        :refresh-commands="ctx.refreshCommands"
        @send="send"
        @stop="stop"
        @error="error = $event"
        @switch-model="switchModel"
        @set-reasoning-effort="changeReasoning"
        @compact="triggerCompact()"
        @refresh-context="refreshContextBreakdown()"
        @dismiss-external-agent="dismissUnknownExternalAgent"
      >
        <template #context-chips>
          <Chip
            v-if="directorContext"
            data-testid="director-target"
            tone="accent"
            :disabled="busy || sending"
            :title="'移除本次引用 · ' + directorContext.label"
            @click="emit('remove-context')"
          >
            <span class="pinned-style-text"
              >{{ directorContext.label }} <X :size="12" aria-hidden="true"
            /></span>
          </Chip>
          <Chip
            v-for="style in selectedMotionStyles"
            :key="style.id"
            tone="accent"
            :disabled="busy || sending"
            :data-testid="`pinned-motion-style-${style.id}`"
            :title="`点击移除动效风格 ${style.id} ${style.name}`"
            @click="removeMotionStyle(style.id)"
          >
            <template #icon><Palette :size="14" aria-hidden="true" /></template>
            <span class="pinned-style-text">
              {{ style.id }} · {{ style.name }}
              <X :size="12" class="pinned-style-remove" aria-hidden="true" />
            </span>
          </Chip>
        </template>
        <template #editing-permission
          ><EditingPermissionPicker
            :mode="permission"
            :disabled="busy || sending || changingPermission"
            @change="editingPermission"
        /></template>
        <template v-slot:add-menu-items>
          <MenuItem
            data-testid="open-editing-history"
            @select="historyOpen = true"
            ><template #icon><History :size="16" /></template
            >剪辑对话历史</MenuItem
          >
          <MenuItem
            data-testid="import-media-from-composer"
            @select="emit('importMedia')"
          >
            <template #icon><FolderPlus :size="16" /></template>
            导入本地素材到工程
          </MenuItem>
          <MenuItem
            v-if="selectedReferenceTarget"
            data-testid="attach-selected-timeline"
            @select="attachSelectedReference"
          >
            <template #icon><MessageSquarePlus :size="16" /></template>
            添加所选时间线片段
          </MenuItem>
        </template>
      </ComposerCard>
    </div>
  </section>
</template>

<style scoped>
.ds-button.selected-effect-reference {
  height: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  max-width: 100%;
  margin: var(--space-1) var(--space-2);
  padding: var(--space-1-5) var(--space-2);
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
  color: rgb(var(--editor-text));
  cursor: pointer;
  font-size: var(--fs-xxs);
}
.selected-effect-reference span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.selected-effect-reference b {
  flex: none;
  color: rgb(var(--editor-accent));
}

.agent-dock {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  min-width: 0;
  background: rgb(var(--editor-panel));
}
.dock-tasks {
  flex: 0 1 auto;
  min-height: 0;
  max-height: 55%;
  padding: 0;
  overflow: auto;
  overscroll-behavior: contain;
  border-bottom: 0.5px solid rgb(var(--editor-line));
}
.dock-composer :deep([data-takeover]) {
  padding: 0;
}
.dock-composer :deep([data-takeover]:not([data-takeover='question']) .card) {
  display: flex;
  flex-direction: column;
  max-height: min(35vh, 350px);
}
.dock-composer :deep([data-takeover='question'] .card) {
  display: flex;
  flex-direction: column;
  min-height: 0;
  max-height: 100%;
}
.dock-composer :deep([data-takeover]:not([data-takeover='question']) .body) {
  min-height: 0;
  overflow-y: auto;
}
.dock-composer :deep([data-takeover] .actions),
.dock-composer :deep([data-takeover] .strip) {
  flex: none;
}
.history-empty {
  text-align: center;
  font: var(--font-s);
  color: rgb(var(--text-2));
  margin-top: var(--space-6);
}
.dock-body :deep(.scroller) {
  padding-inline: clamp(11px, 4%, var(--space-5));
  padding-bottom: var(--space-3);
}
.dock-composer {
  flex: none;
  min-width: 0;
  margin: var(--space-1-5) var(--space-2) var(--space-2);
}
.dock-composer[data-open-card] {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  min-height: 0;
  max-height: calc(100% - var(--space-4));
}
.dock-composer :deep([data-takeover='question']) {
  min-height: 0;
}
.dock-composer :deep(.composer-editor) {
  max-height: min(22vh, 140px);
  overflow-y: auto;
}
.motion-status {
  min-width: 0;
  max-height: 3.4em;
  margin-bottom: var(--space-1-5);
  padding: var(--space-1-5) var(--space-2-5);
  overflow: auto;
  overflow-wrap: anywhere;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
  font: var(--font-xxxs);
  line-height: 1.45;
  color: rgb(var(--editor-text));
}
.motion-status[data-status='failed'] {
  border-color: rgb(var(--error) / 0.35);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
}
.composer-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
  font: var(--font-xxs);
  color: rgb(var(--text-2));
}
.composer-error {
  margin: 0 0 var(--space-1);
  color: rgb(var(--error));
  font: var(--font-xxs);
}
.agent-dock {
  background: transparent;
  max-height: inherit;
  gap: var(--space-2-5);
}
.dock-body {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border-radius: var(--r-xl);
  background: rgb(var(--editor-panel));
}
.editing-history .dock-tasks {
  max-height: 55%;
  background: rgb(var(--editor-panel) / 0.88);
  border-radius: var(--r-md);
}
.dock-composer {
  min-height: 0;
  margin: 0;
}
.dock-composer[data-open-card] {
  background: transparent;
  max-height: min(38dvh, 320px);
  border-radius: var(--r-xl);
  overflow: visible;
}
.dock-composer :deep(.composer-root) {
  padding: 0;
}
.dock-composer :deep(.composer-editor) {
  max-height: 12dvh;
}
.editing-history {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  height: min(64dvh, 640px);
  min-height: 0;
}
.pinned-style-text {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
.pinned-style-remove {
  flex: none;
  opacity: 0.72;
}
</style>
