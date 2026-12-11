<script setup lang="ts">
/**
 * PlanReviewPanel — composer takeover for a waiting (non-provisional) plan.
 * Amber strip "计划待确认" with a prominent 放大阅读 modal button, scrollable
 * compact preview, and a streamlined footer containing ONLY:
 * 1) Custom adjustment input (Enter or inline send button submits feedback)
 * 2) Primary 执行计划 action button
 */
import { Maximize2 } from 'lucide-vue-next'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { ControlInteraction } from '../../../types'
import { useAppContext } from '../../../composables/useAppContext'
import Button from '../../ui/Button.vue'
import Dot from '../../ui/Dot.vue'
import IconButton from '../../ui/IconButton.vue'
import LiquidGlassLayer from '../../ui/LiquidGlassLayer.vue'
import MarkdownBlock from '../../chat/MarkdownBlock.vue'
import { DsClose, DsSend } from '../../icons/ds'
import {
  planDecisionVisible,
  planDisplayMarkdown,
} from '../../chat/planDisplay'
import PlanReadModal from './PlanReadModal.vue'
import { foldOnEscape } from './takeoverModel'

const props = defineProps<{
  interaction: ControlInteraction
  sessionId?: string
}>()
const ctx = useAppContext()
const comment = ref('')
const busy = ref(false)
const zoomOpen = ref(false)
const root = ref<HTMLElement | null>(null)

const visible = computed(() => planDecisionVisible(props.interaction))
const markdown = computed(() => planDisplayMarkdown(props.interaction))
const title = computed(() => String(props.interaction.title || '').trim())
const canComment = computed(() => !busy.value && Boolean(comment.value.trim()))

watch(
  () => props.interaction.id,
  () => {
    comment.value = ''
    busy.value = false
    zoomOpen.value = false
  },
)

onMounted(() => {
  void nextTick(() => root.value?.focus({ preventScroll: true }))
})

async function settle(send: () => Promise<boolean>) {
  if (busy.value) return
  busy.value = true
  const ok = await send()
  busy.value = false
  if (ok) {
    comment.value = ''
    zoomOpen.value = false
  }
}

function approve() {
  settle(() => ctx.approvePlan(props.interaction.id, props.sessionId))
}

function sendComment() {
  const text = comment.value.trim()
  if (!text) return
  settle(() => ctx.sendPlanComment(props.interaction.id, text, props.sessionId))
}

function cancel() {
  zoomOpen.value = false
  ctx.cancelInteraction(props.interaction.id, props.sessionId)
}

function onCardKeydown(event: KeyboardEvent) {
  if (zoomOpen.value) return
  foldOnEscape(event, props.interaction.id)
}

function onCommentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.shiftKey) return
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  sendComment()
}
</script>

<template>
  <div v-if="visible" class="frame" data-takeover="plan">
    <section
      ref="root"
      class="card"
      data-glass-host=""
      tabindex="-1"
      :aria-label="title || '计划待确认'"
      @keydown="onCardKeydown"
    >
      <LiquidGlassLayer preset="card" :live="true" />
      <div class="strip">
        <Dot state="attention" />
        <span class="strip-label">计划待确认</span>
        <Button
          v-if="markdown"
          size="sm"
          variant="ghost"
          class="strip-zoom"
          data-action="zoom"
          title="在宽屏弹窗中完整阅读计划书"
          @click="zoomOpen = true"
        >
          <template #icon><Maximize2 :size="14" /></template>
          放大阅读
        </Button>
        <IconButton
          shape="circle"
          label="忽略"
          class="strip-close"
          @click="cancel"
        >
          <DsClose :size="14" />
        </IconButton>
      </div>
      <div class="body">
        <MarkdownBlock
          v-if="markdown"
          :content="markdown"
          :source-message-id="interaction.id"
        />
        <p v-else class="empty">{{ title || '计划内容为空' }}</p>
      </div>
      <div class="footer">
        <div class="comment-box">
          <textarea
            v-model="comment"
            class="comment"
            rows="1"
            placeholder="输入调整意见，回车发送修改…"
            aria-label="计划调整意见"
            @keydown="onCommentKeydown"
          />
          <IconButton
            class="send-btn"
            data-action="comment"
            label="发送调整意见"
            :disabled="!canComment"
            @click="sendComment"
          >
            <DsSend :size="14" />
          </IconButton>
        </div>
        <Button
          variant="primary"
          class="exec-btn"
          data-action="approve"
          :disabled="busy"
          @click="approve"
        >
          执行计划
        </Button>
      </div>
    </section>
    <PlanReadModal
      v-model:open="zoomOpen"
      v-model:comment="comment"
      mode="review"
      :title="title || '计划书全文'"
      :markdown="markdown"
      :source-message-id="interaction.id"
      status-label="待确认"
      status-dot="attention"
      :busy="busy"
      @send-comment="sendComment"
      @approve="approve"
    />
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
  box-sizing: border-box;
  width: 100%;
  max-width: var(--chat-content-width, 748px);
  max-height: min(60vh, 520px);
  border: 0.5px solid rgb(var(--attention) / 0.45);
  border-radius: var(--radius-takeover);
  background: rgb(var(--input-major));
  box-shadow: var(--shadow-lv2);
  color: rgb(var(--text-1));
  overflow: hidden;
  outline: none;
}

.strip {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--space-1-5);
  padding: var(--space-1-5) var(--space-2-5) var(--space-1-5) var(--space-3-5);
  background: rgb(var(--attention-soft));
  color: rgb(var(--approval-line));
  font-size: var(--fs-xs);
  line-height: 18px;
}

.strip-label {
  flex: 1;
  min-width: 0;
  font-weight: var(--weight-medium);
}

.strip-zoom {
  flex: none;
  color: rgb(var(--approval-line));
}

.strip .strip-close {
  width: 24px;
  height: 24px;
  color: rgb(var(--approval-line));
}

.body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--space-3) var(--space-4) var(--space-1-5);
  font-size: var(--fs-s);
  line-height: 22px;
}

.empty {
  margin: 0;
  color: rgb(var(--text-3));
}

.footer {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3-5) var(--space-3);
  border-top: 0.5px solid var(--stroke-1);
}

.comment-box {
  display: flex;
  align-items: flex-end;
  gap: var(--space-1-5);
  padding: var(--space-1) var(--space-1-5) var(--space-1) var(--space-3);
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--radius-card);
  background: rgb(var(--surface-base));
}

.comment-box:focus-within {
  border-color: rgb(var(--accent));
}

.comment {
  flex: 1;
  min-width: 0;
  box-sizing: border-box;
  min-height: 28px;
  max-height: 108px;
  padding: var(--space-1) 0;
  border: none;
  background: transparent;
  color: rgb(var(--text-1));
  caret-color: rgb(var(--accent));
  font: inherit;
  font-size: var(--fs-s);
  line-height: 20px;
  resize: none;
  outline: none;
  field-sizing: content;
}

.comment::placeholder {
  color: rgb(var(--text-3));
}

.send-btn {
  flex: none;
  color: rgb(var(--accent));
}

.exec-btn {
  width: 100%;
}

@media (max-width: 720px) {
  .body {
    padding: var(--space-2-5) var(--space-3) var(--space-1);
  }

  .footer {
    padding: var(--space-2) var(--space-3) var(--space-2-5);
  }
}
</style>
