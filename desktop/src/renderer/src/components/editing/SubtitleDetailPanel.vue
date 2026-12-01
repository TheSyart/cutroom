<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Pause, Play } from 'lucide-vue-next'
import type { SubtitleCue } from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import SubtitleStyleControls from './SubtitleStyleControls.vue'
import TextArea from '../ui/TextArea.vue'
import { useEditingWorkspace } from './editingStore'

const workspace = useEditingWorkspace()
const readOnly = workspace.readOnly
const cues = computed(() => workspace.layout.value.subtitles)

const mode = ref<'list' | 'style'>('list')
const list = ref<HTMLElement | null>(null)
const selected = computed(() =>
  cues.value.find((cue) => cue.id === workspace.state.selectedSubtitleId),
)
watch(
  () => workspace.state.subtitleRevealRequest,
  () => {
    mode.value = 'list'
  },
)
watch(
  [
    () => workspace.state.selectedSubtitleId,
    () => workspace.state.subtitleRevealRequest,
    mode,
  ],
  async ([id]) => {
    if (!id) return
    await nextTick()
    list.value
      ?.querySelector<HTMLElement>(`[data-subtitle-row="${CSS.escape(id)}"]`)
      ?.scrollIntoView?.({ block: 'nearest' })
  },
  { immediate: true },
)
function formatShortTime(seconds: number): string {
  const safe = Math.max(0, seconds)
  const mins = Math.floor(safe / 60)
  const secs = (safe % 60).toFixed(1).padStart(4, '0')
  return `${String(mins).padStart(2, '0')}:${secs}`
}

function isCuePlaying(cue: SubtitleCue): boolean {
  const t = workspace.state.playhead
  return workspace.state.playing && t >= cue.start - 0.05 && t <= cue.end + 0.05
}

function toggleAudition(cue: SubtitleCue): void {
  if (isCuePlaying(cue)) {
    workspace.state.playing = false
    workspace.state.auditionEnd = null
    return
  }
  workspace.selectSubtitle(cue.id)
  workspace.auditionRange(cue.start, cue.end)
}

function focusCue(cue: SubtitleCue): void {
  workspace.selectSubtitle(cue.id)
  if (!workspace.state.playing) {
    workspace.setPlayhead(cue.start)
  }
}

function commitText(cue: SubtitleCue, event: Event): void {
  if (readOnly.value) return
  const target = event.target as HTMLTextAreaElement
  const next = target.value.trim()
  if (!next) {
    target.value = cue.text
    return
  }
  if (next === cue.text) return
  void workspace
    .mutate({
      type: 'updateSubtitle',
      subtitleId: cue.id,
      text: next,
    })
    .catch(() => undefined)
}

function onTextKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    ;(event.target as HTMLTextAreaElement).blur()
  }
}
</script>

<template>
  <section class="subtitle-panel" aria-label="字幕详情">
    <header>
      <strong>字幕详情</strong><small>{{ cues.length }} 条</small>
    </header>
    <nav>
      <Button
        data-subtitle-mode="list"
        :aria-pressed="mode === 'list'"
        @click="mode = 'list'"
        >逐句编辑</Button
      ><Button
        data-subtitle-mode="style"
        :aria-pressed="mode === 'style'"
        @click="mode = 'style'"
        >文字样式</Button
      >
    </nav>
    <SubtitleStyleControls v-if="mode === 'style'" :cue="selected" />
    <div
      v-else
      ref="list"
      class="subtitle-list"
      data-testid="subtitle-detail-panel"
    >
      <p v-if="!cues.length" class="empty-hint">暂无可编辑的字幕条目。</p>
      <div
        v-for="cue in cues"
        :key="cue.id"
        class="sub-row"
        :class="{ selected: selected?.id === cue.id }"
        :data-subtitle-row="cue.id"
        :data-playing="isCuePlaying(cue) || undefined"
      >
        <Button
          size="sm"
          variant="ghost"
          class="sub-time"
          type="button"
          title="定位字幕"
          @click="workspace.selectSubtitle(cue.id, true)"
        >
          {{ formatShortTime(cue.start) }} – {{ formatShortTime(cue.end) }}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          class="audition-btn"
          :data-active="isCuePlaying(cue) || undefined"
          :aria-label="isCuePlaying(cue) ? '暂停试听' : '试听该段原声'"
          @click="toggleAudition(cue)"
        >
          <Pause v-if="isCuePlaying(cue)" :size="12" />
          <Play v-else :size="12" />
          <span>{{ isCuePlaying(cue) ? '暂停' : '试听' }}</span>
        </Button>
        <TextArea
          class="sub-input"
          :model-value="cue.text"
          :min-rows="Math.max(1, Math.ceil(cue.text.length / 26))"
          :max-rows="4"
          :disabled="readOnly"
          :aria-label="`编辑字幕 ${formatShortTime(cue.start)}`"
          @focus="focusCue(cue)"
          @change="commitText(cue, $event)"
          @keydown="onTextKeydown"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.subtitle-panel {
  height: 100%;
  min-width: 0;
  overflow: auto;
  padding: var(--space-4);
  color: rgb(var(--editor-text));
}
header,
nav {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}
header small {
  color: rgb(var(--editor-muted));
}
nav {
  background: rgb(var(--editor-panel-raised));
  padding: var(--space-1);
  border-radius: var(--r-sm);
}
nav button {
  flex: 1;
  justify-content: center;
}
nav button[aria-pressed='true'] {
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-accent));
}
.sub-input {
  grid-column: 1/-1;
}
.sub-time {
  justify-self: start;
  cursor: pointer;
}
.sub-row.selected {
  background: rgb(var(--editor-accent-soft) / 0.5);
}

.subtitle-list {
  display: flex;
  flex-direction: column;

  overflow-y: auto;
  margin: 0 calc(-1 * var(--space-2));
  padding: 0 var(--space-2);
}

.empty-hint {
  margin: var(--space-4) 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xs);
  text-align: center;
}

.sub-row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: var(--space-2-5);
  padding: var(--space-1-5) var(--space-2);
  border-bottom: 0.5px solid var(--stroke-1);
  border-radius: var(--r-sm);
  transition: background-color var(--motion-fast) ease;
}

.sub-row:last-child {
  border-bottom: 0;
}

.sub-row:hover {
  background: var(--surface-hover);
}

.sub-row[data-playing] {
  background: rgb(var(--editor-accent-soft) / 0.55);
}

.sub-time {
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  white-space: nowrap;
}

.audition-btn {
  height: 26px;
  padding: 0 var(--space-2);
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--radius-pill);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
}

.audition-btn:hover,
.audition-btn[data-active] {
  border-color: rgb(var(--editor-accent));
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}

.sub-input {
  padding: var(--space-1) var(--space-2);
  background: transparent;
  box-shadow: none;
  resize: none;
}

.sub-input:hover:not(:disabled) {
  background: rgb(var(--surface-raised) / 0.5);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.sub-input:focus {
  background: rgb(var(--surface-base));
  box-shadow: inset 0 0 0 1px rgb(var(--editor-accent));
}
</style>
