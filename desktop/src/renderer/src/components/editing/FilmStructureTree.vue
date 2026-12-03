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
  Maximize2,
  Play,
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
  type ResolvedStructureScene,
  type TimelineReferenceTarget,
  type VideoAgentActivityEvent,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import { formatTimecode } from './editingViewModel'
import { useEditingWorkspace } from './editingStore'
import AgentCursorLayer from './AgentCursorLayer.vue'
import { core } from '../../api/http'

export interface ActivePlayerSlotRect {
  nodeId: string
  x: number
  y: number
  w: number
  h: number
}

const props = defineProps<{
  activity: VideoAgentActivityEvent | null
  activePlayerNodeId: string | null
  coverRevision: number
}>()

const emit = defineEmits<{
  'play-root': [seekTime?: number]
  'play-scene': [scene: ResolvedStructureScene, seekTime?: number]
  'open-cinema': [time?: number]
  'add-reference': [target: TimelineReferenceTarget]
  'refresh-rationale': [scene: ResolvedStructureScene]
  'undo-diff': []
  'import-media': []
  'slot-rect-change': [rect: ActivePlayerSlotRect | null]
}>()

const workspace = useEditingWorkspace()
const project = workspace.displayProject

const scrollRef = ref<HTMLElement | null>(null)
const graphRef = ref<HTMLElement | null>(null)
const containerWidth = ref(1020)

const zoomMode = ref<'0.82' | '1' | 'fit'>('1')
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
const openScenes = reactive(new Set<string>())
const openBranches = reactive(new Set<string>())
const coverSummaries = ref<FilmStructureCoverSummary[]>([])
const coverUrls = reactive(new Map<string, string>())
const assetThumbUrls = reactive(new Map<string, string>())

/* P1: Real Undo-Backed Before/After Diff */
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

/* P1: 1fps FFmpeg Contact-Sheet Hover-to-Scrub (Zero Live Decoders) */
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
    linePx: Math.round(ratio * rect.width),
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

function handleRootViewportClick(): void {
  const state = scrubStates.get('root')
  emit('play-root', state?.active ? state.time : undefined)
}

function handleSceneViewportClick(sc: ResolvedStructureScene): void {
  const state = scrubStates.get(sc.id)
  emit('play-scene', sc, state?.active ? state.time : undefined)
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
      if (asset.kind !== 'image' || !asset.path || assetThumbUrls.has(asset.id)) continue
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

/* Auto-open first chapter & scene once tree populates */
watch(
  () => tree.value?.chapters.map((c) => c.id).join(','),
  () => {
    const chapters = tree.value?.chapters ?? []
    if (chapters.length > 0 && openChapters.size === 0) {
      const firstCh = chapters[0]!
      openChapters.add(firstCh.id)
      const firstSc = firstCh.scenes[0]
      if (firstSc) openScenes.add(firstSc.id)
    }
  },
  { immediate: true },
)

/* Active playhead context for live path illumination */
const playingContext = computed(() => {
  const currentTree = tree.value
  if (!currentTree) return { chapterId: null as string | null, sceneId: null as string | null }
  const t = workspace.state.playhead
  for (const ch of currentTree.chapters) {
    for (const sc of ch.scenes) {
      if (sc.status === 'active' && t >= sc.start - 0.05 && t <= sc.end + 0.05) {
        return { chapterId: ch.id, sceneId: sc.id }
      }
    }
  }
  return { chapterId: null, sceneId: null }
})

/* Resolve activity event -> target DOM nodeId */
const activeTargetNodeId = computed<string | null>(() => {
  const act = props.activity
  const currentTree = tree.value
  if (!act || !currentTree) return null
  if (act.targetKind === 'root') return 'root'
  if (act.targetKind === 'cover') return currentTree.covers.length > 0 ? 'cover-branch' : 'root'
  if (act.targetKind === 'chapter' && act.targetId) {
    if (currentTree.chapters.some((c) => c.id === act.targetId)) return act.targetId
  }
  if (act.targetKind === 'scene' && act.targetId) {
    for (const ch of currentTree.chapters) {
      if (ch.scenes.some((s) => s.id === act.targetId)) return act.targetId
    }
  }
  if (act.time !== undefined) {
    for (const ch of currentTree.chapters) {
      for (const sc of ch.scenes) {
        if (sc.status === 'active' && act.time >= sc.start && act.time <= sc.end) {
          if (act.targetKind === 'motion') return `${sc.id}:motion`
          if (act.targetKind === 'subtitle') return `${sc.id}:captions`
          if (act.targetKind === 'camera') return `${sc.id}:camera`
          if (act.targetKind === 'clip') return `${sc.id}:edit`
          return sc.id
        }
      }
    }
  }
  return currentTree.chapters[0]?.scenes[0]?.id ?? currentTree.chapters[0]?.id ?? 'root'
})

/* Expand target path when Agent targets a collapsed chapter/scene */
watch(activeTargetNodeId, (nodeId) => {
  if (!nodeId || !tree.value || !props.activity || props.activity.phase !== 'start') return
  if (nodeId === 'cover-branch') {
    coverExpanded.value = true
    return
  }
  for (const ch of tree.value.chapters) {
    if (ch.id === nodeId) {
      openChapters.add(ch.id)
      return
    }
    for (const sc of ch.scenes) {
      if (sc.id === nodeId || nodeId.startsWith(`${sc.id}:`)) {
        openChapters.add(ch.id)
        openScenes.add(sc.id)
        return
      }
    }
  }
})

/* ── 4-Column Spatial Layout Calculation ── */
const colMetrics = computed(() => {
  const avail = Math.max(760, containerWidth.value - 44)
  const gap = Math.max(22, Math.min(40, Math.round(avail * 0.03)))
  const usable = avail - gap * 3
  const widths = [
    Math.round(usable * 0.24),
    Math.round(usable * 0.19),
    Math.round(usable * 0.26),
    Math.round(usable * 0.31),
  ] as const
  const x = [
    0,
    widths[0] + gap,
    widths[0] + widths[1] + gap * 2,
    widths[0] + widths[1] + widths[2] + gap * 3,
  ] as const
  return {
    widths,
    x,
    sheetWidth: x[3] + widths[3] + 44,
  }
})

const nodeEls = new Map<string, HTMLElement>()
const viewportEls = new Map<string, HTMLElement>()

function bindNodeRef(id: string, el: unknown): void {
  if (el instanceof HTMLElement) nodeEls.set(id, el)
  else nodeEls.delete(id)
}

function bindViewportRef(id: string, el: unknown): void {
  if (el instanceof HTMLElement) viewportEls.set(id, el)
  else viewportEls.delete(id)
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

const nodeBoxes = ref<Record<string, Box>>({})
const graphHeight = ref(520)

interface EdgeSpec {
  key: string
  d: string
  x1: number
  y1: number
  x2: number
  y2: number
  active: boolean
  playing: boolean
  flowing: boolean
}

const edges = ref<EdgeSpec[]>([])

let layoutRaf = 0
function scheduleLayout(): void {
  if (layoutRaf) cancelAnimationFrame(layoutRaf)
  layoutRaf = requestAnimationFrame(() => {
    layoutRaf = 0
    computeLayout()
  })
}

function computeLayout(): void {
  const currentTree = tree.value
  if (!currentTree) return
  const { x: colX, widths: colW } = colMetrics.value
  const boxes: Record<string, Box> = {}
  const nextEdges: Array<{ key: string; from: string; to: string; active: boolean; playing: boolean }> = []

  const measureH = (id: string, fallback: number): number =>
    nodeEls.get(id)?.offsetHeight || fallback

  const V_GAP_BRANCH = 10
  const V_GAP_SCENE = 16
  const V_GAP_CHAPTER = 14
  let cursorY = 12

  for (const ch of currentTree.chapters) {
    const chH = measureH(ch.id, 52)
    const chOpen = openChapters.has(ch.id)
    const chStartY = cursorY

    if (!chOpen || ch.scenes.length === 0) {
      boxes[ch.id] = { x: colX[1], y: chStartY, w: colW[1], h: chH }
      cursorY += chH + V_GAP_CHAPTER
    } else {
      let scY = chStartY
      const scCenters: number[] = []
      for (const sc of ch.scenes) {
        const scH = measureH(sc.id, 180)
        const scOpen = openScenes.has(sc.id)
        const sTop = scY
        if (!scOpen || sc.branches.length === 0) {
          boxes[sc.id] = { x: colX[2], y: sTop, w: colW[2], h: scH }
          scCenters.push(sTop + scH / 2)
          scY += scH + V_GAP_SCENE
        } else {
          let bY = sTop
          for (const br of sc.branches) {
            const brH = measureH(br.id, 66)
            boxes[br.id] = { x: colX[3], y: bY, w: colW[3], h: brH }
            nextEdges.push({
              key: `${sc.id}->${br.id}`,
              from: sc.id,
              to: br.id,
              active: openBranches.has(br.id),
              playing: playingContext.value.sceneId === sc.id,
            })
            bY += brH + V_GAP_BRANCH
          }
          const brSpan = bY - V_GAP_BRANCH - sTop
          const placedScY = sTop + Math.max(0, (brSpan - scH) * 0.18)
          boxes[sc.id] = { x: colX[2], y: placedScY, w: colW[2], h: scH }
          scCenters.push(placedScY + scH / 2)
          scY = Math.max(sTop + scH, bY - V_GAP_BRANCH) + V_GAP_SCENE
        }
        nextEdges.push({
          key: `${ch.id}->${sc.id}`,
          from: ch.id,
          to: sc.id,
          active: scOpen,
          playing: playingContext.value.sceneId === sc.id,
        })
      }
      const chSpan = scY - V_GAP_SCENE - chStartY
      const firstCenter = scCenters[0] ?? chStartY + chH / 2
      const placedChY =
        chStartY + Math.max(0, (firstCenter - chStartY - chH / 2) * 0.45)
      boxes[ch.id] = {
        x: colX[1],
        y: Math.min(placedChY, chStartY + Math.max(0, chSpan - chH)),
        w: colW[1],
        h: chH,
      }
      cursorY = Math.max(chStartY + chH, scY - V_GAP_SCENE) + V_GAP_CHAPTER
    }

    nextEdges.push({
      key: `root->${ch.id}`,
      from: 'root',
      to: ch.id,
      active: chOpen,
      playing: playingContext.value.chapterId === ch.id,
    })
  }

  const rootH = measureH('root', 280)
  boxes.root = { x: colX[0], y: 12, w: colW[0], h: rootH }

  let coverH = 0
  if (currentTree.covers.length > 0) {
    coverH = measureH('cover-branch', 56)
    boxes['cover-branch'] = { x: colX[0], y: 12 + rootH + 18, w: colW[0], h: coverH }
  }

  graphHeight.value = Math.max(
    cursorY + 36,
    12 + rootH + (coverH ? 18 + coverH : 0) + 36,
    460,
  )
  nodeBoxes.value = boxes

  /* Compute SVG Bezier curves */
  const builtEdges: EdgeSpec[] = []
  const targetId = props.activity?.phase === 'start' ? activeTargetNodeId.value : null

  if (boxes.root && boxes['cover-branch']) {
    const rx = boxes.root.x + 26
    const y1 = boxes.root.y + boxes.root.h
    const y2 = boxes['cover-branch'].y
    builtEdges.push({
      key: 'root->cover-branch',
      d: `M ${rx} ${y1} L ${rx} ${y2}`,
      x1: rx,
      y1,
      x2: rx,
      y2,
      active: coverExpanded.value,
      playing: false,
      flowing: targetId === 'cover-branch',
    })
  }

  for (const edge of nextEdges) {
    const a = boxes[edge.from]
    const b = boxes[edge.to]
    if (!a || !b) continue
    const x1 = a.x + a.w
    const y1 =
      edge.from === 'root' ? a.y + Math.min(a.h * 0.42, 140) : a.y + a.h / 2
    const x2 = b.x
    const y2 = b.y + Math.min(b.h / 2, 34)
    const dx = Math.max(22, (x2 - x1) * 0.52)
    const flowing =
      Boolean(targetId) &&
      (edge.to === targetId ||
        (targetId!.startsWith(`${edge.to}:`) && edge.from !== 'root'))
    builtEdges.push({
      key: edge.key,
      d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
      x1,
      y1,
      x2,
      y2,
      active: edge.active,
      playing: edge.playing,
      flowing,
    })
  }

  edges.value = builtEdges
  emitActiveSlotRect()
}

function emitActiveSlotRect(): void {
  const activeId = props.activePlayerNodeId
  const graph = graphRef.value
  if (!activeId || !graph) {
    emit('slot-rect-change', null)
    return
  }
  const box = nodeBoxes.value[activeId]
  const vp = viewportEls.get(activeId)
  if (!box || !vp) {
    emit('slot-rect-change', null)
    return
  }
  emit('slot-rect-change', {
    nodeId: activeId,
    x: box.x,
    y: box.y,
    w: box.w,
    h: vp.offsetHeight || Math.round((box.w * 9) / 16),
  })
}

watch(
  [
    tree,
    () => props.activePlayerNodeId,
    () => props.activity,
    coverExpanded,
    () => openChapters.size,
    () => openScenes.size,
    () => openBranches.size,
    containerWidth,
    playingContext,
    activeDiff,
  ],
  () => {
    void nextTick(() => scheduleLayout())
  },
  { deep: false },
)

/* Debounced Off-Screen Only Scroll Follow */
let followTimer: ReturnType<typeof setTimeout> | null = null
watch(activeTargetNodeId, (nodeId) => {
  if (!nodeId || !followAgent.value || followPausedByUser.value) return
  if (props.activity?.phase !== 'start') return
  if (followTimer) clearTimeout(followTimer)
  followTimer = setTimeout(() => {
    followTimer = null
    const scroller = scrollRef.value
    const box = nodeBoxes.value[nodeId]
    if (!scroller || !box) return
    const viewTop = scroller.scrollTop
    const viewBottom = viewTop + scroller.clientHeight
    const isOutside = box.y + box.h < viewTop + 20 || box.y > viewBottom - 20
    if (isOutside) {
      scroller.scrollTo({
        top: Math.max(0, box.y - scroller.clientHeight * 0.35),
        behavior: 'smooth',
      })
    }
  }, 300)
})

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  if (scrollRef.value) {
    containerWidth.value = scrollRef.value.clientWidth || 1020
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width
        if (width && Math.abs(width - containerWidth.value) > 2) {
          containerWidth.value = width
        }
      })
      resizeObserver.observe(scrollRef.value)
    }
  }
  void nextTick(() => computeLayout())
})

onBeforeUnmount(() => {
  if (layoutRaf) cancelAnimationFrame(layoutRaf)
  if (followTimer) clearTimeout(followTimer)
  resizeObserver?.disconnect()
})

const zoomScale = computed(() => {
  if (zoomMode.value === 'fit') {
    const scale = (containerWidth.value - 20) / Math.max(1, colMetrics.value.sheetWidth)
    return Math.min(1, Math.max(0.68, scale))
  }
  return Number(zoomMode.value)
})

function pauseFollowOnUserAction(): void {
  if (props.activity?.phase === 'start' && followAgent.value && !followPausedByUser.value) {
    followPausedByUser.value = true
  }
}

function toggleFollow(): void {
  if (followPausedByUser.value) {
    followPausedByUser.value = false
    followAgent.value = true
  } else {
    followAgent.value = !followAgent.value
  }
}

const allExpanded = ref(false)
function toggleExpandAll(): void {
  const currentTree = tree.value
  if (!currentTree) return
  allExpanded.value = !allExpanded.value
  if (allExpanded.value) {
    coverExpanded.value = true
    for (const ch of currentTree.chapters) {
      openChapters.add(ch.id)
      for (const sc of ch.scenes) {
        openScenes.add(sc.id)
        for (const br of sc.branches) openBranches.add(br.id)
      }
    }
  } else {
    coverExpanded.value = false
    openChapters.clear()
    openScenes.clear()
    openBranches.clear()
    const firstCh = currentTree.chapters[0]
    if (firstCh) {
      openChapters.add(firstCh.id)
      if (firstCh.scenes[0]) openScenes.add(firstCh.scenes[0].id)
    }
  }
}

function toggleChapter(ch: ResolvedStructureChapter): void {
  pauseFollowOnUserAction()
  if (openChapters.has(ch.id)) {
    openChapters.delete(ch.id)
  } else {
    openChapters.add(ch.id)
    if (ch.scenes[0]) openScenes.add(ch.scenes[0].id)
  }
}

function toggleScene(sc: ResolvedStructureScene): void {
  pauseFollowOnUserAction()
  if (openScenes.has(sc.id)) openScenes.delete(sc.id)
  else openScenes.add(sc.id)
}

function toggleBranch(branchId: string): void {
  pauseFollowOnUserAction()
  if (openBranches.has(branchId)) openBranches.delete(branchId)
  else openBranches.add(branchId)
}

function openCoverLightbox(cov: FilmStructureCoverSummary): void {
  const url = coverUrls.get(cov.assetId) ?? ''
  lightboxCover.value = {
    setId: cov.setId,
    variantId: cov.variantId,
    aspectRatio: cov.aspectRatio,
    title: cov.title ?? cov.aspectRatio,
    url,
  }
}

function nodeStyle(id: string): Record<string, string> {
  const box = nodeBoxes.value[id]
  if (!box) return { opacity: '0' }
  return {
    left: `${box.x}px`,
    top: `${box.y}px`,
    width: `${box.w}px`,
  }
}

const totalScenes = computed(
  () => tree.value?.chapters.reduce((n, c) => n + c.scenes.length, 0) ?? 0,
)

const primaryCover = computed(
  () => tree.value?.covers.find((c) => c.primary) ?? tree.value?.covers[0] ?? null,
)

const primaryCoverUrl = computed(() =>
  primaryCover.value ? (coverUrls.get(primaryCover.value.assetId) ?? '') : '',
)

const activeCursorRect = computed(() =>
  activeTargetNodeId.value ? (nodeBoxes.value[activeTargetNodeId.value] ?? null) : null,
)

const statusSummary = computed(() => {
  if (props.activity?.phase === 'start') {
    return `${props.activity.agentLabel}：${props.activity.actionLabel}…`
  }
  if (workspace.state.playing && playingContext.value.sceneId && tree.value) {
    for (const ch of tree.value.chapters) {
      const sc = ch.scenes.find((s) => s.id === playingContext.value.sceneId)
      if (sc) return `正在播放：${ch.code} ${ch.title} · ${sc.code} ${sc.title}`
    }
  }
  if (!tree.value || tree.value.chapters.length === 0) {
    return '通过右侧对话附带本地素材或路径，让 Agent 从零构建成片结构树'
  }
  return tree.value.inferred
    ? '已自动识别时间线段落，点击任意节点画框就地播放，或悬停 @ 发给 Agent'
    : `成片结构树 · ${tree.value.chapters.length} 章节 / ${totalScenes.value} 场景`
})
</script>

<template>
  <section class="structure-tree-pane" aria-label="成片结构树" data-testid="film-structure-tree">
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
                : '自由浏览'
          }}</span>
        </Button>

        <Button
          size="sm"
          variant="ghost"
          data-testid="tree-expand-all"
          @click="toggleExpandAll"
        >
          {{ allExpanded ? '收起全部' : '展开全部' }}
        </Button>

        <div class="zoom-group" role="group" aria-label="结构树缩放">
          <Button
            size="sm"
            variant="ghost"
            :class="{ 'zoom-on': zoomMode === '0.82' }"
            @click="zoomMode = '0.82'"
          >
            80%
          </Button>
          <Button
            size="sm"
            variant="ghost"
            :class="{ 'zoom-on': zoomMode === '1' }"
            @click="zoomMode = '1'"
          >
            100%
          </Button>
          <Button
            size="sm"
            variant="ghost"
            :class="{ 'zoom-on': zoomMode === 'fit' }"
            @click="zoomMode = 'fit'"
          >
            适配
          </Button>
        </div>
      </div>
    </div>

    <div
      ref="scrollRef"
      class="tree-scroll"
      @wheel.passive="pauseFollowOnUserAction"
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
          <h2>把素材路径或文件交给 Cutroom Agent</h2>
          <p>
            无需手动拖放轨道。在右侧对话框直接导入素材或输入本地路径与剪辑目标，AI
            将自动在此生成可就地预览的成片结构树。
          </p>
          <div class="empty-actions">
            <Button variant="primary" size="sm" @click="emit('import-media')">
              <Upload :size="14" aria-hidden="true" />
              导入本地素材
            </Button>
          </div>
        </div>
      </div>

      <!-- 4-Column Flowing Film Structure Tree -->
      <div
        v-else
        class="tree-sheet"
        :style="{
          width: `${colMetrics.sheetWidth}px`,
          transform: `scale(${zoomScale})`,
        }"
      >
        <div class="colheads" aria-hidden="true">
          <span :style="{ left: `${colMetrics.x[0]}px` }">成片总览</span>
          <span :style="{ left: `${colMetrics.x[1]}px` }">
            章节 <small>{{ String(tree.chapters.length).padStart(2, '0') }}</small>
          </span>
          <span :style="{ left: `${colMetrics.x[2]}px` }">
            场景 <small>{{ String(totalScenes).padStart(2, '0') }}</small>
          </span>
          <span :style="{ left: `${colMetrics.x[3]}px` }">场景内容</span>
        </div>

        <div
          ref="graphRef"
          class="tree-graph"
          :style="{ height: `${graphHeight}px` }"
        >
          <!-- Bezier Wires -->
          <svg class="tree-lines" aria-hidden="true">
            <g v-for="edge in edges" :key="edge.key">
              <path
                class="wire"
                :data-active="edge.active || undefined"
                :data-playing="edge.playing || undefined"
                :d="edge.d"
              />
              <path v-if="edge.flowing" class="wire-flow" :d="edge.d" />
              <circle
                class="port"
                :data-active="(edge.active || edge.playing) || undefined"
                :cx="edge.x1"
                :cy="edge.y1"
                r="2.4"
              />
              <circle
                class="port"
                :data-active="(edge.active || edge.playing) || undefined"
                :cx="edge.x2"
                :cy="edge.y2"
                r="2.4"
              />
            </g>
          </svg>

          <!-- Slot for the ONE zero-remount EditorPreview when playing in-node -->
          <slot name="in-node-player" />

          <!-- Col 1: Root Film Overview Card -->
          <article
            :ref="(el) => bindNodeRef('root', el)"
            class="tree-node root-card"
            :data-playing="(activePlayerNodeId === 'root' && workspace.state.playing) || undefined"
            :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === 'root') || undefined"
            :style="nodeStyle('root')"
            data-testid="tree-node-root"
          >
            <div class="node-hover-bar">
              <Button size="sm" variant="secondary" @click="emit('open-cinema')">
                <Maximize2 :size="12" aria-hidden="true" />
                影院大屏
              </Button>
              <Button
                size="sm"
                variant="secondary"
                @click="
                  emit('add-reference', {
                    kind: 'range',
                    start: 0,
                    end: tree.totalDuration,
                  })
                "
              >
                <AtSign :size="12" aria-hidden="true" />
                发给 Agent
              </Button>
            </div>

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
              <div class="root-rule" aria-hidden="true" />
              <div class="root-kicker">核心思路</div>
              <p class="root-thesis">{{ tree.thesis }}</p>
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
              <div v-if="tree.sources.length" class="root-sources">
                <div class="root-kicker">关联素材（{{ tree.sources.length }}）</div>
                <div class="source-list">
                  <span
                    v-for="src in tree.sources.slice(0, 4)"
                    :key="src.id"
                    class="source-pill"
                    :title="src.displayName"
                  >
                    {{ src.displayName }}
                  </span>
                </div>
              </div>
            </div>
          </article>

          <!-- Col 1: Integrated Cover Branch -->
          <article
            v-if="tree.covers.length > 0"
            :ref="(el) => bindNodeRef('cover-branch', el)"
            class="tree-node cover-card"
            :data-open="coverExpanded || undefined"
            :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === 'cover-branch') || undefined"
            :style="nodeStyle('cover-branch')"
            data-testid="tree-node-cover-branch"
          >
            <div class="node-hover-bar">
              <Button
                size="sm"
                variant="secondary"
                @click="
                  emit('add-reference', {
                    kind: 'cover',
                    id: tree.covers[0]!.assetId,
                    variantId: tree.covers[0]!.variantId,
                  })
                "
              >
                <AtSign :size="12" aria-hidden="true" />
                让 Agent 重画
              </Button>
            </div>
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

          <!-- Col 2: Chapters -->
          <template v-for="ch in tree.chapters" :key="ch.id">
            <article
              :ref="(el) => bindNodeRef(ch.id, el)"
              class="tree-node chapter-node"
              :data-open="openChapters.has(ch.id) || undefined"
              :data-playing="playingContext.chapterId === ch.id || undefined"
              :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === ch.id) || undefined"
              :style="nodeStyle(ch.id)"
              :data-testid="`tree-chapter-${ch.id}`"
              role="button"
              tabindex="0"
              :aria-expanded="openChapters.has(ch.id)"
              @click="toggleChapter(ch)"
              @keydown.enter.prevent="toggleChapter(ch)"
            >
              <div class="node-hover-bar">
                <Button
                  size="sm"
                  variant="secondary"
                  @click.stop="
                    emit('add-reference', { kind: 'chapter', id: ch.id })
                  "
                >
                  <AtSign :size="12" aria-hidden="true" />
                  Agent
                </Button>
              </div>
              <span class="chapter-code">{{ ch.code }}</span>
              <div class="chapter-main">
                <div class="chapter-title">{{ ch.title }}</div>
                <div class="chapter-meta">
                  {{ ch.scenes.length }} 幕 · {{ formatTimecode(ch.start) }}–{{
                    formatTimecode(ch.end)
                  }}
                </div>
                <div
                  v-if="ch.duration > 0"
                  class="rhythm-bars compact"
                  :title="`章节节奏：${ch.rhythm.label}（密度 ${ch.rhythm.density}%）`"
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
              <ChevronRight :size="14" class="chev" aria-hidden="true" />
            </article>

            <!-- Col 3: Scenes -->
            <template v-if="openChapters.has(ch.id)">
              <template v-for="sc in ch.scenes" :key="sc.id">
                <article
                  :ref="(el) => bindNodeRef(sc.id, el)"
                  class="tree-node scene-node"
                  :data-open="openScenes.has(sc.id) || undefined"
                  :data-playing="(activePlayerNodeId === sc.id || playingContext.sceneId === sc.id) || undefined"
                  :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === sc.id) || undefined"
                  :data-diff="sceneDiffFor(sc.id)?.kind || undefined"
                  :style="nodeStyle(sc.id)"
                  :data-testid="`tree-scene-${sc.id}`"
                >
                  <div class="node-hover-bar">
                    <Button
                      size="sm"
                      variant="secondary"
                      @click.stop="emit('play-scene', sc)"
                    >
                      <Play :size="12" aria-hidden="true" />
                      播放
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      @click.stop="
                        emit('add-reference', { kind: 'scene', id: sc.id })
                      "
                    >
                      <AtSign :size="12" aria-hidden="true" />
                      发给 Agent
                    </Button>
                  </div>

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

                  <div
                    class="scene-info"
                    role="button"
                    tabindex="0"
                    :aria-expanded="openScenes.has(sc.id)"
                    @click="toggleScene(sc)"
                    @keydown.enter.prevent="toggleScene(sc)"
                  >
                    <div class="scene-row">
                      <span class="scene-code">{{ sc.code }}</span>
                      <span class="scene-name">{{ sc.title }}</span>
                      <ChevronRight :size="14" class="chev" aria-hidden="true" />
                    </div>
                    <div class="scene-meta">
                      <span>{{ formatTimecode(sc.start) }} – {{ formatTimecode(sc.end) }}</span>
                      <span v-if="sc.trimmedSeconds > 0.05" class="trim-pill">
                        已精剪 -{{ sc.trimmedSeconds.toFixed(1) }}s
                      </span>
                      <span v-else>{{ sc.branches.length }} 项内容</span>
                    </div>
                    <div
                      v-if="sceneDiffFor(sc.id)"
                      class="diff-strip"
                      :data-testid="`scene-diff-${sc.id}`"
                    >
                      <span
                        class="diff-chip"
                        :data-kind="sceneDiffFor(sc.id)!.kind"
                      >
                        {{ sceneDiffFor(sc.id)!.summary }}
                      </span>
                    </div>
                    <div
                      v-if="sc.status === 'active' && sc.duration > 0"
                      class="rhythm-box scene-rhythm"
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
                      @click.stop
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

                <!-- Col 4: Scene Content Branches -->
                <template v-if="openScenes.has(sc.id)">
                  <article
                    v-for="br in sc.branches"
                    :key="br.id"
                    :ref="(el) => bindNodeRef(br.id, el)"
                    class="tree-node branch-node"
                    :data-open="openBranches.has(br.id) || undefined"
                    :data-agent-target="(activity?.phase === 'start' && activeTargetNodeId === br.id) || undefined"
                    :style="nodeStyle(br.id)"
                    :data-testid="`tree-branch-${br.id}`"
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
                        <Sparkles v-if="br.kind === 'motion'" :size="14" />
                        <Captions v-else-if="br.kind === 'captions'" :size="14" />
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
                          @click="
                            workspace.setPlayhead(item.time);
                            emit('play-scene', sc)
                          "
                          @keydown.enter.prevent="
                            workspace.setPlayhead(item.time);
                            emit('play-scene', sc)
                          "
                        >
                          <span class="item-time">{{ formatTimecode(item.time) }}</span>
                          <span class="item-title">{{ item.title }}</span>
                          <span v-if="item.detail" class="item-detail">{{ item.detail }}</span>
                        </li>
                      </ul>
                    </div>
                  </article>
                </template>
              </template>
            </template>
          </template>

          <!-- Editroom-Style Single GPU AI Cursor -->
          <AgentCursorLayer
            :activity="activity"
            :target-rect="activeCursorRect"
            :canvas-width="colMetrics.sheetWidth"
          />
        </div>
      </div>

      <!-- P1 Removed Scenes Diff Tray -->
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
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}

.status-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent));
  flex: none;
}

.status-dot[data-live] {
  box-shadow: 0 0 0 4px rgb(var(--editor-accent) / 0.22);
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  flex: none;
}

.toolbar-actions :deep(.is-active) {
  color: rgb(var(--text-link));
  background: rgb(var(--editor-accent-soft));
}

.zoom-group {
  display: inline-flex;
  align-items: center;
  gap: var(--space-0-5);
  padding: var(--space-0-5);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-sunken));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.zoom-group :deep(.zoom-on) {
  background: rgb(var(--surface-base));
  color: rgb(var(--text-1));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.tree-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  position: relative;
  background:
    radial-gradient(ellipse at 26% 32%, rgb(var(--editor-accent) / 0.035), transparent 62%),
    radial-gradient(circle, var(--stroke-2) 0.7px, transparent 1px);
  background-size: auto, 20px 20px;
}

.empty-onboarding {
  max-width: 640px;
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
  box-shadow: inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.4);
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

.empty-actions {
  margin-top: var(--space-1);
}

.tree-sheet {
  position: relative;
  padding: var(--space-3-5) var(--space-5) var(--space-8);
  transform-origin: 0 0;
  transition: transform var(--motion-base) var(--ease-out);
}

.colheads {
  position: relative;
  height: 34px;
  margin-bottom: var(--space-1-5);
}

.colheads span {
  position: absolute;
  top: var(--space-1-5);
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-2));
}

.colheads span::before {
  content: '';
  width: 14px;
  height: 1px;
  background: rgb(var(--editor-accent) / 0.8);
}

.colheads small {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.tree-graph {
  position: relative;
  isolation: isolate;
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
  stroke-width: 1.15;
}

.wire[data-active] {
  stroke: rgb(var(--editor-accent) / 0.72);
  stroke-width: 1.4;
}

.wire[data-playing] {
  stroke: rgb(var(--editor-accent));
  stroke-width: 1.75;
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

.port[data-active] {
  fill: rgb(var(--editor-accent));
}

/* ── Tree Nodes ── */
.tree-node {
  position: absolute;
  z-index: var(--z-raised);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  box-shadow: var(--elev-1);
  overflow: visible;
  transition: box-shadow var(--motion-fast) var(--ease-standard);
}

.tree-node:hover {
  box-shadow:
    inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.55),
    var(--elev-1);
}

.tree-node[data-playing] {
  box-shadow:
    0 0 0 1px rgb(var(--editor-accent) / 0.92),
    0 0 22px -6px rgb(var(--editor-accent) / 0.4);
}

.tree-node[data-agent-target] {
  box-shadow:
    0 0 0 1.25px rgb(var(--editor-accent)),
    0 0 26px -4px rgb(var(--editor-accent) / 0.5);
}

.node-hover-bar {
  position: absolute;
  top: calc(var(--space-7) * -1);
  right: var(--space-1);
  padding-bottom: var(--space-1-5);
  display: flex;
  gap: var(--space-1);
  opacity: 0;
  transform: translateY(3px);
  pointer-events: none;
  z-index: var(--z-sticky);
  transition:
    opacity var(--motion-fast) var(--ease-standard),
    transform var(--motion-fast) var(--ease-standard);
}

.tree-node:hover > .node-hover-bar,
.tree-node:focus-within > .node-hover-bar {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.node-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md) var(--r-md) 0 0;
  overflow: hidden;
  background: rgb(var(--editor-stage));
  cursor: pointer;
}

.node-viewport[data-occupied] {
  background: transparent;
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
  gap: var(--space-1-5);
  padding: var(--space-3);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
  text-align: center;
}

.viewport-idle-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 0.14);
  transition: background-color var(--motion-fast) var(--ease-standard);
}

.node-viewport:hover .viewport-idle-overlay {
  background: rgb(0 0 0 / 0.28);
}

.play-badge {
  width: 32px;
  height: 32px;
  border-radius: var(--r-full);
  display: grid;
  place-items: center;
  background: rgb(var(--surface-overlay) / 0.85);
  color: rgb(var(--editor-accent));
  box-shadow: inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.6);
}

.viewport-badges {
  position: absolute;
  left: var(--space-2);
  right: var(--space-2);
  bottom: var(--space-2);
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

.root-body {
  padding: var(--space-3) var(--space-3-5);
}

.root-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
}

.root-title {
  margin: 0;
  font-size: var(--fs-base);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  overflow-wrap: anywhere;
}

.mono-meta {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  font-variant-numeric: tabular-nums;
}

.root-rule {
  width: 24px;
  height: 2px;
  background: rgb(var(--editor-accent));
  margin: var(--space-2-5) 0 var(--space-2);
}

.root-kicker {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  margin-bottom: var(--space-1);
}

.root-thesis {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  line-height: var(--leading-body);
}

.root-sources {
  margin-top: var(--space-2-5);
  padding-top: var(--space-2-5);
  box-shadow: inset 0 0.5px 0 var(--stroke-1);
}

.source-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.source-pill {
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cover-head,
.branch-head {
  display: flex;
  align-items: center;
  gap: var(--space-2-5);
  padding: var(--space-2-5) var(--space-3);
  cursor: pointer;
}

.cover-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-1-5);
  padding: 0 var(--space-2-5) var(--space-2-5);
}

.cover-tile {
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  overflow: hidden;
  cursor: pointer;
}

.cover-tile[data-primary] {
  box-shadow: inset 0 0 0 1px rgb(var(--editor-accent) / 0.8);
}

.cover-img,
.cover-fallback {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  display: grid;
  place-items: center;
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.cover-tile-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
}

.cover-primary-flag {
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
}

.chapter-node {
  display: flex;
  align-items: center;
  gap: var(--space-2-5);
  padding: var(--space-2-5) var(--space-3);
  cursor: pointer;
}

.chapter-node[data-open] {
  background:
    linear-gradient(110deg, rgb(var(--editor-accent) / 0.09), transparent 72%),
    rgb(var(--surface-base));
  box-shadow:
    inset 0 0 0 0.5px rgb(var(--editor-accent) / 0.6),
    var(--elev-1);
}

.chapter-code {
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
  flex: none;
}

.chapter-node[data-open] .chapter-code {
  color: rgb(var(--editor-accent));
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
  font-variant-numeric: tabular-nums;
}

.chev {
  color: rgb(var(--text-3));
  flex: none;
  transition: transform var(--motion-fast) var(--ease-out);
}

[aria-expanded='true'] > .chev,
.scene-info[aria-expanded='true'] .chev {
  transform: rotate(90deg);
  color: rgb(var(--editor-accent));
}

.scene-info {
  padding: var(--space-2-5) var(--space-3);
  cursor: pointer;
}

.scene-row {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
}

.scene-code {
  padding: var(--space-0-5) var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--text-link));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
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
  margin-top: var(--space-1-5);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  font-variant-numeric: tabular-nums;
}

.trim-pill {
  color: rgb(var(--editor-audio));
}

.branch-mark {
  width: 28px;
  height: 28px;
  border-radius: var(--r-sm);
  display: grid;
  place-items: center;
  flex: none;
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}

.branch-mark[data-kind='motion'] {
  background: rgb(var(--editor-motion) / 0.14);
  color: rgb(var(--editor-motion));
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
  gap: var(--space-2);
}

.branch-txt strong {
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.branch-meta {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.branch-summary {
  margin-top: var(--space-0-5);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.branch-body {
  padding: var(--space-2-5) var(--space-3) var(--space-3) var(--space-4);
  box-shadow: inset 0 0.5px 0 var(--stroke-1);
}

.branch-items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.branch-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  padding: var(--space-1) var(--space-1-5);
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

/* Cover Lightbox */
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

.cover-lightbox-head {
  box-shadow: inset 0 -0.5px 0 var(--stroke-2);
}

.cover-lightbox-foot {
  justify-content: flex-end;
  box-shadow: inset 0 0.5px 0 var(--stroke-1);
}

.cover-lightbox-body {
  padding: var(--space-4);
}

.cover-lightbox-img {
  width: 100%;
  border-radius: var(--r-sm);
  display: block;
}

/* ── P1: 1fps Hover-to-Scrub Contact Sheet ── */
.filmstrip-layer {
  position: absolute;
  inset: 0;
  background-repeat: no-repeat;
}

.node-viewport[data-scrubbing] {
  cursor: ew-resize;
}

.node-viewport[data-scrubbing] .play-badge {
  opacity: 0;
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

/* ── P1: Real Computed Rhythm Bars ── */
.rhythm-box {
  margin-top: var(--space-2);
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.rhythm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.rhythm-label {
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-2));
}

.rhythm-bars {
  height: 16px;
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

/* ── P1: Stale-Aware Rationale Box ── */
.rationale-box {
  margin-top: var(--space-2);
  padding: var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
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
  gap: var(--space-1-5);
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

/* ── P1: Before/After Undo Diff ── */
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

.diff-strip {
  margin-top: var(--space-1-5);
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
  margin: var(--space-3) var(--space-5) var(--space-5);
  padding: var(--space-2-5) var(--space-3-5);
  border-radius: var(--r-md);
  background: rgb(var(--status-error) / 0.1);
  box-shadow: inset 0 0 0 0.5px rgb(var(--status-error) / 0.35);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.removed-diff-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--fs-xs);
  color: rgb(var(--text-1));
}

.removed-diff-item {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}
</style>
