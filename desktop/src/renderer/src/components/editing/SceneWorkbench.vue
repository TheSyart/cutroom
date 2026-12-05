<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ChevronDown,
  Focus,
  Maximize2,
  MousePointer2,
  PanelsTopLeft,
} from 'lucide-vue-next'
import {
  motionVisualParts,
  normalizeMotionMode,
  resolveCanvasSize,
  resolveFilmStructureTree,
  type ResolvedStructureScene,
  type TimelineReferenceTarget,
  type VideoAgentActivityEvent,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import Modal from '../ui/Modal.vue'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import { useEditingWorkspace } from './editingStore'
import { formatTimecode } from './editingViewModel'
import AssetThumbnail from './AssetThumbnail.vue'
import MotionScopePreview from './MotionScopePreview.vue'
import EditorPreview from './EditorPreview.vue'
import AgentCursorLayer from './AgentCursorLayer.vue'
import ClipScopePreview from './ClipScopePreview.vue'

const props = defineProps<{
  activity: VideoAgentActivityEvent | null
  delivery?: { runId: string; exportPath: string; revision?: number } | null
}>()
const emit = defineEmits<{
  select: [target: TimelineReferenceTarget | null]
  outline: []
  importMedia: []
  restore: [runId: string]
}>()
const workspace = useEditingWorkspace()
const project = workspace.displayProject
const tree = computed(
  () => project.value && resolveFilmStructureTree(project.value),
)
const scenes = computed(
  () => tree.value?.chapters.flatMap((chapter) => chapter.scenes) ?? [],
)
const sceneId = ref('')
const scene = computed(
  () =>
    scenes.value.find((item) => item.id === sceneId.value) ?? scenes.value[0],
)
const selected = ref('')
const expanded = ref('')
const filmSurface = ref<HTMLElement | null>(null)
const panel = ref<'film' | 'scene' | null>(null)
const dialogOpen = computed({
  get: () => panel.value !== null,
  set: (open) => {
    if (!open) panel.value = null
  },
})
const preview = ref<InstanceType<typeof EditorPreview> | null>(null)
const fullPreview = ref<InstanceType<typeof EditorPreview> | null>(null)
const canvas = ref<HTMLElement | null>(null)
const graph = ref<HTMLElement | null>(null)
const following = ref(true)
const activityTarget = ref<HTMLElement | null>(null)
const connectors = ref<string[]>([])
const rect = ref<{ x: number; y: number; w: number; h: number } | null>(null)
const width = ref(0)
const size = computed(() => resolveCanvasSize(project.value?.canvas))
const scopeProps = computed(() => ({
  sessionId: workspace.state.sessionId,
  revision: project.value?.revision ?? 0,
  canvas: size.value,
  draft: workspace.state.view === 'draft',
  paused: panel.value !== null,
}))
const objects = computed(
  () =>
    scene.value?.motionNodes.flatMap(({ scene: motion }) =>
      motion.objects.map((object) => ({
        key: JSON.stringify([motion.id, object.id]),
        object,
        motion,
        parts: motionVisualParts(object, motion),
      })),
    ) ?? [],
)
const pickedObject = computed(() =>
  objects.value.find((item) => item.key === expanded.value),
)
// A stage composite covers pictures underneath, while their audio can still span scenes.
function stageCovers(s: ResolvedStructureScene) {
  let end = s.start
  for (const m of [...s.motionNodes].sort((a, b) => a.start - b.start)) {
    if (normalizeMotionMode(m.scene.mode) !== 'stage' || m.start > end + 0.001)
      continue
    end = Math.max(end, m.end)
  }
  return s.end > s.start && end >= s.end - 0.001
}
const nativePictures = computed(
  () => scenes.value.length > 0 && scenes.value.every(stageCovers),
)
const clips = computed(() => {
  const current = scene.value
  if (!current || !project.value || stageCovers(current)) return []
  const ids = new Set(current.clipIds)
  return project.value.clips.flatMap((clip) => {
    if (!ids.has(clip.id)) return []
    const asset = project.value?.assets.find((item) => item.id === clip.assetId)
    return asset && asset.kind !== 'audio' ? [{ clip, asset }] : []
  })
})
const extras = computed(
  () =>
    scene.value?.branches
      .filter((b) => b.kind === 'camera' || b.kind === 'captions')
      .flatMap((b) =>
        b.items.map((item) => ({
          ...item,
          kind:
            b.kind === 'camera' ? ('camera' as const) : ('subtitle' as const),
        })),
      ) ?? [],
)
const showDetails = ref(false)
const layerNames: Record<string, string> = {
  'scene-number': '场次标识',
  'main-title': '主标题',
  distance: '距离读数',
  'diagram-note': '图解说明',
}
const title = (s: ResolvedStructureScene) =>
  s.title.replace(/^\d{1,3}[.、·\s]+(?=\S)/u, '') || s.title || s.code
function thumbnail(s: ResolvedStructureScene) {
  return project.value?.assets.find(
    (a) => a.id === s.thumbnailAssetId && a.kind !== 'audio',
  )
}
function choose(s: ResolvedStructureScene) {
  if (scene.value?.id !== s.id) following.value = false
  sceneId.value = s.id
  select(s.id, { kind: 'scene', id: s.id })
}
function select(key: string, target: TimelineReferenceTarget) {
  selected.value = key
  emit('select', target)
}
watch(
  () => scene.value?.id,
  () => {
    expanded.value = ''
    selected.value = ''
    showDetails.value = false
    if (canvas.value) canvas.value.scrollTop = 0
    emit('select', null)
  },
  { flush: 'sync' },
)
function pickObject(item: (typeof objects.value)[number]) {
  expanded.value = expanded.value === item.key ? '' : item.key
  select(item.key, {
    kind: 'motion',
    id: item.motion.id,
    objectId: item.object.id,
  })
}
const deliveryUrl = useMediaAddress(() =>
  props.delivery
    ? editingMediaTarget(workspace.state.sessionId, props.delivery.exportPath)
    : null,
)
watch(
  () => props.delivery?.runId,
  (id) => {
    if (id) panel.value = 'film'
    else if (panel.value === 'film') panel.value = null
  },
  { immediate: true },
)
function filmKey(event: KeyboardEvent) {
  if (
    panel.value !== 'film' ||
    props.delivery ||
    event.code !== 'Space' ||
    event.repeat ||
    (event.target instanceof Element &&
      event.target.closest('button,input,select,[contenteditable=true]'))
  )
    return
  event.preventDefault()
  event.stopPropagation()
  void fullPreview.value?.togglePlayback()
}
watch(
  panel,
  async (value) => {
    if (value !== 'film') return
    await nextTick()
    filmSurface.value?.focus({ preventScroll: true })
  },
  { flush: 'post' },
)
function openFilm() {
  panel.value = 'film'
  if (!props.delivery) {
    workspace.setPlayhead(0)
    nextTick(() => {
      if (panel.value === 'film') workspace.state.playing = true
    })
  }
}
watch(panel, (value, old) => {
  if (old === 'film' && value !== 'film') workspace.state.playing = false
})
function captureFrame() {
  const monitor = fullPreview.value ?? preview.value
  if (!monitor) throw new Error('请打开要截取的场景画面。')
  return monitor.captureFrame()
}
defineExpose({ captureFrame, openFilm })
function measureBranches() {
  const el = graph.value
  const root = el?.querySelector<HTMLElement>('.scene-node')
  if (!el || !root) {
    connectors.value = []
    return
  }
  const origin = el.getBoundingClientRect()
  const paths: string[] = []
  function connect(parent: HTMLElement, children: HTMLElement[]) {
    const source = parent.getBoundingClientRect()
    const x = source.left + source.width / 2 - origin.left,
      y = source.bottom - origin.top
    const rows = new Map<number, number[]>()
    for (const child of children) {
      const box = child.getBoundingClientRect()
      const top = Math.round(box.top - origin.top)
      const row = rows.get(top) ?? []
      row.push(box.left + box.width / 2 - origin.left)
      rows.set(top, row)
    }
    for (const [top, centers] of rows) {
      const axis = top - 9
      paths.push(
        'M ' + x + ' ' + y + ' V ' + axis,
        'M ' +
          Math.min(x, ...centers) +
          ' ' +
          axis +
          ' H ' +
          Math.max(x, ...centers),
      )
      for (const cx of centers) paths.push('M ' + cx + ' ' + axis + ' V ' + top)
    }
  }
  connect(
    root,
    Array.from(
      el.querySelectorAll<HTMLElement>('.branches:not(.leaves)>.node'),
    ),
  )
  const parent = Array.from(
    el.querySelectorAll<HTMLElement>('.branches:not(.leaves)>.node'),
  ).find((n) => n.dataset.expanded)
  if (parent)
    connect(
      parent,
      Array.from(el.querySelectorAll<HTMLElement>('.leaves>.node')),
    )
  connectors.value = paths
}
function measure() {
  if (!graph.value || !activityTarget.value?.isConnected) {
    rect.value = null
    return
  }
  const origin = graph.value.getBoundingClientRect()
  const target = activityTarget.value.getBoundingClientRect()
  width.value = origin.width
  rect.value = {
    x: target.left - origin.left,
    y: target.top - origin.top,
    w: target.width,
    h: target.height,
  }
}
watch(
  [activityTarget, () => props.activity],
  ([node, a], _, cleanup) => {
    if (!node || !a) return
    node.dataset.activity =
      a.phase === 'start'
        ? 'working'
        : a.status === 'cancelled'
          ? 'cancelled'
          : a.isError || a.status === 'failed'
            ? 'failed'
            : (a.status ?? 'succeeded')
    cleanup(() => {
      delete node.dataset.activity
    })
  },
  { flush: 'post' },
)
let epoch = 0
async function locate() {
  const call = ++epoch
  activityTarget.value = null
  rect.value = null
  const a = props.activity
  if (!a || !scene.value) return
  const id = a.targetId
  // Authored object IDs are scoped to their motion scene and can recur in every shot.
  const scope = a.sceneId
    ? scenes.value.find(
        (s) =>
          s.id === a.sceneId || s.motionNodes.some((m) => m.id === a.sceneId),
      )
    : undefined
  const byTime =
    a.time === undefined
      ? undefined
      : scenes.value.find((s) => s.start <= a.time! && s.end > a.time!)
  const containsTarget = (s: ResolvedStructureScene) =>
    s.id === id ||
    s.motionNodes.some(
      (m) =>
        m.id === id || m.scene.objects.some((o) => o.id === (a.objectId ?? id)),
    ) ||
    Boolean(
      id &&
      (s.clipIds.includes(id) ||
        s.branches.some((b) => b.items.some((i) => i.id === id))),
    )
  const match =
    scope ??
    byTime ??
    (containsTarget(scene.value)
      ? scene.value
      : scenes.value.find(containsTarget))
  if (match && match.id !== scene.value.id) {
    if (!following.value) return
    sceneId.value = match.id
  }
  const object =
    objects.value.find(
      (i) =>
        i.motion.id === a.sceneId &&
        (i.object.id === a.objectId || i.object.id === id),
    ) ?? objects.value.find((i) => i.object.id === id)
  if (following.value && object && a.partId) expanded.value = object.key
  if (following.value && extras.value.some((i) => i.id === id))
    showDetails.value = true
  await nextTick()
  if (call !== epoch || !graph.value) return
  const targets = Array.from(
    graph.value.querySelectorAll<HTMLElement>('[data-target]'),
  )
  activityTarget.value =
    targets.find(
      (el) =>
        el.dataset.target === (a.partId ?? id) &&
        (!a.objectId || !el.dataset.owner || el.dataset.owner === a.objectId) &&
        (!a.sceneId || !el.dataset.motion || el.dataset.motion === a.sceneId),
    ) ??
    (a.targetKind === 'root' || a.targetKind === 'scene' || match
      ? graph.value.querySelector('.scene-node')
      : null)
  if (following.value)
    activityTarget.value?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    })
  measure()
}
watch(
  [() => props.activity, following, () => tree.value?.revision],
  () => void locate(),
  { flush: 'post' },
)
let observer: ResizeObserver | undefined
onMounted(() => {
  if (graph.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => {
      measureBranches()
      measure()
    })
    observer.observe(graph.value)
  }
})
watch([objects, clips, expanded, scene], () => nextTick(measureBranches), {
  flush: 'post',
})
onBeforeUnmount(() => {
  observer?.disconnect()
  epoch++
})
</script>

<template>
  <section v-if="project" class="scene-workbench" data-testid="scene-workbench">
    <header class="intro">
      <div>
        <small
          ><i />{{
            nativePictures
              ? '原生动效创作'
              : project.assets.some(
                    (a) => a.kind === 'video' || a.kind === 'image',
                  )
                ? '素材剪辑工程'
                : '无素材画面工程'
          }}</small
        >
        <h1>成片结构</h1>
      </div>
      <div class="summary">
        <span
          >{{ scenes.length }} 幕 ·
          {{ formatTimecode(tree?.totalDuration ?? 0) }} ·
          {{ project.subtitles.length }} 条字幕</span
        >
        <IconButton label="查看导演大纲" @click="emit('outline')"
          ><PanelsTopLeft :size="16"
        /></IconButton>
        <Button size="sm" :disabled="!tree?.totalDuration" @click="openFilm"
          ><Focus :size="16" />查看成片</Button
        >
      </div>
    </header>
    <nav v-if="scenes.length" class="rail" aria-label="场景导航">
      <Button
        v-for="(s, i) in scenes"
        :key="s.id"
        type="button"
        class="scene-tab"
        :aria-current="s.id === scene?.id ? 'step' : undefined"
        @click="choose(s)"
      >
        <span class="rail-picture">
          <MotionScopePreview
            v-if="s.motionNodes[0]"
            v-bind="scopeProps"
            :scene="s.motionNodes[0].scene"
            compact
          />
          <AssetThumbnail
            v-else-if="thumbnail(s)"
            :asset="thumbnail(s)!"
            :session-id="scopeProps.sessionId"
          />
        </span>
        <span
          ><b>{{ String(i + 1).padStart(2, '0') }} · {{ title(s) }}</b
          ><small
            >{{ formatTimecode(s.start) }} – {{ formatTimecode(s.end) }}</small
          ></span
        >
      </Button>
    </nav>
    <div ref="canvas" class="canvas" @scroll.passive="measure">
      <div class="canvas-head">
        <strong>场景与动效元素</strong>
        <Button
          size="sm"
          variant="ghost"
          :aria-pressed="following"
          @click="following = !following"
          ><MousePointer2 :size="14" />{{
            following ? '正在跟随 Agent' : '跟随 Agent'
          }}</Button
        >
      </div>
      <div ref="graph" class="graph">
        <svg class="connectors" width="100%" height="100%" aria-hidden="true">
          <path v-for="path in connectors" :key="path" :d="path" />
        </svg>
        <template v-if="scene && tree?.totalDuration">
          <div
            class="scene-node"
            :data-target="scene.id"
            :data-selected="selected === scene.id || undefined"
          >
            <div class="scene-picture">
              <EditorPreview
                v-if="panel !== 'scene'"
                ref="preview"
                :key="scene.id"
                compact
                :paused="panel !== null"
                :loop-range="scene"
                :still="
                  !objects.length &&
                  !extras.length &&
                  clips.length === 1 &&
                  clips[0]?.asset.kind === 'image'
                "
              />
              <IconButton
                class="zoom"
                label="放大查看整幕"
                @click="panel = 'scene'"
                ><Maximize2 :size="16"
              /></IconButton>
            </div>
            <Button
              class="caption"
              type="button"
              @click="select(scene.id, { kind: 'scene', id: scene.id })"
              ><b>{{ title(scene) }}</b
              ><small
                >整幕合成 · {{ formatTimecode(scene.duration) }}</small
              ></Button
            >
          </div>
          <div v-if="objects.length || clips.length" class="branches">
            <article
              v-for="item in objects"
              :key="item.key"
              class="node"
              @click="pickObject(item)"
              :data-target="item.object.id"
              :data-owner="item.object.id"
              :data-expanded="expanded === item.key || undefined"
              :data-motion="item.motion.id"
              :data-selected="selected === item.key || undefined"
            >
              <MotionScopePreview
                v-bind="scopeProps"
                :scene="item.motion"
                :object-id="item.object.id"
              />
              <Button
                class="caption"
                type="button"
                :aria-expanded="
                  item.parts.length ? expanded === item.key : undefined
                "
              >
                <b
                  >{{ layerNames[item.object.name] ?? item.object.name }}
                  <ChevronDown v-if="item.parts.length" :size="12" /></b
                ><small>{{
                  item.parts.length
                    ? item.parts.length + ' 个可编辑部件'
                    : '动效元素'
                }}</small>
              </Button>
            </article>
            <article
              v-for="item in clips"
              :key="item.clip.id"
              class="node"
              @click="select(item.clip.id, { kind: 'clip', id: item.clip.id })"
              :data-target="item.clip.id"
              :data-selected="selected === item.clip.id || undefined"
            >
              <ClipScopePreview
                :clip="item.clip"
                :asset="item.asset"
                :session-id="scopeProps.sessionId"
              />
              <Button class="caption" type="button"
                ><b>{{ item.asset.displayName }}</b
                ><small>画面素材</small></Button
              >
            </article>
          </div>
          <div
            v-if="pickedObject?.parts.length"
            :key="pickedObject.key"
            class="part-group"
          >
            <small>{{ pickedObject.object.name }} 的部件</small>
            <div class="branches leaves">
              <article
                v-for="part in pickedObject.parts"
                :key="part.id"
                class="node"
                @click="
                  select(pickedObject.key + part.id, {
                    kind: 'motion',
                    id: pickedObject.motion.id,
                    objectId: pickedObject.object.id,
                    partId: part.id,
                  })
                "
                :data-target="part.id"
                :data-owner="pickedObject.object.id"
                :data-motion="pickedObject.motion.id"
                :data-selected="
                  selected === pickedObject.key + part.id || undefined
                "
              >
                <MotionScopePreview
                  v-bind="scopeProps"
                  :scene="pickedObject.motion"
                  :object-id="pickedObject.object.id"
                  :part-id="part.id"
                />
                <Button class="caption" type="button"
                  ><b>{{ part.name }}</b
                  ><small
                    >{{ part.rotationDegrees }}° ·
                    {{ part.durationFrames }} 帧</small
                  ></Button
                >
              </article>
            </div>
          </div>
          <div v-if="extras.length" class="extras">
            <Button
              size="sm"
              variant="ghost"
              :aria-expanded="showDetails"
              @click="showDetails = !showDetails"
              >字幕与镜头 · {{ extras.length }} <ChevronDown :size="12"
            /></Button>
            <div v-if="showDetails" class="extra-list">
              <Button
                v-for="item in extras"
                :key="item.id"
                :data-target="item.id"
                size="sm"
                @click="select(item.id, { kind: item.kind, id: item.id })"
                >{{ item.title }}</Button
              >
            </div>
          </div>
        </template>
        <div v-else class="empty">
          <Focus :size="20" />
          <h2>从第一幕开始</h2>
          <p>在下方告诉 Agent 你想做什么片子。</p>
          <Button size="sm" @click="emit('importMedia')">导入素材</Button>
        </div>
        <AgentCursorLayer
          :activity="activity"
          :target-rect="rect"
          :canvas-width="width"
        />
      </div>
    </div>
    <Modal
      v-model:open="dialogOpen"
      :width="960"
      :title="
        panel === 'scene' ? scene?.title : delivery ? '新成片' : '查看成片'
      "
    >
      <div
        v-if="dialogOpen"
        class="large-picture"
        ref="filmSurface"
        tabindex="-1"
        @keydown="filmKey"
      >
        <template v-if="panel === 'film' && delivery">
          <video
            v-if="deliveryUrl.url.value"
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
        <EditorPreview v-else-if="panel === 'film'" ref="fullPreview" />
        <EditorPreview
          v-else-if="scene"
          ref="fullPreview"
          compact
          :loop-range="scene"
        />
      </div>
      <template v-if="panel === 'film' && delivery" #footer
        ><Button size="sm" @click="emit('restore', delivery.runId)"
          >恢复开工前版本</Button
        ></template
      >
    </Modal>
  </section>
</template>
<style scoped>
.scene-workbench {
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  color: rgb(var(--editor-text));
  background: rgb(var(--editor-panel));
}
.intro,
.summary,
.canvas-head,
.scene-tab,
.caption b,
.extra-list,
.extras,
.part-group {
  display: flex;
  align-items: center;
}
.intro,
.canvas-head {
  justify-content: space-between;
  gap: var(--space-3);
}
.intro {
  padding: var(--space-3) clamp(12px, 3vw, 48px) var(--space-2);
}
.intro h1 {
  margin: var(--space-1) 0 0;
  font-size: clamp(19px, 2vw, 28px);
  line-height: 1.1;
  letter-spacing: -0.04em;
}
small,
.summary > span {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
}
.intro i {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-right: var(--space-2);
  background: rgb(var(--editor-accent));
}
.summary {
  gap: var(--space-2);
}
.rail {
  display: flex;
  overflow-x: auto;
  gap: var(--space-2);
  padding: var(--space-2) clamp(12px, 3vw, 48px) var(--space-3);
  flex: none;
}
.scene-tab,
.caption {
  font: inherit;
  color: inherit;
  cursor: pointer;
  text-align: left;
}
.scene-tab {
  gap: var(--space-2);
  border: 0.5px solid var(--stroke-1);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
  padding: var(--space-1-5);
  flex: 1 0 145px;
  max-width: 260px;
  min-width: 0;
}
.scene-tab[aria-current],
.node[data-selected],
.scene-node[data-selected] {
  border-color: rgb(var(--editor-accent));
  box-shadow: 0 0 0 1px rgb(var(--editor-accent) / 0.2);
}
.scene-tab > span:last-child {
  min-width: 0;
}
.scene-tab b,
.caption b {
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  overflow: hidden;
  text-overflow: ellipsis;
}
.scene-tab b,
.scene-tab small {
  display: block;
  white-space: nowrap;
}
.rail-picture {
  width: 58px;
  aspect-ratio: 16/10;
  flex: none;
  overflow: hidden;
  border-radius: var(--r-xs);
  background: rgb(var(--editor-canvas));
}
.rail-picture > * {
  width: 100%;
  height: 100%;
}
.canvas {
  min-height: 0;
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0 clamp(12px, 2.5vw, 40px) var(--chat-clearance, 180px);
  scroll-padding-bottom: var(--chat-clearance, 180px);
  border-top: 0.5px solid var(--stroke-1);
  background-color: rgb(var(--editor-canvas));
  background-image: radial-gradient(var(--stroke-2) 0.75px, transparent 0.9px);
  background-size: 16px 16px;
}
.canvas-head {
  padding: var(--space-2) 0;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xs);
}
.graph {
  position: relative;
  min-height: 12em;
  display: flex;
  align-items: center;
  flex-direction: column;
  padding: var(--space-1) 0 var(--space-4);
}
.scene-node,
.node {
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--r-md);
  overflow: hidden;
  background: rgb(var(--editor-panel));
  box-shadow: var(--elev-1);
  min-width: 0;
}
.scene-node {
  width: min(460px, 78%);
  position: relative;
}
.scene-picture,
.large-picture {
  position: relative;
  aspect-ratio: 16/9;
  overflow: hidden;
}
.scene-picture > :first-child,
.large-picture > * {
  height: 100%;
  width: 100%;
}
.zoom {
  position: absolute;
  right: var(--space-2);
  top: var(--space-2);
  background: rgb(var(--editor-panel) / 0.86);
}
.caption {
  display: block;
  width: 100%;
  padding: var(--space-1-5) var(--space-2-5);
  background: none;
  border: 0;
}
.caption b {
  gap: var(--space-1);
  justify-content: space-between;
}
.caption small {
  display: block;
}
.branches {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  width: 100%;
  gap: var(--space-3);
  padding-top: var(--space-4);
  position: relative;
}
.connectors {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: visible;
  fill: none;
  stroke: rgb(var(--editor-muted) / 0.42);
  stroke-width: 1;
}
.scene-node,
.node {
  position: relative;
}
.node {
  flex: 1 1 125px;
  max-width: 210px;
}
.part-group {
  flex-direction: column;
  position: relative;
  padding-top: var(--space-4);
}
.part-group > small {
  padding: var(--space-1);
  background: rgb(var(--editor-panel));
}
.extras,
.extra-list {
  justify-content: center;
  gap: var(--space-2);
  flex-wrap: wrap;
  margin-top: var(--space-2);
}
.extras,
.empty {
  flex-direction: column;
}
.empty {
  display: flex;
  align-items: center;
  padding: var(--space-6);
  color: rgb(var(--editor-muted));
}
.empty h2,
.empty p {
  margin: var(--space-2);
}
.large-picture {
  max-height: 70dvh;
  background: rgb(var(--editor-canvas));
}
.large-picture video {
  object-fit: contain;
}
@media (max-width: 680px) {
  .intro {
    padding: var(--space-2);
  }
  .summary > span {
    display: none;
  }
  .rail {
    padding: var(--space-2);
  }
  .scene-node {
    width: min(320px, 90%);
  }
  .node {
    width: calc(50% - var(--space-2));
  }
  .part-group {
    width: 100%;
  }
  .scene-tab {
    flex-basis: 150px;
  }
}
.scene-tab.ds-button,
.caption.ds-button {
  border-radius: var(--r-sm);
  height: auto;
  justify-content: start;
  white-space: normal;
}
.scene-picture {
  aspect-ratio: 2.65;
}
.caption b {
  display: flex;
}
.scene-node > .caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.node > .caption {
  padding: var(--space-2);
}
.node > .caption small {
  display: none;
}
.leaves .node {
  flex: 0 1 200px;
  display: flex;
  align-items: center;
  min-width: 150px;
  height: 44px;
}
.leaves .node > :first-child {
  flex: 0 0 57px;
  height: 38px;
}
.leaves .node > .caption {
  width: auto;
  flex: 1;
}
.part-group {
  width: min(440px, 100%);
}
.part-group > small {
  position: relative;
}
@media (max-width: 680px) {
  .node {
    flex: 1 1 124px;
    max-width: 180px;
  }
  .scene-picture {
    aspect-ratio: 16/9;
  }
}
.graph [data-activity] {
  outline: 2px solid rgb(var(--editor-accent));
  outline-offset: 2px;
}
.graph [data-activity='failed'] {
  outline-color: rgb(var(--error));
}
</style>
