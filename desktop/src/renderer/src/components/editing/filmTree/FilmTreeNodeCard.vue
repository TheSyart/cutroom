<script setup lang="ts">
import { computed } from 'vue'
import { Film, PictureInPicture2, Play } from 'lucide-vue-next'
import type {
  ResolvedFilmStructureTree,
  ResolvedStructureChapter,
  ResolvedStructureScene,
} from '@emperor/core/editing'
import { formatTimecode } from '../editingViewModel'
import { useEditingWorkspace } from '../editingStore'
import EditorialPoster from '../EditorialPoster.vue'
import Button from '../../ui/Button.vue'
import type { FilmTreeFilmstrips } from './useFilmTreeFilmstrips'
import type { PipTargetPayload } from './types'

const props = defineProps<{
  node:
    | ResolvedFilmStructureTree
    | ResolvedStructureChapter
    | ResolvedStructureScene
  filmstrips: FilmTreeFilmstrips
  posterUrl?: string | null
  occupied: boolean
  pipActive: boolean
  bindViewport: (id: string, element: unknown) => void
}>()
const emit = defineEmits<{
  play: [seekTime?: number]
  'open-pip': [target: PipTargetPayload]
}>()
const workspace = useEditingWorkspace()
const project = workspace.displayProject
const preview = computed(() => {
  const node = props.node
  if ('totalDuration' in node) {
    return {
      kind: 'root',
      id: 'root',
      start: 0,
      end: node.totalDuration,
      label: '在成片总览节点就地播放全片',
      imageAlt: '成片主封面',
      placeholder: node.name,
      pipTitle: '成片总览 · ' + node.name,
      tag: '成片总览',
      stripTag: '总览 · 划帧',
      duration: formatTimecode(node.totalDuration),
      pipTestId: 'pip-trigger-root',
    }
  }
  const scene = 'anchor' in node
  const title = node.code + ' · ' + node.title
  return {
    kind: scene ? 'scene' : 'chapter',
    id: node.id,
    start: node.start,
    end: node.end,
    label: (scene ? '就地播放场景 ' : '播放 ') + node.code + ' ' + node.title,
    imageAlt: node.title,
    placeholder: title,
    pipTitle: title,
    tag: node.code,
    stripTag: scene ? node.code + ' · 划帧' : node.code,
    duration: scene
      ? node.status === 'empty'
        ? '已删空'
        : Math.max(0.1, node.duration).toFixed(1) + 's'
      : formatTimecode(node.duration),
    pipTestId: 'pip-trigger-' + (scene ? 'scene-' : 'chapter-') + node.id,
  }
})
const strip = computed(() => props.filmstrips.filmstrips.get(preview.value.id))
const hover = computed(() => props.filmstrips.scrubStates.get(preview.value.id))
const scrubbing = computed(() => hover.value?.active && !props.occupied)

function onPointerMove(event: PointerEvent) {
  const { node, filmstrips } = props
  const range =
    'totalDuration' in node
      ? filmstrips.rootFilmstripRange()
      : 'anchor' in node
        ? filmstrips.filmstripSourceRange(node)
        : node.sourceRange
  const { id, start, end } = preview.value
  filmstrips.onViewportPointerMove(event, id, start, end, range)
}
function playAtPointer(event: MouseEvent) {
  if (preview.value.kind !== 'root') event.stopPropagation()
  emit('play', hover.value?.active ? hover.value.time : undefined)
}
function onSpace(event: KeyboardEvent) {
  if (preview.value.kind !== 'root') return
  event.preventDefault()
  emit('play')
}
function openPip() {
  const { id, start, end, pipTitle } = preview.value
  emit('open-pip', { id, title: pipTitle, start, end })
}
</script>
<template>
  <article>
    <div
      :ref="(el) => bindViewport(preview.id, el)"
      class="node-viewport"
      :data-occupied="occupied || undefined"
      :data-scrubbing="hover?.active || undefined"
      role="button"
      tabindex="0"
      :aria-label="preview.label"
      @pointermove="onPointerMove"
      @pointerleave="filmstrips.onViewportPointerLeave(preview.id)"
      @click="playAtPointer"
      @keydown.enter.prevent="emit('play')"
      @keydown.space="onSpace"
    >
      <div
        v-if="strip"
        class="filmstrip-layer"
        :style="filmstrips.filmstripStyle(preview.id)"
      />
      <img
        v-else-if="posterUrl"
        class="viewport-still"
        :src="posterUrl"
        :alt="preview.imageAlt"
      />
      <EditorialPoster
        v-else-if="project"
        class="viewport-still"
        :project="project"
        :start="preview.start"
        :end="preview.end"
        :session-id="workspace.state.sessionId ?? ''"
        :draft="workspace.state.view === 'draft'"
      />
      <div v-else class="viewport-placeholder">
        <Film :size="preview.kind === 'root' ? 20 : 16" aria-hidden="true" />
        <span>{{ preview.placeholder }}</span>
      </div>
      <Button
        size="sm"
        variant="secondary"
        class="pip-corner-btn"
        :class="{ 'is-active': pipActive }"
        :data-testid="preview.pipTestId"
        @click.stop="openPip"
      >
        <PictureInPicture2 :size="12" aria-hidden="true" />
        画中画
      </Button>
      <div
        v-if="scrubbing"
        class="scrub-line"
        :style="{ transform: `translate3d(${hover!.linePx}px, 0, 0)` }"
        aria-hidden="true"
      />
      <div
        v-if="scrubbing"
        class="scrub-time-pill"
        :data-testid="
          preview.kind === 'scene'
            ? 'scene-scrub-pill-' + preview.id
            : undefined
        "
      >
        {{ formatTimecode(hover!.time) }}
        <template v-if="preview.kind === 'scene' && strip">
          · 帧 {{ hover!.frameIdx + 1 }}/{{ strip.frameCount }}</template
        >
      </div>
      <div v-if="!occupied" class="viewport-idle-overlay">
        <span class="play-badge" aria-hidden="true"><Play :size="14" /></span>
      </div>
      <div v-if="!occupied" class="viewport-badges">
        <span class="still-tag">{{
          strip ? preview.stripTag : preview.tag
        }}</span>
        <span class="still-dur">{{ preview.duration }}</span>
      </div>
      <div
        v-if="scrubbing && preview.kind !== 'chapter'"
        class="scrub-progress"
        aria-hidden="true"
      >
        <div
          class="scrub-progress-fill"
          :style="{ width: `${(hover!.ratio * 100).toFixed(1)}%` }"
        />
      </div>
    </div>
    <slot />
  </article>
</template>
<style scoped>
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
</style>
