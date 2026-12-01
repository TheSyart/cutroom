<script setup lang="ts">
import { computed, watch } from 'vue'
import type { ConversationHandle } from '../../../conversation/store'
import type { ChatSendPayload } from '../../../types'
import { openImageViewer, updateImageViewerGroup } from '../../ui/imageViewer'
import { generatedImageReply, type ImageProject } from '../generatedImages'
import type { GeneratedImagesRow } from '../processModel'
import GeneratedImageButton from './GeneratedImageButton.vue'
import Button from '../../ui/Button.vue'

const props = defineProps<{
  sessionId: string
  project: ImageProject
  missing: readonly string[]
  handle: ConversationHandle
  row: GeneratedImagesRow
  retryDisabled: boolean
}>()
defineEmits<{ retry: [payload: ChatSendPayload] }>()
const reply = computed(() =>
  generatedImageReply(
    props.row.members.flatMap((key) => {
      const node = props.handle.node(key).value
      return node?.kind === 'tool' ? [node.data] : []
    }),
    props.project,
    props.sessionId,
    props.missing,
  ),
)
const groupId = computed(() => props.project.projectId + ':' + props.row.id)
const items = computed(() =>
  reply.value.images.map(({ id, name, path }) => ({ id, name, path })),
)
watch(items, (next) =>
  updateImageViewerGroup(props.sessionId, groupId.value, next),
)
function open(index: number, trigger: HTMLElement) {
  openImageViewer({
    owner: props.sessionId,
    groupId: groupId.value,
    items: items.value,
    index,
    trigger,
  })
}
</script>

<template>
  <article
    class="generated-reply"
    aria-label="Agent 生图结果"
    :data-chat-anchor-key="row.id"
    data-chat-flow-kind="generated-images"
    :data-chat-turn="row.turn"
  >
    <GeneratedImageButton
      v-for="(image, index) in reply.images"
      :key="image.id"
      :image="image"
      :session-id="sessionId"
      @enlarge="open(index, $event)"
    />
    <div v-if="reply.waiting" data-generation-wait>
      <span role="status" class="generation-label">{{
        reply.images.length ? '正在生成下一张图片' : '正在生成图片'
      }}</span>
      <div
        v-if="!reply.images.length"
        data-generation-canvas
        aria-hidden="true"
        :style="{ '--image-ratio': reply.waitingRatio }"
      />
    </div>
    <div
      v-for="(issue, index) in reply.issues"
      :key="issue.callId + index"
      data-generation-issue
    >
      {{ issue.message }}
      <Button
        v-if="issue.retry"
        type="button"
        size="sm"
        class="retry"
        :disabled="retryDisabled || reply.waiting"
        @click="$emit('retry', issue.retry)"
        >重试</Button
      >
    </div>
  </article>
</template>

<style scoped>
.generated-reply {
  --portrait-height: clamp(230px, 40vh, 360px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  padding-bottom: var(--space-3);
  color: rgb(var(--editor-muted));
  font: var(--font-xs);
}
.generated-reply:empty {
  padding-bottom: 0;
}
[data-generation-wait] {
  width: 100%;
}
.generation-label {
  animation: thinking 2.2s ease-in-out infinite alternate;
}
[data-generation-canvas] {
  position: relative;
  width: min(100%, calc(var(--portrait-height) * var(--image-ratio)));
  aspect-ratio: var(--image-ratio);
  margin-top: var(--space-2);
  overflow: hidden;
  border-radius: var(--radius-card);
  background: rgb(var(--surface-sunken));
}
[data-generation-canvas]::before {
  content: '';
  position: absolute;
  inset: -50%;
  background:
    radial-gradient(
      ellipse at 36% 65%,
      rgb(var(--editor-accent) / 0.14),
      transparent 38%
    ),
    radial-gradient(
      ellipse at 64% 40%,
      rgb(var(--editor-muted) / 0.1),
      transparent 46%
    );
  animation: developing 3.2s ease-in-out infinite alternate;
}
@keyframes thinking {
  to {
    opacity: 0.58;
  }
}
@keyframes developing {
  from {
    transform: translate(-6%, 5%) scale(0.92);
  }
  to {
    transform: translate(7%, -5%) scale(1.08);
  }
}
.ds-button.retry {
  padding: 0;
  margin-left: var(--space-2);
  border: 0;
  background: transparent;
  color: rgb(var(--editor-accent));
  cursor: pointer;
  font: inherit;
}
.retry:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
