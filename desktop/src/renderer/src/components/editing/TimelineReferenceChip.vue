<script setup lang="ts">
import { computed } from 'vue'
import {
  Captions,
  Clock3,
  Film,
  Layers2,
  Spline,
  Video,
  X,
} from 'lucide-vue-next'
import { motionFrameAt, type TimelineChip } from '@emperor/core/editing'
import { formatTimecode } from './editingViewModel'
import IconButton from '../ui/IconButton.vue'
import LinkButton from '../ui/LinkButton.vue'
import AssetThumbnail from './AssetThumbnail.vue'
import MotionImage from './MotionImage.vue'
import { useEditingWorkspace } from './editingStore'

const props = defineProps<{ reference: TimelineChip; removable?: boolean }>()
const emit = defineEmits<{ remove: [] }>()
const workspace = useEditingWorkspace()
const snapshot = computed(() => props.reference.timeline)
const reason = computed(() => workspace.referenceUnavailable(snapshot.value))
const project = computed(() =>
  snapshot.value.draft
    ? workspace.state.draft?.project
    : workspace.state.project,
)
const asset = computed(
  () =>
    !reason.value &&
    project.value?.assets.find((item) => item.id === snapshot.value.assetId),
)
const scene = computed(() => {
  const target = snapshot.value.target
  if (reason.value || target.kind !== 'motion') return null
  const scenes =
    workspace.readOnly.value === Boolean(snapshot.value.draft)
      ? workspace.motionScenes.value
      : project.value?.motionScenes
  return scenes?.find((scene) => scene.id === target.id)
})
const icon = computed(() => {
  switch (snapshot.value.target.kind) {
    case 'subtitle':
    case 'subtitle-track':
      return Captions
    case 'track':
      return Layers2
    case 'clip':
      return Film
    case 'camera':
      return Video
    case 'annotation':
    case 'motion':
      return Spline
    default:
      return Clock3
  }
})
const time = computed(() => {
  const { start, end } = snapshot.value
  return start === end
    ? formatTimecode(start)
    : formatTimecode(start) + '–' + formatTimecode(end)
})
const title = computed(() => {
  const suffix = ' · ' + time.value
  return props.reference.label.endsWith(suffix)
    ? props.reference.label.slice(0, -suffix.length)
    : props.reference.label
})
const description = computed(() =>
  [
    reason.value || '定位到时间线',
    props.reference.label,
    snapshot.value.excerpt,
    snapshot.value.draft
      ? 'Agent 草稿 g' + snapshot.value.draft.generation
      : '工程 r' + snapshot.value.revision,
  ]
    .filter(Boolean)
    .join(' · '),
)
</script>
<template>
  <span class="timeline-attachment">
    <LinkButton
      type="button"
      class="timeline-reference"
      data-kind="timeline"
      :data-target="snapshot.target.kind"
      :aria-label="description"
      :title="description"
      :aria-disabled="Boolean(reason)"
      @mousedown.prevent
      @click.stop="workspace.revealTimelineReference(snapshot)"
    >
      <span v-if="asset" class="poster"
        ><AssetThumbnail
          :asset="asset"
          :session-id="snapshot.sessionId"
          :poster-time="snapshot.sourceIn"
          :poster-end="asset.kind === 'audio' ? snapshot.sourceOut : undefined"
      /></span>
      <span v-else-if="scene" class="poster"
        ><MotionImage
          :scene="scene"
          :frame="motionFrameAt(scene, snapshot.start) ?? scene.sourceInFrame"
          :width="96"
      /></span>
      <span v-else class="poster type-icon"
        ><component :is="icon" :size="16" aria-hidden="true"
      /></span>
      <span class="caption">
        <span class="label">{{ title }}</span>
        <span class="time">{{ time }}</span>
        <span v-if="snapshot.excerpt" class="excerpt">{{
          snapshot.excerpt
        }}</span>
        <span v-if="reason" class="excerpt">{{ reason }}</span>
      </span>
    </LinkButton>
    <IconButton
      v-if="removable"
      class="timeline-remove"
      size="xs"
      :label="'移除' + reference.label"
      @click.stop="emit('remove')"
      ><X :size="12"
    /></IconButton>
  </span>
</template>
<style scoped>
.timeline-attachment {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  align-items: center;
  background: rgb(var(--editor-panel));
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--r-sm);
}
.timeline-reference {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  align-items: center;
  gap: var(--space-1-5);
  padding: var(--space-1) var(--space-1-5);
  color: rgb(var(--editor-text));
  text-align: left;
}
.timeline-reference:hover:not(:disabled) {
  text-decoration: none;
  color: rgb(var(--editor-accent));
}
.timeline-reference[aria-disabled='true'] {
  color: rgb(var(--editor-muted));
  cursor: default;
}
.poster {
  width: 37px;
  height: 29px;
  flex: none;
  overflow: hidden;
  border-radius: var(--r-xs);
}
.type-icon {
  display: grid;
  place-items: center;
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}
.caption {
  min-width: 0;
  max-width: 146px;
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.label,
.time,
.excerpt {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.label {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
}
.time,
.excerpt {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.timeline-remove {
  align-self: flex-start;
  margin: var(--space-0-5);
}
</style>
