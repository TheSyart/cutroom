<script setup lang="ts">
/**
 * ToolCallRow — one 28px line `[icon] 标题 · 摘要` (UI-S03): icon 14 text-3,
 * title 13 text-2, summary 13 text-3; the icon crossfades to a chevron on
 * hover; running plays the glare sweep; error / interrupted swap the icon
 * for a Dot and an error row's summary is the failure's first line in the
 * danger color. The expanded body (indented 22px like a thinking body) is
 * the registry's tool view with a hover-revealed Inspect pill that jumps to
 * the trajectory — only while 显示轨迹 is on (UI-S09). A `preparing` row
 * (DSH-23) is the call the model is still writing: the arguments parsed so
 * far and 「准备中」, nothing to expand.
 *
 * Props: data (tool node data), agent?, preparing?. Emits via chat context:
 * inspect(callId).
 */
import { computed, ref } from 'vue'
import { Maximize2 } from 'lucide-vue-next'
import { useUiPreferences } from '../../../composables/useUiPreferences'
import type { ToolChatData } from '../../../conversation/types'
import { DsInspect } from '../../icons/ds'
import Button from '../../ui/Button.vue'
import DisclosureRow from '../../ui/DisclosureRow.vue'
import Dot from '../../ui/Dot.vue'
import type { DotState } from '../../ui/dot'
import { useChatContext, useExpansion } from '../chatContext'
import { narrativeReceipt } from '../takeover/narrativeModel'
import PlanReadModal from '../takeover/PlanReadModal.vue'
import { TOOL_BODIES } from '../tools/bodies'
import { isCutroomTool, toolView } from '../tools/registry'
import {
  PLAN_OUTCOME_LABEL,
  errorSummary,
  metaOf,
  planMarkdown,
  planOutcome,
  planTitle,
  toolReceiptInfo,
  toolRowState,
} from '../tools/toolModel'

const props = withDefaults(
  defineProps<{ data: ToolChatData; preparing?: boolean }>(),
  { preparing: false },
)
const { actions, editorTask } = useChatContext()
const { preferences } = useUiPreferences()

/** Bodies that only render result material (nothing to show while running). */
const RESULT_ONLY = new Set(['skill'])

const structuralQuestion = computed(() =>
  props.data.question?.questions.find(
    (q) => q.id === 'narrative-structure' && q.narrativeReview,
  ),
)
const receipt = computed(() =>
  structuralQuestion.value
    ? narrativeReceipt(
        props.data.question?.answers?.[structuralQuestion.value.id],
        props.data.question?.outcome,
      )
    : undefined,
)
const declined = computed(
  () =>
    !!receipt.value &&
    props.data.result?.error?.code?.toLowerCase() ===
      'narrative_review_declined',
)
const view = computed(() =>
  toolView(structuralQuestion.value ? 'ask_user_question' : props.data.name),
)
const state = computed(() => {
  if (declined.value) return 'ok'
  const outcome = toolRowState(props.data)
  if (!isCutroomTool(props.data.name))
    return outcome === 'error' ? 'error' : 'archived'
  return props.preparing ? 'preparing' : outcome
})
const title = computed(() =>
  structuralQuestion.value ? '结构剪辑确认' : view.value.title(props.data),
)
const coverLink = computed(() => {
  const id = props.data.name === 'video_cover' && metaOf(props.data)?.coverSetId
  return typeof id === 'string' &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)
    ? '#ve-cover-' + id
    : undefined
})
const failure = computed(() =>
  declined.value ? null : errorSummary(props.data),
)
const receiptInfo = computed(() => toolReceiptInfo(props.data))
const summary = computed(
  () => failure.value ?? receipt.value ?? view.value.summary(props.data),
)
function requestReadOnlyReconcile(): void {
  const opSuffix = receiptInfo.value?.operationId
    ? `（操作标识 ${receiptInfo.value.operationId}）`
    : ''
  actions.editMessage(
    `请先只读回读工程当前状态与操作回执${opSuffix}，核对刚才的「${title.value}」是否已生效，不要自动重发写入。`,
  )
}
const expandable = computed(
  () =>
    !props.preparing &&
    !(props.data.status === 'running' && RESULT_ONLY.has(view.value.body)),
)
/** The trajectory holds the full arguments only when it is shown (UI-S09). */
const truncatedNote = computed(() =>
  preferences.value.showTrajectory
    ? '参数过长，已截断显示；在轨迹中查看完整内容'
    : '参数过长，已截断显示',
)
const open = useExpansion(
  () => `tool:${props.data.callId}`,
  () =>
    !!editorTask?.().enabled &&
    view.value.body === 'ask' &&
    props.data.status !== 'running',
)
const planZoomOpen = ref(false)
const isPlanRow = computed(() => view.value.body === 'plan')
const planText = computed(() =>
  isPlanRow.value ? planMarkdown(props.data) : '',
)
const planHeading = computed(
  () => planTitle(planText.value) || title.value || '计划书全文',
)
const planState = computed(() => planOutcome(props.data))
const planDot = computed<DotState>(() => {
  switch (planState.value.outcome) {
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
const body = computed(() => TOOL_BODIES[view.value.body])
const stateLabel = computed(() => {
  switch (state.value) {
    case 'archived':
      return '历史记录'
    case 'preparing':
      return '准备中'
    case 'running':
      return '运行中'
    case 'error':
      return '失败'
    case 'stopped':
      return '已中断'
    default:
      return ''
  }
})
</script>

<template>
  <div
    class="tool-row"
    :data-state="state"
    :data-tool="data.name"
    :data-call-id="data.callId"
    :data-preparing="preparing || undefined"
  >
    <span v-if="stateLabel && !preparing" class="sr-only">{{
      stateLabel
    }}</span>
    <DisclosureRow
      v-model:open="open"
      :title="title"
      :expandable="expandable"
      :running="state === 'running' || state === 'preparing'"
      :tone="failure !== null ? 'error' : 'default'"
    >
      <template #icon>
        <Dot v-if="state === 'error'" state="error" />
        <Dot v-else-if="state === 'stopped'" state="warn" />
        <component :is="view.icon" v-else :size="14" />
      </template>
      <template v-if="summary" #summary>
        <span class="summary-line">
          <span class="summary-text">{{ summary }}</span>
        </span>
      </template>
      <template
        v-if="preparing || coverLink || (isPlanRow && planText) || receiptInfo"
        #trailing
      >
        <span v-if="preparing" class="preparing ds-shimmer" data-tone="neutral"
          >准备中</span
        >
        <a v-else-if="coverLink" :href="coverLink" class="cover-result-link"
          >查看封面</a
        >
        <Button
          v-else-if="isPlanRow && planText"
          size="sm"
          variant="ghost"
          class="plan-zoom-btn"
          data-action="plan-row-zoom"
          @click="planZoomOpen = true"
        >
          <template #icon><Maximize2 :size="14" /></template>
          放大阅读
        </Button>
        <span v-else-if="receiptInfo" class="receipt-trailing">
          <span
            class="receipt-badge"
            :data-status="receiptInfo.status"
            data-testid="tool-receipt-badge"
          >
            {{ receiptInfo.badgeLabel }}
          </span>
          <Button
            v-if="receiptInfo.status === 'needs_reconcile'"
            size="sm"
            variant="ghost"
            class="reconcile-btn"
            data-action="tool-reconcile-check"
            @click.stop="requestReadOnlyReconcile"
          >
            回读核对
          </Button>
        </span>
      </template>
      <div class="body-wrap">
        <div v-if="data.argsTruncated" class="truncated-note">
          {{ truncatedNote }}
        </div>
        <div
          v-if="receiptInfo?.mediaNotice"
          class="receipt-note"
          data-testid="tool-receipt-media-note"
        >
          {{ receiptInfo.mediaNotice }}
        </div>
        <component :is="body" :data="data" />
        <button
          v-if="preferences.showTrajectory"
          type="button"
          class="inspect"
          @click="actions.inspect(data.callId)"
        >
          <DsInspect :size="12" />
          查看
        </button>
      </div>
    </DisclosureRow>
    <PlanReadModal
      v-if="isPlanRow && planText"
      v-model:open="planZoomOpen"
      mode="readonly"
      :title="planHeading"
      :markdown="planText"
      :status-label="PLAN_OUTCOME_LABEL[planState.outcome]"
      :status-dot="planDot"
    />
  </div>
</template>

<style scoped>
.cover-result-link {
  color: rgb(var(--editor-accent));
  white-space: nowrap;
}
.tool-row {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.summary-line {
  display: flex;
  min-width: 0;
}

.summary-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.body-wrap {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: var(--space-1) 0 var(--space-0-5);
  min-width: 0;
}

.truncated-note,
.receipt-note {
  margin-bottom: var(--space-1);
  font: var(--type-caption) var(--font-sans);
  color: rgb(var(--text-3));
}

.receipt-trailing {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  flex-shrink: 0;
}

.receipt-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px var(--space-1-5);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-base));
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
  line-height: 16px;
  white-space: nowrap;
}

.receipt-badge[data-status='needs_reconcile'],
.receipt-badge[data-status='id_conflict'] {
  color: rgb(var(--text-1));
  box-shadow: inset 0 0 0 0.5px rgb(var(--text-2));
}

.reconcile-btn {
  font-size: var(--fs-xxxs);
  white-space: nowrap;
}

.preparing {
  font: var(--type-caption) var(--font-sans);
}

.inspect {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: var(--space-1);
  margin: var(--space-1) 0 var(--space-0-5);
  padding: var(--space-0-5) var(--space-2);
  border: 1px solid var(--stroke-2);
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-base));
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
  line-height: 16px;
  cursor: pointer;
  opacity: 0;
  transition: opacity var(--motion-fast) ease;
}

.tool-row:hover .inspect,
.inspect:focus-visible {
  opacity: 1;
}

.inspect:hover {
  background: var(--surface-hover-solid);
  color: rgb(var(--text-1));
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
