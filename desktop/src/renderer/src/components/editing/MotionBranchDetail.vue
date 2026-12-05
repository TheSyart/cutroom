<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { ChevronRight, MessageSquarePlus } from 'lucide-vue-next'
import {
  motionVisualParts,
  type MotionScene,
  type MotionCanvasSize,
  type TimelineReferenceTarget,
  type VideoAgentActivityEvent,
} from '@emperor/core/editing'
import IconButton from '../ui/IconButton.vue'
import LinkButton from '../ui/LinkButton.vue'
import MotionScopePreview from './MotionScopePreview.vue'

interface Box {
  x: number
  y: number
  w: number
  h: number
}
interface VisualNode extends Box {
  key: string
  root: string
  scene: MotionScene
  objectId: string
  partId?: string
  label: string
  hasParts: boolean
}
const props = defineProps<{
  roots: { key: string; scene: MotionScene }[]
  boxes: Record<string, Box>
  sessionId: string
  revision: number
  canvas: MotionCanvasSize
  draft?: boolean
  sourceUse?: { motionSceneId: string; objectId: string }
  activity: VideoAgentActivityEvent | null
}>()
const emit = defineEmits<{
  select: [target: TimelineReferenceTarget]
  reference: [target: TimelineReferenceTarget]
  'return-source': []
  reveal: [parent: Box, child: Box]
}>()
const openObjects = reactive(new Set<string>())
const picked = ref('')
const labels: Record<string, string> = {
  'scene-number': '场次标识',
  'main-title': '主标题',
  distance: '距离读数',
  'diagram-note': '图解说明',
}
const width = 170,
  gap = 144,
  rowGap = 44,
  height = (width * 9) / 16 + 29,
  step = height + rowGap
const layout = computed(() => {
  const nodes: VisualNode[] = [],
    edges: { key: string; path: string }[] = []
  let nextObjectY = 12,
    nextPartY = 12
  function add(node: VisualNode, parent: Box) {
    nodes.push(node)
    const x = parent.x + parent.w,
      y = parent.y + parent.h / 2,
      mid = (x + node.x) / 2,
      end = node.y + node.h / 2
    edges.push({
      key: node.key,
      path: `M ${x} ${y} C ${mid} ${y} ${mid} ${end} ${node.x} ${end}`,
    })
  }
  const roots = props.roots
    .flatMap((root) =>
      props.boxes[root.key] ? [{ ...root, box: props.boxes[root.key]! }] : [],
    )
    .sort((a, b) => a.box.y - b.box.y)
  for (const { key: root, scene, box } of roots) {
    const y = Math.max(
      nextObjectY,
      box.y + box.h / 2 - (step * scene.objects.length - rowGap) / 2,
    )
    scene.objects.forEach((object, index) => {
      const parts = motionVisualParts(object, scene)
      const node: VisualNode = {
        root,
        scene,
        objectId: object.id,
        key: JSON.stringify([root, object.id]),
        hasParts: parts.length > 0,
        label: labels[object.name] ?? object.name,
        x: box.x + box.w + gap,
        y: y + index * step,
        w: width,
        h: height,
      }
      add(node, box)
      if (!openObjects.has(node.key) || !parts.length) return
      const partY = Math.max(
        nextPartY,
        node.y + height / 2 - (step * parts.length - rowGap) / 2,
      )
      parts.forEach((part, i) =>
        add(
          {
            ...node,
            partId: part.id,
            key: JSON.stringify([root, object.id, part.id]),
            label: part.name,
            hasParts: false,
            x: node.x + width + gap,
            y: partY + i * step,
          },
          node,
        ),
      )
      nextPartY = partY + step * parts.length + rowGap
    })
    nextObjectY = y + step * scene.objects.length + rowGap
  }
  return { nodes, edges }
})
watch(
  () => props.roots.map((r) => r.key),
  (keys) => {
    for (const k of openObjects)
      if (!keys.includes(JSON.parse(k)[0])) openObjects.delete(k)
  },
)
function target(n: VisualNode): TimelineReferenceTarget {
  return {
    kind: 'motion',
    id: n.scene.id,
    objectId: n.objectId,
    ...(n.partId ? { partId: n.partId } : {}),
  }
}
function choose(n: VisualNode) {
  picked.value = n.key
  emit('select', target(n))
  if (!n.hasParts || openObjects.delete(n.key)) return
  openObjects.add(n.key)
  const child = layout.value.nodes.find(
    (v) => v.root === n.root && v.objectId === n.objectId && v.partId,
  )
  if (child) emit('reveal', n, child)
}
const activityNode = computed(() => {
  const a = props.activity
  if (!a || !a.sceneId) return undefined
  return layout.value.nodes.find(
    (n) =>
      n.scene.id === a.sceneId &&
      n.objectId === (a.objectId ?? a.targetId) &&
      n.partId === a.partId,
  )
})
function revealRoot(key: string) {
  const parent = props.boxes[key],
    first = layout.value.nodes.find((n) => n.root === key)
  if (parent && first) emit('reveal', parent, first)
}
async function revealActivity(root: string, objectId: string, partId?: string) {
  if (partId) openObjects.add(JSON.stringify([root, objectId]))
  await nextTick()
  const child = activityNode.value,
    parent = props.boxes[root]
  if (child && parent) emit('reveal', parent, child)
}
function revealObject(root: string, objectId: string) {
  const node = layout.value.nodes.find(
    (n) => n.root === root && n.objectId === objectId && !n.partId,
  )
  if (node) {
    picked.value = node.key
    emit('reveal', node, node)
  }
}
defineExpose({
  revealObject,
  revealRoot,
  revealActivity,
  activityNode,
  right: computed(() =>
    Math.max(0, ...layout.value.nodes.map((n) => n.x + n.w)),
  ),
})
</script>
<template>
  <svg v-if="layout.nodes.length" class="motion-edges" aria-hidden="true">
    <path v-for="e in layout.edges" :key="e.key" :d="e.path" />
  </svg>
  <article
    v-for="n in layout.nodes"
    :key="n.key"
    class="visual-node"
    data-interactive-card
    :data-motion="n.scene.id"
    :data-object="n.objectId"
    :data-part="n.partId"
    :data-selected="picked === n.key || undefined"
    :data-active="
      (activity?.phase === 'start' && activityNode?.key === n.key) || undefined
    "
    :style="{
      left: n.x + 'px',
      top: n.y + 'px',
      width: n.w + 'px',
      height: n.h + 'px',
    }"
  >
    <LinkButton
      v-if="
        picked === n.key &&
        !n.partId &&
        sourceUse?.motionSceneId === n.scene.id &&
        sourceUse?.objectId === n.objectId
      "
      type="button"
      class="return-source"
      @click.stop="emit('return-source')"
      >返回素材用量</LinkButton
    >
    <MotionScopePreview
      :scene="n.scene"
      :object-id="n.objectId"
      :part-id="n.partId"
      :label="n.label"
      :session-id="sessionId"
      :revision="revision"
      :canvas="canvas"
      :draft="draft"
    />
    <LinkButton
      type="button"
      class="visual-label"
      :aria-expanded="n.hasParts ? openObjects.has(n.key) : undefined"
      :aria-pressed="n.hasParts ? undefined : picked === n.key"
      @click="choose(n)"
    >
      <span>{{ n.label }}</span
      ><ChevronRight
        v-if="n.hasParts"
        :size="14"
        :class="{ open: openObjects.has(n.key) }"
      />
    </LinkButton>
    <IconButton
      class="ref-node"
      size="xs"
      :label="'添加到对话 · ' + n.label"
      @click="emit('reference', target(n))"
      ><MessageSquarePlus :size="14"
    /></IconButton>
  </article>
</template>
<style scoped>
.return-source {
  position: absolute;
  top: var(--space-1);
  left: var(--space-1);
  z-index: var(--z-raised);
  border-radius: var(--r-sm);
  padding: var(--space-1);
  color: rgb(var(--text-1));
  background: rgb(var(--surface-base));
  font-size: var(--fs-xxs);
  cursor: pointer;
}
.motion-edges {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.motion-edges path {
  stroke: rgb(var(--editor-motion) / 0.62);
  stroke-width: 1.4;
  fill: none;
}
.visual-node {
  position: absolute;
  border-radius: var(--r-md);
  overflow: hidden;
  background: rgb(var(--surface-base));
  box-shadow:
    inset 0 0 0 0.5px rgb(var(--editor-motion) / 0.55),
    var(--elev-1);
  color: rgb(var(--text-1));
}
.visual-node[data-selected],
.visual-node:focus-within,
.visual-node[data-active] {
  box-shadow:
    0 0 0 1px rgb(var(--editor-motion)),
    var(--elev-1);
}
.visual-node :deep(.scope-preview) {
  border-radius: 0;
  isolation: auto;
}
.visual-node :deep(.expand),
.visual-node :deep(button.preview-status) {
  z-index: var(--z-raised);
}
.visual-label {
  display: flex;
  width: 100%;
  height: 29px;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-2);
  gap: var(--space-1);
  color: rgb(var(--text-1));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  text-align: left;
}
.visual-label:hover:not(:disabled) {
  text-decoration: none;
}
.visual-label::before {
  content: '';
  position: absolute;
  inset: 0;
}
.visual-label span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.visual-label svg {
  flex: none;
  color: rgb(var(--text-3));
}
.visual-label .open {
  transform: rotate(90deg);
  color: rgb(var(--editor-motion));
}
.ref-node {
  position: absolute;
  top: var(--space-1);
  right: var(--space-8);
  z-index: var(--z-raised);
  opacity: 0;
  background: rgb(var(--surface-overlay) / 0.9);
}
.visual-node:hover .ref-node,
.visual-node:focus-within .ref-node {
  opacity: 1;
}
@media (hover: none) {
  .ref-node {
    opacity: 1;
  }
}
</style>
