<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Captions,
  Film,
  AudioLines,
  ChevronDown,
  ChevronRight,
  Import,
  Layers2,
  Magnet,
  Clock3,
  MoreHorizontal,
  MessageSquareText,
  Mic,
  Plus,
  Scissors,
  Trash2,
  Unlink2,
  BetweenHorizontalEnd,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next'
import {
  clipTimelineDuration,
  minSplitTimelineOffset,
  MOTION_FPS,
  planAssetPlacement,
  type SubtitleCue,
  type TimelineChip,
  type VideoAsset,
  type VideoClip,
  type VideoProjectCommand,
  type VideoTrack,
} from '@emperor/core/editing'
import {
  clampTrimDrag,
  formatTimecode,
  pointerTimelineTime,
  timelineHitInsets,
} from './editingViewModel'
import Button from '../ui/Button.vue'
import Menu from '../ui/Menu.vue'
import MenuItem from '../ui/MenuItem.vue'
import { elementOf } from '../ui/elementOf'
import MotionLane from './MotionLane.vue'
import AssetThumbnail from './AssetThumbnail.vue'
import SubtitleGenerateDialog from './SubtitleGenerateDialog.vue'
import RangeInput from '../ui/RangeInput.vue'
import VoiceoverGenerateDialog from './VoiceoverGenerateDialog.vue'
import { core } from '../../api/http'
import {
  useEditingWorkspace,
  type TimelineReferenceTarget,
} from './editingStore'

const emit = defineEmits<{
  import: []
  'inspect-clip': []
  'inspect-canvas': []
  'inspect-agent': []
  'add-reference': [reference: TimelineChip]
}>()
const workspace = useEditingWorkspace()
const pixelsPerSecond = ref(80)
const snap = ref(true)
const motionRail = ref<HTMLElement | null>(null)
const cameraRail = ref<HTMLElement | null>(null)
const mediaExpanded = ref(false)
const scrollElement = ref<HTMLElement | null>(null)
const verticalScroll = ref(0)
const horizontalScroll = ref(0)
function syncScroll(event: Event) {
  const element = event.currentTarget as HTMLElement
  verticalScroll.value = element.scrollTop
  horizontalScroll.value = element.scrollLeft
}
const viewportWidth = ref(0)
const ghost = ref<
  | (ReturnType<typeof planAssetPlacement> & { assetId: string; hit?: string })
  | null
>(null)
const lastDropMessage = ref('')
const dropError = ref('')
let noticeTimer: ReturnType<typeof setTimeout> | undefined
let lastDragY = NaN
let lastDragScroll = 0
function clearDrop() {
  ghost.value = null
  dropError.value = ''
  dropTrackId.value = ''
  lastDragY = NaN
}
function notifyDrop(message: string) {
  lastDropMessage.value = message
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    lastDropMessage.value = ''
  }, 4500)
}
const draggingClipId = ref('')
const dragOffset = ref(0)
const dropTrackId = ref('')
const trimHint = ref('')
const cueDraft = ref<{ id: string; start: number; end: number } | null>(null)
const subtitleDialogOpen = ref(false)
const voiceoverDialogOpen = ref(false)
const peaks = ref<Record<string, number[]>>({})
const project = workspace.displayProject
const missingAssetIds = computed(
  () => new Set(workspace.displayMissingAssetIds.value),
)
function offlineSource(asset: VideoAsset | undefined): boolean {
  return Boolean(
    asset?.kind === 'video' &&
    asset.linkedSource &&
    missingAssetIds.value.has(asset.id),
  )
}
const cameraCount = computed(() =>
  (project.value?.cameraClips?.length ?? 0) +
  (project.value?.annotations?.filter(item => item.kind === 'zoom').length ?? 0),
)
const effectLanes = computed<('motion' | 'camera')[]>(() =>
  cameraCount.value ? ['motion', 'camera'] : ['motion'],
)
const counts = computed(() => {
  const clips = project.value?.clips.length ?? 0
  const cues = project.value?.subtitles.length ?? 0
  const motions = workspace.motionScenes.value.length
  return [
    ...(clips || !motions ? [`${clips} 个片段`] : []),
    ...(cues || !motions ? [`${cues} 条字幕`] : []),
    ...(motions ? [`${motions} 幕动效`] : []),
    ...(cameraCount.value ? [`${cameraCount.value} 段镜头`] : []),
  ].join(' · ')
})
const readOnly = workspace.readOnly
const layout = workspace.layout
const change = computed(() =>
  readOnly.value ? workspace.state.draft?.change : undefined,
)
const changedClips = computed(() => new Set(change.value?.clipIds))
const changedSubtitles = computed(() => new Set(change.value?.subtitleIds))
const changedTracks = computed(() => new Set(change.value?.trackIds))
const rippleRange = ref<{ start: number; end: number } | null>(null)
const contextOpen = ref(false)
const contextAnchor = ref<HTMLElement | null>(null)
const contextPoint = ref({ x: 0, y: 0 })
const contextReference = ref<TimelineChip | null>(null)
const contextRange = ref<TimelineChip | null>(null)
const rippleTarget = computed(
  () => rippleRange.value ?? workspace.selectedRange.value,
)
watch([readOnly, () => project.value?.revision], () => {
  rippleRange.value = null
  if (readOnly.value) {
    cancelGesture?.()
    draggingClipId.value = ''
    clearDrop()
    subtitleDialogOpen.value = false
    voiceoverDialogOpen.value = false
  }
})
watch(
  [
    () => workspace.state.sessionId,
    readOnly,
    () => project.value?.revision,
    () => workspace.state.draft?.generation,
  ],
  () => {
    contextOpen.value = false
  },
)
const ruler = ref<HTMLElement | null>(null)
const referenceFocus = computed(() => {
  const cited = workspace.state.referenceFocus
  return cited && !workspace.referenceUnavailable(cited) ? cited : null
})
let scrubbingRuler = false
watch(
  scrollElement,
  (scroll, _, onCleanup) => {
    viewportWidth.value = scroll?.clientWidth ?? 0
    verticalScroll.value = scroll?.scrollTop ?? 0
    if (!scroll || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      viewportWidth.value = scroll.clientWidth
    })
    observer.observe(scroll)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' },
)

function scrollRail(event: WheelEvent) {
  if (!scrollElement.value || !event.deltaY) return
  event.preventDefault()
  const unit =
    event.deltaMode === 1
      ? 16
      : event.deltaMode === 2
        ? scrollElement.value.clientHeight
        : 1
  scrollElement.value.scrollTop += event.deltaY * unit
}
function ensurePlayheadVisible(time = workspace.state.playhead): void {
  if (scrubbingRuler) return
  const scroll = scrollElement.value
  const visibleWidth = scroll?.clientWidth ?? 0
  if (!scroll || visibleWidth <= 24) return
  const x = time * pixelsPerSecond.value
  const leftEdge = scroll.scrollLeft
  const rightEdge = leftEdge + visibleWidth - 24
  if (x < leftEdge || x > rightEdge)
    scroll.scrollLeft = Math.max(0, x - visibleWidth * 0.28)
}
watch(
  referenceFocus,
  async (cited) => {
    if (!cited) return
    await nextTick()
    ensurePlayheadVisible(cited.start)
  },
  { flush: 'post' },
)
watch(
  () => workspace.state.playhead,
  (time) => {
    if (workspace.state.playing) ensurePlayheadVisible(time)
  },
  { flush: 'post' },
)
watch(
  () => workspace.state.seekRevision,
  async () => {
    await nextTick()
    ensurePlayheadVisible(workspace.state.playhead)
  },
  { flush: 'post' },
)
const contentWidth = computed(() =>
  Math.max(
    viewportWidth.value,
    layout.value.totalDuration * pixelsPerSecond.value + 80,
  ),
)
const minimumScale = computed(() =>
  Math.min(
    20,
    Math.max(1, viewportWidth.value - 56) /
      Math.max(1, layout.value.totalDuration),
  ),
)
const pendingTrackId = '__pending-track__'
const displayTracks = computed<VideoTrack[]>(() => {
  const tracks = [...(project.value?.tracks ?? [])]
  const target = ghost.value
  if (target && !target.trackId)
    tracks.push({
      id: pendingTrackId,
      kind: target.kind,
      name: '新建' + (target.kind === 'audio' ? '音轨' : '画面轨'),
      index: Math.max(0, ...tracks.map((t) => t.index)) + 1,
    })
  return tracks.sort((a, b) =>
    a.kind === b.kind
      ? a.kind === 'audio'
        ? a.index - b.index
        : b.index - a.index
      : a.kind === 'video'
        ? -1
        : 1,
  )
})
const primaryTrack = computed(() => displayTracks.value.find(t => t.kind === 'video' && t.index === 0)
  ?? displayTracks.value.find(t => t.kind === 'video'))
const secondaryTracks = computed(() => displayTracks.value.filter(t => t !== primaryTrack.value))
const shownTracks = computed(() => [
  ...(primaryTrack.value ? [primaryTrack.value] : []),
  ...secondaryTracks.value.filter(t => mediaExpanded.value || t.id === dropTrackId.value)
])
watch(() => workspace.state.sessionId, () => { mediaExpanded.value = false })
watch(() => workspace.state.selectedClipId, id => {
  const trackId=project.value?.clips.find(c => c.id === id)?.trackId
  if (trackId && trackId !== primaryTrack.value?.id) mediaExpanded.value=true
})
const dropHint = computed(() => {
  if (dropError.value) return dropError.value
  const preview = ghost.value
  if (!preview) return lastDropMessage.value
  return (
    (preview.trackId ? preview.name : '新建' + preview.name) +
    ' · ' +
    formatTimecode(preview.start) +
    ' · ' +
    assetsById.value.get(preview.assetId)?.displayName
  )
})
watch(
  () => workspace.state.draggedAssetId,
  (id) => {
    if (!id) clearDrop()
  },
)
watch(
  () => workspace.state.sessionId,
  () => {
    workspace.state.draggedAssetId = ''
    clearDrop()
    lastDropMessage.value = ''
  },
)

const currentAtPlayhead = computed(workspace.splitTarget)
const canSplit = computed(() => {
  const current = currentAtPlayhead.value
  return Boolean(
    current &&
    current.localTime >= minSplitTimelineOffset(current.clip.speed) &&
    clipTimelineDuration(current.clip) - current.localTime >=
      minSplitTimelineOffset(current.clip.speed),
  )
})
const tickStep = computed(() => {
  const scale = pixelsPerSecond.value
  if (scale >= 90) return 1
  if (scale >= 45) return 2
  if (scale >= 20) return 5
  return (
    [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200].find(
      (step) => step * scale >= 68,
    ) ?? 14400
  )
})
const ticks = computed(() => {
  const result: number[] = []
  const step = tickStep.value
  const scale = pixelsPerSecond.value
  const start = Math.max(
    0,
    Math.floor(horizontalScroll.value / (scale * step)) * step,
  )
  const end =
    Math.min(
      contentWidth.value,
      horizontalScroll.value + (viewportWidth.value || 1000),
    ) / scale
  for (let time = start; time <= end; time += step) result.push(time)
  return result
})

const peaksSourceByAsset = new Map<string, string>()
const peaksUnavailable = new Set<string>()

async function loadPeaks(): Promise<void> {
  const origin = workspace.captureProject()
  const sessionId = origin.sessionId
  if (workspace.state.loading || !project.value || !sessionId) return
  const seen = new Set<string>()
  const targets: VideoAsset[] = []
  for (const clip of project.value.clips) {
    const asset = project.value.assets.find((item) => item.id === clip.assetId)
    if (
      !asset ||
      asset.kind === 'image' ||
      seen.has(asset.id) ||
      offlineSource(asset)
    )
      continue
    seen.add(asset.id)
    targets.push(asset)
  }
  for (const asset of targets) {
    if (!workspace.isCurrent(origin)) return
    const sourceKey = waveformSourceKey(asset)
    const previousSource = peaksSourceByAsset.get(asset.id)
    if (previousSource && previousSource !== sourceKey) {
      peaksSourceByAsset.delete(asset.id)
      const nextPeaks = { ...peaks.value }
      delete nextPeaks[asset.id]
      peaks.value = nextPeaks
    }
    const cacheKey = `${sessionId}::${asset.id}::${sourceKey}`
    if (peaks.value[asset.id]?.length || peaksUnavailable.has(cacheKey))
      continue
    try {
      const values = await core('videoProject.waveform', {
        sessionId,
        assetId: asset.id,
      })
      if (workspace.isCurrent(origin)) {
        if (values?.length) {
          peaksSourceByAsset.set(asset.id, sourceKey)
          peaks.value = { ...peaks.value, [asset.id]: values }
        } else {
          peaksUnavailable.add(cacheKey)
        }
      }
    } catch {
      // Negative-cache unavailable waveforms per source so edits
      // do not re-query Core on every revision.
      peaksUnavailable.add(cacheKey)
    }
  }
}
function waveformSourceKey(asset: VideoAsset): string {
  return JSON.stringify([asset.path, asset.linkedSource])
}
watch(
  () => workspace.state.sessionId,
  () => {
    peaks.value = {}
    peaksSourceByAsset.clear()
    peaksUnavailable.clear()
  },
)
watch(
  () => [
    workspace.state.importJob?.phase,
    project.value?.subtitles.length ?? 0,
    workspace.displayMissingAssetIds.value.join('|'),
  ],
  () => {
    peaksUnavailable.clear()
  },
)
watch(
  () =>
    [
      workspace.state.sessionId,
      workspace.state.loading,
      project.value?.clips.map((clip) => clip.assetId).join('|') ?? '',
      workspace.displayMissingAssetIds.value.join('|'),
      project.value?.assets
        .map((asset) => `${asset.id}:${waveformSourceKey(asset)}:${asset.duration ?? ''}`)
        .join('|') ?? '',
    ].join('::'),
  () => void loadPeaks(),
  { immediate: true },
)
function waveBars(clip: VideoClip): number[] {
  const asset = assetFor(clip)
  const values = peaks.value[clip.assetId]
  if (!asset?.duration || !values?.length) return []
  const from = Math.floor((clip.sourceIn / asset.duration) * values.length)
  const to = Math.max(
    from + 1,
    Math.ceil((clip.sourceOut / asset.duration) * values.length),
  )
  const slice = values.slice(from, to)
  const bars = Math.min(
    256,
    Math.max(
      1,
      Math.ceil((clipTimelineDuration(clip) * pixelsPerSecond.value) / 3),
    ),
  )
  return Array.from({ length: bars }, (_, index) => {
    const start = Math.floor((index / bars) * slice.length)
    const end = Math.max(
      start + 1,
      Math.floor(((index + 1) / bars) * slice.length),
    )
    // Keep quiet speech legible in the narrow audio band. A silent bin stays silent.
    return Math.sqrt(Math.max(...slice.slice(start, end), 0))
  })
}

const clipWaveforms = computed(
  () =>
    new Map(
      (project.value?.clips ?? []).map((clip) => [clip.id, waveBars(clip)]),
    ),
)

const assetsById = computed(
  () => new Map(project.value?.assets.map((asset) => [asset.id, asset])),
)
const layoutById = computed(
  () =>
    new Map(
      layout.value.clips.map((entry, index) => [
        entry.clipId,
        { ...entry, number: index + 1 },
      ]),
    ),
)
const clipsByTrack = computed(
  () =>
    new Map(
      layout.value.tracks.map((row) => [
        row.track.id,
        row.clips.map((entry) => project.value!.clips[entry.index]!),
      ]),
    ),
)
function assetFor(clip: VideoClip) {
  return assetsById.value.get(clip.assetId)
}
function clipLayout(id: string) {
  return layoutById.value.get(id)
}
function clipNumber(id: string) {
  return clipLayout(id)?.number
}
function trackClips(trackId: string) {
  return clipsByTrack.value.get(trackId) ?? []
}
const clipHits = computed(
  () =>
    new Map(
      layout.value.tracks.flatMap((row) => [
        ...timelineHitInsets(
          row.clips.map((item) => ({ ...item, id: item.clipId })),
          pixelsPerSecond.value,
        ),
      ]),
    ),
)
const cueHits = computed(() =>
  timelineHitInsets(layout.value.subtitles, pixelsPerSecond.value),
)
function clipStyle(clipId: string) {
  const item = clipLayout(clipId)
  return item
    ? {
        left: `${item.start * pixelsPerSecond.value}px`,
        width: `${item.duration * pixelsPerSecond.value}px`,
        '--label-inset': Math.max(0,horizontalScroll.value-item.start*pixelsPerSecond.value)+'px',
        ...clipHits.value.get(clipId),
      }
    : {}
}
function cueStyle(cue: SubtitleCue) {
  const draft = cueDraft.value?.id === cue.id ? cueDraft.value : cue
  return {
    left: `${draft.start * pixelsPerSecond.value}px`,
    width: `${(draft.end - draft.start) * pixelsPerSecond.value}px`,
    '--label-inset': Math.max(0,horizontalScroll.value-draft.start*pixelsPerSecond.value)+'px',
    ...cueHits.value.get(cue.id),
  }
}
function timeAt(clientX: number, clampToTotal = true): number {
  const container = ruler.value
  if (!container) return 0
  if (!clampToTotal) {
    const raw =
      (clientX - container.getBoundingClientRect().left) / pixelsPerSecond.value
    return Number.isFinite(raw) ? Math.max(0, raw) : 0
  }
  return pointerTimelineTime({
    clientX,
    left: container.getBoundingClientRect().left,
    scrollLeft: 0,
    pixelsPerSecond: pixelsPerSecond.value,
    total: Math.max(layout.value.totalDuration, 0.01),
  })
}
function openContextMenu(event: MouseEvent): void {
  if (!(event.target instanceof Element) || !project.value) return
  const element = event.target
  const clip = element.closest<HTMLElement>('[data-clip-id]')?.dataset.clipId
  const cue =
    element.closest<HTMLElement>('[data-subtitle-id]')?.dataset.subtitleId
  const track = element.closest<HTMLElement>('[data-timeline-track]')?.dataset
    .timelineTrack
  const bounds = element.getBoundingClientRect()
  const keyboard = event.clientX === 0 && event.clientY === 0
  const x = keyboard ? bounds.left + bounds.width / 2 : event.clientX
  const y = keyboard ? bounds.top + bounds.height / 2 : event.clientY
  const time = element.closest('[data-timeline-playhead]')
    ? workspace.state.playhead
    : Math.min(timeAt(x), layout.value.totalDuration)
  const range = rippleRange.value
  const rangeTarget =
    range && time >= range.start && time <= range.end
      ? { kind: 'range' as const, ...range }
      : null

  let target: TimelineReferenceTarget
  const sceneId = element.closest<HTMLElement>('[data-motion-scene]')?.dataset.motionScene
  const cameraId = element.closest<HTMLElement>('[data-camera-id]')?.dataset.cameraId
  const annotationId = element.closest<HTMLElement>('[data-annotation-id]')?.dataset.annotationId
  if (sceneId) target = {kind:'motion',id:sceneId}
  else if (cameraId) target = {kind:'camera',id:cameraId}
  else if (annotationId) target = {kind:'annotation',id:annotationId}
  else if (clip) target = { kind: 'clip', id: clip }
  else if (cue) target = { kind: 'subtitle', id: cue }
  else if (track) target = { kind: 'track', id: track }
  else if (element.closest('[data-timeline-subtitles]'))
    target = { kind: 'subtitle-track' }
  else target = rangeTarget ?? { kind: 'point', time }

  const text = workspace.timelineReference(target)
  if (!text) return
  contextReference.value = text
  contextRange.value =
    rangeTarget && (clip || cue)
      ? workspace.timelineReference(rangeTarget)
      : null
  contextPoint.value = { x, y }
  contextOpen.value = true
  void nextTick(() => {
    document
      .querySelector<HTMLElement>('[data-testid="timeline-add-reference"]')
      ?.focus()
  })
}

function addReference(reference: TimelineChip | null): void {
  if (reference) emit('add-reference', reference)
}

function seek(event: MouseEvent, anchor = workspace.state.playhead): void {
  if (!project.value) return
  const time = timeAt(event.clientX)
  rippleRange.value =
    event.shiftKey && anchor !== time
      ? { start: Math.min(anchor, time), end: Math.max(anchor, time) }
      : null
  workspace.setPlayhead(time)
}
function clickBlank(event: MouseEvent) {
  if (!event.shiftKey) {
    workspace.selectCanvas()
    emit('inspect-canvas')
  }
  seek(event)
}
function scrubRuler(event: PointerEvent): void {
  if (event.button !== 0 || event.ctrlKey) return
  event.preventDefault()
  workspace.takeMotionControl()
  const wasPlaying = workspace.state.playing
  if (wasPlaying) workspace.state.playing = false
  scrubbingRuler = true
  const initial = workspace.state.playhead
  let lastTime = timeAt(event.clientX)
  seek(event, initial)
  const move = (pointer: PointerEvent) => {
    const next = timeAt(pointer.clientX)
    if (Math.abs(next - lastTime) <= 1e-4) return
    lastTime = next
    seek(pointer, initial)
  }
  const finish = (pointer?: PointerEvent) => {
    if (pointer) {
      const next = timeAt(pointer.clientX)
      if (Math.abs(next - lastTime) > 1e-4) {
        lastTime = next
        seek(pointer, initial)
      }
    }
    scrubbingRuler = false
    if (
      wasPlaying &&
      workspace.state.playhead < layout.value.totalDuration - 0.001
    )
      workspace.state.playing = true
  }
  trackPointer(move, finish, event.pointerId, () => finish())
}
function selectClip(clipId: string, event?: MouseEvent): void {
  rippleRange.value = null
  const clip = clipLayout(clipId)
  if (clip && event?.detail) {
    workspace.selectClip(clipId, false)
    const time = Math.round(timeAt(event.clientX) * MOTION_FPS) / MOTION_FPS
    workspace.setPlayhead(Math.max(clip.start, Math.min(clip.end, time)))
  } else {
    workspace.selectClip(clipId)
  }
  emit('inspect-clip')
}
function relinkClip(clip: VideoClip): void {
  if (!readOnly.value && offlineSource(assetFor(clip)))
    workspace.openOfflineRelink(clip.assetId)
}
function selectSubtitle(subtitleId: string): void {
  rippleRange.value = null
  workspace.selectSubtitle(subtitleId, true)
  workspace.openSubtitleModal()
}
function rippleDelete(): void {
  if (readOnly.value || !rippleTarget.value) return
  void workspace
    .rippleDeleteSelection(rippleTarget.value)
    .catch(() => undefined)
}
const actionStrip = ref<HTMLElement | null>(null)
const toolMenuAnchor = ref<HTMLElement | null>(null)
const toolMenuOpen = ref(false)
const toolMenu = ref<InstanceType<typeof Menu> | null>(null)
watch(toolMenuOpen, async (open) => {
  if (open) {
    await nextTick()
    toolMenu.value?.focusFirst()
  }
})
const actionWidth = ref(Infinity)
let actionObserver: ResizeObserver | undefined
onMounted(() => {
  const strip = actionStrip.value
  if (!strip) return
  function measure() {
    if (strip && strip.clientWidth > 0) actionWidth.value = strip.clientWidth
  }
  measure()
  if (typeof ResizeObserver !== 'undefined') {
    actionObserver = new ResizeObserver(measure)
    actionObserver.observe(strip)
  }
})
onBeforeUnmount(() => actionObserver?.disconnect())
const tools = computed(() => [
  {
    id: 'subtitle',
    label: '字幕',
    icon: Captions,
    title: '转写并生成字幕',
    disabled: readOnly.value || !project.value?.clips.length,
    activate: () => {
      subtitleDialogOpen.value = true
    },
    minWidth: 540,
  },
  {
    id: 'voice',
    label: '配音',
    icon: Mic,
    title: '生成 AI 旁白配音并插入时间线',
    disabled: readOnly.value || !project.value,
    activate: () => {
      voiceoverDialogOpen.value = true
    },
    minWidth: 540,
    testId: 'timeline-voiceover-btn',
  },
  {
    id: 'audio',
    label: '配乐轨',
    icon: Plus,
    title: '添加独立的配乐或旁白轨道',
    disabled: readOnly.value || displayTracks.value.length >= 8,
    activate: () => {
      mediaExpanded.value = true
      return workspace.mutate({ type: 'addTrack', kind: 'audio' }).catch(() => undefined)
    },
    minWidth: 540,
  },
  {
    id: 'track',
    label: '叠加画面',
    icon: Plus,
    title: '添加一层叠加视频或图片',
    disabled: readOnly.value || displayTracks.value.length >= 8,
    activate: addTrack,
    minWidth: 540,
  },
  {
    id: 'split',
    label: '分割',
    icon: Scissors,
    title: '在播放头一起分割画面和原声（S）',
    disabled: readOnly.value || !canSplit.value,
    activate: () => workspace.splitAtPlayhead(),
    minWidth: 125,
  },
  {
    id: 'delete',
    label: workspace.selectedMotionScene.value ? '删除' : workspace.deleteLabel.value,
    icon: Trash2,
    title:
      workspace.state.selectedEffect || workspace.state.selectedMotionSceneId
        ? '选中整段后，可让 Agent 修改或删除'
        : workspace.state.selectedClipId
          ? '删除片段，后续片段保留原位'
          : workspace.deleteLabel.value,
    disabled: !workspace.canDelete.value || Boolean(workspace.selectedMotionScene.value),
    activate: () => workspace.deleteSelection().catch(() => undefined),
    minWidth: 185,
    testId: 'timeline-delete-selection',
  },
  {
    id: 'ripple',
    label: '波纹删除',
    icon: BetweenHorizontalEnd,
    title: '删除所选时间范围，画面、声音、字幕、标注与动效同步收拢',
    disabled: readOnly.value || !rippleTarget.value || Boolean(workspace.selectedMotionScene.value && !rippleRange.value),
    activate: rippleDelete,
    minWidth: 270,
  },
  {
    id: 'snap',
    label: '吸附剪口',
    icon: Magnet,
    title: '拖放素材时吸附到播放头或剪口',
    disabled: false,
    activate: () => {
      snap.value = !snap.value
    },
    minWidth: 420,
    iconOnly: true,
  },
  {
    id: 'out',
    label: '缩小时间线',
    icon: ZoomOut,
    title: '缩小时间线',
    disabled: false,
    activate: () => zoom(-20),
    minWidth: 345,
    iconOnly: true,
  },
  {
    id: 'in',
    label: '放大时间线',
    icon: ZoomIn,
    title: '放大时间线',
    disabled: false,
    activate: () => zoom(20),
    minWidth: 345,
    iconOnly: true,
  },
])
const visibleTools = computed(() =>
  tools.value.filter((tool) => actionWidth.value >= tool.minWidth),
)
const overflowTools = computed(() =>
  tools.value.filter((tool) => actionWidth.value < tool.minWidth),
)
watch(overflowTools, (items) => {
  if (!items.length) toolMenuOpen.value = false
})
const menuTarget = computed(() => contextReference.value?.timeline)
function deleteContext(ripple: boolean) {
  const target = menuTarget.value
  if (readOnly.value || !target || workspace.referenceUnavailable(target))
    return
  workspace.revealTimelineReference(target)
  if (ripple) {
    void workspace
      .rippleDeleteSelection({ start: target.start, end: target.end })
      .catch(() => undefined)
  } else {
    void workspace.deleteSelection().catch(() => undefined)
  }
}
function zoom(delta: number): void {
  const scroll = scrollElement.value
  const time = workspace.state.playhead
  const anchor = scroll
    ? Math.max(
        0,
        Math.min(
          scroll.clientWidth - 15,
          time * pixelsPerSecond.value - scroll.scrollLeft,
        ),
      )
    : 0
  pixelsPerSecond.value = Math.max(
    minimumScale.value,
    Math.min(240, pixelsPerSecond.value + delta),
  )
  if (scroll)
    void nextTick(() => {
      scroll.scrollLeft = Math.max(0, time * pixelsPerSecond.value - anchor)
    })
}
function startClipDrag(event: DragEvent, clip: VideoClip): void {
  if (readOnly.value) {
    event.preventDefault()
    return
  }
  const target = event.currentTarget as HTMLElement
  const bounds = target.getBoundingClientRect()
  draggingClipId.value = clip.id
  dragOffset.value = Math.max(
    0,
    Math.min(
      clipTimelineDuration(clip),
      (event.clientX - bounds.left) / pixelsPerSecond.value,
    ),
  )
  event.dataTransfer?.setData('text/x-video-clip', clip.id)
  event.dataTransfer?.setData(
    'text/plain',
    assetFor(clip)?.displayName ?? clip.id,
  )
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}
function dropStart(clientX: number): number {
  const raw = Math.min(layout.value.totalDuration, timeAt(clientX, false))
  if (snap.value) {
    const anchors = [
      0,
      workspace.state.playhead,
      ...layout.value.clips.flatMap((c) => [c.start, c.end]),
    ]
    const nearest = anchors.reduce((best, t) =>
      Math.abs(raw - t) < Math.abs(raw - best) ? t : best,
    )
    if (Math.abs(raw - nearest) * pixelsPerSecond.value <= 7) return nearest
  }
  return Math.round(raw * MOTION_FPS) / MOTION_FPS
}

function dropHit(event: DragEvent): string | undefined {
  const scroll = scrollElement.value?.scrollTop ?? 0
  const hit =
    (event.target as Element | null)
      ?.closest('[data-timeline-track]')
      ?.getAttribute('data-timeline-track') ?? undefined
  // Inserting a preview row under a stationary pointer must not change the requested lane.
  if (
    ghost.value &&
    (hit === pendingTrackId ||
      (lastDragY === event.clientY && lastDragScroll === scroll))
  )
    return ghost.value.hit
  lastDragY = event.clientY
  lastDragScroll = scroll
  return hit
}
function previewAsset(event: DragEvent, assetId: string) {
  const current = project.value
  const asset = assetsById.value.get(assetId)
  if (
    !current ||
    !asset ||
    workspace.displayMissingAssetIds.value.includes(assetId)
  )
    throw new Error('素材文件缺失。')
  const hit = dropHit(event)
  const plan = planAssetPlacement(current, asset, {
    timelineStart: dropStart(event.clientX),
    trackId: hit,
  })
  return { ...plan, assetId, hit }
}
function onLaneDragOver(event: DragEvent): void {
  const transfer = event.dataTransfer
  if (readOnly.value || !transfer) return
  const isAsset = transfer.types.includes('text/x-video-asset')
  if (!isAsset && !transfer.types.includes('text/x-video-clip')) return
  const scroller = scrollElement.value
  if (scroller) {
    const rect = scroller.getBoundingClientRect()
    if (rect.width > 48) {
      if (event.clientX > rect.right - 22) scroller.scrollLeft += 14
      else if (event.clientX < rect.left + 22) scroller.scrollLeft -= 14
    }
    if (rect.height > 60) {
      if (event.clientY > rect.bottom - 18) scroller.scrollTop += 8
      else if (event.clientY < rect.top + 18) scroller.scrollTop -= 8
    }
  }
  if (!isAsset) {
    const hit = dropHit(event)
    if (!hit) return
    event.preventDefault()
    transfer.dropEffect = 'move'
    dropTrackId.value = hit
    return
  }
  event.preventDefault()
  try {
    // Chromium protects getData during dragover. The source publishes the ID for previews.
    const preview = previewAsset(
      event,
      workspace.state.draggedAssetId || transfer.getData('text/x-video-asset'),
    )
    ghost.value = preview
    dropTrackId.value = preview.trackId ?? pendingTrackId
    dropError.value = ''
    transfer.dropEffect = 'copy'
  } catch (error) {
    clearDrop()
    dropError.value = error instanceof Error ? error.message : '无法放置素材。'
    transfer.dropEffect = 'none'
  }
}
function leaveTimeline(event: DragEvent): void {
  if (
    event.relatedTarget instanceof Node &&
    scrollElement.value?.contains(event.relatedTarget)
  )
    return
  clearDrop()
}
async function onLaneDrop(event: DragEvent): Promise<void> {
  event.preventDefault()
  const transfer = event.dataTransfer
  if (!project.value || readOnly.value || !transfer) {
    clearDrop()
    return
  }
  const assetId = transfer.getData('text/x-video-asset')
  const clipId = draggingClipId.value || transfer.getData('text/x-video-clip')
  let command: VideoProjectCommand
  try {
    if (assetId) {
      const target = previewAsset(event, assetId)
      command = {
        type: 'addClip',
        assetId,
        placement: 'available',
        timelineStart: target.start,
        ...(target.hit ? { trackId: target.hit } : {}),
      }
    } else {
      const hit = dropHit(event)
      if (!clipId || !hit) return
      command = {
        type: 'moveClip',
        clipId,
        trackId: hit,
        timelineStart: Math.max(
          0,
          timeAt(event.clientX, false) - dragOffset.value,
        ),
      }
    }
  } catch (error) {
    notifyDrop(error instanceof Error ? error.message : '无法放置素材。')
    return
  } finally {
    // Release this gesture before an asynchronous save; a second drag may already be starting when it resolves.
    clearDrop()
    draggingClipId.value = ''
    workspace.state.draggedAssetId = ''
  }
  const origin = workspace.captureProject()
  try {
    await workspace.mutate(command, origin)
    if (!assetId || !workspace.isCurrent(origin) || readOnly.value) return
    const added = project.value?.clips.find(
      (clip) => clip.id === workspace.state.selectedClipId,
    )
    if (added?.assetId !== assetId) return
    const track = project.value?.tracks.find((t) => t.id === added.trackId)
    workspace.selectAsset(assetId)
    selectClip(added.id)
    notifyDrop(
      '已添加到' +
        (track?.name ?? '时间线') +
        ' · ' +
        formatTimecode(added.timelineStart),
    )
  } catch (error) {
    if (workspace.isCurrent(origin))
      notifyDrop(error instanceof Error ? error.message : '无法放置素材。')
  }
}
function addTrack(): void {
  mediaExpanded.value=true
  void workspace.mutate({ type: 'addTrack' }).catch(() => undefined)
}
function removeTrack(trackId: string): void {
  void workspace.mutate({ type: 'removeTrack', trackId }).catch(() => undefined)
}
function trackEmpty(trackId: string): boolean {
  return !project.value?.clips.some((clip) => clip.trackId === trackId)
}
function neighbourBounds(clip: VideoClip, edge: 'left' | 'right') {
  const item = clipLayout(clip.id)
  const others = layout.value.clips
    .filter(
      (entry) => entry.trackId === clip.trackId && entry.clipId !== clip.id,
    )
    .sort((a, b) => a.start - b.start)
  if (!item) return null
  if (edge === 'right') {
    const next = others.find((entry) => entry.start >= item.end - 1e-6)
    return next ? next.start : null
  }
  const previous = [...others]
    .reverse()
    .find((entry) => entry.end <= item.start + 1e-6)
  return previous ? previous.end : null
}
let cancelGesture: (() => void) | undefined
function trackPointer(
  move: (event: PointerEvent) => void,
  up: (event: PointerEvent) => void,
  id: number,
  onCancel?: () => void,
) {
  cancelGesture?.()
  const onMove = (event: PointerEvent) => {
    if (event.pointerId === id) move(event)
  }
  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== id) return
    try {
      up(event)
    } finally {
      cleanup()
    }
  }
  const onAbort = () => {
    cleanup()
    onCancel?.()
  }
  function cleanup() {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onAbort)
    trimHint.value = ''
    cueDraft.value = null
    cancelGesture = undefined
  }
  cancelGesture = cleanup
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onAbort)
}
onBeforeUnmount(() => {
  cancelGesture?.()
  clearTimeout(noticeTimer)
})
function beginTrim(
  event: PointerEvent,
  clip: VideoClip,
  edge: 'left' | 'right',
): void {
  if (readOnly.value || event.button !== 0 || event.ctrlKey) return
  event.preventDefault()
  event.stopPropagation()
  const asset = assetFor(clip)
  if (!asset) return
  // Image clips always anchor at sourceIn === 0; only the right edge adjusts duration.
  if (asset.kind === 'image' && edge === 'left') return
  const origin = workspace.captureProject()
  const startX = event.clientX
  const original = { ...clip }
  const item = clipLayout(clip.id)
  const target = event.currentTarget as HTMLElement
  try {
    target.setPointerCapture(event.pointerId)
  } catch {
    /* window listeners still work */
  }
  const clamp = (clientX: number) => {
    const next = clampTrimDrag(
      asset,
      original,
      edge,
      clientX - startX,
      pixelsPerSecond.value,
    )
    if (!item) return next
    if (edge === 'right') {
      const bound = neighbourBounds(original, 'right')
      if (bound !== null)
        next.sourceOut = Math.min(
          next.sourceOut,
          original.sourceIn + (bound - item.start) * original.speed,
        )
    } else {
      const minStart = neighbourBounds(original, 'left') ?? 0
      next.sourceIn = Math.max(
        next.sourceIn,
        original.sourceOut - (item.end - minStart) * original.speed,
      )
    }
    return next
  }
  const move = (moveEvent: PointerEvent) => {
    const next = clamp(moveEvent.clientX)
    trimHint.value = `${formatTimecode(next.sourceIn)} — ${formatTimecode(next.sourceOut)}`
  }
  const up = (upEvent: PointerEvent) => {
    if (!workspace.isCurrent(origin)) return
    const next = clamp(upEvent.clientX)
    trimHint.value = ''
    void workspace
      .mutate({
        type: 'trimClip',
        clipId: clip.id,
        edge,
        ...next,
      })
      .catch(() => undefined)
  }
  trackPointer(move, up, event.pointerId)
}
function beginCueMove(event: PointerEvent, cue: SubtitleCue): void {
  if (readOnly.value || event.button !== 0 || event.ctrlKey) return
  event.preventDefault()
  event.stopPropagation()
  const origin = workspace.captureProject()
  const startX = event.clientX
  const original = { ...cue }
  const compute = (clientX: number) => {
    const delta = (clientX - startX) / pixelsPerSecond.value
    const shift = Math.max(-original.start, delta)
    return {
      id: cue.id,
      shift,
      start: original.start + shift,
      end: original.end + shift,
    }
  }
  const move = (moveEvent: PointerEvent) => {
    const next = compute(moveEvent.clientX)
    cueDraft.value = { id: next.id, start: next.start, end: next.end }
  }
  const up = (upEvent: PointerEvent) => {
    if (!workspace.isCurrent(origin)) return
    const next = compute(upEvent.clientX)
    cueDraft.value = null
    if (Math.abs(next.shift) < 1e-4) return
    void workspace
      .mutate({
        type: 'updateSubtitle',
        subtitleId: cue.id,
        start: next.start,
        end: next.end,
      })
      .catch(() => undefined)
  }
  trackPointer(move, up, event.pointerId)
}
function beginCueTrim(
  event: PointerEvent,
  cue: SubtitleCue,
  edge: 'left' | 'right',
): void {
  if (readOnly.value || event.button !== 0 || event.ctrlKey) return
  event.preventDefault()
  event.stopPropagation()
  const origin = workspace.captureProject()
  const startX = event.clientX
  const original = { ...cue }
  const clamp = (clientX: number) => {
    const delta = (clientX - startX) / pixelsPerSecond.value
    if (edge === 'left')
      return {
        id: cue.id,
        start: Math.max(
          0,
          Math.min(original.end - 0.05, original.start + delta),
        ),
        end: original.end,
      }
    return {
      id: cue.id,
      start: original.start,
      end: Math.max(original.start + 0.05, original.end + delta),
    }
  }
  const move = (moveEvent: PointerEvent) => {
    cueDraft.value = clamp(moveEvent.clientX)
  }
  const up = (upEvent: PointerEvent) => {
    if (!workspace.isCurrent(origin)) return
    const draft = clamp(upEvent.clientX)
    cueDraft.value = null
    void workspace
      .mutate({
        type: 'updateSubtitle',
        subtitleId: cue.id,
        start: draft.start,
        end: draft.end,
      })
      .catch(() => undefined)
  }
  trackPointer(move, up, event.pointerId)
}
</script>

<template>
  <section
    class="editor-timeline"
    aria-label="剪辑时间线"
    :data-drop-active="dropTrackId || undefined"
    :data-readonly="readOnly || undefined"
  >
    <header class="timeline-toolbar">
      <div class="timeline-title">
        <strong>时间线</strong>
        <span>{{ counts }}</span>
      </div>
      <div ref="actionStrip" class="timeline-actions">
        <template v-for="tool in visibleTools" :key="tool.id">
          <RangeInput
            v-if="tool.id === 'in' && actionWidth >= 620"
            class="timeline-zoom"
            tone="editor"
            aria-label="时间线缩放"
            :min="Math.min(minimumScale, pixelsPerSecond)"
            :max="240"
            :value="pixelsPerSecond"
            step="any"
            @input="
              zoom(
                Number(($event.target as HTMLInputElement).value) -
                  pixelsPerSecond,
              )
            "
          />
          <Button
            size="sm"
            type="button"
            :disabled="tool.disabled"
            :title="tool.title"
            :aria-label="tool.iconOnly ? tool.label : undefined"
            :class="{
              square: tool.iconOnly,
              'snap-enabled': tool.id === 'snap' && snap,
            }"
            :aria-pressed="tool.id === 'snap' ? snap : undefined"
            :data-testid="tool.testId"
            @click="tool.activate"
          >
            <component :is="tool.icon" :size="14" aria-hidden="true" /><template
              v-if="!tool.iconOnly"
              >{{ tool.label }}</template
            >
          </Button>
        </template>
        <Button
          v-if="overflowTools.length"
          :ref="(el) => (toolMenuAnchor = elementOf(el))"
          type="button"
          size="sm"
          aria-haspopup="menu"
          :aria-expanded="toolMenuOpen"
          data-testid="timeline-more"
          @click="toolMenuOpen = !toolMenuOpen"
          @keydown.down.prevent="toolMenuOpen = true"
          ><MoreHorizontal :size="14" aria-hidden="true" />更多</Button
        >
        <Menu
          ref="toolMenu"
          v-model:open="toolMenuOpen"
          :anchor="toolMenuAnchor"
          label="更多时间线工具"
          placement="bottom"
          dense
        >
          <MenuItem
            v-for="tool in overflowTools"
            :key="tool.id"
            :disabled="tool.disabled"
            :data-testid="tool.testId"
            :description="
              tool.id === 'delete' || tool.id === 'ripple'
                ? tool.title
                : undefined
            "
            @select="tool.activate"
          >
            <template #icon><component :is="tool.icon" :size="16" /></template
            >{{ tool.label }}
          </MenuItem>
        </Menu>
      </div>
      <span v-if="trimHint" class="trim-hint">{{ trimHint }}</span>
      <div class="timeline-versions"><slot name="versions" /></div>
    </header>

    <SubtitleGenerateDialog v-model:open="subtitleDialogOpen" />
    <VoiceoverGenerateDialog v-model:open="voiceoverDialogOpen" />
    <div
      v-if="project"
      class="track-area"
      @contextmenu.prevent="openContextMenu"
    >
      <div class="track-rail" data-testid="timeline-rail" @wheel="scrollRail">
        <div class="ruler-space">分∶秒</div>
        <div
          class="rail-rows"
          :style="{ transform: 'translateY(-' + verticalScroll + 'px)' }"
        >
          <div ref="motionRail" />
          <div v-if="cameraCount" ref="cameraRail" />
          <div v-if="!primaryTrack" class="track-label media-head"><Film :size="14" />画面</div>
          <div
            v-for="track in shownTracks"
            :key="track.id"
            class="track-label media-head"
            :data-head-kind="track.kind"
            :data-timeline-track="track.id"
            :class="{ target: dropTrackId === track.id }"
            :data-reference-focus="
              (referenceFocus?.target.kind === 'track' &&
                referenceFocus.target.id === track.id) ||
              undefined
            "
            :data-agent-change="changedTracks.has(track.id) || undefined"
            tabindex="0"
          >
            <AudioLines v-if="track.kind === 'audio'" :size="14" />
            <Film v-else-if="track.index === 0" :size="14" />
            <Layers2 v-else :size="14" />
            <span :title="track.name">{{ track === primaryTrack ? '画面' : track.name }}</span>
            <Button v-if="track === primaryTrack && secondaryTracks.length" type="button" class="media-disclosure" :aria-expanded="mediaExpanded" :title="mediaExpanded ? '收起附加素材' : '展开叠加画面、配音和配乐'" @click="mediaExpanded=!mediaExpanded">
              <component :is="mediaExpanded?ChevronDown:ChevronRight" :size="12" />{{ secondaryTracks.length }}
            </Button>
            <Button
              v-if="
                !readOnly &&
                track.id !== pendingTrackId &&
                track.index > 0 &&
                trackEmpty(track.id)
              "
              type="button"
              class="track-remove"
              :aria-label="`删除轨道 ${track.name}`"
              title="删除空轨道"
              @click="removeTrack(track.id)"
            >
              ×
            </Button>
          </div>
          <div
            class="track-label subtitle-head"
            :data-reference-focus="
              referenceFocus?.target.kind === 'subtitle-track' || undefined
            "
            data-timeline-subtitles
            tabindex="0"
          >
            <Captions :size="14" aria-hidden="true" />
            <span>字幕</span>
          </div>
        </div>
      </div>
      <div
        ref="scrollElement"
        class="timeline-scroll"
        @scroll="syncScroll"
        @dragover="onLaneDragOver"
        @dragleave="leaveTimeline"
        @drop="onLaneDrop"
      >
        <div
          class="sequence-content"
          @click.self="clickBlank"
          :style="{
            width: contentWidth + 'px',
            minWidth: '100%',
            '--tick-width': pixelsPerSecond * tickStep + 'px',
          }"
        >
          <div
            ref="ruler"
            class="timeline-ruler"
            @pointerdown="scrubRuler"
            @click="!$event.detail && seek($event)"
          >
            <span
              v-for="tick in ticks"
              :key="tick"
              class="ruler-tick"
              :style="{ left: `${tick * pixelsPerSecond}px` }"
            >
              {{ formatTimecode(tick).slice(0, -3) }}
            </span>
            <span
              data-timeline-playhead
              class="playhead-cap"
              :style="{
                left: workspace.state.playhead * pixelsPerSecond + 'px',
              }"
            />
          </div>
          <div class="track-rows">
            <MotionLane v-for="kind in effectLanes" :key="kind" :kind="kind"
              :rail="kind==='motion'?motionRail:cameraRail" :scale="pixelsPerSecond"
              :scroll-left="horizontalScroll" :viewport-width="viewportWidth"
              @seek="clickBlank" @inspect-agent="emit('inspect-agent')" />
            <div v-if="!primaryTrack" class="track-row media-row" @click.self="clickBlank" />
            <div
              v-for="track in shownTracks"
              :key="track.id"
              class="track-row media-row"
              :data-track-kind="track.kind"
              :data-reference-focus="
                (referenceFocus?.target.kind === 'track' &&
                  referenceFocus.target.id === track.id) ||
                undefined
              "
              :class="{ 'drop-target': dropTrackId === track.id }"
              :data-agent-change="changedTracks.has(track.id) || undefined"
            >
              <div
                class="lane"
                @click.self="clickBlank"
                :data-timeline-track="track.id"
              >
                <div
                  v-if="ghost && dropTrackId === track.id"
                  class="drop-ghost"
                  data-testid="timeline-drop-ghost"
                  :style="{
                    left: ghost.start * pixelsPerSecond + 'px',
                    width: ghost.duration * pixelsPerSecond + 'px',
                  }"
                >
                  {{ assetsById.get(ghost.assetId)?.displayName }} ·
                  {{ formatTimecode(ghost.start) }}
                </div>
                <div
                  v-for="clip in trackClips(track.id)"
                  :key="clip.id"
                  class="timeline-clip video-clip"
                  :class="{
                    selected: workspace.state.selectedClipId === clip.id,
                    dragging: draggingClipId === clip.id,
                  }"
                  :style="clipStyle(clip.id)"
                  :data-clip-id="clip.id"
                  :data-offline-source="offlineSource(assetFor(clip)) || undefined"
                  :data-agent-change="changedClips.has(clip.id) || undefined"
                  role="button"
                  tabindex="0"
                  :draggable="!readOnly"
                  :aria-label="`片段 ${clipNumber(clip.id)}：${assetFor(clip)?.displayName ?? clip.assetId}${offlineSource(assetFor(clip)) ? ' · 原片离线' : ''}`"
                  :title="`${assetFor(clip)?.displayName ?? clip.assetId} · ${formatTimecode(clip.timelineStart)}–${formatTimecode(clip.timelineStart + clipTimelineDuration(clip))}`"
                  @click.stop="selectClip(clip.id,$event)"
                  @dblclick.stop="relinkClip(clip)"
                  @keydown.enter="selectClip(clip.id)"
                  @dragstart="startClipDrag($event, clip)"
                  @dragend="draggingClipId = ''"
                >
                  <span class="hit-area" aria-hidden="true" />
                  <div class="segment-face">
                    <AssetThumbnail
                      v-if="
                        track.kind !== 'audio' &&
                        assetFor(clip) &&
                        !offlineSource(assetFor(clip))
                      "
                      class="clip-poster"
                      :asset="assetFor(clip)!"
                      filmstrip
                      :poster-time="clip.sourceIn"
                      :poster-end="clip.sourceOut"
                      :session-id="workspace.state.sessionId"
                    />
                    <span class="clip-copy">
                      <strong
                        ><AudioLines
                          v-if="track.kind === 'audio'"
                          :size="12"
                        /><Film v-else :size="12" />{{
                          assetFor(clip)?.displayName
                        }}</strong
                      >
                      <span
                        v-if="offlineSource(assetFor(clip))"
                        class="clip-offline-status"
                      >
                        <Unlink2 :size="11" aria-hidden="true" />原片离线
                      </span>
                      <span
                        v-else
                        class="clip-audio"
                        :class="{
                          muted: assetFor(clip)?.kind === 'image' || clip.muted,
                        }"
                      >
                        <VolumeX
                          v-if="assetFor(clip)?.kind === 'image' || clip.muted"
                          :size="12"
                        />
                        <Volume2 v-else :size="12" />
                        <span>
                          {{
                            assetFor(clip)?.kind === 'image'
                              ? '无原声'
                              : clip.muted
                                ? '已静音'
                                : `${Math.round(clip.volume * 100)}% ${track.kind === 'audio' ? '音量' : '原声'}`
                          }}
                        </span>
                        <span
                          v-if="clipWaveforms.get(clip.id)?.length"
                          class="clip-wave"
                          aria-hidden="true"
                        >
                          <i
                            v-for="(peak, index) in clipWaveforms.get(clip.id)"
                            :key="index"
                            :style="{ height: `${Math.round(peak * 100)}%` }"
                          />
                        </span>

                      </span>
                    </span>
                  </div>
                  <span
                    v-if="!readOnly"
                    class="trim-handle left"
                    @pointerdown="beginTrim($event, clip, 'left')"
                  />
                  <span
                    v-if="!readOnly"
                    class="trim-handle right"
                    @pointerdown="beginTrim($event, clip, 'right')"
                  />
                </div>
              </div>
            </div>
            <div
              class="track-row subtitle-row"
              data-track-kind="subtitle"
              :data-reference-focus="
                referenceFocus?.target.kind === 'subtitle-track' || undefined
              "
            >
              <div class="lane" @click.self="clickBlank">
                <div
                  v-for="cue in layout.subtitles"
                  :key="cue.id"
                  class="timeline-clip subtitle-clip"
                  :class="{
                    selected: workspace.state.selectedSubtitleId === cue.id,
                  }"
                  :style="cueStyle(cue)"
                  :data-subtitle-id="cue.id"
                  :data-agent-change="changedSubtitles.has(cue.id) || undefined"
                  role="button"
                  tabindex="0"
                  :aria-label="`字幕：${cue.text}`"
                  :title="`${cue.text} · ${formatTimecode(cue.start)}–${formatTimecode(cue.end)}`"
                  @click.stop="selectSubtitle(cue.id)"
                  @keydown.enter="selectSubtitle(cue.id)"
                  @pointerdown="beginCueMove($event, cue)"
                >
                  <span class="hit-area" aria-hidden="true" />
                  <div class="segment-face">
                    <span class="subtitle-text">{{ cue.text }}</span>
                  </div>
                  <span
                    v-if="!readOnly"
                    class="trim-handle left"
                    @pointerdown="beginCueTrim($event, cue, 'left')"
                  />
                  <span
                    v-if="!readOnly"
                    class="trim-handle right"
                    @pointerdown="beginCueTrim($event, cue, 'right')"
                  />
                </div>
                <span v-if="!layout.subtitles.length" class="lane-hint"
                  >字幕会显示在这里</span
                >
              </div>
            </div>
          </div>
          <div
            v-if="referenceFocus?.target.kind === 'range'"
            class="ripple-range"
            data-reference-range
            aria-hidden="true"
            :style="{
              left: `${referenceFocus.start * pixelsPerSecond}px`,
              width: `${(referenceFocus.end - referenceFocus.start) * pixelsPerSecond}px`,
            }"
          />
          <div
            v-if="rippleRange"
            class="ripple-range"
            aria-hidden="true"
            :style="{
              left: `${rippleRange.start * pixelsPerSecond}px`,
              width: `${(rippleRange.end - rippleRange.start) * pixelsPerSecond}px`,
            }"
          />
          <div
            class="playhead"
            aria-hidden="true"
            :style="{ left: `${workspace.state.playhead * pixelsPerSecond}px` }"
          />
          <div
            v-if="
              !project.clips.length &&
              !workspace.motionScenes.value.length &&
              !workspace.visibleMotionWork.value
            "
            class="timeline-empty"
          >
            <Film :size="20" />
            <span>时间线还是空的</span>
            <Button
              v-if="!readOnly"
              type="button"
              size="sm"
              @click="emit('import')"
            >
              <Import :size="14" />导入第一个素材
            </Button>
          </div>
        </div>
      </div>
    </div>
    <footer v-if="project" class="timeline-foot">
      <span
        ><Clock3 :size="12" />{{
          formatTimecode(workspace.state.playhead)
        }}</span
      >
      <span role="status">{{
        readOnly ? '工程只读' : dropHint || '拖动素材到时间线'
      }}</span>
    </footer>
    <span
      ref="contextAnchor"
      class="timeline-context-anchor"
      :style="{ left: `${contextPoint.x}px`, top: `${contextPoint.y}px` }"
      aria-hidden="true"
    />
    <Menu
      v-model:open="contextOpen"
      :anchor="contextAnchor"
      label="时间线操作"
      align="start"
      dense
    >
      <MenuItem
        data-testid="timeline-add-reference"
        @select="addReference(contextReference)"
      >
        <template #icon><MessageSquareText :size="16" /></template>
        添加到对话
      </MenuItem>
      <MenuItem v-if="contextRange" @select="addReference(contextRange)">
        添加选区到对话
      </MenuItem>
      <template
        v-if="
          !readOnly &&
          menuTarget &&
          ['clip', 'subtitle'].includes(menuTarget.target.kind)
        "
      >
        <MenuItem variant="separator" />
        <MenuItem
          :disabled="Boolean(workspace.referenceUnavailable(menuTarget))"
          :description="
            menuTarget.target.kind === 'clip' ? '保留其他片段的位置' : undefined
          "
          @select="deleteContext(false)"
          >删除{{
            menuTarget.target.kind === 'clip' ? '片段' : '字幕'
          }}</MenuItem
        >
        <MenuItem
          :disabled="Boolean(workspace.referenceUnavailable(menuTarget))"
          description="删除此区间，所有轨道同步收拢"
          @select="deleteContext(true)"
          >波纹删除</MenuItem
        >
      </template>
    </Menu>
  </section>
</template>

<style scoped>
.editor-timeline {
  --track-label-width: 104px;
  container: timeline-panel / inline-size;
  --track-tint: var(--editor-accent);
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-text));
}
.timeline-context-anchor {
  position: fixed;
  width: 1px;
  height: 1px;
  pointer-events: none;
}
.editor-timeline[data-drop-active] {
  box-shadow: inset 0 0 0 1px rgb(var(--editor-accent));
}
.timeline-toolbar {
  background: rgb(var(--editor-panel-raised));
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  flex: none;
  align-items: center;
  column-gap: var(--space-2);
  min-height: var(--editor-pane-header-h);
  padding: var(--space-1) var(--space-3);
  border-bottom: 0.5px solid rgb(var(--editor-line));
}
.timeline-versions {
  grid-column: 1 / -1;
  min-width: 0;
}
.timeline-versions:not(:has(> *)) {
  display: none;
}
.timeline-versions:has(> *) {
  padding-top: var(--space-1);
}
@container timeline-panel (max-width: 800px) {
  .timeline-title span {
    display: none;
  }
}
@container timeline-panel (max-width: 570px) {
  .timeline-toolbar {
    padding-inline: var(--space-2);
  }
  .track-area {
    --track-label-width: 80px;
    --motion-nav-height: 66px;
  }
}
.timeline-title {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  white-space: nowrap;
}
.timeline-title strong {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
}
.timeline-title span {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.timeline-actions {
  display: flex;
  min-width: 0;
  justify-content: flex-end;
  align-items: center;
  gap: var(--space-0-5);
}
.timeline-actions :deep(.ds-button) {
  flex: none;
  white-space: nowrap;
  height: 26px;
  padding: 0 var(--space-1-5);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.timeline-actions :deep(.ds-button:hover:not(:disabled)) {
  background: var(--surface-hover);
  color: rgb(var(--editor-text));
}
.timeline-actions :deep(.ds-button:disabled) {
  opacity: 0.3;
}
.timeline-actions :deep(.ds-button.square) {
  justify-content: center;
  width: 26px;
  padding: 0;
}
.toolbar-separator {
  width: 0.5px;
  height: 16px;
  margin: 0 var(--space-1);
  background: var(--hairline);
}
.trim-hint {
  margin-right: var(--space-2);
  color: rgb(var(--editor-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
.track-area {
  --ruler-height: 30px;
  --media-height: 62px;
  --subtitle-height: 35px;

  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: var(--track-label-width) minmax(0, 1fr);
}
.track-rail {
  position: relative;
  overflow: hidden;
  border-right: 0.5px solid rgb(var(--editor-line));
  background: rgb(var(--editor-panel));
}
.rail-rows,
.track-rows {
  display: flex;
  flex-direction: column;
}
.timeline-scroll {
  container-type: inline-size;
  position: relative;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  isolation: isolate;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgb(var(--editor-muted) / 0.45) transparent;
  background: rgb(var(--editor-panel-raised));
}
.sequence-content {
  position: relative;
  min-height: 100%;
}
.ruler-space,
.timeline-ruler {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  box-sizing: border-box;
  height: var(--ruler-height);
  border-bottom: 0.5px solid rgb(var(--editor-line));
  background-color: rgb(var(--editor-panel-raised));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--editor-muted));
}
.ruler-space {
  display: flex;
  align-items: center;
  padding-left: var(--space-3);
}
.timeline-ruler {
  touch-action: none;
  cursor: crosshair;
  user-select: none;
  background-image: repeating-linear-gradient(
    90deg,
    rgb(var(--editor-muted) / 0.4) 0 1px,
    transparent 1px calc(var(--tick-width) / 5)
  );
  background-size: 100% 5px;
  background-position: left bottom;
  background-repeat: no-repeat;
}
.ruler-tick {
  position: absolute;
  bottom: var(--space-1);
  line-height: 1;
  border-left: 0.5px solid rgb(var(--editor-muted) / 0.5);
  padding: 0 0 2px var(--space-1);
  white-space: nowrap;
  pointer-events: none;
}
.track-row {
  display: flex;
  box-sizing: border-box;
}
.media-row,
.media-head {
  height: var(--media-height);
}
.media-row,
.track-label,
.subtitle-row {
  border-bottom: 0.5px solid rgb(var(--editor-line) / 0.75);
}
.media-row[data-track-kind='audio'],
.media-head[data-head-kind='audio'] {
  order: 0;
}
.subtitle-row,
.subtitle-head {
  order: 1;
  height: var(--subtitle-height);
}
.track-label.target,
.media-row.drop-target .lane {
  background: rgb(var(--editor-accent-soft));
}
.track-label {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-1-5);
  box-sizing: border-box;
  width: 100%;
  padding: 0 var(--space-2);
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.timeline-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
  min-height: 23px;
  border-top: 0.5px solid rgb(var(--editor-line));
  padding: 0 var(--space-2-5);
  font-size: var(--fs-xxxs);
  color: rgb(var(--editor-muted));
}
.timeline-foot span:first-child {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-family: var(--font-mono);
}
.timeline-foot [role='status'] {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.timeline-zoom {
  max-width: 60px;
}
.timeline-actions :deep(.snap-enabled) {
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}
.drop-ghost {
  pointer-events: none;
  position: absolute;
  z-index: var(--z-raised);
  top: var(--space-1);
  bottom: var(--space-1);
  box-sizing: border-box;
  border: 2px dashed rgb(var(--editor-accent));
  border-radius: var(--r-xs);
  padding: var(--space-1);
  overflow: hidden;
  white-space: nowrap;
  background: rgb(var(--editor-accent-soft) / 0.9);
  font-size: var(--fs-xxxs);
}
[data-track-kind='audio'],
[data-head-kind='audio'] {
  --track-tint: var(--editor-audio);
}
[data-track-kind='subtitle'] {
  --track-tint: var(--accent);
}
.track-label > svg {
  color: rgb(var(--track-tint));
  flex: none;
}
.track-label > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.track-remove {
  margin-left: auto;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: var(--r-xs);
  background: transparent;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  cursor: pointer;
}
.track-remove:hover {
  background: var(--surface-hover);
  color: rgb(var(--editor-text));
}
.lane {
  position: relative;
  flex: 1;
  min-width: 0;
  background: rgb(var(--editor-panel-raised));
}
.lane::before {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(
    90deg,
    rgb(var(--editor-line) / 0.44) 1px,
    transparent 1px
  );
  background-size: var(--tick-width) 100%;
  content: '';
  pointer-events: none;
}
.timeline-clip {
  position: absolute;
  top: var(--space-1);
  bottom: var(--space-1);
  display: flex;
  align-items: center;
  box-sizing: border-box;
  cursor: grab;
  user-select: none;
}
.hit-area {
  position: absolute;
  inset: 0 var(--hit-right, 0px) 0 var(--hit-left, 0px);
}
.segment-face {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgb(var(--editor-line));
  border-radius: var(--r-xs);
  background: rgb(var(--editor-panel-raised));
  color: rgb(var(--editor-text));
  cursor: grab;
  user-select: none;
}
.segment-face::after {
  position: absolute;
  inset: 0;
  border: 0.5px solid rgb(var(--track-tint) / 0.45);
  border-radius: inherit;
  pointer-events: none;
  content: '';
}
.timeline-clip[data-offline-source] .segment-face {
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
}
.timeline-clip[data-offline-source] .segment-face::after {
  border-color: rgb(var(--error) / 0.45);
}
.timeline-clip[data-offline-source] .clip-copy strong {
  background: transparent;
  color: rgb(var(--editor-text));
}
.clip-offline-status {
  display: flex;
  align-items: center;
  gap: var(--space-0-5);
  height: 14px;
  min-width: 0;
  overflow: hidden;
  padding-inline: var(--space-1);
  font-size: var(--fs-xxxs);
  white-space: nowrap;
}
.clip-offline-status svg {
  flex: none;
}
[data-track-kind='audio'] .segment-face {
  background: color-mix(
    in srgb,
    rgb(var(--track-tint)) 22%,
    rgb(var(--editor-panel))
  );
}
.timeline-clip.selected .segment-face::after {
  box-shadow: inset 0 0 0 2px rgb(var(--track-tint));
}
[data-readonly] .timeline-clip,
[data-readonly] .segment-face {
  cursor: pointer;
}
.timeline-clip[data-agent-change]:not(.selected) .segment-face::after {
  box-shadow: inset 0 0 0 1px rgb(var(--editor-accent));
}
.timeline-clip[data-agent-change]::after {
  position: absolute;
  top: var(--space-1);
  right: var(--space-1);
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgb(var(--editor-accent));
  content: '';
}
.track-label[data-reference-focus],
.track-label[data-agent-change] {
  color: rgb(var(--editor-accent));
}
.timeline-clip.dragging {
  opacity: 0.45;
}
.ds-button.media-disclosure {
  height: auto;
  display: inline-flex;
  align-items: center;
  background: transparent;
  border: 0;
  color: rgb(var(--editor-muted));
  cursor: pointer;
  padding: var(--space-0-5);
}
.clip-poster {
  position: absolute;
  inset: 0 0 14px;
  width: 100%;
  height: auto;
  pointer-events: none;
}
.clip-copy {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-width: 0;
  pointer-events: none;
}
.clip-copy strong {
  margin-inline-start: var(--label-inset, 0px);
  align-self: flex-start;
  max-width: 100%;
  overflow: hidden;
  padding: 0 var(--space-1);
  color: rgb(var(--media-overlay-fg));
  background: rgb(var(--media-overlay-bg) / 0.72);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.clip-copy strong svg {
  vertical-align: -1px;
  margin-right: var(--space-0-5);
}
.clip-audio {
  display: flex;
  align-items: center;
  gap: var(--space-0-5);
  flex: none;
  height: 14px;
  overflow: hidden;
  padding-inline: var(--space-0-5);
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  white-space: nowrap;
}
.clip-audio > svg {
  flex: none;
  width: 10px;
}
.clip-audio > span:first-of-type {
  position: absolute;
  clip-path: inset(50%);
  width: 1px;
  height: 1px;
  overflow: hidden;
}
.clip-audio.muted {
  color: rgb(var(--editor-muted));
}
.clip-wave {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 1px;
  height: 12px;
  overflow: hidden;
}
.clip-wave i {
  display: block;
  flex: 1;
  min-width: 1px;
  background: currentColor;
  opacity: 0.78;
}
.timeline-clip.selected .segment-face::after {
  box-shadow: inset 0 0 0 2px rgb(var(--editor-accent));
}

.trim-handle {
  position: absolute;
  z-index: var(--z-raised);
  top: 0;
  bottom: 0;
  width: min(7px, 22%);
  cursor: ew-resize;
}
.trim-handle:hover {
  background: rgb(var(--editor-accent) / 0.45);
}
.trim-handle.left {
  left: 0;
}
.trim-handle.right {
  right: 0;
}

.subtitle-clip {
  top: var(--space-1-5);
  bottom: var(--space-1-5);
}
.subtitle-clip .segment-face {
  background: color-mix(
    in srgb,
    rgb(var(--track-tint)) 18%,
    rgb(var(--editor-panel))
  );
}
.subtitle-text {
  margin: 0 var(--space-2) 0 calc(var(--label-inset,0px) + var(--space-2));
  overflow: hidden;
  color: rgb(var(--editor-text));
  font-size: var(--fs-xxxs);
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}
.lane-hint {
  position: absolute;
  top: 50%;
  left: var(--space-3);
  color: rgb(var(--editor-muted) / 0.7);
  font-size: var(--fs-xxxs);
  transform: translateY(-50%);
  pointer-events: none;
}
.ripple-range {
  position: absolute;
  z-index: var(--z-raised);
  inset-block: 0;
  box-sizing: border-box;
  border-inline: 0.5px solid rgb(var(--editor-accent) / 0.65);
  background: rgb(var(--editor-accent) / 0.15);
  pointer-events: none;
}
.playhead {
  position: absolute;
  z-index: var(--z-raised);
  top: var(--ruler-height);
  bottom: 0;
  width: 1px;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: rgb(var(--editor-accent));
  pointer-events: none;
}
.playhead-cap {
  touch-action: none;
  cursor: ew-resize;
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgb(var(--editor-accent));
}
.playhead-cap::before {
  content: '';
  position: absolute;
  top: 0;
  left: calc(-1 * var(--space-1));
  width: 9px;
  height: 12px;
  background: rgb(var(--editor-accent));
  clip-path: polygon(0 0, 100% 0, 100% 66%, 50% 100%, 0 66%);
}
.timeline-empty {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  gap: var(--space-2-5);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  transform: translate(-50%, -50%);
  white-space: nowrap;
  pointer-events: none;
}
.timeline-empty :deep(.ds-button) {
  pointer-events: auto;
}
@media (max-width: 1050px) {
  .timeline-title span {
    display: none;
  }
}
</style>
