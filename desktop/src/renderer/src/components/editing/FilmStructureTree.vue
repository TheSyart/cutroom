<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue'
import {
  AlertTriangle,
  AtSign,
  Camera,
  Captions,
  ChevronRight,
  Film,
  GitCompare,
  Image as ImageIcon,
  Minus,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Sparkles,
  Target,
  Upload,
} from 'lucide-vue-next'
import {
  resolveFilmStructureTree,
  type FilmStructureCoverSummary,
  type FilmStructureSceneDiff,
  type FilmStructureTreeDiff,
  type ResolvedStructureChapter,
  type ResolvedStructureMotionNode,
  type ResolvedStructureScene,
  type TimelineReferenceTarget,
  type VideoAgentActivityEvent,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import { formatTimecode } from './editingViewModel'
import { useEditingWorkspace } from './editingStore'
import AgentCursorLayer from './AgentCursorLayer.vue'
import MotionNodeCard from './MotionNodeCard.vue'
import { core } from '../../api/http'

export interface ActivePlayerSlotRect {
  nodeId: string
  x: number
  y: number
  w: number
  h: number
}

export interface PipTargetPayload {
  id: string
  title: string
  start: number
  end?: number
}

const props = defineProps<{
  activity: VideoAgentActivityEvent | null
  activePlayerNodeId: string | null
  pipActiveNodeId?: string | null
  coverRevision: number
}>()

const emit = defineEmits<{
  'play-root': [seekTime?: number]
  'play-chapter': [chapter: ResolvedStructureChapter, seekTime?: number]
  'play-scene': [scene: ResolvedStructureScene, seekTime?: number]
  'play-motion': [motion: ResolvedStructureMotionNode]
  'open-pip': [target: PipTargetPayload]
  'add-reference': [target: TimelineReferenceTarget]
  'refresh-rationale': [scene: ResolvedStructureScene]
  'undo-diff': []
  'import-media': []
  'slot-rect-change': [rect: ActivePlayerSlotRect | null]
}>()

const workspace = useEditingWorkspace()
const project = workspace.displayProject

const paneRef = ref<HTMLElement | null>(null)
const viewportRef = ref<HTMLElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)

/* ── Mind-Map Infinite Pan & Ctrl/Meta + Wheel Cursor-Centered Zoom ── */
const MIN_ZOOM = 0.45
const MAX_ZOOM = 1.85
const panX = ref(16)
const panY = ref(12)
const zoom = ref(1)
const panning = ref(false)
let cleanupPan: (() => void) | null = null

const followAgent = ref(true)
const followPausedByUser = ref(false)
const coverExpanded = ref(false)
const lightboxCover = ref<{
  setId: string
  variantId: string
  aspectRatio: string
  title: string
  url: string
} | null>(null)

const openChapters = reactive(new Set<string>())
const openBranches = reactive(new Set<string>())
const coverSummaries = ref<FilmStructureCoverSummary[]>([])
const coverUrls = reactive(new Map<string, string>())
const assetThumbUrls = reactive(new Map<string, string>())

/* Real Undo-Backed Before/After Diff */
const treeDiff = ref<FilmStructureTreeDiff | null>(null)
const diffMode = ref(false)

async function loadTreeDiff(): Promise<void> {
  const sessionId = workspace.state.sessionId
  if (!sessionId || !project.value) {
    treeDiff.value = null
    return
  }
  try {
    const next = await core('videoProject.treeDiff', { sessionId })
    treeDiff.value = next ?? null
    if (!next?.hasChanges) diffMode.value = false
  } catch {
    treeDiff.value = null
  }
}

watch(
  [
    () => workspace.state.sessionId,
    () => project.value?.projectId,
    () => project.value?.revision,
  ],
  () => {
    void loadTreeDiff()
  },
  { immediate: true },
)

const activeDiff = computed<FilmStructureTreeDiff | null>(() =>
  diffMode.value && treeDiff.value?.hasChanges ? treeDiff.value : null,
)

function sceneDiffFor(sceneId: string): FilmStructureSceneDiff | null {
  return activeDiff.value?.scenes[sceneId] ?? null
}

/* Load real cover sets + media URLs from Core */
async function loadCovers(): Promise<void> {
  const sessionId = workspace.state.sessionId
  const projectId = project.value?.projectId
  if (!sessionId || !projectId) {
    coverSummaries.value = []
    return
  }
  try {
    const res = await core('videoCover.get', { sessionId, projectId })
    const items: FilmStructureCoverSummary[] = []
    for (const set of res.sets ?? []) {
      for (const variant of set.variants ?? []) {
        if (!variant.assetId) continue
        items.push({
          setId: set.id,
          variantId: variant.id,
          aspectRatio: variant.ratio,
          assetId: variant.assetId,
          title: set.brief?.title || variant.ratio,
          primary: items.length === 0,
        })
        if (variant.path && !coverUrls.has(variant.assetId)) {
          void core('files.mediaUrl', {
            source: 'project',
            sessionId,
            path: variant.path,
          })
            .then((media) => {
              if (media?.url) coverUrls.set(variant.assetId!, media.url)
            })
            .catch(() => undefined)
        }
      }
    }
    coverSummaries.value = items
  } catch {
    coverSummaries.value = []
  }
}

watch(
  [() => workspace.state.sessionId, () => project.value?.projectId, () => props.coverRevision],
  () => {
    void loadCovers()
  },
  { immediate: true },
)

const tree = computed(() => {
  const current = project.value
  if (!current) return null
  return resolveFilmStructureTree(current, coverSummaries.value)
})

/* Load image asset preview URLs when assets change */
watch(
  () => project.value?.assets,
  (assets) => {
    const sessionId = workspace.state.sessionId
    if (!assets || !sessionId) return
    for (const asset of assets) {
      if (asset.kind !== 'image' || !asset.path || assetThumbUrls.has(asset.id))
        continue
      void core('files.mediaUrl', {
        source: 'project',
        sessionId,
        path: asset.path,
      })
        .then((media) => {
          if (media?.url) assetThumbUrls.set(asset.id, media.url)
        })
        .catch(() => undefined)
    }
  },
  { immediate: true },
)

/* Default: expand ONLY the first Act so the bidirectional graph stays focused & crisp */
watch(
  () => tree.value?.chapters.map((c) => c.id).join(','),
  () => {
    const chapters = tree.value?.chapters ?? []
    if (chapters.length > 0 && openChapters.size === 0) {
      openChapters.add(chapters[0]!.id)
    }
  },
  { immediate: true },
)

const primaryCoverUrl = computed(() => {
  const first = tree.value?.covers[0]
  return first ? (coverUrls.get(first.assetId) ?? null) : null
})

/* ── 1fps FFmpeg Contact-Sheet Hover-to-Scrub (Zero Live Decoders) ── */
interface FilmstripEntry {
  url: string
  frameCount: number
}
interface ScrubHoverState {
  active: boolean
  ratio: number
  frameIdx: number
  time: number
  linePx: number
}
const filmstrips = reactive(new Map<string, FilmstripEntry>())
const filmstripRequested = new Set<string>()
const scrubStates = reactive(new Map<string, ScrubHoverState>())

function filmstripSourceRange(
  scene: ResolvedStructureScene,
): { assetId: string; sourceIn: number; sourceOut: number } | null {
  const anchor = scene.anchor
  if (anchor.kind === 'source_range') {
    const asset = project.value?.assets.find(
      (a) => a.id === anchor.assetId && a.kind === 'video',
    )
    if (!asset) return null
    return {
      assetId: asset.id,
      sourceIn: anchor.sourceIn,
      sourceOut: anchor.sourceOut,
    }
  }
  const firstClip = project.value?.clips.find((c) => scene.clipIds.includes(c.id))
  if (!firstClip) return null
  const asset = project.value?.assets.find(
    (a) => a.id === firstClip.assetId && a.kind === 'video',
  )
  if (!asset) return null
  return {
    assetId: asset.id,
    sourceIn: firstClip.sourceIn,
    sourceOut: firstClip.sourceOut,
  }
}

function rootFilmstripRange(): {
  assetId: string
  sourceIn: number
  sourceOut: number
} | null {
  const firstVideo = project.value?.assets.find(
    (a) => a.kind === 'video' && (a.duration ?? 0) > 0.2,
  )
  if (!firstVideo) return null
  return {
    assetId: firstVideo.id,
    sourceIn: 0,
    sourceOut: Math.max(0.5, firstVideo.duration ?? tree.value?.totalDuration ?? 1),
  }
}

function ensureFilmstrip(
  nodeKey: string,
  range: { assetId: string; sourceIn: number; sourceOut: number } | null,
): void {
  const sessionId = workspace.state.sessionId
  if (!sessionId || !range) return
  const cacheKey = `${sessionId}:${range.assetId}:${Math.round(range.sourceIn * 10)}:${Math.round(range.sourceOut * 10)}`
  if (filmstrips.has(nodeKey) || filmstripRequested.has(cacheKey)) return
  filmstripRequested.add(cacheKey)
  void core('videoProject.sceneFilmstrip', {
    sessionId,
    assetId: range.assetId,
    sourceIn: range.sourceIn,
    sourceOut: range.sourceOut,
    maxFrames: 8,
  })
    .then((res) => {
      if (res?.url && res.frameCount >= 2) {
        filmstrips.set(nodeKey, {
          url: res.url,
          frameCount: res.frameCount,
        })
      }
    })
    .catch(() => undefined)
}

function onViewportPointerMove(
  event: PointerEvent,
  nodeKey: string,
  start: number,
  end: number,
  range: { assetId: string; sourceIn: number; sourceOut: number } | null,
): void {
  if (props.activePlayerNodeId === nodeKey) return
  ensureFilmstrip(nodeKey, range)
  const el = event.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0) return
  const ratio = Math.max(
    0,
    Math.min(0.999, (event.clientX - rect.left) / rect.width),
  )
  const strip = filmstrips.get(nodeKey)
  const frames = strip?.frameCount ?? 8
  const frameIdx = Math.min(frames - 1, Math.floor(ratio * frames))
  const span = Math.max(0.1, end - start)
  scrubStates.set(nodeKey, {
    active: true,
    ratio,
    frameIdx,
    time: start + ratio * span,
    linePx: Math.round((ratio * rect.width) / Math.max(0.2, zoom.value)),
  })
}

function onViewportPointerLeave(nodeKey: string): void {
  scrubStates.delete(nodeKey)
}

function filmstripStyle(nodeKey: string): Record<string, string> {
  const strip = filmstrips.get(nodeKey)
  if (!strip) return {}
  const state = scrubStates.get(nodeKey)
  const frameIdx = state?.active ? state.frameIdx : 0
  const denom = Math.max(1, strip.frameCount - 1)
  const posPct = (frameIdx / denom) * 100
  return {
    backgroundImage: `url(${strip.url})`,
    backgroundSize: `${strip.frameCount * 100}% 100%`,
    backgroundPosition: `${posPct.toFixed(2)}% 50%`,
  }
}

/* ── Active Playing & Agent Activity Resolution ── */
const playingContext = computed(() => {
  const current = tree.value
  if (!current || !workspace.state.playing) {
    return { chapterId: null as string | null, sceneId: null as string | null }
  }
  const t = workspace.state.playhead
  for (const ch of current.chapters) {
    for (const sc of ch.scenes) {
      if (sc.status === 'active' && t >= sc.start - 0.05 && t <= sc.end + 0.05) {
        return { chapterId: ch.id, sceneId: sc.id }
      }
    }
  }
  return { chapterId: null, sceneId: null }
})

const activeTargetNodeId = computed<string | null>(() => {
  const act = props.activity
  const current = tree.value
  if (!act || !current) return null
  if (act.targetKind === 'sources') return 'sources'
  if (act.targetKind === 'outline') return 'outline'
  if (act.targetKind === 'cover') return current.covers.length > 0 ? 'cover-branch' : 'root'
  if (act.targetKind === 'chapter' && act.targetId) {
    if (current.chapters.some((c) => c.id === act.targetId)) return act.targetId
  }
  if (act.targetKind === 'scene' && act.targetId) {
    for (const ch of current.chapters) {
      if (ch.scenes.some((s) => s.id === act.targetId)) return act.targetId
    }
  }
  if (act.targetKind === 'motion' && act.targetId) {
    for (const ch of current.chapters) {
      for (const sc of ch.scenes) {
        if (sc.motionNodes.some((m) => m.id === act.targetId)) {
          return `motion-${act.targetId}`
        }
      }
    }
  }
  if (typeof act.time === 'number') {
    for (const ch of current.chapters) {
      for (const sc of ch.scenes) {
        if (act.time >= sc.start - 0.1 && act.time <= sc.end + 0.1) return sc.id
      }
    }
  }
  return 'root'
})

/* Expand the Act owning an active Agent target so the cursor always lands on a visible node */
watch(
  () => props.activity,
  (act) => {
    if (!act || act.phase !== 'start' || !tree.value) return
    const targetId = activeTargetNodeId.value
    if (!targetId) return
    for (const ch of tree.value.chapters) {
      if (
        ch.id === targetId ||
        ch.scenes.some(
          (sc) =>
            sc.id === targetId ||
            sc.motionNodes.some((m) => `motion-${m.id}` === targetId),
        )
      ) {
        openChapters.add(ch.id)
      }
    }
  },
)

/* ── Expanded Scenes & Motion Lists for Columns 3 & 4 ── */
const visibleScenes = computed<ResolvedStructureScene[]>(() => {
  const current = tree.value
  if (!current) return []
  return current.chapters
    .filter((ch) => openChapters.has(ch.id))
    .flatMap((ch) => ch.scenes)
})

function nonMotionBranches(sc: ResolvedStructureScene) {
  return sc.branches.filter((br) => br.kind !== 'motion')
}

/* ── DOM Node Registry & Zoom-Invariant SVG Bézier Wire Engine ── */
const nodeEls = new Map<string, HTMLElement>()
const viewportEls = new Map<string, HTMLElement>()

function bindNodeRef(id: string, el: unknown): void {
  const dom =
    el && typeof el === 'object' && '$el' in el
      ? ((el as { $el?: unknown }).$el as HTMLElement | null)
      : (el as HTMLElement | null)
  if (dom instanceof HTMLElement) nodeEls.set(id, dom)
  else nodeEls.delete(id)
}

function bindViewportRef(id: string, el: unknown): void {
  if (el instanceof HTMLElement) viewportEls.set(id, el)
  else viewportEls.delete(id)
}

interface WireEdge {
  id: string
  d: string
  x2: number
  y2: number
  kind: 'main' | 'satellite' | 'motion'
  active: boolean
  playing: boolean
}

const wires = ref<WireEdge[]>([])
const nodeBoxes = ref<Record<string, { x: number; y: number; w: number; h: number }>>({})
const stageWidth = ref(1120)

let layoutRaf = 0
function scheduleLayout(): void {
  if (layoutRaf) cancelAnimationFrame(layoutRaf)
  layoutRaf = requestAnimationFrame(() => {
    layoutRaf = 0
    computeWiresAndSlots()
  })
}

function computeWiresAndSlots(): void {
  const current = tree.value
  const stage = stageRef.value
  if (!current || !stage) {
    wires.value = []
    emit('slot-rect-change', null)
    return
  }

  const sr = stage.getBoundingClientRect()
  const s = zoom.value || 1
  stageWidth.value = stage.offsetWidth || 1120
  const boxes: Record<string, { x: number; y: number; w: number; h: number }> = {}

  for (const [id, el] of nodeEls) {
    const r = el.getBoundingClientRect()
    boxes[id] = {
      x: (r.left - sr.left) / s,
      y: (r.top - sr.top) / s,
      w: r.width / s,
      h: r.height / s,
    }
  }
  nodeBoxes.value = boxes

  const built: WireEdge[] = []
  const addWire = (
    fromId: string,
    toId: string,
    kind: 'main' | 'satellite' | 'motion',
    vertical = false,
  ) => {
    const a = boxes[fromId]
    const b = boxes[toId]
    if (!a || !b) return
    const active =
      props.activity?.phase === 'start' &&
      (activeTargetNodeId.value === toId || activeTargetNodeId.value === fromId)
    const playing =
      playingContext.value.sceneId === toId ||
      playingContext.value.chapterId === toId ||
      props.activePlayerNodeId === toId ||
      props.pipActiveNodeId === toId
    if (vertical) {
      const x1 = a.x + a.w / 2
      const y1 = a.y + a.h
      const x2 = b.x + b.w / 2
      const y2 = b.y
      built.push({
        id: `${fromId}->${toId}`,
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        x2,
        y2,
        kind,
        active,
        playing,
      })
    } else {
      const x1 = a.x + a.w
      const y1 = a.y + Math.min(a.h / 2, 54)
      const x2 = b.x
      const y2 = b.y + Math.min(b.h / 2, 54)
      const mx = (x1 + x2) / 2
      built.push({
        id: `${fromId}->${toId}`,
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${mx.toFixed(1)} ${y1.toFixed(1)}, ${mx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        x2,
        y2,
        kind,
        active,
        playing,
      })
    }
  }

  // Left Inputs -> Center Hub
  addWire('sources', 'root', 'main')
  addWire('outline', 'root', 'main')

  // Center Hub -> Cover Branch (vertical)
  if (current.covers.length > 0) {
    addWire('root', 'cover-branch', 'satellite', true)
  }

  // Center Hub -> Acts -> Act Plan Satellites -> Scenes -> Pre-Cut Plans -> Visual Motion & Branches
  for (const ch of current.chapters) {
    addWire('root', ch.id, 'main')
    if (openChapters.has(ch.id)) {
      if (ch.plan || ch.summary) {
        addWire(ch.id, `chapter-plan-${ch.id}`, 'satellite', true)
      }
      for (const sc of ch.scenes) {
        addWire(ch.id, sc.id, 'main')
        if (sc.plan) {
          addWire(`scene-plan-${sc.id}`, sc.id, 'satellite', true)
        }
        for (const m of sc.motionNodes) {
          addWire(sc.id, `motion-${m.id}`, 'motion')
        }
        for (const br of nonMotionBranches(sc)) {
          addWire(sc.id, br.id, 'main')
        }
      }
    }
  }

  wires.value = built
  emitActiveSlotRect()
}

function emitActiveSlotRect(): void {
  const activeId = props.activePlayerNodeId
  const pane = paneRef.value
  if (!activeId || !pane) {
    emit('slot-rect-change', null)
    return
  }
  const vp = viewportEls.get(activeId)
  if (!vp) {
    emit('slot-rect-change', null)
    return
  }
  const pr = pane.getBoundingClientRect()
  const vr = vp.getBoundingClientRect()
  if (vr.width <= 0 || vr.height <= 0) {
    emit('slot-rect-change', null)
    return
  }
  emit('slot-rect-change', {
    nodeId: activeId,
    x: Math.round(vr.left - pr.left),
    y: Math.round(vr.top - pr.top),
    w: Math.round(vr.width),
    h: Math.round(vr.height),
  })
}

const activeCursorRect = computed(() => {
  const id = activeTargetNodeId.value
  return id ? (nodeBoxes.value[id] ?? null) : null
})

/* ── Mind-Map Pan & Zoom Handlers ── */
function zoomAroundPoint(nextZoom: number, clientX: number, clientY: number): void {
  const vp = viewportRef.value
  if (!vp) return
  const rect = vp.getBoundingClientRect()
  const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom))
  if (Math.abs(clamped - zoom.value) < 0.0005) return
  const px = clientX - rect.left
  const py = clientY - rect.top
  const worldX = (px - panX.value) / zoom.value
  const worldY = (py - panY.value) / zoom.value
  zoom.value = clamped
  panX.value = Math.round(px - worldX * clamped)
  panY.value = Math.round(py - worldY * clamped)
  scheduleLayout()
}

function fitCanvasView(): void {
  const vp = viewportRef.value
  const stage = stageRef.value
  if (!vp || !stage) return
  const rect = vp.getBoundingClientRect()
  if (rect.width <= 0) return
  const contentW = stage.offsetWidth || 1120
  const fit = Math.min(1, Math.max(0.58, (rect.width - 20) / contentW))
  zoom.value = Math.round(fit * 100) / 100
  panX.value = Math.max(10, Math.round((rect.width - contentW * zoom.value) / 2))
  panY.value = 10
  scheduleLayout()
}

function zoomStep(delta: number): void {
  const vp = viewportRef.value
  if (!vp) return
  const r = vp.getBoundingClientRect()
  zoomAroundPoint(zoom.value + delta, r.left + r.width / 2, r.top + r.height / 2)
}

function onCanvasPointerDown(event: PointerEvent): void {
  if (event.button !== 0 && event.button !== 1) return
  const target = event.target as HTMLElement | null
  if (
    event.button === 0 &&
    target?.closest(
      'button, input, textarea, [data-interactive-card], .node-viewport, .canvas-zoom-hud',
    )
  ) {
    return
  }
  pauseFollowOnUserAction()
  event.preventDefault()
  const startX = event.clientX
  const startY = event.clientY
  const originX = panX.value
  const originY = panY.value
  panning.value = true

  const onMove = (ev: PointerEvent) => {
    panX.value = Math.round(originX + (ev.clientX - startX))
    panY.value = Math.round(originY + (ev.clientY - startY))
    emitActiveSlotRect()
  }
  const onUp = () => {
    panning.value = false
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    cleanupPan = null
    scheduleLayout()
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  cleanupPan = onUp
}

function onCanvasWheel(event: WheelEvent): void {
  pauseFollowOnUserAction()
  if (event.ctrlKey || event.metaKey) {
    event.preventDefault()
    const factor = Math.exp(-event.deltaY * 0.0022)
    zoomAroundPoint(zoom.value * factor, event.clientX, event.clientY)
    return
  }
  event.preventDefault()
  panX.value = Math.round(panX.value - event.deltaX)
  panY.value = Math.round(panY.value - event.deltaY)
  emitActiveSlotRect()
}

/* Debounced Off-Screen Agent Follow */
let followTimer: ReturnType<typeof setTimeout> | null = null
watch(activeTargetNodeId, (nodeId) => {
  if (!nodeId || !followAgent.value || followPausedByUser.value) return
  if (props.activity?.phase !== 'start') return
  if (followTimer) clearTimeout(followTimer)
  followTimer = setTimeout(() => {
    followTimer = null
    const vp = viewportRef.value
    const box = nodeBoxes.value[nodeId]
    if (!vp || !box) return
    const rect = vp.getBoundingClientRect()
    const screenX = box.x * zoom.value + panX.value
    const screenY = box.y * zoom.value + panY.value
    const offscreen =
      screenX < 20 ||
      screenX + box.w * zoom.value > rect.width - 20 ||
      screenY < 20 ||
      screenY + box.h * zoom.value > rect.height - 20
    if (offscreen) {
      panX.value = Math.round(rect.width * 0.45 - (box.x + box.w / 2) * zoom.value)
      panY.value = Math.round(rect.height * 0.38 - (box.y + box.h / 2) * zoom.value)
      scheduleLayout()
    }
  }, 300)
})

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  if (viewportRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      scheduleLayout()
    })
    resizeObserver.observe(viewportRef.value)
  }
  void nextTick(() => {
    fitCanvasView()
    scheduleLayout()
  })
})

onBeforeUnmount(() => {
  if (layoutRaf) cancelAnimationFrame(layoutRaf)
  if (followTimer) clearTimeout(followTimer)
  cleanupPan?.()
  resizeObserver?.disconnect()
})

watch(
  [
    tree,
    () => props.activePlayerNodeId,
    () => props.pipActiveNodeId,
    () => props.activity,
    coverExpanded,
    () => openChapters.size,
    () => openBranches.size,
    playingContext,
    activeDiff,
  ],
  () => {
    void nextTick(() => scheduleLayout())
  },
  { deep: false },
)

/* ── Interactions ── */
function pauseFollowOnUserAction(): void {
  if (followAgent.value) followPausedByUser.value = true
}

function toggleFollow(): void {
  if (followPausedByUser.value) {
    followPausedByUser.value = false
    followAgent.value = true
    return
  }
  followAgent.value = !followAgent.value
}

function selectAct(ch: ResolvedStructureChapter): void {
  pauseFollowOnUserAction()
  if (openChapters.has(ch.id) && openChapters.size > 1) {
    openChapters.delete(ch.id)
    return
  }
  openChapters.clear()
  openChapters.add(ch.id)
}

function toggleBranch(branchId: string): void {
  pauseFollowOnUserAction()
  if (openBranches.has(branchId)) openBranches.delete(branchId)
  else openBranches.add(branchId)
}

const allExpanded = computed(() => {
  const current = tree.value
  if (!current || current.chapters.length === 0) return false
  return current.chapters.every((ch) => openChapters.has(ch.id))
})

function toggleExpandAll(): void {
  const current = tree.value
  if (!current) return
  if (allExpanded.value) {
    openChapters.clear()
    openBranches.clear()
    if (current.chapters[0]) openChapters.add(current.chapters[0].id)
  } else {
    for (const ch of current.chapters) openChapters.add(ch.id)
  }
}

function handleRootViewportClick(): void {
  const state = scrubStates.get('root')
  emit('play-root', state?.active ? state.time : undefined)
}

function handleChapterViewportClick(ch: ResolvedStructureChapter): void {
  const state = scrubStates.get(ch.id)
  emit('play-chapter', ch, state?.active ? state.time : undefined)
}

function handleSceneViewportClick(sc: ResolvedStructureScene): void {
  const state = scrubStates.get(sc.id)
  emit('play-scene', sc, state?.active ? state.time : undefined)
}

function openCoverLightbox(cov: FilmStructureCoverSummary): void {
  const url = coverUrls.get(cov.assetId) ?? ''
  lightboxCover.value = {
    setId: cov.setId,
    variantId: cov.variantId,
    aspectRatio: cov.aspectRatio,
    title: cov.title || cov.aspectRatio,
    url,
  }
}

function planStatusLabel(status: 'thinking' | 'planned' | 'executed'): string {
  if (status === 'thinking') return '思考中'
  if (status === 'planned') return '待执行'
  return '已执行'
}

const totalScenes = computed(
  () => tree.value?.chapters.reduce((n, ch) => n + ch.scenes.length, 0) ?? 0,
)

const statusSummary = computed(() => {
  if (props.activity?.phase === 'start') {
    return `${props.activity.agentLabel} · ${props.activity.actionLabel}`
  }
  if (!tree.value) return '等待打开工程'
  if (tree.value.chapters.length === 0 && tree.value.sources.length === 0) {
    return '空白工程 · 导入素材后由 Agent 自动读片定方向'
  }
  return tree.value.inferred
    ? `双向工作流图 · ${tree.value.sources.length} 素材 / ${totalScenes.value} 场景`
    : `双向工作流图 · ${tree.value.chapters.length} 幕 / ${totalScenes.value} 场景`
})

const stageTransformStyle = computed(() => ({
  transform: `translate3d(${panX.value}px, ${panY.value}px, 0) scale(${zoom.value.toFixed(4)})`,
}))

const canvasBgStyle = computed(() => ({
  backgroundPosition: `${panX.value}px ${panY.value}px`,
}))
</script>

<template>
  <section
    ref="paneRef"
    class="structure-tree-pane"
    aria-label="成片结构树"
    data-testid="film-structure-tree"
  >
    <div class="tree-toolbar">
      <div class="tree-status">
        <span
          class="status-dot"
          :data-live="(activity?.phase === 'start' || workspace.state.playing) || undefined"
          aria-hidden="true"
        />
        <span class="status-text">{{ statusSummary }}</span>
        <span
          v-if="activeDiff"
          class="diff-summary-pill"
          data-testid="tree-diff-summary"
        >
          {{ activeDiff.summary }}
        </span>
      </div>

      <div class="toolbar-actions">
        <Button
          size="sm"
          variant="ghost"
          :disabled="!treeDiff?.hasChanges"
          :class="{ 'is-active': Boolean(activeDiff) }"
          data-testid="tree-diff-toggle"
          @click="diffMode = !diffMode"
        >
          <GitCompare :size="12" aria-hidden="true" />
          <span>{{ activeDiff ? '隐藏改动对比' : '改动对比' }}</span>
        </Button>

        <Button
          size="sm"
          variant="ghost"
          :class="{ 'is-active': followAgent && !followPausedByUser }"
          data-testid="tree-follow-toggle"
          @click="toggleFollow"
        >
          <Target :size="12" aria-hidden="true" />
          <span>{{
            followPausedByUser
              ? '已暂停跟随'
              : followAgent
                ? '跟随视角'
                : '自由漫游'
          }}</span>
        </Button>

        <Button
          size="sm"
          variant="ghost"
          data-testid="tree-expand-all"
          @click="toggleExpandAll"
        >
          {{ allExpanded ? '聚焦单幕' : '展开全部幕' }}
        </Button>
      </div>
    </div>

    <div
      ref="viewportRef"
      class="canvas-viewport"
      :data-panning="panning || undefined"
      :style="canvasBgStyle"
      data-testid="tree-canvas-viewport"
      @pointerdown="onCanvasPointerDown"
      @wheel="onCanvasWheel"
    >
      <!-- Empty Project Onboarding -->
      <div
        v-if="!tree || (tree.chapters.length === 0 && tree.sources.length === 0)"
        class="empty-onboarding"
        data-testid="tree-empty-state"
      >
        <div class="empty-card">
          <div class="empty-mark" aria-hidden="true">
            <Sparkles :size="20" />
          </div>
          <h2>导入素材，让 Cutroom Agent 先读片定方向</h2>
          <p>
            素材将挂在起点左侧，AI 会先阅读视频内容并与你确认剪辑方向、生成全局大纲与思路，再按幕逐个思考并绘制可视化动效。
          </p>
          <div class="empty-actions">
            <Button variant="primary" size="sm" @click="emit('import-media')">
              <Upload :size="14" aria-hidden="true" />
              导入本地素材
            </Button>
          </div>
        </div>
      </div>

      <!-- Bidirectional 5-Column Mind-Map Graph Stage -->
      <div
        v-else
        ref="stageRef"
        class="graph-stage"
        :style="stageTransformStyle"
        data-testid="tree-graph-stage"
      >
        <svg class="tree-lines" aria-hidden="true">
          <g v-for="edge in wires" :key="edge.id">
            <path
              class="wire"
              :data-kind="edge.kind"
              :data-active="edge.active || undefined"
              :data-playing="edge.playing || undefined"
              :d="edge.d"
            />
            <path
              v-if="edge.active"
              class="wire-flow"
              :d="edge.d"
            />
            <circle
              class="port"
              :data-kind="edge.kind"
              :data-active="(edge.active || edge.playing) || undefined"
              :cx="edge.x2"
              :cy="edge.y2"
              r="2.6"
            />
          </g>
        </svg>

        <div class="columns-grid">
          <!-- Col 0: Left Inputs (Top: Source Media Hub, Bottom: Global Outline & Strategy) -->
          <div class="col-lane">
            <div class="col-head">
              <span class="col-label">输入与全局思路</span>
              <small>INPUTS</small>
            </div>
            <div class="col-stack">
              <article
                :ref="(el) => bindNodeRef('sources', el)"
                class="tree-node sources-node"
                :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === 'sources') || undefined"
                data-testid="tree-node-sources"
              >
                <div class="sources-head">
                  <strong>素材聚合</strong>
                  <span class="mono-meta">{{ tree.sources.length }} 项</span>
                  <Button size="sm" variant="ghost" @click="emit('import-media')">
                    <Plus :size="12" aria-hidden="true" />
                    导入
                  </Button>
                </div>
                <div v-if="tree.sources.length" class="sources-list">
                  <div
                    v-for="src in tree.sources"
                    :key="src.id"
                    class="source-row"
                    :title="src.displayName"
                  >
                    <span class="source-name">{{ src.displayName }}</span>
                    <span class="mono-meta">{{
                      src.duration ? formatTimecode(src.duration) : src.kind
                    }}</span>
                  </div>
                </div>
                <p v-else class="node-hint">尚未导入素材</p>
              </article>

              <article
                :ref="(el) => bindNodeRef('outline', el)"
                class="satellite-card"
                :data-status="tree.outline?.status ?? 'draft'"
                :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === 'outline') || undefined"
                data-testid="tree-node-outline"
              >
                <div class="sat-head">
                  <span class="sat-title">✦ 全局大纲与剪辑思路</span>
                  <span
                    class="sat-pill"
                    :data-status="tree.outline?.status ?? 'draft'"
                  >
                    {{ tree.outline?.status === 'confirmed' ? '已确认' : '待确认' }}
                  </span>
                </div>
                <p v-if="tree.outline?.direction" class="sat-direction">
                  {{ tree.outline.direction }}
                </p>
                <p class="sat-text">
                  {{ tree.outline?.contentSummary || tree.thesis }}
                </p>
                <ul v-if="tree.outline?.notes?.length" class="sat-notes">
                  <li v-for="(note, idx) in tree.outline.notes" :key="idx">
                    {{ note }}
                  </li>
                </ul>
                <Button
                  size="sm"
                  variant="ghost"
                  class="sat-action"
                  @click="
                    emit('add-reference', {
                      kind: 'range',
                      start: 0,
                      end: tree.totalDuration,
                    })
                  "
                >
                  <AtSign :size="12" aria-hidden="true" />
                  与 Agent 调整方向
                </Button>
              </article>
            </div>
          </div>

          <!-- Col 1: Center Hub (Clean Film Overview ONLY + Optional Cover Branch) -->
          <div class="col-lane">
            <div class="col-head">
              <span class="col-label">成片总览（起点）</span>
              <small>HUB</small>
            </div>
            <div class="col-stack">
              <article
                :ref="(el) => bindNodeRef('root', el)"
                class="tree-node root-card"
                :data-playing="(activePlayerNodeId === 'root' || pipActiveNodeId === 'root') || undefined"
                :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === 'root') || undefined"
                data-testid="tree-node-root"
              >
                <div
                  :ref="(el) => bindViewportRef('root', el)"
                  class="node-viewport"
                  :data-occupied="activePlayerNodeId === 'root' || undefined"
                  :data-scrubbing="scrubStates.get('root')?.active || undefined"
                  role="button"
                  tabindex="0"
                  aria-label="在成片总览节点就地播放全片"
                  @pointermove="
                    onViewportPointerMove(
                      $event,
                      'root',
                      0,
                      tree.totalDuration,
                      rootFilmstripRange(),
                    )
                  "
                  @pointerleave="onViewportPointerLeave('root')"
                  @click="handleRootViewportClick"
                  @keydown.enter.prevent="emit('play-root')"
                  @keydown.space.prevent="emit('play-root')"
                >
                  <div
                    v-if="filmstrips.has('root')"
                    class="filmstrip-layer"
                    :style="filmstripStyle('root')"
                  />
                  <img
                    v-else-if="primaryCoverUrl"
                    class="viewport-still"
                    :src="primaryCoverUrl"
                    alt="成片主封面"
                  />
                  <div v-else class="viewport-placeholder">
                    <Film :size="20" aria-hidden="true" />
                    <span>{{ tree.name }}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    class="pip-corner-btn"
                    :class="{ 'is-active': pipActiveNodeId === 'root' }"
                    data-testid="pip-trigger-root"
                    @click.stop="
                      emit('open-pip', {
                        id: 'root',
                        title: `成片总览 · ${tree.name}`,
                        start: 0,
                        end: tree.totalDuration,
                      })
                    "
                  >
                    <PictureInPicture2 :size="12" aria-hidden="true" />
                    画中画
                  </Button>
                  <div
                    v-if="scrubStates.get('root')?.active && activePlayerNodeId !== 'root'"
                    class="scrub-line"
                    :style="{ transform: `translate3d(${scrubStates.get('root')!.linePx}px, 0, 0)` }"
                    aria-hidden="true"
                  />
                  <div
                    v-if="scrubStates.get('root')?.active && activePlayerNodeId !== 'root'"
                    class="scrub-time-pill"
                  >
                    {{ formatTimecode(scrubStates.get('root')!.time) }}
                  </div>
                  <div v-if="activePlayerNodeId !== 'root'" class="viewport-idle-overlay">
                    <span class="play-badge" aria-hidden="true">
                      <Play :size="14" />
                    </span>
                  </div>
                  <div v-if="activePlayerNodeId !== 'root'" class="viewport-badges">
                    <span class="still-tag">{{
                      filmstrips.has('root') ? '总览 · 划帧' : '成片总览'
                    }}</span>
                    <span class="still-dur">{{ formatTimecode(tree.totalDuration) }}</span>
                  </div>
                  <div
                    v-if="scrubStates.get('root')?.active && activePlayerNodeId !== 'root'"
                    class="scrub-progress"
                    aria-hidden="true"
                  >
                    <div
                      class="scrub-progress-fill"
                      :style="{ width: `${(scrubStates.get('root')!.ratio * 100).toFixed(1)}%` }"
                    />
                  </div>
                </div>

                <div class="root-body">
                  <div class="root-title-row">
                    <h2 class="root-title">{{ tree.name }}</h2>
                    <span class="mono-meta">{{ formatTimecode(tree.totalDuration) }}</span>
                  </div>
                  <div
                    v-if="activeDiff && Math.abs(activeDiff.totalDurationDelta) > 0.05"
                    class="diff-strip"
                  >
                    <span class="diff-chip" data-kind="updated">
                      总时长 {{ activeDiff.totalDurationDelta > 0 ? '+' : '' }}{{ activeDiff.totalDurationDelta.toFixed(1) }}s
                    </span>
                  </div>
                  <div
                    v-if="tree.totalDuration > 0"
                    class="rhythm-box"
                    :title="`真实剪辑节奏：每 10 秒 ${tree.rhythm.cutsPerTenSeconds.toFixed(1)} 切点 · 字幕覆盖 ${Math.round(tree.rhythm.subtitleCoverage * 100)}%`"
                    data-testid="tree-root-rhythm"
                  >
                    <div class="rhythm-head">
                      <span class="rhythm-label">全片节奏</span>
                      <span class="mono-meta">{{ tree.rhythm.label }}</span>
                    </div>
                    <div class="rhythm-bars" aria-hidden="true">
                      <span
                        v-for="(val, idx) in tree.rhythm.buckets"
                        :key="idx"
                        class="rhythm-bar"
                        :data-peak="val >= 0.8 || undefined"
                        :style="{ height: `${Math.max(18, Math.round(val * 100))}%` }"
                      />
                    </div>
                  </div>
                </div>
              </article>

              <!-- Optional Integrated Cover Branch under Hub -->
              <article
                v-if="tree.covers.length > 0"
                :ref="(el) => bindNodeRef('cover-branch', el)"
                class="tree-node cover-card"
                :data-open="coverExpanded || undefined"
                :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === 'cover-branch') || undefined"
                data-testid="tree-node-cover-branch"
                data-interactive-card
              >
                <div
                  class="cover-head"
                  role="button"
                  tabindex="0"
                  :aria-expanded="coverExpanded"
                  @click="coverExpanded = !coverExpanded"
                  @keydown.enter.prevent="coverExpanded = !coverExpanded"
                >
                  <span class="branch-mark" aria-hidden="true">
                    <ImageIcon :size="14" />
                  </span>
                  <div class="branch-txt">
                    <strong>封面方案</strong>
                    <span class="branch-meta">{{ tree.covers.length }} 张封面</span>
                  </div>
                  <ChevronRight :size="14" class="chev" aria-hidden="true" />
                </div>
                <div v-if="coverExpanded" class="cover-grid">
                  <div
                    v-for="cov in tree.covers"
                    :key="cov.variantId"
                    class="cover-tile"
                    :data-primary="cov.primary || undefined"
                    role="button"
                    tabindex="0"
                    @click="openCoverLightbox(cov)"
                    @keydown.enter.prevent="openCoverLightbox(cov)"
                  >
                    <img
                      v-if="coverUrls.get(cov.assetId)"
                      class="cover-img"
                      :src="coverUrls.get(cov.assetId)"
                      :alt="cov.title || cov.aspectRatio"
                    />
                    <div v-else class="cover-fallback">{{ cov.aspectRatio }}</div>
                    <div class="cover-tile-foot">
                      <span>{{ cov.aspectRatio }}</span>
                      <span v-if="cov.primary" class="cover-primary-flag">主</span>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>

          <!-- Col 2: Acts (Expanded Act = 16:9 Preview Card + Act Plan Satellite; Collapsed = Compact) -->
          <div class="col-lane">
            <div class="col-head">
              <span class="col-label">按幕推进</span>
              <small>{{ String(tree.chapters.length).padStart(2, '0') }}</small>
            </div>
            <div class="col-stack">
              <template v-for="ch in tree.chapters" :key="ch.id">
                <template v-if="openChapters.has(ch.id)">
                  <article
                    :ref="(el) => bindNodeRef(ch.id, el)"
                    class="tree-node act-card"
                    data-open
                    :data-playing="(activePlayerNodeId === ch.id || pipActiveNodeId === ch.id || playingContext.chapterId === ch.id) || undefined"
                    :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === ch.id) || undefined"
                    :data-testid="`tree-chapter-${ch.id}`"
                  >
                    <div
                      :ref="(el) => bindViewportRef(ch.id, el)"
                      class="node-viewport"
                      :data-occupied="activePlayerNodeId === ch.id || undefined"
                      :data-scrubbing="scrubStates.get(ch.id)?.active || undefined"
                      role="button"
                      tabindex="0"
                      :aria-label="`播放 ${ch.code} ${ch.title}`"
                      @pointermove="
                        onViewportPointerMove(
                          $event,
                          ch.id,
                          ch.start,
                          ch.end,
                          ch.sourceRange,
                        )
                      "
                      @pointerleave="onViewportPointerLeave(ch.id)"
                      @click.stop="handleChapterViewportClick(ch)"
                      @keydown.enter.prevent="emit('play-chapter', ch)"
                    >
                      <div
                        v-if="filmstrips.has(ch.id)"
                        class="filmstrip-layer"
                        :style="filmstripStyle(ch.id)"
                      />
                      <img
                        v-else-if="ch.thumbnailAssetId && assetThumbUrls.get(ch.thumbnailAssetId)"
                        class="viewport-still"
                        :src="assetThumbUrls.get(ch.thumbnailAssetId)"
                        :alt="ch.title"
                      />
                      <div v-else class="viewport-placeholder">
                        <Film :size="16" aria-hidden="true" />
                        <span>{{ ch.code }} · {{ ch.title }}</span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        class="pip-corner-btn"
                        :class="{ 'is-active': pipActiveNodeId === ch.id }"
                        :data-testid="`pip-trigger-chapter-${ch.id}`"
                        @click.stop="
                          emit('open-pip', {
                            id: ch.id,
                            title: `${ch.code} · ${ch.title}`,
                            start: ch.start,
                            end: ch.end,
                          })
                        "
                      >
                        <PictureInPicture2 :size="12" aria-hidden="true" />
                        画中画
                      </Button>
                      <div
                        v-if="scrubStates.get(ch.id)?.active && activePlayerNodeId !== ch.id"
                        class="scrub-line"
                        :style="{ transform: `translate3d(${scrubStates.get(ch.id)!.linePx}px, 0, 0)` }"
                        aria-hidden="true"
                      />
                      <div
                        v-if="scrubStates.get(ch.id)?.active && activePlayerNodeId !== ch.id"
                        class="scrub-time-pill"
                      >
                        {{ formatTimecode(scrubStates.get(ch.id)!.time) }}
                      </div>
                      <div v-if="activePlayerNodeId !== ch.id" class="viewport-idle-overlay">
                        <span class="play-badge" aria-hidden="true">
                          <Play :size="14" />
                        </span>
                      </div>
                      <div v-if="activePlayerNodeId !== ch.id" class="viewport-badges">
                        <span class="still-tag">{{ ch.code }}</span>
                        <span class="still-dur">{{ formatTimecode(ch.duration) }}</span>
                      </div>
                    </div>

                    <div class="act-body">
                      <div class="scene-row">
                        <span class="scene-code">{{ ch.code }}</span>
                        <span class="scene-name">{{ ch.title }}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          @click.stop="emit('add-reference', { kind: 'chapter', id: ch.id })"
                        >
                          <AtSign :size="12" aria-hidden="true" />
                        </Button>
                      </div>
                      <div class="scene-meta">
                        <span>{{ ch.scenes.length }} 场景 · {{ formatTimecode(ch.start) }}–{{ formatTimecode(ch.end) }}</span>
                      </div>
                      <div
                        v-if="ch.duration > 0"
                        class="rhythm-bars compact"
                        :title="`幕节奏：${ch.rhythm.label}（密度 ${ch.rhythm.density}%）`"
                        aria-hidden="true"
                      >
                        <span
                          v-for="(val, idx) in ch.rhythm.buckets"
                          :key="idx"
                          class="rhythm-bar"
                          :data-peak="val >= 0.8 || undefined"
                          :style="{ height: `${Math.max(18, Math.round(val * 100))}%` }"
                        />
                      </div>
                    </div>
                  </article>

                  <article
                    v-if="ch.plan || ch.summary"
                    :ref="(el) => bindNodeRef(`chapter-plan-${ch.id}`, el)"
                    class="satellite-card"
                    :data-testid="`tree-chapter-plan-${ch.id}`"
                  >
                    <div class="sat-head">
                      <span class="sat-title">✦ {{ ch.code }} 大纲与剪辑思路</span>
                    </div>
                    <p class="sat-text">{{ ch.plan || ch.summary }}</p>
                  </article>
                </template>

                <!-- Collapsed Compact Act Card -->
                <article
                  v-else
                  :ref="(el) => bindNodeRef(ch.id, el)"
                  class="tree-node chapter-compact"
                  :data-playing="playingContext.chapterId === ch.id || undefined"
                  :data-testid="`tree-chapter-${ch.id}`"
                  data-interactive-card
                  role="button"
                  tabindex="0"
                  :aria-expanded="false"
                  @click="selectAct(ch)"
                  @keydown.enter.prevent="selectAct(ch)"
                >
                  <span class="scene-code">{{ ch.code }}</span>
                  <div class="chapter-main">
                    <div class="chapter-title">{{ ch.title }}</div>
                    <div class="chapter-meta">
                      {{ ch.scenes.length }} 场景 · {{ formatTimecode(ch.duration) }}
                    </div>
                  </div>
                  <ChevronRight :size="14" class="chev" aria-hidden="true" />
                </article>
              </template>
              <div v-if="tree.chapters.length === 0" class="empty-col-hint">
                与 Agent 确认方向后，此处将按幕生成 16:9 预览卡与剪辑思路。
              </div>
            </div>
          </div>

          <!-- Col 3: Scenes (Pre-Cut Thinking Satellite + 16:9 Scene Preview Card) -->
          <div class="col-lane">
            <div class="col-head">
              <span class="col-label">场景思考与剪辑</span>
              <small>{{ String(visibleScenes.length).padStart(2, '0') }}</small>
            </div>
            <div class="col-stack">
              <template v-for="sc in visibleScenes" :key="sc.id">
                <article
                  v-if="sc.plan"
                  :ref="(el) => bindNodeRef(`scene-plan-${sc.id}`, el)"
                  class="satellite-card"
                  :data-status="sc.planStatus"
                  :data-testid="`tree-scene-plan-${sc.id}`"
                >
                  <div class="sat-head">
                    <span class="sat-title">✦ {{ sc.code }} 执行前思路</span>
                    <span class="sat-pill" :data-status="sc.planStatus">
                      {{ planStatusLabel(sc.planStatus) }}
                    </span>
                  </div>
                  <p class="sat-text">{{ sc.plan }}</p>
                </article>

                <article
                  :ref="(el) => bindNodeRef(sc.id, el)"
                  class="tree-node scene-node"
                  :data-playing="(activePlayerNodeId === sc.id || pipActiveNodeId === sc.id || playingContext.sceneId === sc.id) || undefined"
                  :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === sc.id) || undefined"
                  :data-diff="sceneDiffFor(sc.id)?.kind || undefined"
                  :data-testid="`tree-scene-${sc.id}`"
                >
                  <div
                    :ref="(el) => bindViewportRef(sc.id, el)"
                    class="node-viewport"
                    :data-occupied="activePlayerNodeId === sc.id || undefined"
                    :data-scrubbing="scrubStates.get(sc.id)?.active || undefined"
                    role="button"
                    tabindex="0"
                    :aria-label="`就地播放场景 ${sc.code} ${sc.title}`"
                    @pointermove="
                      onViewportPointerMove(
                        $event,
                        sc.id,
                        sc.start,
                        sc.end,
                        filmstripSourceRange(sc),
                      )
                    "
                    @pointerleave="onViewportPointerLeave(sc.id)"
                    @click.stop="handleSceneViewportClick(sc)"
                    @keydown.enter.prevent="emit('play-scene', sc)"
                  >
                    <div
                      v-if="filmstrips.has(sc.id)"
                      class="filmstrip-layer"
                      :style="filmstripStyle(sc.id)"
                    />
                    <img
                      v-else-if="sc.thumbnailAssetId && assetThumbUrls.get(sc.thumbnailAssetId)"
                      class="viewport-still"
                      :src="assetThumbUrls.get(sc.thumbnailAssetId)"
                      :alt="sc.title"
                    />
                    <div v-else class="viewport-placeholder">
                      <Film :size="16" aria-hidden="true" />
                      <span>{{ sc.code }} · {{ sc.title }}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      class="pip-corner-btn"
                      :class="{ 'is-active': pipActiveNodeId === sc.id }"
                      :data-testid="`pip-trigger-scene-${sc.id}`"
                      @click.stop="
                        emit('open-pip', {
                          id: sc.id,
                          title: `${sc.code} · ${sc.title}`,
                          start: sc.start,
                          end: sc.end,
                        })
                      "
                    >
                      <PictureInPicture2 :size="12" aria-hidden="true" />
                      画中画
                    </Button>
                    <div
                      v-if="scrubStates.get(sc.id)?.active && activePlayerNodeId !== sc.id"
                      class="scrub-line"
                      :style="{ transform: `translate3d(${scrubStates.get(sc.id)!.linePx}px, 0, 0)` }"
                      aria-hidden="true"
                    />
                    <div
                      v-if="scrubStates.get(sc.id)?.active && activePlayerNodeId !== sc.id"
                      class="scrub-time-pill"
                      :data-testid="`scene-scrub-pill-${sc.id}`"
                    >
                      {{ formatTimecode(scrubStates.get(sc.id)!.time) }}
                      <template v-if="filmstrips.has(sc.id)">
                        · 帧 {{ scrubStates.get(sc.id)!.frameIdx + 1 }}/{{
                          filmstrips.get(sc.id)!.frameCount
                        }}
                      </template>
                    </div>
                    <div
                      v-if="activePlayerNodeId !== sc.id"
                      class="viewport-idle-overlay"
                    >
                      <span class="play-badge" aria-hidden="true">
                        <Play :size="14" />
                      </span>
                    </div>
                    <div
                      v-if="activePlayerNodeId !== sc.id"
                      class="viewport-badges"
                    >
                      <span class="still-tag">{{
                        filmstrips.has(sc.id) ? `${sc.code} · 划帧` : sc.code
                      }}</span>
                      <span class="still-dur">{{
                        sc.status === 'empty'
                          ? '已删空'
                          : `${Math.max(0.1, sc.duration).toFixed(1)}s`
                      }}</span>
                    </div>
                    <div
                      v-if="scrubStates.get(sc.id)?.active && activePlayerNodeId !== sc.id"
                      class="scrub-progress"
                      aria-hidden="true"
                    >
                      <div
                        class="scrub-progress-fill"
                        :style="{ width: `${(scrubStates.get(sc.id)!.ratio * 100).toFixed(1)}%` }"
                      />
                    </div>
                  </div>

                  <div class="scene-info">
                    <div class="scene-row">
                      <span class="scene-code">{{ sc.code }}</span>
                      <span class="scene-name">{{ sc.title }}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        @click.stop="emit('add-reference', { kind: 'scene', id: sc.id })"
                      >
                        <AtSign :size="12" aria-hidden="true" />
                        发给 Agent
                      </Button>
                    </div>
                    <div class="scene-meta">
                      <span>{{ formatTimecode(sc.start) }} – {{ formatTimecode(sc.end) }}</span>
                      <span v-if="sc.trimmedSeconds > 0.05" class="trim-pill">
                        已精剪 -{{ sc.trimmedSeconds.toFixed(1) }}s
                      </span>
                    </div>
                    <div
                      v-if="sceneDiffFor(sc.id)"
                      class="diff-strip"
                      :data-testid="`scene-diff-${sc.id}`"
                    >
                      <span class="diff-chip" :data-kind="sceneDiffFor(sc.id)!.kind">
                        {{ sceneDiffFor(sc.id)!.summary }}
                      </span>
                    </div>
                    <div
                      v-if="sc.status === 'active' && sc.duration > 0"
                      class="rhythm-box"
                      :title="`真实节奏：${sc.rhythm.label} · 密度 ${sc.rhythm.density}%`"
                      :data-testid="`scene-rhythm-${sc.id}`"
                    >
                      <div class="rhythm-head">
                        <span class="rhythm-label">节奏条</span>
                        <span class="mono-meta">{{ sc.rhythm.label }}</span>
                      </div>
                      <div class="rhythm-bars" aria-hidden="true">
                        <span
                          v-for="(val, idx) in sc.rhythm.buckets"
                          :key="idx"
                          class="rhythm-bar"
                          :data-peak="val >= 0.8 || undefined"
                          :style="{ height: `${Math.max(18, Math.round(val * 100))}%` }"
                        />
                      </div>
                    </div>
                    <div
                      v-if="sc.rationale"
                      class="rationale-box"
                      :data-stale="sc.rationaleStale || undefined"
                      :data-testid="`scene-rationale-${sc.id}`"
                    >
                      <div class="rationale-top">
                        <span class="rationale-kicker">✦ 为什么这么剪</span>
                        <span
                          v-if="sc.rationaleStale"
                          class="stale-badge"
                          :data-testid="`scene-stale-${sc.id}`"
                        >
                          <AlertTriangle :size="12" aria-hidden="true" />
                          理由待刷新
                        </span>
                      </div>
                      <p class="rationale-text">{{ sc.rationale }}</p>
                      <Button
                        v-if="sc.rationaleStale"
                        size="sm"
                        variant="ghost"
                        class="stale-refresh-btn"
                        :data-testid="`scene-refresh-rationale-${sc.id}`"
                        @click.stop="emit('refresh-rationale', sc)"
                      >
                        <AtSign :size="12" aria-hidden="true" />
                        让 Agent 刷新理由
                      </Button>
                    </div>
                  </div>
                </article>
              </template>
            </div>
          </div>

          <!-- Col 4: Individual Visual Motion Nodes + Non-Motion Content Branches -->
          <div class="col-lane">
            <div class="col-head" data-kind="motion">
              <span class="col-label">可视化动效与内容</span>
              <small>MOTION</small>
            </div>
            <div class="col-stack">
              <template v-for="sc in visibleScenes" :key="`col4-${sc.id}`">
                <!-- Individual Visual Motion Artwork Nodes -->
                <MotionNodeCard
                  v-for="mot in sc.motionNodes"
                  :key="mot.id"
                  :ref="(el) => bindNodeRef(`motion-${mot.id}`, el)"
                  :motion="mot"
                  :session-id="workspace.state.sessionId"
                  :agent-target="activity?.phase === 'start' && activeTargetNodeId === `motion-${mot.id}`"
                  data-interactive-card
                  @play="(m) => emit('play-motion', m)"
                  @reference="
                    (m) =>
                      emit('add-reference', {
                        kind: 'range',
                        start: m.start,
                        end: m.end,
                      })
                  "
                />

                <!-- Non-Motion Content Branches (Captions / Camera / Edit) -->
                <article
                  v-for="br in nonMotionBranches(sc)"
                  :key="br.id"
                  :ref="(el) => bindNodeRef(br.id, el)"
                  class="tree-node branch-node"
                  :data-open="openBranches.has(br.id) || undefined"
                  :data-testid="`tree-branch-${br.id}`"
                  data-interactive-card
                >
                  <div
                    class="branch-head"
                    role="button"
                    tabindex="0"
                    :aria-expanded="openBranches.has(br.id)"
                    @click="toggleBranch(br.id)"
                    @keydown.enter.prevent="toggleBranch(br.id)"
                  >
                    <span class="branch-mark" :data-kind="br.kind" aria-hidden="true">
                      <Captions v-if="br.kind === 'captions'" :size="14" />
                      <Camera v-else-if="br.kind === 'camera'" :size="14" />
                      <Scissors v-else :size="14" />
                    </span>
                    <div class="branch-txt">
                      <div class="branch-title-row">
                        <strong>{{ br.label }}</strong>
                        <span class="branch-meta">{{ br.count }} 项</span>
                      </div>
                      <div class="branch-summary">{{ br.summary }}</div>
                    </div>
                    <ChevronRight :size="14" class="chev" aria-hidden="true" />
                  </div>
                  <div v-if="openBranches.has(br.id)" class="branch-body">
                    <ul class="branch-items">
                      <li
                        v-for="item in br.items"
                        :key="item.id"
                        class="branch-item"
                        role="button"
                        tabindex="0"
                        @click="emit('play-scene', sc, item.time)"
                        @keydown.enter.prevent="emit('play-scene', sc, item.time)"
                      >
                        <span class="item-time">{{ formatTimecode(item.time) }}</span>
                        <span class="item-title">{{ item.title }}</span>
                        <span v-if="item.detail" class="item-detail">{{ item.detail }}</span>
                      </li>
                    </ul>
                  </div>
                </article>
              </template>
            </div>
          </div>
        </div>

        <!-- Single GPU AI Cursor inside Graph Coordinate Space -->
        <AgentCursorLayer
          :activity="activity"
          :target-rect="activeCursorRect"
          :canvas-width="stageWidth"
        />
      </div>

      <!-- Mind-Map Floating Zoom HUD -->
      <div
        v-if="tree && (tree.chapters.length > 0 || tree.sources.length > 0)"
        class="canvas-zoom-hud"
        role="group"
        aria-label="画布缩放控制"
        data-testid="tree-zoom-hud"
      >
        <Button
          size="sm"
          variant="ghost"
          aria-label="缩小画布"
          data-testid="tree-zoom-out"
          @click="zoomStep(-0.15)"
        >
          <Minus :size="12" aria-hidden="true" />
        </Button>
        <span class="zoom-pct" data-testid="tree-zoom-pct">{{ Math.round(zoom * 100) }}%</span>
        <Button
          size="sm"
          variant="ghost"
          aria-label="放大画布"
          data-testid="tree-zoom-in"
          @click="zoomStep(0.15)"
        >
          <Plus :size="12" aria-hidden="true" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-testid="tree-zoom-fit"
          @click="fitCanvasView"
        >
          适配居中
        </Button>
      </div>

      <!-- Removed Scenes Diff Tray -->
      <div
        v-if="activeDiff && activeDiff.removedScenes.length > 0"
        class="removed-diff-tray"
        data-testid="tree-removed-diff-tray"
      >
        <div class="removed-diff-list">
          <span class="diff-chip" data-kind="removed">已移除</span>
          <span
            v-for="rem in activeDiff.removedScenes"
            :key="rem.id"
            class="removed-diff-item"
          >
            {{ rem.code }} · {{ rem.title }}（原 {{ rem.previousDuration.toFixed(1) }}s）
          </span>
        </div>
        <Button
          size="sm"
          variant="secondary"
          data-testid="tree-undo-diff"
          @click="emit('undo-diff')"
        >
          <RotateCcw :size="12" aria-hidden="true" />
          撤销本轮改动
        </Button>
      </div>
    </div>

    <!-- Zero-Remount Single Player Host Slot (outside transformed graphStage so fixed PiP is untrapped!) -->
    <slot name="in-node-player" />

    <!-- Cover Lightbox Modal -->
    <div
      v-if="lightboxCover"
      class="cover-lightbox-scrim"
      role="dialog"
      aria-modal="true"
      aria-label="封面方案大图预览"
      @click.self="lightboxCover = null"
    >
      <div class="cover-lightbox-card">
        <header class="cover-lightbox-head">
          <strong>封面方案 · {{ lightboxCover.aspectRatio }}</strong>
          <Button size="sm" variant="ghost" @click="lightboxCover = null">关闭</Button>
        </header>
        <div class="cover-lightbox-body">
          <img
            v-if="lightboxCover.url"
            class="cover-lightbox-img"
            :src="lightboxCover.url"
            :alt="lightboxCover.title"
          />
        </div>
        <footer class="cover-lightbox-foot">
          <Button
            size="sm"
            variant="primary"
            @click="
              emit('add-reference', {
                kind: 'cover',
                id: lightboxCover.setId,
                variantId: lightboxCover.variantId,
              });
              lightboxCover = null
            "
          >
            <AtSign :size="12" aria-hidden="true" />
            让 Agent 修改这张封面
          </Button>
        </footer>
      </div>
    </div>
  </section>
</template>

<style scoped>
.structure-tree-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  background: rgb(var(--editor-canvas));
  position: relative;
}

.tree-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  height: 40px;
  padding: 0 var(--space-4);
  background: rgb(var(--editor-panel));
  box-shadow: inset 0 -0.5px 0 var(--stroke-1);
  flex: none;
}

.tree-status {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: var(--r-full);
  background: rgb(var(--text-3));
  flex: none;
}

.status-dot[data-live] {
  background: rgb(var(--editor-accent));
  box-shadow: 0 0 0 3px rgb(var(--editor-accent) / 0.22);
}

.status-text {
  font-size: var(--fs-xs);
  color: rgb(var(--text-2));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  flex: none;
}

.toolbar-actions :deep(.is-active) {
  color: rgb(var(--editor-accent));
  background: rgb(var(--editor-accent-soft));
}

/* ── Infinite Mind-Map Canvas Viewport ── */
.canvas-viewport {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  position: relative;
  cursor: grab;
  touch-action: none;
  background-image: radial-gradient(rgb(var(--text-3) / 0.14) 1px, transparent 1px);
  background-size: 20px 20px;
}

.canvas-viewport[data-panning] {
  cursor: grabbing;
}

.graph-stage {
  position: absolute;
  left: 0;
  top: 0;
  width: 1140px;
  min-height: 620px;
  padding: var(--space-4) var(--space-4) var(--space-8);
  transform-origin: 0 0;
  will-change: transform;
}

.tree-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
  z-index: var(--z-base);
}

.wire {
  fill: none;
  stroke: rgb(var(--text-3) / 0.36);
  stroke-width: 1.3;
}

.wire[data-kind='satellite'] {
  stroke: rgb(var(--editor-accent) / 0.55);
  stroke-dasharray: 4 3;
}

.wire[data-kind='motion'] {
  stroke: rgb(var(--editor-motion) / 0.55);
  stroke-width: 1.45;
}

.wire[data-active],
.wire[data-playing] {
  stroke: rgb(var(--editor-accent));
  stroke-width: 1.9;
}

.wire-flow {
  fill: none;
  stroke: rgb(var(--editor-accent));
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-dasharray: 10 22;
  animation: wire-signal 1.05s linear infinite;
}

@keyframes wire-signal {
  from {
    stroke-dashoffset: 64;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.port {
  fill: rgb(var(--text-3) / 0.55);
}

.port[data-kind='motion'] {
  fill: rgb(var(--editor-motion));
}

.port[data-active] {
  fill: rgb(var(--editor-accent));
}

.columns-grid {
  position: relative;
  z-index: var(--z-raised);
  display: grid;
  grid-template-columns: 196px 212px 212px 218px 206px;
  gap: var(--space-5);
  align-items: start;
}

.col-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-2-5);
}

.col-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-2));
}

.col-label::before {
  content: '';
  width: 10px;
  height: 1.5px;
  background: rgb(var(--editor-accent));
}

.col-head[data-kind='motion'] .col-label::before {
  background: rgb(var(--editor-motion));
}

.col-head small {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.col-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* ── Empty Onboarding ── */
.empty-onboarding {
  max-width: 600px;
  margin: var(--space-8) auto;
  padding: 0 var(--space-5);
}

.empty-card {
  border-radius: var(--r-lg);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-1);
  padding: var(--space-7);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-3);
}

.empty-mark {
  width: 44px;
  height: 44px;
  border-radius: var(--r-md);
  display: grid;
  place-items: center;
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}

.empty-card h2 {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.empty-card p {
  margin: 0;
  max-width: 440px;
  font-size: var(--fs-xs);
  color: rgb(var(--text-2));
  line-height: var(--leading-body);
}

/* ── Tree Nodes & Satellite Thinking Cards ── */
.tree-node {
  position: relative;
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-1);
  overflow: hidden;
  transition: box-shadow var(--motion-fast) var(--ease-standard);
}

.tree-node:hover {
  box-shadow:
    inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.6),
    var(--elev-1);
}

.tree-node[data-playing] {
  box-shadow:
    0 0 0 1.25px rgb(var(--editor-accent)),
    var(--elev-1);
}

.tree-node[data-agent-target] {
  box-shadow:
    0 0 0 1.5px rgb(var(--editor-accent)),
    var(--elev-2);
}

.tree-node[data-diff='added'] {
  box-shadow:
    0 0 0 1px rgb(var(--status-ok) / 0.85),
    var(--elev-1);
}

.tree-node[data-diff='updated'] {
  box-shadow:
    0 0 0 1px rgb(var(--editor-accent) / 0.85),
    var(--elev-1);
}

/* Col 0: Sources Hub */
.sources-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
  padding: var(--space-2) var(--space-2-5);
  box-shadow: inset 0 -0.5px 0 var(--stroke-1);
  font-size: var(--fs-xs);
}

.sources-list {
  padding: var(--space-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.source-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-raised));
}

.source-name {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-1));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-hint,
.empty-col-hint {
  margin: 0;
  padding: var(--space-2-5);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-1);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
  line-height: var(--leading-body);
}

/* Satellite Thinking / Plan Cards */
.satellite-card {
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.75px rgb(var(--editor-accent) / 0.5);
  padding: var(--space-2) var(--space-2-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.satellite-card[data-status='thinking'] {
  background: rgb(var(--status-warn) / 0.12);
  box-shadow: inset 0 0 0 0.75px rgb(var(--status-warn) / 0.5);
}

.sat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
}

.sat-title {
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--editor-accent));
}

.sat-pill {
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-full);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}

.sat-pill[data-status='confirmed'],
.sat-pill[data-status='executed'] {
  background: rgb(var(--status-ok) / 0.14);
  color: rgb(var(--status-ok));
}

.sat-pill[data-status='draft'],
.sat-pill[data-status='thinking'] {
  background: rgb(var(--status-warn) / 0.18);
  color: rgb(var(--status-warn));
}

.sat-direction {
  margin: 0;
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.sat-text {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  line-height: var(--leading-body);
}

.sat-notes {
  margin: 0;
  padding-left: var(--space-3-5);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  line-height: var(--leading-body);
}

.sat-action {
  align-self: flex-start;
}

/* ── 16:9 Viewports + Top-Right PiP Button ── */
.node-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: rgb(var(--editor-stage));
  overflow: hidden;
  cursor: pointer;
}

.node-viewport[data-occupied] {
  background: transparent;
}

.node-viewport[data-scrubbing] {
  cursor: ew-resize;
}

.node-viewport[data-scrubbing] .play-badge {
  opacity: 0;
}

.filmstrip-layer {
  position: absolute;
  inset: 0;
  background-repeat: no-repeat;
}

.viewport-still {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.viewport-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  padding: var(--space-2);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
  text-align: center;
}

.pip-corner-btn {
  position: absolute;
  top: var(--space-1-5);
  right: var(--space-1-5);
  z-index: var(--z-sticky);
  background: rgb(var(--surface-overlay) / 0.84);
  color: rgb(var(--text-1));
}

.pip-corner-btn.is-active {
  background: rgb(var(--editor-accent));
  color: rgb(var(--text-on-accent));
}

.viewport-idle-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 0.14);
}

.play-badge {
  width: 28px;
  height: 28px;
  border-radius: var(--r-full);
  display: grid;
  place-items: center;
  background: rgb(var(--surface-overlay) / 0.85);
  color: rgb(var(--editor-accent));
}

.viewport-badges {
  position: absolute;
  left: var(--space-1-5);
  right: var(--space-1-5);
  bottom: var(--space-1-5);
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}

.still-tag,
.still-dur {
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(0 0 0 / 0.72);
  font-size: var(--fs-xxxs);
  font-family: var(--font-mono);
}

.still-tag {
  color: rgb(var(--editor-accent));
}

.still-dur {
  color: rgb(var(--text-1));
}

.scrub-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 2px;
  background: rgb(var(--editor-accent));
  pointer-events: none;
  z-index: var(--z-raised);
}

.scrub-time-pill {
  position: absolute;
  top: var(--space-1-5);
  left: var(--space-1-5);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-overlay) / 0.88);
  color: rgb(var(--editor-accent));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  pointer-events: none;
  z-index: var(--z-raised);
}

.scrub-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgb(var(--text-1) / 0.2);
  pointer-events: none;
  z-index: var(--z-raised);
}

.scrub-progress-fill {
  height: 100%;
  background: rgb(var(--editor-accent));
}

/* ── Card Bodies ── */
.root-body,
.act-body,
.scene-info {
  padding: var(--space-2) var(--space-2-5);
}

.root-title-row,
.scene-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
}

.root-title {
  margin: 0;
  font-size: var(--fs-base);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mono-meta {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  font-variant-numeric: tabular-nums;
  flex: none;
}

.chapter-compact {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-2-5);
  cursor: pointer;
}

.chapter-main {
  flex: 1;
  min-width: 0;
}

.chapter-title {
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chapter-meta {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.scene-code {
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--text-link));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  white-space: nowrap;
  flex: none;
}

.scene-name {
  flex: 1;
  min-width: 0;
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.scene-meta {
  margin-top: var(--space-1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.trim-pill {
  color: rgb(var(--editor-audio));
}

/* ── Rhythm Bars ── */
.rhythm-box {
  margin-top: var(--space-1-5);
  padding: var(--space-1) var(--space-1-5);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.rhythm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.rhythm-label {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
}

.rhythm-bars {
  height: 14px;
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  align-items: end;
  gap: var(--space-0-5);
}

.rhythm-bars.compact {
  height: 10px;
  margin-top: var(--space-1-5);
}

.rhythm-bar {
  border-radius: 2px 2px 0 0;
  background: rgb(var(--editor-accent) / 0.65);
  min-height: 2px;
}

.rhythm-bar[data-peak] {
  background: rgb(var(--editor-accent));
}

/* ── Stale-Aware Rationale ── */
.rationale-box {
  margin-top: var(--space-1-5);
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.rationale-box[data-stale] {
  background: rgb(var(--status-warn) / 0.12);
  box-shadow: inset 0 0 0 0.5px rgb(var(--status-warn) / 0.45);
}

.rationale-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1);
}

.rationale-kicker {
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--editor-accent));
}

.stale-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--status-warn) / 0.2);
  color: rgb(var(--status-warn));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.rationale-text {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  line-height: var(--leading-body);
}

.stale-refresh-btn {
  align-self: flex-start;
  color: rgb(var(--status-warn));
}

/* ── Cover & Non-Motion Branches ── */
.cover-head,
.branch-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-2-5);
  cursor: pointer;
}

.cover-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-1-5);
  padding: 0 var(--space-2) var(--space-2);
}

.cover-tile {
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  overflow: hidden;
  cursor: pointer;
}

.cover-img,
.cover-fallback {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  display: grid;
  place-items: center;
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.cover-tile-foot {
  display: flex;
  justify-content: space-between;
  padding: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.cover-primary-flag {
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
}

.branch-mark {
  width: 24px;
  height: 24px;
  border-radius: var(--r-sm);
  display: grid;
  place-items: center;
  flex: none;
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}

.branch-mark[data-kind='edit'] {
  background: rgb(var(--editor-audio) / 0.14);
  color: rgb(var(--editor-audio));
}

.branch-txt {
  flex: 1;
  min-width: 0;
}

.branch-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-1-5);
}

.branch-txt strong {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
}

.branch-meta {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.branch-summary {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.branch-body {
  padding: var(--space-1-5) var(--space-2-5) var(--space-2);
  box-shadow: inset 0 0.5px 0 var(--stroke-1);
}

.branch-items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.branch-item {
  display: flex;
  flex-direction: column;
  padding: var(--space-1);
  border-radius: var(--r-xs);
  cursor: pointer;
}

.branch-item:hover {
  background: var(--surface-hover);
}

.item-time {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.item-title {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-1));
}

.item-detail {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.chev {
  color: rgb(var(--text-3));
  flex: none;
}

/* ── Floating Mind-Map Zoom HUD & Diff Controls ── */
.canvas-zoom-hud {
  position: absolute;
  left: var(--space-3-5);
  bottom: var(--space-3-5);
  z-index: var(--z-sticky);
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-2);
}

.zoom-pct {
  min-width: 42px;
  text-align: center;
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
}

.diff-summary-pill {
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--status-ok) / 0.14);
  color: rgb(var(--status-ok));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
}

.diff-strip {
  margin-top: var(--space-1);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.diff-chip {
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}

.diff-chip[data-kind='added'] {
  background: rgb(var(--status-ok) / 0.14);
  color: rgb(var(--status-ok));
}

.diff-chip[data-kind='updated'] {
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}

.diff-chip[data-kind='removed'] {
  background: rgb(var(--status-error) / 0.14);
  color: rgb(var(--status-error));
}

.removed-diff-tray {
  position: absolute;
  right: var(--space-3-5);
  bottom: var(--space-3-5);
  z-index: var(--z-sticky);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  box-shadow:
    inset 0 0 0 0.75px rgb(var(--status-error) / 0.45),
    var(--elev-2);
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.removed-diff-list {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.removed-diff-item {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}

/* ── Cover Lightbox ── */
.cover-lightbox-scrim {
  position: fixed;
  inset: 0;
  z-index: var(--z-lightbox);
  background: var(--scrim);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
}

.cover-lightbox-card {
  width: min(520px, 100%);
  border-radius: var(--r-lg);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-3);
  overflow: hidden;
}

.cover-lightbox-head,
.cover-lightbox-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-4);
}

.cover-lightbox-foot {
  justify-content: flex-end;
}

.cover-lightbox-body {
  padding: var(--space-4);
}

.cover-lightbox-img {
  width: 100%;
  border-radius: var(--r-sm);
  display: block;
}
</style>
