<script setup lang="ts">
import { computed } from 'vue'
import type { TodoBoardPayload } from '@emperor/core/runtime-contract'
import Button from '../ui/Button.vue'

const props = withDefaults(
  defineProps<{
    board: TodoBoardPayload
    hasSubtitles?: boolean
  }>(),
  {
    hasSubtitles: false,
  },
)

const emit = defineEmits<{
  'open-subtitles': []
}>()

const steps = computed(() => props.board.todos)
const total = computed(() => steps.value.length)
const completedCount = computed(
  () => steps.value.filter((step) => step.status === 'completed').length,
)
const allDone = computed(
  () => total.value > 0 && completedCount.value === total.value,
)
function stripStepNumber(label: string): string {
  return label.replace(/^\s*\d+\s*[.·、-]\s*/, '')
}

function isCaptionsStep(step: { stage?: string; content: string }): boolean {
  return step.stage === 'captions' || /字幕/.test(step.content)
}

const progressRatio = computed(() => {
  if (total.value === 0) return 0
  if (allDone.value) return 1
  const activeBonus = steps.value.some((step) => step.status === 'in_progress')
    ? 0.35
    : 0
  return Math.min(0.96, (completedCount.value + activeBonus) / total.value)
})
</script>

<template>
  <section
    class="todo-board"
    data-testid="editor-todo-board"
    aria-label="本次任务 Todo"
  >
    <div class="todo-head">
      <span
        class="todo-dot"
        :data-done="allDone || undefined"
        aria-hidden="true"
      />
      <span class="todo-title">{{ board.title || '本次任务' }}</span>
      <span class="todo-count">{{ completedCount }}/{{ total }}</span>
    </div>

    <div class="todo-progress-line" aria-hidden="true">
      <div
        class="todo-progress-fill"
        :data-done="allDone || undefined"
        :style="{ transform: `scaleX(${progressRatio})` }"
      />
    </div>

    <p
      v-if="board.approach"
      class="todo-approach"
      data-testid="todo-approach-text"
    >
      思路：{{ board.approach }}
    </p>

    <ul class="todo-list">
      <li
        v-for="(step, idx) in steps"
        :key="`${idx}-${step.content}`"
        class="todo-item"
        :data-status="step.status"
      >
        <span class="step-mark" aria-hidden="true">{{
          step.status === 'completed'
            ? '✓'
            : step.status === 'in_progress'
              ? '●'
              : '○'
        }}</span>
        <span class="step-name">{{ stripStepNumber(step.content) }}</span>
        <Button
          v-if="
            hasSubtitles &&
            isCaptionsStep(step) &&
            (step.status === 'in_progress' || step.status === 'completed')
          "
          type="button"
          size="sm"
          variant="ghost"
          class="todo-sub-link"
          data-testid="todo-step-subtitle-btn"
          @click.stop="emit('open-subtitles')"
        >
          查看字幕
        </Button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.todo-board {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  padding: var(--space-2) var(--space-3);
}

.todo-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);

  user-select: none;
}

.todo-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: var(--radius-pill);
  background: rgb(var(--editor-accent));
}

.todo-dot[data-done] {
  background: rgb(var(--ok));
}

.todo-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;

  overflow-wrap: anywhere;
  color: rgb(var(--text-1));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}

.todo-sub-link {
  flex: none;
  height: 20px;
  padding: 0 var(--space-2);
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-raised));
  color: rgb(var(--editor-accent));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
}

.todo-sub-link:hover {
  border-color: rgb(var(--editor-accent) / 0.6);
  background: rgb(var(--editor-accent-soft));
}

.todo-count {
  flex: none;
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.todo-chevron {
  width: 18px;
  height: 18px;
  min-width: 18px;
  padding: 0;
  border-radius: var(--r-xs);
  color: rgb(var(--text-3));
}

.todo-progress-line {
  height: 2px;
  border-radius: var(--radius-pill);
  background: var(--stroke-1);
  overflow: hidden;
}

.todo-progress-fill {
  width: 100%;
  height: 100%;
  background: rgb(var(--editor-accent));
  transform-origin: left center;
  transition: transform var(--motion-base) ease;
}

.todo-progress-fill[data-done] {
  background: rgb(var(--ok));
}

.todo-approach {
  margin: 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  line-height: 1.45;
}

.todo-approach[data-collapsed] {
  overflow: hidden;

  overflow-wrap: anywhere;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  margin: var(--space-0-5) 0 0;
  padding: var(--space-1) 0 0;
  border-top: 0.5px solid var(--stroke-1);
  list-style: none;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  min-height: 22px;
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
}

.todo-item[data-status='pending'] {
  color: rgb(var(--text-3));
}

.todo-item[data-status='in_progress'] {
  color: rgb(var(--text-1));
  font-weight: var(--weight-medium);
}

.step-mark {
  flex: none;
  width: 12px;
  text-align: center;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
}

.todo-item[data-status='completed'] .step-mark {
  color: rgb(var(--ok));
}

.todo-item[data-status='in_progress'] .step-mark {
  color: rgb(var(--editor-accent));
}

.step-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;

  overflow-wrap: anywhere;
}
</style>
