<script setup lang="ts">
import { computed } from 'vue'
import { Layers2, Video } from 'lucide-vue-next'
import {
  MOTION_FPS,
  listCameraClips,
  motionFrameAt,
  motionTimelineFrame,
  resolveCanvasSize,
  type MotionScene,
  type TimelineReferenceTarget,
} from '@emperor/core/editing'
import { cameraLabel } from './cameraLabel'
import { useEditingWorkspace } from './editingStore'
import { formatTimecode } from './editingViewModel'
import Button from '../ui/Button.vue'
import MotionImage from './MotionImage.vue'

type Target = Extract<
  TimelineReferenceTarget,
  { kind: 'camera' | 'annotation' | 'motion' }
>
interface Segment {
  target: Target
  name: string
  start: number
  end: number
  missing?: boolean
  scene?: MotionScene
}
const props = defineProps<{
  kind: 'motion' | 'camera'
  scale: number
  scrollLeft: number
  viewportWidth: number
  rail: HTMLElement | null
}>()
const emit = defineEmits<{ seek: [event: MouseEvent]; inspectAgent: [] }>()
const workspace = useEditingWorkspace()
const project = workspace.displayProject
const label = computed(() => (props.kind === 'camera' ? '镜头' : '动效'))
const canvas = computed(() => resolveCanvasSize(project.value?.canvas))
const changedSegments = computed(() => {
  const change = workspace.readOnly.value
    ? workspace.state.draft?.change
    : undefined
  return new Set(
    props.kind === 'camera' ? change?.cameraClipIds : change?.motionSceneIds,
  )
})
const segments = computed<Segment[]>(() => {
  const p = project.value
  if (!p) return []
  if (props.kind === 'camera')
    return listCameraClips(p).map((c) => ({
      target: { kind: 'camera', id: c.id },
      start: c.start,
      end: c.end,
      name: cameraLabel(p, c),
      missing: c.targetMissing,
    }))
  const scenes: Segment[] = workspace.motionScenes.value.map((scene) => ({
    target: { kind: 'motion', id: scene.id },
    name: scene.name,
    scene,
    start: scene.startFrame / MOTION_FPS,
    end: (scene.startFrame + scene.durationFrames) / MOTION_FPS,
    missing: scene.anchor?.status === 'lost',
  }))
  for (const a of p.annotations ?? []) {
    if (a.kind === 'box')
      scenes.push({
        target: { kind: 'annotation', id: a.id },
        name: '画面框选',
        start: a.start,
        end: a.end,
      })
  }
  return scenes
})

// Simultaneous effects still have independent hit targets. Internal drawing
// objects never participate in this layout.
const rows = computed(() => {
  const ends: number[] = []
  const items = [...segments.value]
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((segment) => {
      let row = ends.findIndex((end) => end <= segment.start)
      if (row < 0) row = ends.length
      ends[row] = segment.end
      return { ...segment, row }
    })
  const rowHeight = props.kind === 'camera' ? 32 : 38
  return { items, rowHeight, height: Math.max(1, ends.length) * rowHeight }
})
function selected(target: Target) {
  if (target.kind === 'motion')
    return workspace.state.selectedMotionSceneId === target.id
  const current = workspace.state.selectedEffect
  return current?.kind === target.kind && current.id === target.id
}
function select(segment: Segment) {
  if (segment.scene) workspace.selectMotion(segment.scene)
  else if (segment.target.kind !== 'motion')
    workspace.selectEffect(segment.target)
  emit('inspectAgent')
}
function posterFrame(scene: MotionScene) {
  if (
    scene.posterFrame !== undefined &&
    motionTimelineFrame(scene, scene.posterFrame) !== null
  )
    return scene.posterFrame
  return (
    motionFrameAt(
      scene,
      (scene.startFrame + Math.floor(scene.durationFrames / 2)) / MOTION_FPS,
    ) ?? scene.sourceInFrame
  )
}
function labelOffset(segment: Segment) {
  return Math.max(0, props.scrollLeft - segment.start * props.scale)
}
function visibleWidth(segment: Segment) {
  const left = Math.max(props.scrollLeft, segment.start * props.scale)
  return Math.max(
    0,
    Math.min(
      props.scrollLeft + props.viewportWidth,
      segment.end * props.scale,
    ) - left,
  )
}
</script>

<template>
  <section
    class="effect-lane"
    :aria-label="label + '轨道'"
    :data-testid="kind + '-lane'"
    :data-track-kind="kind"
    :style="{ height: rows.height + 'px' }"
    @click.self="emit('seek', $event)"
  >
    <Teleport v-if="rail" :to="rail">
      <div
        class="effect-label"
        :data-head-kind="kind"
        :style="{ height: rows.height + 'px' }"
        :title="
          kind === 'motion' ? '整幕动画效果' : '主视频、人物或录屏画面的运镜'
        "
      >
        <component
          :is="kind === 'motion' ? Layers2 : Video"
          :size="14"
          aria-hidden="true"
        />{{ label }}
      </div>
    </Teleport>
    <Button
      v-for="segment in rows.items"
      :key="segment.target.kind + ':' + segment.target.id"
      type="button"
      class="effect-segment"
      :data-motion-scene="segment.scene?.id"
      :data-camera-id="
        segment.target.kind === 'camera' ? segment.target.id : undefined
      "
      :data-annotation-id="
        segment.target.kind === 'annotation' ? segment.target.id : undefined
      "
      :data-agent-change="
        changedSegments.has(segment.target.id) ||
        (segment.scene &&
          workspace.visibleMotionWork.value?.scene?.id === segment.scene.id) ||
        undefined
      "
      :aria-pressed="selected(segment.target)"
      :title="
        segment.name +
        ' · ' +
        formatTimecode(segment.start) +
        '–' +
        formatTimecode(segment.end) +
        (segment.missing ? ' · 需重新绑定' : '')
      "
      :aria-label="segment.name"
      :style="{
        left: segment.start * scale + 'px',
        width: Math.max(1, (segment.end - segment.start) * scale - 1) + 'px',
        top: segment.row * rows.rowHeight + 3 + 'px',
        height: rows.rowHeight - 6 + 'px',
      }"
      @click.stop="select(segment)"
    >
      <span
        class="effect-caption"
        :style="{ marginLeft: labelOffset(segment) + 'px' }"
      >
        <MotionImage
          v-if="
            segment.scene && !segment.missing && visibleWidth(segment) >= 120
          "
          class="poster"
          :scene="segment.scene"
          :frame="posterFrame(segment.scene)"
          :width="144"
          :canvas="canvas"
          :draft="workspace.readOnly.value"
          :session-id="workspace.state.sessionId"
        />
        <span>{{ segment.name }}</span
        ><small v-if="segment.missing">需重新绑定</small>
      </span>
    </Button>
  </section>
</template>

<style scoped>
.effect-lane,
.effect-label {
  position: relative;
  box-sizing: border-box;
  flex: none;
  border-bottom: 0.5px solid rgb(var(--editor-line));
}
.effect-lane {
  background: rgb(var(--editor-panel-raised));
}
.effect-label {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  padding: 0 var(--space-2);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
}
.ds-button.effect-segment {
  display: block;
  box-sizing: border-box;
  position: absolute;
  overflow: hidden;
  padding: 0;
  text-align: left;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-xs);
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-text));
  cursor: pointer;
}
[data-track-kind='camera'] .effect-segment {
  background: color-mix(
    in srgb,
    rgb(var(--editor-accent)) 6%,
    rgb(var(--editor-panel))
  );
}
.effect-segment:hover {
  border-color: rgb(var(--editor-muted));
}
.effect-segment[data-agent-change] {
  border-color: rgb(var(--editor-accent) / 0.65);
}
.effect-segment[aria-pressed='true'],
.effect-segment:focus-visible {
  border-color: rgb(var(--editor-accent));
  background: rgb(var(--editor-accent-soft));
}
.effect-caption {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  height: 100%;
  padding-inline: var(--space-1-5);
  white-space: nowrap;
  font-size: var(--fs-xxs);
}
.effect-caption > span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.effect-caption .poster {
  flex: none;
  width: 38px;
  height: 22px;
  object-fit: cover;
  border-radius: var(--r-xs);
}
.effect-caption small {
  color: rgb(var(--editor-muted));
}
</style>
