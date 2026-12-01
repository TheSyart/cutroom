<script setup lang="ts">
import { computed } from 'vue'
import { restoreAttachmentDescriptors } from '../../../api/attachments'
import type { UserChatNode } from '../../../conversation/types'
import AttachmentChip from '../../chat/AttachmentChip.vue'
import { separateTimelineReferences } from '../../composer/editor/referenceText'
import TimelineReferenceChip from '../../editing/TimelineReferenceChip.vue'
import { useChatContext } from '../chatContext'
import MessageIconActions from '../parts/MessageIconActions.vue'
import ReferencedText from '../parts/ReferencedText.vue'

const props = defineProps<{ node: UserChatNode }>()
const { actions, sessionId } = useChatContext()
const body = computed(() =>
  separateTimelineReferences(props.node.data.text, props.node.data.references),
)
const attachments = computed(() => {
  const files = restoreAttachmentDescriptors(props.node.data.attachments)
  for (const block of props.node.data.content) {
    if (block.type !== 'image') continue
    const { attachmentId: id, bytes: size, mediaType: mime } = block.attachment
    if (!files.some((file) => file.id === id))
      files.push({ id, name: '图片', mime, size, kind: 'image' })
  }
  return files
})

const sourceLabel = computed(() => {
  if (props.node.data.steering) return '运行中插入'
  if (props.node.data.source === 'scheduler') return '定时任务'
  return ''
})
</script>
<template>
  <div class="user-row" data-time-hover-root>
    <div class="stack">
      <div
        class="user-bubble"
        v-if="
          body.text || body.timelineAttachments.length || attachments.length
        "
      >
        <div
          v-if="body.timelineAttachments.length || attachments.length"
          class="message-attachments"
          aria-label="消息附件"
        >
          <TimelineReferenceChip
            v-for="reference in body.timelineAttachments"
            :key="reference.id"
            :reference="reference"
          />
          <AttachmentChip
            v-for="file in attachments"
            :key="file.id"
            :data="file"
            :owner="sessionId()"
            :group="attachments"
          />
        </div>
        <div v-if="body.text" class="user-text">
          <ReferencedText
            :text="body.text"
            :references="body.references"
            :source-message-id="node.data.messageId"
          />
        </div>
      </div>
      <span v-if="sourceLabel" class="source">{{ sourceLabel }}</span>
    </div>
    <MessageIconActions
      class="actions"
      :text="body.text"
      :time="node.data.time"
      clock="start"
      editable
      @edit="
        actions.editMessage(node.data.text, node.data.references, attachments)
      "
    />
  </div>
</template>
<style scoped>
.user-row {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-0-5);
}

.stack {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-2);
  min-width: 0;
  max-width: 80%;
}

.user-bubble {
  max-width: 100%;
  padding: var(--space-2-5) var(--space-4);
  border: none;
  border-radius: var(--r-xl);
  background: rgb(var(--bubble-user));
  color: rgb(var(--text-1));
  font: var(--type-body) var(--font-sans);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.message-attachments {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1-5);
}
.message-attachments + .user-text {
  margin-top: var(--space-2);
}
.source {
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  color: rgb(var(--text-3));
}

.actions {
  opacity: 0;
  transition: opacity var(--duration-instant) ease;
}

.user-row:hover .actions,
.user-row:focus-within .actions {
  opacity: 1;
}
</style>
