<script setup lang="ts">
import { computed } from 'vue'
import { AtSign, ChevronRight, Play } from 'lucide-vue-next'
import type {
  EditorialTree,
  EditorialTreeNode,
  PictureBoundary,
  TimelineReferenceTarget,
  VideoProject,
} from '@emperor/core/editing'
import { resolveCanvasSize } from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import LinkButton from '../ui/LinkButton.vue'
import ClipScopePreview from './ClipScopePreview.vue'
import MotionScopePreview from './MotionScopePreview.vue'
import PictureBoundaryNode from './PictureBoundaryNode.vue'
import StructureSoundSolo from './StructureSoundSolo.vue'
import { formatTimecode } from './editingViewModel'

const props = defineProps<{
  node: EditorialTreeNode
  shot?: EditorialTree['shots'][string]
  boundary?: PictureBoundary
  project: VideoProject
  sessionId: string
  draft: boolean
  open: boolean
}>()
const emit = defineEmits<{
  toggle: []
  navigate: [nodeId: string]
  reference: [target: TimelineReferenceTarget]
  select: [target: TimelineReferenceTarget]
  mix: [start: number, end: number]
}>()
const actionLabel = computed(() => {
  const sound = props.node.actionSound
  if (!sound?.marker || sound.leadSeconds == null) return ''
  const lead = sound.leadSeconds
  const offset =
    Math.abs(lead) < 0.001
      ? '同步'
      : (lead > 0 ? '提前 ' : '延后 ') +
        Number(Math.abs(lead).toFixed(3)) +
        ' 秒'
  return sound.marker.name + ' · ' + offset
})
const clip = computed(() =>
  props.project.clips.find((c) => c.id === props.node.target?.clipId),
)
const soloLabel = computed(() => {
  if (
    props.node.kind === '局部音效' ||
    clip.value?.audioUsage?.role === 'soundEffect'
  )
    return '试听音效'
  if (props.node.kind === '声音' && props.node.target?.subtitleId)
    return '试听本句人声'
  return '试听'
})
const asset = computed(() =>
  props.project.assets.find(
    (a) => a.id === (props.node.target?.assetId ?? clip.value?.assetId),
  ),
)
const motion = computed(() =>
  props.project.motionScenes?.find((m) => m.id === props.node.target?.motionId),
)
const picture = computed(
  () =>
    ['picture', 'camera', 'motion'].includes(props.node.type) &&
    !props.node.target?.boundaryId,
)
const excerpt = computed(() => {
  const c = clip.value,
    r = props.node.range
  if (!c || !r) return c
  return {
    ...c,
    sourceIn: Math.max(
      c.sourceIn,
      c.sourceIn + (r.start - c.timelineStart) * c.speed,
    ),
    sourceOut: Math.min(
      c.sourceOut,
      c.sourceIn + (r.end - c.timelineStart) * c.speed,
    ),
    timelineStart: r.start,
  }
})
const target = computed<TimelineReferenceTarget | undefined>(() => {
  const t = props.node.target
  if (
    props.node.type === 'motion' ||
    (props.node.type === 'picture' && t?.motionId)
  ) {
    if (t?.motionId)
      return {
        kind: 'motion',
        id: t.motionId,
        objectId: t.objectId,
        partId: t.partId,
        ...(t.scene3dElement ? { scene3dElement: t.scene3dElement } : {}),
      }
  }
  if (t?.cameraId) return { kind: 'camera', id: t.cameraId }
  if (t?.clipId) return { kind: 'clip', id: t.clipId }
  if (t?.subtitleId) return { kind: 'subtitle', id: t.subtitleId }
  if (props.node.range) return { kind: 'range', ...props.node.range }
  return undefined
})
function activate() {
  if (
    target.value &&
    (props.node.type === 'motion' || props.node.type === 'picture')
  )
    emit('select', target.value)
  emit('toggle')
}
</script>
<template>
  <article
    class="editorial-card"
    :data-editorial-kind="node.type"
    :data-editorial-id="node.id"
    :data-open="open || undefined"
    data-interactive-card
    :aria-label="node.kind + ' ' + node.title"
    @click="activate"
  >
    <div v-if="boundary" class="cut-preview" @click.stop>
      <PictureBoundaryNode
        :boundary="boundary"
        :selected="open"
        @select="emit('toggle')"
      />
      <PictureBoundaryNode v-if="open" :boundary="boundary" detail />
    </div>
    <div v-else-if="picture && motion" @click.stop>
      <MotionScopePreview
        :scene="motion"
        :session-id="sessionId"
        :draft="draft"
        :revision="project.revision"
        :range="node.range"
        :object-id="node.target?.objectId"
        :part-id="node.target?.partId"
        :scene3d-part-id="
          node.target?.scene3dElement?.kind === 'part'
            ? node.target.scene3dElement.id
            : undefined
        "
        :canvas="resolveCanvasSize(project.canvas)"
        :label="node.title"
      />
    </div>
    <div
      v-else-if="picture && excerpt && asset && asset.kind !== 'audio'"
      @click.stop
    >
      <ClipScopePreview
        :clip="excerpt"
        :asset="asset"
        :session-id="sessionId"
      />
    </div>
    <div class="content">
      <LinkButton
        class="node-trigger"
        :aria-expanded="node.children.length ? open : undefined"
        @click.stop="activate"
      >
        <span class="category"
          >{{ node.kind }} <ChevronRight v-if="node.children.length" :size="14"
        /></span>
        <strong>{{ node.title }}</strong>
      </LinkButton>
      <p v-if="node.meta">{{ node.meta }}</p>
      <p v-if="actionLabel" class="action-time">{{ actionLabel }}</p>
      <template v-if="shot && node.fullRange">
        <small
          >完整镜头 {{ formatTimecode(node.fullRange.start) }} –
          {{ formatTimecode(node.fullRange.end) }}</small
        >
        <div
          v-if="open && shot.uses.some((use) => use.nodeId !== node.id)"
          class="shot-uses"
        >
          <LinkButton
            v-for="use in shot.uses.filter((use) => use.nodeId !== node.id)"
            :key="use.nodeId"
            class="shot-link"
            @click.stop="emit('navigate', use.nodeId)"
          >
            第 {{ use.number }} 句 · {{ use.title }} <ChevronRight :size="12" />
          </LinkButton>
        </div>
      </template>
      <small v-if="node.range"
        >{{ formatTimecode(node.range.start) }} –
        {{ formatTimecode(node.range.end) }}</small
      >
      <div
        v-if="node.type === 'audio' && asset && clip && node.range"
        @click.stop
      >
        <StructureSoundSolo
          :session-id="sessionId"
          :asset="asset"
          :clip="clip"
          :start="node.range.start"
          :end="node.range.end"
          :label="soloLabel"
        />
      </div>
      <div
        class="actions"
        v-if="target || (node.range && !node.children.length)"
      >
        <Button
          v-if="
            node.range &&
            node.range.end > node.range.start &&
            !node.children.length &&
            (node.type !== 'audio' || node.allowMixPreview) &&
            node.type !== 'motion' &&
            node.type !== 'direction'
          "
          size="sm"
          variant="ghost"
          @click.stop="emit('mix', node.range.start, node.range.end)"
          ><Play :size="12" />{{
            node.type === 'audio' ? '试听本段混音' : '播放本段'
          }}</Button
        >
        <Button
          v-if="target"
          size="sm"
          variant="ghost"
          aria-label="添加到对话"
          title="添加到对话"
          @click.stop="emit('reference', target)"
          ><AtSign :size="12"
        /></Button>
      </div>
    </div>
  </article>
</template>
<style scoped>
.editorial-card {
  width: 222px;
  overflow: hidden;
  border-radius: var(--r-md);
  cursor: pointer;
}
.content {
  padding: var(--space-2) var(--space-3);
  display: grid;
  gap: var(--space-1);
  border-inline-start: 3px solid var(--editor-node-tone);
}
.editorial-card .node-trigger {
  display: grid;
  gap: var(--space-1);
  padding: 0;
  width: 100%;
  border: 0;
  background: none;
  color: inherit;
  text-align: start;
  cursor: pointer;
}
.category {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--editor-node-label);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
}
[data-open] .category svg {
  transform: rotate(90deg);
}
strong {
  line-height: 1.45;
}
p,
small {
  margin: 0;
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
  line-height: 1.55;
  white-space: pre-line;
}
small {
  font-family: var(--font-mono);
}
.shot-uses {
  display: grid;
  gap: var(--space-1);
}
.shot-uses .shot-link {
  border: 0;
  background: transparent;
  color: var(--editor-node-label);
  text-align: start;
  cursor: pointer;
  padding: var(--space-0-5) 0;
  font: inherit;
  font-size: var(--fs-xxs);
}
.cut-preview {
  padding: var(--space-2);
}
.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
</style>
