<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronRight, Clapperboard, Play, Volume2 } from 'lucide-vue-next'
import type { ActionSound, VideoProject } from '@emperor/core/editing'
import { formatTimecode } from './editingViewModel'
import LinkButton from '../ui/LinkButton.vue'
import StructureSoundSolo from './StructureSoundSolo.vue'

const props = defineProps<{
  sounds: ActionSound[]
  project: VideoProject
  sessionId: string
  duration: number
}>()
const emit = defineEmits<{
  preview: [start: number, end: number]
  layout: []
}>()
const open = ref(false)
const first = computed(() => props.sounds[0])
const entries = computed(() =>
  props.sounds.flatMap((sound) => {
    const clip = props.project.clips.find((item) => item.id === sound.clipId)
    const asset = props.project.assets.find((item) => item.id === sound.assetId)
    return clip && asset ? [{ sound, clip, asset }] : []
  }),
)
function toggle() {
  open.value = !open.value
  emit('layout')
}
function offset(lead: number) {
  if (Math.abs(lead) < 0.0005) return '与动作同步'
  return (
    (lead > 0 ? '提前 ' : '滞后 ') + Number(Math.abs(lead).toFixed(3)) + ' 秒'
  )
}
function preview(sound: ActionSound) {
  const moment = sound.marker?.time ?? sound.start
  emit(
    'preview',
    Math.max(0, Math.min(moment, sound.start) - 1),
    Math.min(props.duration, Math.max(moment, sound.end) + 1),
  )
}
</script>

<template>
  <div
    v-if="first"
    class="action-branch"
    data-interactive-card
    :data-action-owner="first.reference?.objectId || first.clipId"
  >
    <LinkButton class="action-node" :aria-expanded="open" @click="toggle">
      <span class="eyebrow"
        ><Clapperboard />{{ first.marker ? '动作' : '场景音效' }}</span
      >
      <strong
        >{{
          first.marker?.name ||
          (first.status === 'missing' ? '原动作已失效' : '画外音效')
        }}
        <ChevronRight
      /></strong>
      <span
        >{{ formatTimecode(first.marker?.time ?? first.start) }} ·
        {{ sounds.length }} 处音效</span
      >
    </LinkButton>
    <div v-if="open" class="sound-list">
      <article
        v-for="{ sound, clip, asset } in entries"
        :key="clip.id"
        class="effect"
        :data-effect-clip="clip.id"
      >
        <span class="eyebrow"><Volume2 />动作音效</span>
        <strong>{{ asset.displayName }}</strong>
        <span
          >声起 {{ formatTimecode(sound.start)
          }}<template v-if="sound.leadSeconds != null">
            · {{ offset(sound.leadSeconds) }}</template
          ></span
        >
        <div class="actions">
          <StructureSoundSolo
            :session-id="sessionId"
            :clip="clip"
            :asset="asset"
            :start="sound.start"
            :end="sound.end"
            label="单听音效"
          />
          <LinkButton @click="preview(sound)"><Play />听前后关系</LinkButton>
        </div>
      </article>
    </div>
    <slot />
  </div>
</template>
<style scoped>
.action-branch,
.actions,
.eyebrow,
.action-node strong {
  display: flex;
  align-items: center;
}
.action-branch {
  gap: var(--space-8);
  width: max-content;
  align-items: flex-start;
}
.action-node,
.effect {
  box-sizing: border-box;
  width: 206px;
  padding: var(--space-3);
  border: 0.5px solid var(--hairline);
  border-radius: var(--r-lg);
  background: rgb(var(--surface-base));
  color: rgb(var(--text-1));
  display: grid;
  gap: var(--space-2);
  text-align: left;
  font: inherit;
}
.action-node {
  cursor: pointer;
}
.action-node strong {
  justify-content: space-between;
}
.action-node strong,
.effect strong {
  font-size: var(--fs-s);
  overflow-wrap: anywhere;
}
.action-node span,
.effect span {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}
.eyebrow,
.actions {
  gap: var(--space-2);
}
.action-branch svg {
  width: var(--icon-xs);
  height: var(--icon-xs);
}
.eyebrow svg {
  color: rgb(var(--editor-accent));
}
.sound-list {
  display: grid;
  gap: var(--space-3);
}
.effect {
  position: relative;
}
.effect::before {
  content: '';
  position: absolute;
  right: 100%;
  top: var(--space-6);
  width: var(--space-8);
  border-top: 0.5px solid var(--hairline);
}
.actions {
  flex-wrap: wrap;
}
.actions button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  background: rgb(var(--surface-base));
  color: rgb(var(--text-1));
  border: 0.5px solid var(--hairline);
  padding: var(--space-1);
  border-radius: var(--r-sm);
  font-size: var(--fs-xxs);
  cursor: pointer;
}
</style>
