<script setup lang="ts">
/**
 * TakeoverSeat — occupies the composer seat while a control interaction is
 * waiting and renders the matching dsh takeover card (see activeTakeover).
 * Cards talk to the app context directly; the seat emits nothing. Keyed by
 * interaction id so per-card drafts / latches never leak to the next one.
 */
import { computed, nextTick, ref } from 'vue'
import type { ControlInteraction } from '../../../types'
import AppTransition from '../../motion/AppTransition.vue'
import LiquidGlassLayer from '../../ui/LiquidGlassLayer.vue'
import ApprovalPanel from './ApprovalPanel.vue'
import GrantPanel from './GrantPanel.vue'
import PlanReviewPanel from './PlanReviewPanel.vue'
import QuestionComposer from './QuestionComposer.vue'
import {
  activeTakeover,
  isTakeoverMinimized,
  restoreTakeover,
  TAKEOVER_WAITING_LABEL,
} from './takeoverModel'

const props = defineProps<{
  interaction: ControlInteraction | null
  sessionId?: string
}>()
const emit = defineEmits<{ settled: [id: string] }>()
const seat = ref<HTMLElement | null>(null)
function unfold(id: string) {
  restoreTakeover(id)
  void nextTick(() =>
    seat.value
      ?.querySelector<HTMLElement>(
        '.card [role="radio"][aria-checked="true"], .card [role="radio"], .card [role="checkbox"], .card textarea, .card',
      )
      ?.focus({ preventScroll: true }),
  )
}
const takeover = computed(() => activeTakeover(props.interaction))
/** Folded with Esc: one line above the composer until 展开. */
const folded = computed(() =>
  takeover.value ? isTakeoverMinimized(takeover.value.interaction.id) : false,
)
</script>

<template>
  <div v-if="takeover" ref="seat" class="takeover-seat">
    <AppTransition preset="materialize" origin="50% 100%" appear>
      <KeepAlive :key="takeover.interaction.id">
        <div
          v-if="takeover && folded"
          :key="`folded:${takeover.interaction.id}`"
          class="takeover-folded"
          data-glass-host=""
          role="status"
        >
          <LiquidGlassLayer preset="pill" :swell="false" />
          <span class="takeover-folded-label">{{
            TAKEOVER_WAITING_LABEL[takeover.kind]
          }}</span>
          <button
            type="button"
            class="takeover-folded-action"
            @click="unfold(takeover.interaction.id)"
          >
            展开
          </button>
        </div>
        <ApprovalPanel
          v-else-if="takeover?.kind === 'approval'"
          :key="`approval:${takeover.interaction.id}`"
          :interaction="takeover.interaction"
          :session-id="sessionId"
        />
        <GrantPanel
          v-else-if="takeover?.kind === 'grant'"
          :key="`grant:${takeover.interaction.id}`"
          :interaction="takeover.interaction"
          :session-id="sessionId"
        />
        <QuestionComposer
          v-else-if="takeover?.kind === 'question'"
          :key="`question:${takeover.interaction.id}`"
          @settled="emit('settled', $event)"
          :interaction="takeover.interaction"
          :session-id="sessionId"
        />
        <PlanReviewPanel
          v-else-if="takeover?.kind === 'plan'"
          :key="`plan:${takeover.interaction.id}`"
          :interaction="takeover.interaction"
          :session-id="sessionId"
        />
      </KeepAlive>
    </AppTransition>
  </div>
</template>

<style scoped>
.takeover-seat {
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.takeover-folded {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  max-width: 780px;
  margin: 0 auto var(--space-1-5);
  padding: var(--space-1) var(--space-4);
  border-radius: var(--r-full);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
}

.takeover-folded-label {
  flex: 1;
  min-width: 0;
}

.takeover-folded-action {
  flex: none;
  padding: var(--space-0-5) var(--space-2);
  border: none;
  border-radius: var(--radius-pill);
  background: rgb(var(--selector-fill));
  color: rgb(var(--text-1));
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  cursor: pointer;
}

.takeover-folded-action:hover {
  background: rgb(var(--surface-hover-solid));
}
</style>
