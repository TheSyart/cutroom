<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { TodoBoardPayload } from '@emperor/core/runtime-contract'
import Button from '../ui/Button.vue'
import { DsChevronDown, DsChevronRight } from '../icons/ds'

const props = withDefaults(
  defineProps<{
    board: TodoBoardPayload
    hasSubtitles?: boolean
    compactByDefault?: boolean
  }>(),
  {
    hasSubtitles: false,
    compactByDefault: true,
  },
)

const emit = defineEmits<{
  'open-subtitles': []
}>()

const manualExpanded = ref<boolean | null>(null)

watch(
  () => props.compactByDefault,
  () => {
    manualExpanded.value = null
  },
)

const expanded = computed(() =>
  manualExpanded.value !== null
    ? manualExpanded.value
    : !props.compactByDefault,
)

const steps = computed(() => props.board.todos)
const total = computed(() => steps.value.length)
const completedCount = computed(
  () => steps.value.filter((step) => step.status === 'completed').length,
)
const allDone = computed(
  () => total.value > 0 && completedCount.value === total.value,
)
const activeStep = computed(
  () =>
    steps.value.find((step) => step.status === 'in_progress') ??
    steps.value.find((step) => step.status === 'pending') ??
    steps.value[steps.value.length - 1] ??
    null,
)

function stripStepNumber(label: string): string {
  return label.replace(/^\s*\d+\s*[.·、-]\s*/, '')
}

function isCaptionsStep(step: { stage?: string; content: string }): boolean {
  return step.stage === 'captions' || /字幕/.test(step.content)
}

const captionsReady = computed(
  () =>
    props.hasSubtitles &&
    steps.value.some(
      (step) =>
        isCaptionsStep(step) &&
        (step.status === 'in_progress' || step.status === 'completed'),
    ),
)

const headerText = computed(() => {
  if (allDone.value) return props.board.title || '剪辑流程已完成'
  if (activeStep.value) return stripStepNumber(activeStep.value.content)
  return props.board.title || '剪辑流程进度'
})

const progressRatio = computed(() => {
  if (total.value === 0) return 0
  if (allDone.value) return 1
  const activeBonus = steps.value.some((step) => step.status === 'in_progress')
    ? 0.35
    : 0
  return Math.min(0.96, (completedCount.value + activeBonus) / total.value)
})

function toggle(): void {
  manualExpanded.value = !expanded.value
}
</script>

<template>
  <section
    class="todo-board"
    data-testid="editor-todo-board"
    :data-expanded="expanded || undefined"
  >
    <div class="todo-head" @click="toggle">
      <span
        class="todo-dot"
        :data-done="allDone || undefined"
        aria-hidden="true"
      />
      <span class="todo-title">{{ headerText }}</span>
      <Button
        v-if="!expanded && captionsReady"
        type="button"
        size="sm"
        variant="ghost"
        class="todo-sub-link"
        data-testid="todo-compact-subtitle-btn"
        @click.stop="emit('open-subtitles')"
      >
        字幕详情
      </Button>
      <span class="todo-count">{{ completedCount }}/{{ total }}</span>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        class="todo-chevron"
        :aria-expanded="expanded"
        aria-label="展开或收起剪辑进度"
        @click.stop="toggle"
      >
        <DsChevronDown v-if="expanded" :size="12" />
        <DsChevronRight v-else :size="12" />
      </Button>
    </div>

    <div class="todo-progress-line" aria-hidden="true">
      <div
        class="todo-progress-fill"
        :data-done="allDone || undefined"
        :style="{ transform: `scaleX(${progressRatio})` }"
      />
    </div>

    <p
      v-if="expanded && board.approach"
      class="todo-approach"
      data-testid="todo-approach-text"
    >
      思路：{{ board.approach }}
    </p>

    <ul v-if="expanded" class="todo-list">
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
  cursor: pointer;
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
  text-overflow: ellipsis;
  white-space: nowrap;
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
  text-overflow: ellipsis;
  white-space: nowrap;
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
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
