<script setup lang="ts">
/**
 * PlanReadModal — spacious 840px DS-02 reading dialog for plans and editorial
 * treatments. Supports live `review` mode (synced adjustment input + primary
 * 执行计划 button) and `readonly` mode for historical standalone plan rows.
 */
import { computed } from 'vue'
import Button from '../../ui/Button.vue'
import Dot from '../../ui/Dot.vue'
import IconButton from '../../ui/IconButton.vue'
import Modal from '../../ui/Modal.vue'
import TextArea from '../../ui/TextArea.vue'
import type { DotState } from '../../ui/dot'
import MarkdownBlock from '../../chat/MarkdownBlock.vue'
import { DsSend } from '../../icons/ds'

const props = withDefaults(
  defineProps<{
    title?: string
    markdown: string
    sourceMessageId?: string
    mode?: 'review' | 'readonly'
    statusLabel?: string
    statusDot?: DotState
    busy?: boolean
  }>(),
  {
    title: '计划书全文',
    sourceMessageId: undefined,
    mode: 'readonly',
    statusLabel: undefined,
    statusDot: 'attention',
    busy: false,
  },
)

const open = defineModel<boolean>('open', { default: false })
const comment = defineModel<string>('comment', { default: '' })

const emit = defineEmits<{
  'send-comment': []
  approve: []
}>()

const canSend = computed(() => !props.busy && Boolean(comment.value.trim()))

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.shiftKey) return
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  if (canSend.value) emit('send-comment')
}
</script>

<template>
  <Modal v-model:open="open" :width="840" :title="title">
    <template #header>
      <div class="modal-head">
        <Dot :state="statusDot" />
        <h2 class="modal-title">{{ title }}</h2>
        <span v-if="statusLabel" class="modal-status">{{ statusLabel }}</span>
      </div>
    </template>

    <div class="plan-modal-body" data-testid="plan-read-modal-body">
      <MarkdownBlock
        v-if="markdown"
        :content="markdown"
        :source-message-id="sourceMessageId"
      />
      <p v-else class="empty">计划内容为空</p>
    </div>

    <template #footer>
      <div v-if="mode === 'review'" class="modal-review-footer">
        <div class="modal-input-wrap">
          <TextArea
            v-model="comment"
            class="modal-comment"
            :min-rows="1"
            :max-rows="4"
            placeholder="输入需要调整的地方，按 Enter 或点击右侧发送修改意见…"
            aria-label="计划调整意见"
            :disabled="busy"
            @keydown="onKeydown"
          />
          <IconButton
            class="modal-send"
            data-action="modal-comment"
            label="发送调整意见"
            :disabled="!canSend"
            @click="emit('send-comment')"
          >
            <DsSend :size="14" />
          </IconButton>
        </div>
        <Button
          variant="primary"
          data-action="modal-approve"
          :disabled="busy"
          @click="emit('approve')"
        >
          执行计划
        </Button>
      </div>
      <div v-else class="modal-readonly-footer">
        <span class="readonly-note">计划书全文查阅</span>
        <Button variant="secondary" @click="open = false">关闭</Button>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.modal-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.modal-title {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-base);
  line-height: var(--lh-base);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.modal-status {
  flex: none;
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--radius-pill);
  background: rgb(var(--attention-soft));
  color: rgb(var(--approval-line));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
  font-weight: var(--weight-medium);
}

.plan-modal-body {
  min-height: 180px;
  max-height: 62vh;
  overflow-y: auto;
  padding-right: var(--space-1);
  font-size: var(--fs-s);
  line-height: 1.72;
}

.empty {
  margin: 0;
  color: rgb(var(--text-3));
}

.modal-review-footer {
  display: flex;
  align-items: flex-end;
  gap: var(--space-3);
  width: 100%;
}

.modal-input-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-end;
  gap: var(--space-1-5);
}

.modal-comment {
  flex: 1;
  min-width: 0;
}

.modal-send {
  flex: none;
  color: rgb(var(--accent));
}

.modal-readonly-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: var(--space-3);
}

.readonly-note {
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
}
</style>
