<script setup lang="ts">
/**
 * ExitPlanView — the finalized plan (markdown) with the review result
 * (replaces PlanCard): approved / keep planning (+ feedback) / cancelled,
 * plus an expand button to read long plans comfortably in an 840px modal.
 */
import { computed, ref } from 'vue'
import { Maximize2 } from 'lucide-vue-next'
import type { ToolChatData } from '../../../conversation/types'
import Button from '../../ui/Button.vue'
import Dot from '../../ui/Dot.vue'
import type { DotState } from '../../ui/dot'
import ConversationMarkdown from '../parts/ConversationMarkdown.vue'
import PlanReadModal from '../takeover/PlanReadModal.vue'
import {
  PLAN_OUTCOME_LABEL,
  planMarkdown,
  planOutcome,
  planTitle,
} from './toolModel'

const props = defineProps<{ data: ToolChatData }>()
const zoomOpen = ref(false)
const plan = computed(() => planMarkdown(props.data))
const heading = computed(() => planTitle(plan.value) || '计划书全文')
const outcome = computed(() => planOutcome(props.data))
const dot = computed<DotState>(() => {
  switch (outcome.value.outcome) {
    case 'approved':
      return 'ok'
    case 'waiting':
      return 'running'
    case 'failed':
      return 'error'
    default:
      return 'warn'
  }
})
</script>

<template>
  <div class="plan-view">
    <div class="plan-body">
      <ConversationMarkdown :text="plan" />
    </div>
    <div class="result" :data-outcome="outcome.outcome">
      <Dot :state="dot" />
      <span class="label">{{ PLAN_OUTCOME_LABEL[outcome.outcome] }}</span>
      <span v-if="outcome.feedback" class="feedback">{{
        outcome.feedback
      }}</span>
      <Button
        v-if="plan"
        size="sm"
        variant="ghost"
        class="zoom-link"
        data-action="plan-zoom-inline"
        @click="zoomOpen = true"
      >
        <template #icon><Maximize2 :size="14" /></template>
        放大阅读
      </Button>
    </div>
    <PlanReadModal
      v-model:open="zoomOpen"
      mode="readonly"
      :title="heading"
      :markdown="plan"
      :status-label="PLAN_OUTCOME_LABEL[outcome.outcome]"
      :status-dot="dot"
    />
  </div>
</template>

<style scoped>
.plan-view {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgb(var(--attention) / 0.35);
  border-radius: var(--radius-card);
  background: rgb(var(--surface-base));
}

.plan-body {
  max-height: 360px;
  padding: var(--space-4) var(--space-5);
  overflow-y: auto;
}

.plan-body :deep(.ds-md) {
  font-size: var(--fs-s);
  line-height: var(--lh-base);
}

.plan-body :deep(.ds-md h1) {
  font-size: var(--fs-md);
  line-height: var(--lh-md);
}

.result {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--stroke-2);
  background: rgb(var(--attention-soft));
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
}

.label {
  flex: none;
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.feedback {
  flex: 1;
  min-width: 0;
  color: rgb(var(--text-2));
  overflow-wrap: anywhere;
}

.zoom-link {
  margin-left: auto;
  flex: none;
}
</style>
