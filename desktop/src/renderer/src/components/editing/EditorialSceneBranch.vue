<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  watch,
} from 'vue'
import type {
  EditorialTree,
  EditorialTreeNode,
  PictureBoundary,
  TimelineReferenceTarget,
  VideoProject,
} from '@emperor/core/editing'
import EditorialNodeCard from './EditorialNodeCard.vue'

const props = defineProps<{
  tree: EditorialTree
  boundaries?: PictureBoundary[]
  sceneNode: EditorialTreeNode
  project: VideoProject
  sessionId: string
  draft: boolean
  xrayMode?: boolean
}>()
const emit = defineEmits<{
  navigate: [nodeId: string]
  reference: [target: TimelineReferenceTarget]
  select: [target: TimelineReferenceTarget]
  mix: [start: number, end: number]
  layout: []
  reveal: [element: HTMLElement]
}>()
const host = ref<HTMLElement>()
const selected = ref<string[]>([])
function isDirectorLayerNode(node: EditorialTreeNode): boolean {
  if (node.target?.boundaryId) return false
  if (node.type === 'camera') return false
  if (node.kind.includes('无字幕') || node.kind.includes('交界')) return false
  return ['motion', 'subtitle', 'cue', 'audio', 'direction'].includes(node.type)
}

const columns = computed(() => {
  const out: EditorialTreeNode[][] = []
  let parent: EditorialTreeNode | undefined = props.sceneNode
  while (parent) {
    const rawChildren: EditorialTreeNode[] = parent.children
      .map((id) => props.tree.nodes[id])
      .filter((n): n is EditorialTreeNode => Boolean(n))
    const children =
      props.xrayMode || out.length > 0
        ? rawChildren
        : (() => {
            const clean = rawChildren.filter(isDirectorLayerNode)
            return clean.length > 0
              ? clean
              : rawChildren.filter((n) => !n.target?.boundaryId)
          })()
    if (!children.length) break
    out.push(children)
    parent = children.find((n) => n.id === selected.value[out.length - 1])
  }
  return out
})
function element(id: string) {
  return Array.from(
    host.value?.querySelectorAll<HTMLElement>('[data-editorial-id]') ?? [],
  ).find((el) => el.dataset.editorialId === id)
}
async function toggle(node: EditorialTreeNode, depth: number) {
  const collapse = selected.value[depth] === node.id
  selected.value = [
    ...selected.value.slice(0, depth),
    ...(collapse ? [] : [node.id]),
  ]
  await nextTick()
  measure()
  const el = element(collapse ? node.id : (node.children[0] ?? node.id))
  if (el) emit('reveal', el)
}
async function revealNode(id: string) {
  const path: string[] = []
  let current: EditorialTreeNode | undefined = props.tree.nodes[id]
  while (current && current.id !== props.sceneNode.id) {
    path.unshift(current.id)
    current = current.parent ? props.tree.nodes[current.parent] : undefined
  }
  if (!current) return false
  selected.value = path
  await nextTick()
  measure()
  const el = element(id)
  if (el) emit('reveal', el)
  return Boolean(el)
}
defineExpose({ revealNode })
watch(
  () => props.sceneNode.id,
  () => (selected.value = []),
)
const wires = ref<string[]>([])
let observer: ResizeObserver | undefined
let frame = 0
let geometry = ''
function measure() {
  const root = host.value
  if (!root || !root.offsetWidth) return
  const base = root.getBoundingClientRect(),
    scale = base.width / root.offsetWidth
  if (!scale) return
  const lines: string[] = []
  const els = new Map(
    Array.from(
      root.querySelectorAll<HTMLElement>('[data-editorial-id]'),
      (e) => [e.dataset.editorialId, e],
    ),
  )
  for (const [id, el] of els) {
    const parent = els.get(props.tree.nodes[id!]?.parent ?? '')
    if (!parent) continue
    const a = parent.getBoundingClientRect(),
      b = el.getBoundingClientRect()
    const x = (a.right - base.left) / scale,
      y = (a.top + a.height / 2 - base.top) / scale
    const u = (b.left - base.left) / scale,
      v = (b.top + b.height / 2 - base.top) / scale,
      m = (x + u) / 2
    lines.push(
      'M ' +
        x +
        ' ' +
        y +
        ' C ' +
        m +
        ' ' +
        y +
        ', ' +
        m +
        ' ' +
        v +
        ', ' +
        u +
        ' ' +
        v,
    )
  }
  const next = JSON.stringify([root.offsetWidth, root.offsetHeight, lines])
  if (next === geometry) return
  geometry = next
  wires.value = lines
  emit('layout')
}
function schedule() {
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0
      measure()
    })
}
onMounted(() => {
  if (host.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(schedule)
    observer.observe(host.value)
  }
  schedule()
})
onUpdated(schedule)
onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>
<template>
  <div ref="host" class="editorial-branch">
    <svg class="connections" aria-hidden="true">
      <path v-for="line in wires" :key="line" :d="line" />
    </svg>
    <div
      v-for="(column, depth) in columns"
      :key="column[0]?.parent"
      class="node-column"
    >
      <EditorialNodeCard
        v-for="node in column"
        :key="node.id"
        :node="node"
        :project="project"
        :session-id="sessionId"
        :draft="draft"
        :data-editorial-owner="
          depth === 0 ? sceneNode.target?.sceneId : undefined
        "
        :shot="node.shotId ? tree.shots[node.shotId] : undefined"
        :boundary="
          node.target?.boundaryId
            ? boundaries?.find((b) => b.id === node.target?.boundaryId)
            : undefined
        "
        @navigate="emit('navigate', $event)"
        :open="selected[depth] === node.id"
        @toggle="toggle(node, depth)"
        @mix="(a, b) => emit('mix', a, b)"
        @select="emit('select', $event)"
        @reference="emit('reference', $event)"
      />
    </div>
  </div>
</template>
<style scoped>
.editorial-branch {
  position: relative;
  width: max-content;
  display: flex;
  gap: calc(var(--space-8) * 3);
  align-items: flex-start;
}
.node-column {
  width: 222px;
  display: grid;
  gap: var(--space-4);
  position: relative;
}
.connections {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}
.connections path {
  fill: none;
  stroke: rgb(var(--text-3) / 0.45);
  stroke-width: 1.4;
}
</style>
