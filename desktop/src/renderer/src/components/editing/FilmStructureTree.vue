<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  AlertTriangle,
  AtSign,
  ChevronRight,
  Eye,
  GitCompare,
  Image as ImageIcon,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Upload,
} from 'lucide-vue-next'
import {
  type ActionSound,
  type PictureBoundary,
  MOTION_FPS,
  type EditingProcessTree,
  type FilmStructureCoverSummary,
  type ResolvedStructureChapter,
  type ResolvedStructureScene,
  type TimelineReferenceTarget,
  type VideoAgentActivityEvent,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import {
  AsyncGlassButtonGroup,
  useLiquidGlassEnabled,
} from '../ui/liquidGlassKit'
import LinkButton from '../ui/LinkButton.vue'
import { formatTimecode } from './editingViewModel'
import { useEditingWorkspace } from './editingStore'
import AgentCursorLayer from './AgentCursorLayer.vue'
import EditingProcessCard from './EditingProcessCard.vue'
import { boardPrefix } from './editingProcessLayout'
import EditorialSceneBranch from './EditorialSceneBranch.vue'
import EditorialOutline from './EditorialOutline.vue'
import EditorialPoster from './EditorialPoster.vue'
import './editorialTree.css'
import FilmAssetTree from './FilmAssetTree.vue'
import MediaProcessBranch from './MediaProcessBranch.vue'
import ActionSoundBranch from './ActionSoundBranch.vue'
import PictureBoundaryNode from './PictureBoundaryNode.vue'

import FilmTreeWires from './filmTree/FilmTreeWires.vue'
import FilmTreeNodeCard from './filmTree/FilmTreeNodeCard.vue'
import { useFilmTreeModel } from './filmTree/useFilmTreeModel'
import { useFilmTreeCanvas } from './filmTree/useFilmTreeCanvas'
import { useFilmTreeLayout } from './filmTree/useFilmTreeLayout'
import { useFilmTreeFilmstrips } from './filmTree/useFilmTreeFilmstrips'
import { useFilmTreeNavigation } from './filmTree/useFilmTreeNavigation'
import {
  useFilmTreeProcess,
  motionKey,
  processKey,
} from './filmTree/useFilmTreeProcess'
import type {
  ActivePlayerSlotRect,
  AddWire,
  FullscreenTargetPayload,
  NodeBox,
} from './filmTree/types'
export type {
  ActivePlayerSlotRect,
  FullscreenTargetPayload,
} from './filmTree/types'
const props = defineProps<{
  activity: VideoAgentActivityEvent | null
  analysisProgress?: { assetId: string; percent: number } | null
  process?: EditingProcessTree
  activePlayerNodeId: string | null
  fullscreenActiveNodeId?: string | null
  coverRevision: number
}>()

const emit = defineEmits<{
  'play-root': [seekTime?: number]
  'play-chapter': [chapter: ResolvedStructureChapter, seekTime?: number]
  'play-scene': [scene: ResolvedStructureScene, seekTime?: number]
  'select-motion': [target: TimelineReferenceTarget]
  'play-range': [nodeId: string, title: string, start: number, end: number]
  'open-fullscreen': [target: FullscreenTargetPayload]
  'add-reference': [target: TimelineReferenceTarget]
  'reference-objects': [start: number, end: number]
  'refresh-rationale': [scene: ResolvedStructureScene]
  'undo-diff': []
  'import-media': []
  'cover-chat': []
  'slot-rect-change': [rect: ActivePlayerSlotRect | null]
}>()

const workspace = useEditingWorkspace()
const project = workspace.displayProject

const coverExpanded = ref(false)
const lightboxCover = ref<{
  setId: string
  variantId: string
  aspectRatio: string
  title: string
  url: string
} | null>(null)

const showOutlineHistory = ref(false)
const xrayMode = ref(false)
const glassEnabled = useLiquidGlassEnabled()
const model = useFilmTreeModel(workspace, props)
const {
  tree,
  allScenes,
  facts,
  editorial,
  editorialScenes,
  actDirections,
  coverUrls,
  assetThumbUrls,
  treeDiff,
  diffMode,
  activeDiff,
  sceneDiffFor,
  primaryCoverUrl,
} = model
const {
  processNodes,
  outlineProcess,
  scopeCards,
  checks,
  sceneWork,
  mediaMounts,
  mediaAt,
  mediaCard,
  sourceProgress,
  playingContext,
  activeTargetNodeId,
} = useFilmTreeProcess(workspace, model, props)
const sceneBoundaries = computed(() => {
  const byScene = new Map<string | undefined, PictureBoundary[]>()
  const scenes = allScenes.value.filter((s) => s.end > s.start)
  for (const cut of facts.value?.pictureBoundaries ?? []) {
    const time = (cut.frame - 0.5) / MOTION_FPS
    const owner = scenes.find((s) => s.start <= time && s.end > time)
    byScene.set(owner?.id, [...(byScene.get(owner?.id) ?? []), cut])
  }
  return byScene
})
const actionGroups = computed(() => {
  const result = new Map<string, Map<string, ActionSound[]>>()
  for (const sound of facts.value?.actionSounds ?? []) {
    const scene = sound.sceneId ?? 'root'
    const groups = result.get(scene) ?? new Map<string, ActionSound[]>()
    const key = sound.reference ? JSON.stringify(sound.reference) : sound.clipId
    groups.set(key, [...(groups.get(key) ?? []), sound])
    result.set(scene, groups)
  }
  return result
})
function pictureTitle(target: PictureBoundary['before']) {
  if (target.kind === 'motionScene')
    return project.value?.motionScenes?.find((s) => s.id === target.id)?.name
  const assetId = project.value?.clips.find((c) => c.id === target.id)?.assetId
  return project.value?.assets.find((a) => a.id === assetId)?.displayName
}
const canvas = useFilmTreeCanvas({
  target: activeTargetNodeId,
  activityStarted: () => props.activity?.phase === 'start',
  nodeBox: (id): NodeBox | undefined => nodeBoxes.value[id],
  scheduleLayout: (): void => scheduleLayout(),
  emitActiveSlotRect: (): void => emitActiveSlotRect(),
})
const {
  viewportRef,
  stageRef,
  zoom,
  panning,
  followAgent,
  followPausedByUser,
  toggleFollow,
  revealElement,
  revealBranch,
  fitCanvasView,
  zoomStep,
  onCanvasPointerDown,
  onCanvasWheel,
  stageTransformStyle,
  canvasBgStyle,
} = canvas
const layout = useFilmTreeLayout({
  viewportRef,
  stageRef,
  zoom,
  hasTree: () => Boolean(tree.value),
  alignSceneRows: () =>
    Boolean(
      facts.value?.pictureBoundaries.length ||
      facts.value?.uses.some((use) => use.kind === 'clip' && use.audio),
    ),
  activePlayer: () => props.activePlayerNodeId,
  activeTarget: () =>
    props.activity?.phase === 'start' ? activeTargetNodeId.value : null,
  isPlaying: (id) =>
    playingContext.value.sceneId === id ||
    playingContext.value.chapterId === id ||
    props.activePlayerNodeId === id ||
    props.fullscreenActiveNodeId === id,
  connectNodes,
  onSlotRect: (rect) => emit('slot-rect-change', rect),
})
const {
  paneRef,
  wires,
  nodeBoxes,
  stageWidth,
  bindNodeRef,
  bindViewportRef,
  emitActiveSlotRect,
  scheduleLayout,
} = layout
const {
  openScenes,
  openChapters,
  showActs,
  bindSceneBranch,
  toggleScene,
  navigateEditorialNode,
  selectedBoundary,
  showBoundary,
  sourceWidth,
  sourceUse,
  assetTree,
  focusAssetUse,
  returnToUse,
  sourcePreview,
  assetLayout,
  showAssetPreview,
  locateAssetUse,
  showMediaFile,
  visibleScenes,
  allExpanded,
  selectAct,
  toggleExpandAll,
} = useFilmTreeNavigation(workspace, model, canvas, layout)
const zoomGroupOptions = computed(() => [
  { value: 'out', label: '−' },
  { value: 'fit', label: `${Math.round(zoom.value * 100)}%` },
  { value: 'in', label: '+' },
])
function handleZoomGroupSelect(value: string): void {
  if (value === 'out') zoomStep(-0.15)
  else if (value === 'in') zoomStep(0.15)
  else fitCanvasView()
}
defineExpose({
  allScenes,
  focusAssetUse,
  showMediaFile,
  covers: computed(() => tree.value?.covers ?? []),
  coverUrls,
  openCoverLightbox,
})
const filmstrips = useFilmTreeFilmstrips(
  workspace,
  tree,
  () => zoom.value,
  () => props.activePlayerNodeId,
)
const mediaActions = {
  locate: focusAssetUse,
  file: showMediaFile,
  preview: showAssetPreview,
}
watch(
  () =>
    processNodes.value
      .filter((n) => n.media && n.state === 'working')
      .map((n) => n.media!.callId),
  (calls, previous) => {
    const fresh = new Set(calls.filter((id) => !previous?.includes(id)))
    if (!fresh.size) return
    for (const node of processNodes.value) {
      if (!node.media || !fresh.has(node.media.callId)) continue
      const id = node.media.sceneId ?? node.sceneId
      const ch = tree.value?.chapters.find((ch) =>
        ch.scenes.some(
          (sc) => sc.id === id || sc.motionNodes.some((m) => m.id === id),
        ),
      )
      if (ch) {
        openChapters.add(ch.id)
        const sc = ch.scenes.find(
          (sc) => sc.id === id || sc.motionNodes.some((m) => m.id === id),
        )
        if (sc) openScenes.add(sc.id)
      }
    }
  },
  { immediate: true },
)
watch(
  () => tree.value?.chapters.map((c) => c.id).join(','),
  () => {
    const chapters = tree.value?.chapters ?? []
    for (const id of openChapters)
      if (!chapters.some((ch) => ch.id === id)) openChapters.delete(id)
    const board = chapters.find((ch) => ch.id === boardPrefix + 'chapter')
    if (board) openChapters.add(board.id)
    if (board) board.scenes.forEach((sc) => openScenes.add(sc.id))
  },
  { immediate: true },
)

/* Expand the Act owning an active Agent target so the cursor always lands on a visible node */
watch(
  () => props.activity,
  (act) => {
    if (!act || act.phase !== 'start' || !tree.value) return
    const targetId = activeTargetNodeId.value
    if (!targetId || !followAgent.value || followPausedByUser.value) return
    if (editorial.value?.nodes[targetId]?.target?.sceneId) {
      void navigateEditorialNode(targetId)
      return
    }
    for (const ch of tree.value.chapters) {
      if (
        ch.id === targetId ||
        ch.scenes.some(
          (sc) =>
            sc.id === targetId ||
            sceneWork.value
              .get(sc.id)
              ?.some((n) => processKey(n) === targetId) ||
            sc.branches.some((b) => b.id === targetId) ||
            sc.motionNodes.some((m) => motionKey(sc.id, m.id) === targetId),
        )
      ) {
        showActs.value = true
        openChapters.add(ch.id)
        const owner = ch.scenes.find(
          (sc) =>
            sc.id === targetId ||
            sceneWork.value.get(sc.id)?.some((n) => processKey(n) === targetId),
        )
        if (owner) openScenes.add(owner.id)
      }
    }
  },
)

function sceneLayerBadges(sc: ResolvedStructureScene): string[] {
  const badges: string[] = []
  const subCount =
    project.value?.subtitles.filter(
      (cue) => cue.end > sc.start && cue.start < sc.end,
    ).length ?? 0
  if (subCount > 0) badges.push(`字幕 ${subCount}`)
  if (sc.motionNodes.length > 0) badges.push(`动效 ${sc.motionNodes.length}`)
  const soundCount = actionGroups.value.get(sc.id)?.size ?? 0
  if (soundCount > 0) badges.push(`音效 ${soundCount}`)
  return badges
}

function activeFxFor(nodeId: string): string | undefined {
  return props.activity?.phase === 'start' &&
    activeTargetNodeId.value === nodeId
    ? (props.activity.visualEffect ?? 'thinking')
    : undefined
}

function connectNodes(addWire: AddWire) {
  const current = tree.value
  if (!current) return
  // Left Inputs -> Center Hub
  addWire('sources', 'root', 'main')
  addWire('outline', 'root', 'main')
  addWire('root', 'project-sounds', 'satellite', true)
  for (const group of actionGroups.value.get('root')?.values() ?? []) {
    addWire('root', 'effect-' + group[0]!.clipId, 'satellite', true)
  }
  if (xrayMode.value) {
    for (const cut of sceneBoundaries.value.get(undefined) ?? []) {
      addWire('root', cut.id, 'satellite', true)
      addWire(cut.id, 'detail-' + cut.id, 'satellite')
    }
  }

  // Center Hub -> Cover Branch (vertical)
  if (current.covers.length > 0) {
    addWire('root', 'cover-branch', 'satellite', true)
  }

  // Center Hub -> Acts -> Act Plan Satellites -> Scenes -> Pre-Cut Plans -> Visual Motion & Branches
  for (const ch of current.chapters) {
    addWire('root', ch.id, 'main')
    if (openChapters.has(ch.id)) {
      if (actDirections.value.has(ch.id)) {
        addWire(ch.id, `chapter-plan-${ch.id}`, 'satellite')
      }
      for (const sc of ch.scenes) {
        addWire(ch.id, sc.id, 'main')
        for (const id of editorialScenes.value.get(sc.id)?.children ?? [])
          addWire(sc.id, id, 'main')
        if (xrayMode.value) {
          for (const cut of sceneBoundaries.value.get(sc.id) ?? []) {
            addWire(sc.id, cut.id, 'satellite', true)
            addWire(cut.id, 'detail-' + cut.id, 'satellite')
            const next = visibleScenes.value.find(
              (s) => s.id !== sc.id && Math.abs(s.start - cut.time) < 0.001,
            )
            if (next) addWire(cut.id, next.id, 'satellite', true)
          }
        }
      }
    }
  }

  for (const scope of ['sources', 'root'] as const) {
    let parent: string = scope
    for (const n of scopeCards(scope)) {
      addWire(parent, processKey(n), 'satellite', true)
      parent = processKey(n)
    }
  }
  for (const sc of visibleScenes.value)
    for (const n of sceneWork.value.get(sc.id) ?? [])
      addWire(sc.id, processKey(n), 'motion')
  for (const [mount, nodes] of mediaMounts.value.groups)
    for (const n of nodes)
      addWire(mount, processKey(n), 'satellite', mount === 'root')
}
const activeCursorRect = computed(() => {
  const id = activeTargetNodeId.value
  return id ? (nodeBoxes.value[id] ?? null) : null
})
watch(
  [
    tree,
    facts,
    sourceWidth,
    editorial,
    showActs,
    () => openScenes.size,
    processNodes,
    () => props.activePlayerNodeId,
    () => props.fullscreenActiveNodeId,
    () => props.activity,
    coverExpanded,
    () => openChapters.size,
    playingContext,
    activeDiff,
    xrayMode,
  ],
  () => {
    void nextTick(() => scheduleLayout())
  },
  { deep: false },
)
function showRange(id: string, title: string, start: number, end: number) {
  const box = nodeBoxes.value[id]
  if (box) revealBranch(box, box)
  emit('play-range', id, title, start, end)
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

function referenceLightboxCover() {
  const cover = lightboxCover.value
  if (!cover) return
  emit('add-reference', {
    kind: 'cover',
    id: cover.setId,
    variantId: cover.variantId,
  })
  lightboxCover.value = null
}
</script>

<template>
  <section
    ref="paneRef"
    class="structure-tree-pane"
    aria-label="成片结构树"
    data-testid="film-structure-tree"
  >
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
        v-if="
          !tree ||
          (tree.chapters.length === 0 &&
            tree.sources.length === 0 &&
            !processNodes.length)
        "
        class="empty-onboarding"
        data-testid="tree-empty-state"
      >
        <slot name="empty-state">
          <div class="empty-card">
            <div class="empty-mark" aria-hidden="true">
              <Sparkles :size="20" />
            </div>
            <h2>导入素材，让 Cutroom Agent 先读片定方向</h2>
            <p>
              素材将挂在起点左侧，AI
              会先阅读视频内容并与你确认剪辑方向、生成全局大纲与思路，再按幕逐个思考并绘制可视化动效。
            </p>
            <div class="empty-actions">
              <Button variant="primary" size="sm" @click="emit('import-media')">
                <Upload :size="14" aria-hidden="true" />
                导入本地素材
              </Button>
            </div>
          </div>
        </slot>
      </div>

      <!-- Bidirectional 5-Column Mind-Map Graph Stage -->
      <div
        v-else
        ref="stageRef"
        class="graph-stage"
        :style="stageTransformStyle"
        data-testid="tree-graph-stage"
      >
        <FilmTreeWires :wires="wires" />

        <div
          class="columns-grid"
          :style="{ '--sources-width': sourceWidth + 'px' }"
        >
          <!-- Col 0: Left Inputs (Top: Source Media Hub, Bottom: Global Outline & Strategy) -->
          <div class="col-lane">
            <div class="col-head">
              <span class="col-label">输入与全局思路</span>
              <small>INPUTS</small>
            </div>
            <div class="col-stack input-stack">
              <div
                :ref="(el) => bindNodeRef('sources', el)"
                data-testid="tree-node-sources"
                :data-agent-target="
                  (activity?.phase === 'start' &&
                    activeTargetNodeId === 'sources') ||
                  undefined
                "
                :data-ai-fx="activeFxFor('sources')"
              >
                <FilmAssetTree
                  :work="mediaAt('generated-library')"
                  ref="assetTree"
                  v-if="project && facts"
                  :project="project"
                  :facts="facts"
                  :scenes="allScenes"
                  :session-id="workspace.state.sessionId ?? ''"
                  @layout="assetLayout"
                  @locate="locateAssetUse"
                  @import-media="emit('import-media')"
                />
                <p
                  v-for="n in checks('sources')"
                  :key="n.id"
                  class="process-check"
                >
                  ✓
                  {{
                    tree.sources.find((a) => a.id === n.assetId)?.displayName
                  }}
                  {{ n.check }}
                </p>
              </div>

              <EditingProcessCard
                v-for="n in scopeCards('sources')"
                :key="n.id"
                :ref="(el) => bindNodeRef(processKey(n), el)"
                :node="n"
                :progress="sourceProgress(n)"
              />
              <EditingProcessCard
                v-if="outlineProcess && outlineProcess.state !== 'done'"
                :ref="(el) => bindNodeRef('outline', el)"
                :node="outlineProcess"
              />
              <article
                v-else-if="editorial?.nodes.outline || outlineProcess"
                data-editorial-kind="direction"
                :ref="(el) => bindNodeRef('outline', el)"
                class="satellite-card"
                :data-status="tree.outline?.status ?? 'draft'"
                :data-agent-target="
                  (activity?.phase === 'start' &&
                    activeTargetNodeId === 'outline') ||
                  undefined
                "
                :data-ai-fx="activeFxFor('outline')"
                data-testid="tree-node-outline"
              >
                <div class="sat-head">
                  <span class="sat-title">✦ 全局大纲与剪辑思路</span>
                  <span
                    class="sat-pill"
                    :data-status="tree.outline?.status ?? 'draft'"
                  >
                    {{
                      outlineProcess?.confirmed ||
                      tree.outline?.status === 'confirmed'
                        ? '已确认'
                        : '待确认'
                    }}
                  </span>
                </div>
                <EditorialOutline
                  v-if="editorial?.nodes.outline && project"
                  :node="editorial.nodes.outline"
                  :project="project"
                  :session-id="workspace.state.sessionId ?? ''"
                  :draft="workspace.state.view === 'draft'"
                />
                <p v-else-if="outlineProcess?.body" class="sat-text">
                  {{ outlineProcess.body }}
                </p>
                <template v-if="outlineProcess?.history.length">
                  <Button
                    size="sm"
                    variant="ghost"
                    :aria-expanded="showOutlineHistory"
                    @click="showOutlineHistory = !showOutlineHistory"
                    >制作记录</Button
                  >
                  <p v-if="showOutlineHistory" class="sat-text">
                    {{ outlineProcess.history.join(' · ') }}
                  </p>
                </template>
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
              <FilmTreeNodeCard
                :node="tree"
                :filmstrips="filmstrips"
                :poster-url="primaryCoverUrl"
                :occupied="activePlayerNodeId === 'root'"
                :fullscreen-active="fullscreenActiveNodeId === 'root'"
                :bind-viewport="bindViewportRef"
                @play="(...args) => emit('play-root', ...args)"
                @open-fullscreen="emit('open-fullscreen', $event)"
                :ref="(el) => bindNodeRef('root', el)"
                class="tree-node root-card"
                data-editorial-kind="film"
                :data-playing="
                  activePlayerNodeId === 'root' ||
                  fullscreenActiveNodeId === 'root' ||
                  undefined
                "
                :data-agent-target="
                  (activity?.phase === 'start' &&
                    activeTargetNodeId === 'root') ||
                  undefined
                "
                :data-ai-fx="activeFxFor('root')"
                data-testid="tree-node-root"
              >
                <div
                  class="root-body"
                  role="button"
                  data-interactive-card
                  tabindex="0"
                  :aria-expanded="showActs"
                  aria-label="展开或收起各幕"
                  @click="showActs = !showActs"
                  @keydown.enter.self.prevent="showActs = !showActs"
                  @keydown.space.self.prevent="showActs = !showActs"
                >
                  <div class="root-title-row">
                    <h2 class="root-title">{{ tree.name }}</h2>
                    <span class="mono-meta">{{
                      formatTimecode(tree.totalDuration)
                    }}</span>
                  </div>
                  <div
                    v-if="
                      activeDiff &&
                      Math.abs(activeDiff.totalDurationDelta) > 0.05
                    "
                    class="diff-strip"
                  >
                    <span class="diff-chip" data-kind="updated">
                      总时长 {{ activeDiff.totalDurationDelta > 0 ? '+' : ''
                      }}{{ activeDiff.totalDurationDelta.toFixed(1) }}s
                    </span>
                  </div>
                  <p
                    v-for="n in checks('root')"
                    :key="n.id"
                    class="process-check"
                  >
                    {{ n.issue ? '需复核' : '✓' }} {{ n.check }}
                  </p>
                </div>
              </FilmTreeNodeCard>
              <MediaProcessBranch
                v-for="n in mediaAt('root')"
                :key="n.id"
                :ref="(el) => bindNodeRef(processKey(n), el)"
                v-bind="mediaCard(n)"
                v-on="mediaActions"
              />
              <EditingProcessCard
                v-for="n in scopeCards('root')"
                :key="n.id"
                :ref="(el) => bindNodeRef(processKey(n), el)"
                :node="n"
              />

              <template v-if="xrayMode">
                <div
                  v-for="cut in sceneBoundaries.get(undefined)"
                  :key="cut.id"
                  class="boundary-row unscoped-boundary"
                  data-interactive-card
                >
                  <PictureBoundaryNode
                    :ref="(el) => bindNodeRef(cut.id, el)"
                    :boundary="cut"
                    :selected="selectedBoundary === cut.id"
                    @select="showBoundary"
                  />
                  <PictureBoundaryNode
                    v-if="selectedBoundary === cut.id"
                    :ref="(el) => bindNodeRef('detail-' + cut.id, el)"
                    :boundary="cut"
                    detail
                    :before-title="pictureTitle(cut.before)"
                    :after-title="pictureTitle(cut.after)"
                  />
                </div>
              </template>
              <ActionSoundBranch
                v-for="[key, sounds] in actionGroups.get('root') ?? []"
                :key="key"
                :ref="(el) => bindNodeRef('effect-' + sounds[0]!.clipId, el)"
                :sounds="sounds"
                :project="project!"
                :session-id="workspace.state.sessionId ?? ''"
                :duration="tree.totalDuration"
                @layout="scheduleLayout"
                @preview="(a, b) => showRange('root', '音效前后关系', a, b)"
              />
              <!-- Optional Integrated Cover Branch under Hub -->
              <article
                v-if="tree.covers.length > 0"
                :ref="(el) => bindNodeRef('cover-branch', el)"
                class="tree-node cover-card"
                :data-open="coverExpanded || undefined"
                :data-agent-target="
                  (activity?.phase === 'start' &&
                    activeTargetNodeId === 'cover-branch') ||
                  undefined
                "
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
                    <span class="branch-meta"
                      >{{ tree.covers.length }} 张封面</span
                    >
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
                    <div v-else class="cover-fallback">
                      {{ cov.aspectRatio }}
                    </div>
                    <div class="cover-tile-foot">
                      <span>{{ cov.aspectRatio }}</span>
                      <span v-if="cov.primary" class="cover-primary-flag"
                        >主</span
                      >
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>

          <!-- Col 2: Acts (Expanded Act = 16:9 Preview Card + Act Plan Satellite; Collapsed = Compact) -->
          <div v-if="showActs" class="col-lane">
            <div class="col-head">
              <span class="col-label">按幕推进</span>
              <small>{{ String(tree.chapters.length).padStart(2, '0') }}</small>
            </div>
            <div class="col-stack">
              <template v-for="ch in tree.chapters" :key="ch.id">
                <template v-if="openChapters.has(ch.id)">
                  <FilmTreeNodeCard
                    :node="ch"
                    :filmstrips="filmstrips"
                    :poster-url="
                      ch.thumbnailAssetId
                        ? assetThumbUrls.get(ch.thumbnailAssetId)
                        : null
                    "
                    :occupied="activePlayerNodeId === ch.id"
                    :fullscreen-active="fullscreenActiveNodeId === ch.id"
                    :bind-viewport="bindViewportRef"
                    @play="(...args) => emit('play-chapter', ch, ...args)"
                    @open-fullscreen="emit('open-fullscreen', $event)"
                    :ref="(el) => bindNodeRef(ch.id, el)"
                    class="tree-node act-card"
                    data-editorial-kind="act"
                    data-open
                    :data-playing="
                      activePlayerNodeId === ch.id ||
                      fullscreenActiveNodeId === ch.id ||
                      playingContext.chapterId === ch.id ||
                      undefined
                    "
                    :data-agent-target="
                      (activity?.phase === 'start' &&
                        activeTargetNodeId === ch.id) ||
                      undefined
                    "
                    :data-ai-fx="activeFxFor(ch.id)"
                    :data-testid="`tree-chapter-${ch.id}`"
                  >
                    <div class="act-body">
                      <div class="scene-row">
                        <span class="scene-code">{{ ch.code }}</span>
                        <span class="scene-name">{{ ch.title }}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          @click.stop="
                            emit('add-reference', {
                              kind: 'chapter',
                              id: ch.id,
                            })
                          "
                        >
                          <AtSign :size="12" aria-hidden="true" />
                        </Button>
                      </div>
                      <div class="scene-meta">
                        <span
                          >{{ ch.scenes.length }} 场景 ·
                          {{ formatTimecode(ch.start) }}–{{
                            formatTimecode(ch.end)
                          }}</span
                        >
                      </div>
                    </div>
                  </FilmTreeNodeCard>
                </template>

                <!-- Collapsed Compact Act Card -->
                <article
                  v-else
                  :ref="(el) => bindNodeRef(ch.id, el)"
                  class="tree-node chapter-compact"
                  data-editorial-kind="act"
                  :data-playing="
                    playingContext.chapterId === ch.id || undefined
                  "
                  :data-testid="`tree-chapter-${ch.id}`"
                  data-interactive-card
                  role="button"
                  tabindex="0"
                  :aria-expanded="false"
                  @click="selectAct(ch)"
                  @keydown.enter.prevent="selectAct(ch)"
                >
                  <span class="scene-code">{{ ch.code }}</span>
                  <EditorialPoster
                    v-if="project"
                    class="act-mini"
                    :project="project"
                    :start="ch.start"
                    :end="ch.end"
                    :session-id="workspace.state.sessionId ?? ''"
                    :draft="workspace.state.view === 'draft'"
                  />
                  <div class="chapter-main">
                    <div class="chapter-title">{{ ch.title }}</div>
                    <div class="chapter-meta">
                      {{ ch.scenes.length }} 场景 ·
                      {{ formatTimecode(ch.duration) }}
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
          <div v-if="visibleScenes.length" class="col-lane">
            <div class="col-head">
              <span class="col-label">场景思考与剪辑</span>
              <small>{{ String(visibleScenes.length).padStart(2, '0') }}</small>
            </div>
            <div class="col-stack">
              <div
                v-for="sc in visibleScenes"
                :key="sc.id"
                :data-scene-row="sc.id"
              >
                <div class="col-stack">
                  <article
                    v-if="
                      tree.chapters.find((ch) => ch.id === sc.chapterId)
                        ?.scenes[0]?.id === sc.id &&
                      actDirections.has(sc.chapterId)
                    "
                    :ref="
                      (el) => bindNodeRef('chapter-plan-' + sc.chapterId, el)
                    "
                    class="satellite-card"
                    data-editorial-kind="direction"
                    :data-testid="'tree-chapter-plan-' + sc.chapterId"
                  >
                    <strong>本幕剪辑思路</strong>
                    <p class="sat-text">
                      {{ actDirections.get(sc.chapterId)?.meta }}
                    </p>
                  </article>
                  <article
                    v-if="sc.id.startsWith(boardPrefix)"
                    :ref="(el) => bindNodeRef(sc.id, el)"
                    class="tree-node storyboard"
                    :data-testid="'process-board-' + sc.code"
                  >
                    <small class="mono-meta"
                      >分镜 {{ sc.code }} · {{ formatTimecode(sc.start)
                      }}<template v-if="sc.duration"
                        >–{{ formatTimecode(sc.end) }}</template
                      ></small
                    >
                    <strong>{{ sc.title }}</strong>
                    <p class="sat-text">{{ sc.summary }}</p>
                  </article>
                  <FilmTreeNodeCard
                    :node="sc"
                    :filmstrips="filmstrips"
                    :poster-url="
                      sc.thumbnailAssetId
                        ? assetThumbUrls.get(sc.thumbnailAssetId)
                        : null
                    "
                    :occupied="activePlayerNodeId === sc.id"
                    :fullscreen-active="fullscreenActiveNodeId === sc.id"
                    :bind-viewport="bindViewportRef"
                    @play="(...args) => emit('play-scene', sc, ...args)"
                    @open-fullscreen="emit('open-fullscreen', $event)"
                    v-else
                    :ref="(el) => bindNodeRef(sc.id, el)"
                    class="tree-node scene-node"
                    data-editorial-kind="scene"
                    data-interactive-card
                    tabindex="0"
                    :aria-expanded="openScenes.has(sc.id)"
                    @click="toggleScene(sc.id)"
                    @keydown.enter.self.prevent="toggleScene(sc.id)"
                    @keydown.space.self.prevent="toggleScene(sc.id)"
                    :data-playing="
                      activePlayerNodeId === sc.id ||
                      fullscreenActiveNodeId === sc.id ||
                      playingContext.sceneId === sc.id ||
                      undefined
                    "
                    :data-agent-target="
                      (activity?.phase === 'start' &&
                        activeTargetNodeId === sc.id) ||
                      undefined
                    "
                    :data-ai-fx="activeFxFor(sc.id)"
                    :data-diff="sceneDiffFor(sc.id)?.kind || undefined"
                    :data-testid="`tree-scene-${sc.id}`"
                  >
                    <div class="scene-info">
                      <div class="scene-row">
                        <span class="scene-code">{{ sc.code }}</span>
                        <span class="scene-name">{{ sc.title }}</span
                        ><ChevronRight
                          :size="14"
                          :style="{
                            transform: openScenes.has(sc.id)
                              ? 'rotate(90deg)'
                              : undefined,
                          }"
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          @click.stop="
                            emit('add-reference', { kind: 'scene', id: sc.id })
                          "
                        >
                          <AtSign :size="12" aria-hidden="true" />
                          发给 Agent
                        </Button>
                        <Button
                          v-if="
                            project?.motionScenes?.length ||
                            project?.production?.sources.length
                          "
                          size="sm"
                          variant="ghost"
                          @click.stop="
                            emit('reference-objects', sc.start, sc.end)
                          "
                          >引用对象</Button
                        >
                      </div>
                      <div class="scene-meta">
                        <span
                          >{{ formatTimecode(sc.start) }} –
                          {{ formatTimecode(sc.end) }}</span
                        >
                        <span v-if="sc.trimmedSeconds > 0.05" class="trim-pill">
                          已精剪 -{{ sc.trimmedSeconds.toFixed(1) }}s
                        </span>
                      </div>
                      <div
                        v-if="sceneLayerBadges(sc).length"
                        class="scene-layer-badges"
                      >
                        <span
                          v-for="badge in sceneLayerBadges(sc)"
                          :key="badge"
                          class="layer-pill"
                        >
                          {{ badge }}
                        </span>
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
                        v-if="sc.rationaleStale"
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
                  </FilmTreeNodeCard>
                  <template v-if="xrayMode">
                    <div
                      v-for="cut in sceneBoundaries.get(sc.id)"
                      :key="cut.id"
                      :ref="(el) => bindNodeRef(cut.id, el)"
                      class="boundary-row"
                      data-interactive-card
                    >
                      <PictureBoundaryNode
                        :boundary="cut"
                        :selected="selectedBoundary === cut.id"
                        @select="showBoundary"
                      />
                    </div>
                  </template>
                </div>
              </div>
            </div>
          </div>

          <!-- Col 4: Individual Visual Motion Nodes + Non-Motion Content Branches -->
          <div
            v-if="
              visibleScenes.some(
                (sc) =>
                  openScenes.has(sc.id) ||
                  sceneWork.has(sc.id) ||
                  mediaAt(sc.id).length,
              )
            "
            class="col-lane"
          >
            <div class="col-head" data-kind="motion">
              <span class="col-label">场景内容</span>
              <small>MOTION</small>
            </div>
            <div class="col-stack" data-motion-stack>
              <div
                v-for="sc in visibleScenes"
                :key="sc.id"
                :data-content-row="sc.id"
              >
                <div class="col-stack">
                  <MediaProcessBranch
                    v-for="n in mediaAt(sc.id)"
                    :key="n.id"
                    :ref="(el) => bindNodeRef(processKey(n), el)"
                    v-bind="mediaCard(n)"
                    v-on="mediaActions"
                  />
                  <EditingProcessCard
                    v-for="n in sceneWork
                      .get(sc.id)
                      ?.filter(
                        (n) => n.state === 'working' || n.state === 'waiting',
                      )"
                    :key="n.id"
                    :data-process-owner="sc.id"
                    :ref="(el) => bindNodeRef(processKey(n), el)"
                    :node="n"
                  />
                  <template v-for="mot in sc.motionNodes" :key="mot.id">
                    <MediaProcessBranch
                      v-for="n in mediaAt(motionKey(sc.id, mot.id))"
                      :key="n.id"
                      :ref="(el) => bindNodeRef(processKey(n), el)"
                      v-bind="mediaCard(n)"
                      v-on="mediaActions"
                    />
                  </template>
                  <template
                    v-for="sounds in actionGroups.get(sc.id)?.values()"
                    :key="sounds[0]!.clipId"
                  >
                    <MediaProcessBranch
                      v-for="n in mediaAt('effect-' + sounds[0]!.clipId)"
                      :key="n.id"
                      :ref="(el) => bindNodeRef(processKey(n), el)"
                      v-bind="mediaCard(n)"
                      v-on="mediaActions"
                    />
                  </template>
                  <p
                    v-for="n in sceneWork
                      .get(sc.id)
                      ?.filter((n) => n.state === 'done' && n.check)"
                    :key="n.id"
                    class="process-check"
                  >
                    ✓ {{ n.check }}
                  </p>
                  <EditorialSceneBranch
                    v-if="
                      openScenes.has(sc.id) &&
                      editorial &&
                      editorialScenes.has(sc.id) &&
                      project
                    "
                    :ref="(el) => bindSceneBranch(sc.id, el)"
                    :tree="editorial"
                    :boundaries="facts?.pictureBoundaries"
                    :xray-mode="xrayMode"
                    @navigate="navigateEditorialNode"
                    :scene-node="editorialScenes.get(sc.id)!"
                    :project="project"
                    :session-id="workspace.state.sessionId ?? ''"
                    :draft="workspace.state.view === 'draft'"
                    @layout="scheduleLayout"
                    @reveal="revealElement"
                    @reference="emit('add-reference', $event)"
                    @select="emit('select-motion', $event)"
                    @mix="(a, b) => showRange(sc.id, sc.title, a, b)"
                  />
                  <LinkButton
                    v-if="sourceUse && openScenes.has(sc.id)"
                    @click="returnToUse"
                    >返回素材用量</LinkButton
                  >
                  <template v-if="xrayMode">
                    <template
                      v-for="cut in sceneBoundaries.get(sc.id)"
                      :key="cut.id"
                    >
                      <PictureBoundaryNode
                        v-if="selectedBoundary === cut.id"
                        :ref="(el) => bindNodeRef('detail-' + cut.id, el)"
                        :boundary="cut"
                        detail
                        :before-title="pictureTitle(cut.before)"
                        :after-title="pictureTitle(cut.after)"
                      />
                    </template>
                  </template>
                </div>
              </div>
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

      <!-- Mind-Map Floating Zoom & View HUD -->
      <div
        v-if="tree && (tree.chapters.length > 0 || tree.sources.length > 0)"
        class="canvas-zoom-hud"
        role="group"
        aria-label="画布缩放与视图控制"
        data-testid="tree-zoom-hud"
      >
        <AsyncGlassButtonGroup
          v-if="glassEnabled"
          label="画布缩放"
          size="sm"
          :options="zoomGroupOptions"
          @select="handleZoomGroupSelect"
        />
        <span v-if="glassEnabled" class="sr-only" data-testid="tree-zoom-pct"
          >{{ Math.round(zoom * 100) }}%</span
        >
        <div class="hud-pill" data-glass-host="">
          <LiquidGlassLayer preset="pill" :swell="false" />
          <template v-if="!glassEnabled">
            <Button
              size="sm"
              variant="ghost"
              aria-label="缩小画布"
              data-testid="tree-zoom-out"
              @click="zoomStep(-0.15)"
            >
              <Minus :size="12" aria-hidden="true" />
            </Button>
            <span class="zoom-pct" data-testid="tree-zoom-pct"
              >{{ Math.round(zoom * 100) }}%</span
            >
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
            <span class="hud-sep" aria-hidden="true" />
          </template>
          <Button
            size="sm"
            variant="ghost"
            :class="{ 'is-active': followAgent && !followPausedByUser }"
            :title="
              followPausedByUser
                ? '已暂停跟随 Agent 视角'
                : followAgent
                  ? '正在跟随 Agent 视角'
                  : '自由漫游画布'
            "
            data-testid="tree-follow-toggle"
            @click="toggleFollow"
          >
            <Target :size="12" aria-hidden="true" />
            <span>{{
              followPausedByUser ? '暂停' : followAgent ? '跟随' : '漫游'
            }}</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            :title="allExpanded ? '聚焦单幕' : '展开全部幕'"
            data-testid="tree-expand-all"
            @click="toggleExpandAll"
          >
            {{ allExpanded ? '单幕' : '全部' }}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            :disabled="!treeDiff?.hasChanges"
            :class="{ 'is-active': Boolean(activeDiff) }"
            :title="activeDiff ? '隐藏改动对比' : '改动对比'"
            data-testid="tree-diff-toggle"
            @click="diffMode = !diffMode"
          >
            <GitCompare :size="12" aria-hidden="true" />
            <span>对比</span>
          </Button>
          <span
            v-if="activeDiff"
            class="diff-summary-pill"
            data-testid="tree-diff-summary"
          >
            {{ activeDiff.summary }}
          </span>
          <Button
            size="sm"
            variant="ghost"
            class="xray-toggle"
            :class="{ 'is-active': xrayMode }"
            :aria-pressed="xrayMode"
            title="切换结构透视，查看底层帧交界与原子片段"
            data-testid="tree-xray-toggle"
            @click="xrayMode = !xrayMode"
          >
            <Eye :size="12" aria-hidden="true" />
            <span>透视</span>
          </Button>
        </div>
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
            {{ rem.code }} · {{ rem.title }}（原
            {{ rem.previousDuration.toFixed(1) }}s）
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

    <!-- Zero-Remount Single Player Host Slot (outside transformed graphStage so fixed fullscreen overlay is untrapped) -->
    <slot name="in-node-player" />

    <div
      v-if="sourcePreview"
      class="cover-lightbox-scrim"
      role="dialog"
      aria-modal="true"
      :aria-label="sourcePreview.title"
      @click.self="sourcePreview = null"
      @keydown.esc="sourcePreview = null"
    >
      <div class="cover-lightbox-card">
        <header class="cover-lightbox-head">
          <strong>{{ sourcePreview.title }}</strong
          ><Button size="sm" @click="sourcePreview = null">关闭</Button>
        </header>
        <div class="cover-lightbox-body">
          <img
            class="cover-lightbox-img"
            :src="sourcePreview.url"
            :alt="sourcePreview.title"
          />
        </div>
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
          <Button size="sm" variant="ghost" @click="lightboxCover = null"
            >关闭</Button
          >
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
          <Button size="sm" variant="primary" @click="referenceLightboxCover">
            <AtSign :size="12" aria-hidden="true" />
            让 Agent 修改这张封面
          </Button>
        </footer>
      </div>
    </div>
  </section>
</template>

<style scoped src="./filmTree/filmStructureTree.css"></style>
