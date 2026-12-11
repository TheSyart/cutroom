<script setup lang="ts">
/**
 * QuestionComposer — dsh composer takeover for a pending `ask_user_question`
 * (non-permission ask). One question per page: numbered options (checkboxes
 * for multi_select), an inline free-form "其他" row, a pager when there is
 * more than one question, and ignore / continue actions. The profile
 * onboarding ask swaps "忽略" for "稍后再说" and adds "不再提醒".
 *
 * Keyboard: 1-9 pick an option (outside the text field), Enter continues or
 * submits, Shift+Enter breaks a line in the text field, Esc folds the card
 * (cancelling needs the explicit button).
 */
import { questionNarrative } from './narrativeModel'
import NarrativeReviewCard from './NarrativeReviewCard.vue'
import { Maximize2 } from 'lucide-vue-next'
import { foldOnEscape, minimizeTakeover } from './takeoverModel'
import { computed, nextTick, onActivated, reactive, ref, watch } from 'vue'
import type { ControlInteraction, ControlQuestion } from '../../../types'
import { useAppContext } from '../../../composables/useAppContext'
import MarkdownBlock from '../../chat/MarkdownBlock.vue'
import Button from '../../ui/Button.vue'
import IconButton from '../../ui/IconButton.vue'
import LiquidGlassLayer from '../../ui/LiquidGlassLayer.vue'
import Modal from '../../ui/Modal.vue'
import {
  DsCheck,
  DsChevronDown,
  DsChevronLeft,
  DsChevronRight,
} from '../../icons/ds'
import {
  allAskQuestionsAnswered,
  askFreeformPresentation,
  askOptionActive,
  askQuestionCanContinue,
  askSubmitLabel,
  ensureAskDraft,
  seedAskDrafts,
  splitQuestionPrompt,
  toggleAskOption,
  toPlainAskAnswers,
  type AskAnswerDraft,
  type AskAnswerDrafts,
} from './questionModel'

const props = defineProps<{
  interaction: ControlInteraction
  sessionId?: string
}>()
const emit = defineEmits<{ settled: [id: string] }>()
const ctx = useAppContext()

const drafts = reactive<AskAnswerDrafts>({})
const index = ref(0)
const busy = ref(false)
const feedback = ref('')
const composing = ref(false)
const detailOpen = ref(false)
const root = ref<HTMLElement | null>(null)

const questions = computed(() => props.interaction.questions || [])
const total = computed(() => questions.value.length)
const question = computed<ControlQuestion | null>(
  () => questions.value[index.value] || null,
)
const narrative = computed(() => questionNarrative(question.value))
const promptParts = computed(() =>
  splitQuestionPrompt(question.value?.question || ''),
)
const detailModalTitle = computed(() => {
  const header = question.value?.header?.trim()
  const headline = promptParts.value.headline
  if (header && headline) return `${header} · ${headline}`
  return headline || header || '方案详情'
})
const draft = computed<AskAnswerDraft>(() =>
  question.value
    ? ensureAskDraft(drafts, question.value.id)
    : { choice: '', freeform: '' },
)
const hasOptions = computed(() => (question.value?.options.length || 0) > 0)
const multi = computed(() => question.value?.multi_select === true)
const isLast = computed(() => index.value >= total.value - 1)
const canContinue = computed(() => askQuestionCanContinue(draft.value))
const canSubmit = computed(() =>
  allAskQuestionsAnswered(questions.value, drafts),
)
const primaryDisabled = computed(
  () => busy.value || !canContinue.value || (isLast.value && !canSubmit.value),
)
const submitLabel = computed(() => askSubmitLabel(index.value, total.value))
const freeform = askFreeformPresentation(false)
const mirror = computed(() => `${draft.value.freeform || ''}\n`)
const selectedCount = computed(() => {
  if (!question.value) return 0
  if (multi.value) return (draft.value.selected || []).length
  return draft.value.choice?.trim() ? 1 : 0
})
const modeLabel = computed(() => {
  if (multi.value)
    return selectedCount.value > 0
      ? `多选 · 已选 ${selectedCount.value} 项`
      : '可多选'
  return hasOptions.value ? '单选' : '自定义回答'
})
const selectionHint = computed(() => {
  const hasCustom = Boolean(draft.value.freeform?.trim())
  if (selectedCount.value > 0 && hasCustom)
    return `已选 ${selectedCount.value} 项 + 自定义补充`
  if (selectedCount.value > 0) return `已选 ${selectedCount.value} 项`
  if (hasCustom) return '使用自定义内容回答'
  return '请选择或输入回答'
})
const titleId = computed(
  () => `takeover-question-${props.interaction.id}-${index.value}`,
)

watch(
  () => props.interaction.id,
  () => {
    seedAskDrafts(drafts, props.interaction)
    index.value = 0
    busy.value = false
    detailOpen.value = false
    feedback.value = ''
  },
  { immediate: true },
)

watch(index, () => {
  detailOpen.value = false
})

watch(total, (count) => {
  if (index.value >= count) index.value = Math.max(0, count - 1)
})

onActivated(() => {
  // A restored card receives focus after the user's explicit 展开 action.
  void nextTick(() => {
    if (document.activeElement && document.activeElement !== document.body)
      return
    root.value?.focus({ preventScroll: true })
  })
})

function choose(option: ControlQuestion['options'][number]) {
  if (!question.value || busy.value) return
  toggleAskOption(draft.value, question.value, option)
}

async function decideNarrative(optionId: 'approve' | 'revise', custom: string) {
  if (!question.value || busy.value) return
  const option = question.value.options.find((o) => o.id === optionId)
  if (!option) return
  draft.value.choice = option.label
  draft.value.selectedOptionIds = [optionId]
  draft.value.freeform = custom
  await submitOrNext()
}

function go(delta: number) {
  const next = index.value + delta
  if (next < 0 || next >= total.value) return
  if (delta > 0 && !canContinue.value) return
  index.value = next
}

async function submitOrNext() {
  if (!question.value || busy.value || !canContinue.value) return
  if (!isLast.value) {
    index.value += 1
    return
  }
  if (!canSubmit.value) return
  busy.value = true
  feedback.value = ''
  const id = props.interaction.id
  const ok = await Promise.resolve(
    ctx.sendInteractionAnswer(
      id,
      toPlainAskAnswers(questions.value, drafts),
      props.sessionId,
    ),
  ).catch(() => false)
  if (ok && id === props.interaction.id) emit('settled', id)
  if (!ok && id === props.interaction.id) {
    busy.value = false
    feedback.value = '答复未提交，已保留你的选择。请重试。'
  }
}

async function cancel() {
  if (busy.value) return
  busy.value = true
  const id = props.interaction.id
  const ok = await Promise.resolve(
    ctx.cancelInteraction(id, props.sessionId),
  ).catch(() => false)
  if (ok && id === props.interaction.id) emit('settled', id)
  if (!ok && id === props.interaction.id) {
    busy.value = false
    feedback.value = '未能忽略这道题，请重试。'
  }
}

function onInput(event: Event) {
  draft.value.freeform = (event.target as HTMLTextAreaElement).value
}

function isComposing(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229
}

function onKeydown(event: KeyboardEvent) {
  if (detailOpen.value || composing.value || isComposing(event) || busy.value)
    return
  if (event.key === 'Escape') {
    foldOnEscape(event, props.interaction.id)
    return
  }
  const target = event.target as HTMLElement | null
  const inField = target?.tagName === 'TEXTAREA'
  if (event.key === 'Enter') {
    if (event.shiftKey || isComposing(event)) return
    // A focused button handles Enter itself (native click).
    if (!inField && target?.tagName === 'BUTTON') return
    event.preventDefault()
    submitOrNext()
    return
  }
  if (inField || event.metaKey || event.ctrlKey || event.altKey) return
  if (
    !multi.value &&
    question.value?.options.length &&
    ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Home', 'End'].includes(
      event.key,
    ) &&
    (target === root.value || target?.closest('[role="radio"]'))
  ) {
    event.preventDefault()
    const radios = Array.from(
      root.value?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? [],
    )
    const current = radios.indexOf(target as HTMLButtonElement)
    const previous = event.key === 'ArrowUp' || event.key === 'ArrowLeft'
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? radios.length - 1
          : (current + (previous ? -1 : 1) + radios.length) % radios.length
    if (
      !askOptionActive(
        draft.value,
        question.value,
        question.value.options[next]!,
      )
    )
      choose(question.value.options[next]!)
    radios[next]?.focus()
    return
  }
  if (/^[1-9]$/.test(event.key) && question.value) {
    const option = question.value.options[Number(event.key) - 1]
    if (!option) return
    event.preventDefault()
    choose(option)
  }
}
</script>

<template>
  <div class="frame" data-takeover="question">
    <NarrativeReviewCard
      v-if="narrative"
      :key="interaction.id"
      :review="narrative"
      :session-id="sessionId"
      :busy="busy"
      :failure="feedback"
      @decide="decideNarrative"
      @fold="minimizeTakeover(interaction.id)"
      @keydown.esc.stop="minimizeTakeover(interaction.id)"
    />
    <section
      v-else-if="question"
      ref="root"
      class="card"
      data-glass-host=""
      :aria-busy="busy"
      :aria-labelledby="titleId"
      tabindex="-1"
      @keydown="onKeydown"
    >
      <LiquidGlassLayer preset="card" :live="true" />
      <header class="header">
        <div class="heading">
          <div class="eyebrow">
            <span v-if="question.header" class="eyebrow-text">{{
              question.header
            }}</span>
            <span class="mode-badge" :data-multi="multi || undefined">{{
              modeLabel
            }}</span>
          </div>
          <h2 :id="titleId" class="title">{{ promptParts.headline }}</h2>
        </div>
        <div class="header-actions">
          <Button
            v-if="promptParts.detail"
            variant="ghost"
            size="sm"
            class="expand-btn"
            data-action="expand-question-detail"
            :disabled="busy"
            @click="detailOpen = true"
          >
            <Maximize2 :size="12" aria-hidden="true" />
            <span>放大阅读</span>
          </Button>
          <IconButton
            shape="circle"
            label="收起（Esc）"
            class="small-icon"
            @click="minimizeTakeover(interaction.id)"
            ><DsChevronDown :size="14"
          /></IconButton>
        </div>
      </header>

      <template v-if="question">
        <div class="body">
          <div
            v-if="promptParts.detail"
            class="detail-box"
            data-testid="question-detail-box"
          >
            <div class="detail-preview">
              <MarkdownBlock :content="promptParts.detail" />
            </div>
          </div>

          <div
            v-if="hasOptions"
            class="options"
            :role="multi ? 'group' : 'radiogroup'"
            :aria-labelledby="titleId"
          >
            <button
              v-for="(option, optionIndex) in question.options"
              :key="option.id ?? option.label"
              type="button"
              class="option"
              :data-selected="
                askOptionActive(draft, question, option) || undefined
              "
              :tabindex="
                multi ||
                askOptionActive(draft, question, option) ||
                (!selectedCount && optionIndex === 0)
                  ? 0
                  : -1
              "
              :role="multi ? 'checkbox' : 'radio'"
              :aria-checked="askOptionActive(draft, question, option)"
              :disabled="busy"
              @click="choose(option)"
            >
              <span
                v-if="multi"
                class="checkbox"
                :data-checked="
                  askOptionActive(draft, question, option) || undefined
                "
                aria-hidden="true"
              >
                <DsCheck
                  v-if="askOptionActive(draft, question, option)"
                  :size="12"
                />
              </span>
              <span
                v-else
                class="number"
                :data-active="
                  askOptionActive(draft, question, option) || undefined
                "
                >{{ optionIndex + 1 }}</span
              >
              <span class="option-line">
                <span class="option-label">{{ option.label }}</span>
                <span v-if="option.description" class="description">{{
                  option.description
                }}</span>
              </span>
            </button>
          </div>

          <div
            class="custom-box"
            :data-compact="
              (hasOptions && !Boolean(draft.freeform?.trim())) || undefined
            "
            :data-active="Boolean(draft.freeform?.trim()) || undefined"
          >
            <div
              v-if="!hasOptions || Boolean(draft.freeform?.trim())"
              class="custom-header"
            >
              <span>{{ hasOptions ? freeform.label : '你的回答' }}</span>
              <span>Enter 提交</span>
            </div>
            <div class="field">
              <div class="field-mirror" aria-hidden="true" v-text="mirror" />
              <textarea
                class="field-input"
                rows="1"
                :data-autofocus="!hasOptions ? '' : undefined"
                :value="draft.freeform"
                :placeholder="freeform.placeholder"
                :aria-label="freeform.label"
                :disabled="busy"
                @compositionstart="composing = true"
                @compositionend="composing = false"
                @input="onInput"
              />
            </div>
          </div>
        </div>

        <p v-if="feedback" class="answer-error" role="alert">{{ feedback }}</p>
        <footer class="footer">
          <div v-if="total > 1" class="pager">
            <IconButton
              shape="circle"
              label="上一题"
              class="small-icon"
              :disabled="index === 0 || busy"
              @click="go(-1)"
            >
              <DsChevronLeft :size="14" />
            </IconButton>
            <span class="progress">{{ index + 1 }} / {{ total }}</span>
            <IconButton
              shape="circle"
              label="下一题"
              class="small-icon"
              :disabled="isLast || !canContinue || busy"
              @click="go(1)"
            >
              <DsChevronRight :size="14" />
            </IconButton>
          </div>
          <span v-else class="selection-hint">{{ selectionHint }}</span>
          <div class="footer-actions">
            <Button variant="ghost" :disabled="busy" @click="cancel">
              忽略
            </Button>
            <Button
              variant="primary"
              data-action="submit"
              :disabled="primaryDisabled"
              @click="submitOrNext"
            >
              {{ busy ? '提交中…' : submitLabel }}
            </Button>
          </div>
        </footer>
      </template>
    </section>

    <Modal
      v-if="promptParts.detail"
      v-model:open="detailOpen"
      :width="760"
      :title="detailModalTitle"
    >
      <div class="detail-modal-body" data-testid="question-detail-modal-body">
        <MarkdownBlock :content="promptParts.detail" />
      </div>
      <template #footer>
        <div class="detail-modal-footer">
          <Button variant="primary" @click="detailOpen = false">
            返回选择回答
          </Button>
        </div>
      </template>
    </Modal>
  </div>
</template>

<style scoped>
.frame {
  display: flex;
  justify-content: center;
  padding: var(--space-1-5) calc(var(--composer-side-clearance, 16px) + 16px)
    var(--space-2-5);
}

.card {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: var(--chat-content-width, 748px);
  padding: 0 0 var(--space-2-5);
  border: 1px solid var(--stroke-2);
  border-radius: var(--radius-takeover);
  background: rgb(var(--input-major));
  box-shadow: var(--shadow-lv2);
  color: rgb(var(--text-1));
  overflow: hidden;
  outline: none;
}

.card,
.card * {
  box-sizing: border-box;
}

.card[data-minimized] {
  max-height: none;
}

.card[data-minimized] .header {
  padding-bottom: var(--space-3-5);
}

.header {
  max-height: 40%;
  overflow-y: auto;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2-5);
  flex-shrink: 0;
  padding: var(--space-3-5) var(--space-3-5) var(--space-2) var(--space-4);
}

.heading {
  min-width: 0;
  flex: 1;
}

.eyebrow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1-5);
  margin-bottom: var(--space-1);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  line-height: 16px;
}

.eyebrow-text {
  font-weight: var(--weight-medium);
}

.mode-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px var(--space-2);
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-selected));
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  line-height: 16px;
}

.mode-badge[data-multi] {
  border-color: rgb(var(--accent) / 0.35);
  background: rgb(var(--accent-soft));
  color: rgb(var(--accent));
}

.title {
  margin: 0;
  font-size: var(--fs-s);
  line-height: var(--lh-s);
  font-weight: var(--weight-semibold);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  flex-shrink: 0;
}

.expand-btn {
  height: 24px;
  padding: 0 var(--space-2);
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
}

.expand-btn:hover:not(:disabled) {
  border-color: rgb(var(--accent) / 0.5);
  color: rgb(var(--accent));
}

.header-actions .small-icon,
.pager .small-icon {
  width: 24px;
  height: 24px;
  color: rgb(var(--text-3));
}

.body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.body > * {
  flex-shrink: 0;
}
.answer-error {
  margin: var(--space-1) var(--space-3);
  color: rgb(var(--text-1));
  font: var(--font-xs);
}
.detail-box {
  flex-shrink: 0;
  margin: 0 var(--space-3) var(--space-1);
  padding: var(--space-2) var(--space-2-5);
  border: 0.5px solid var(--stroke-1);
  border-radius: var(--radius-card);
  background: rgb(var(--surface-raised));
}

.detail-preview {
  max-height: 5.4em;
  overflow: hidden;
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  color: rgb(var(--text-2));
}

.detail-modal-body {
  min-height: 160px;
  max-height: 62vh;
  overflow-y: auto;
  padding-right: var(--space-1);
  font-size: var(--fs-s);
  line-height: 1.7;
}

.detail-modal-footer {
  display: flex;
  justify-content: flex-end;
  width: 100%;
}

.options {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin: var(--space-1) 0 0;
  padding: var(--space-1) var(--space-3);
}

.option {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  width: 100%;
  min-height: 40px;
  flex-shrink: 0;
  padding: var(--space-2) var(--space-3) var(--space-2) var(--space-2);
  border: 0.5px solid var(--stroke-1);
  border-radius: var(--radius-card);
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--motion-fast) ease,
    border-color var(--motion-fast) ease;
}

.option:disabled {
  cursor: default;
}

.option:hover:not(:disabled) {
  background: var(--surface-hover);
  border-color: var(--stroke-2);
}

.option[data-selected] {
  background: rgb(var(--accent-soft) / 0.78);
  border-color: rgb(var(--accent) / 0.55);
}

.option:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px rgb(var(--focus-ring) / 0.5);
}

.number {
  display: grid;
  place-items: center;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  margin-top: var(--space-0-5);
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-selected));
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  line-height: 1;
}

.number[data-active] {
  border-color: rgb(var(--accent));
  background: rgb(var(--accent));
  color: rgb(var(--text-on-accent));
}

.checkbox {
  display: grid;
  place-items: center;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  margin-top: var(--space-0-5);
}

.checkbox::before {
  content: '';
  grid-area: 1 / 1;
  width: 15px;
  height: 15px;
  border: 0.5px solid var(--stroke-4);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-base));
  transition:
    background-color var(--motion-fast) ease,
    border-color var(--motion-fast) ease;
}

.checkbox > svg {
  grid-area: 1 / 1;
}

.checkbox[data-checked] {
  color: rgb(var(--text-on-accent));
}

.checkbox[data-checked]::before {
  border-color: rgb(var(--accent));
  background: rgb(var(--accent));
}

.option-line {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.option-label {
  font-size: var(--fs-s);
  line-height: 20px;
  font-weight: var(--weight-medium);
}

.description {
  color: rgb(var(--text-3));
  font-size: var(--fs-xs);
  line-height: 18px;
  font-weight: var(--weight-regular);
}

.custom-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin: var(--space-1) var(--space-3) 0;
  padding: var(--space-2) var(--space-3);
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--radius-card);
  background: rgb(var(--surface-raised) / 0.55);
  transition:
    border-color var(--motion-fast) ease,
    background-color var(--motion-fast) ease;
}

.custom-box[data-compact]:not(:focus-within) {
  padding: var(--space-1-5) var(--space-2-5);
  border-style: dashed;
}

.custom-box:focus-within {
  border-color: rgb(var(--accent));
  background: rgb(var(--input-major));
}

.custom-box[data-active] {
  border-color: rgb(var(--accent) / 0.55);
}

.custom-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  line-height: 16px;
}

.custom-header span {
  white-space: nowrap;
}

/* Auto-growing text field: the hidden mirror sizes the grid cell, the
   textarea stretches to it. Both layers must share type and wrapping. */
.field {
  display: grid;
  flex: 1;
  min-width: 0;
}

.field > * {
  grid-area: 1 / 1;
  min-width: 0;
  padding: 0;
  font: inherit;
  font-size: var(--fs-s);
  line-height: 22px;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.field-mirror {
  box-sizing: content-box;
  max-height: 120px;
  overflow: hidden;
  visibility: hidden;
}

.field-input {
  resize: none;
  overflow-y: auto;
  border: none;
  outline: none;
  background: transparent;
  color: rgb(var(--text-1));
  caret-color: rgb(var(--accent));
}

.field-input::placeholder {
  color: rgb(var(--text-3));
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  flex-shrink: 0;
  margin-top: var(--space-2);
  padding: var(--space-2) var(--space-3) 0;
  border-top: 0.5px solid var(--stroke-1);
}

.selection-hint {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
}

.pager {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  flex-shrink: 0;
}

.progress {
  padding: 0 var(--space-1);
  color: rgb(var(--text-2));
  font-size: var(--fs-s);
  line-height: 24px;
  font-weight: var(--weight-medium);
  white-space: nowrap;
  word-spacing: -2px;
}

.footer-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.kbd {
  color: rgb(var(--text-3));
  font-family: inherit;
  font-size: var(--fs-xxxs);
  line-height: 16px;
}

@media (max-width: 720px) {
  .header {
    padding: var(--space-2-5) var(--space-3) 0 calc(var(--space-4) + 2px);
  }

  .detail-box {
    margin-inline: var(--space-2);
  }

  .options {
    padding: var(--space-1) var(--space-2);
  }

  .option {
    padding: var(--space-2) var(--space-1-5);
  }

  .custom-box {
    margin-inline: var(--space-2);
  }

  .footer {
    align-items: flex-end;
    padding: var(--space-2) var(--space-2-5) 0;
  }
}
</style>
