<script setup lang="ts">
import { computed, type Component } from 'vue'
import type { ConversationHandle } from '../../conversation/store'
import type { ChatNodeKind } from '../../conversation/types'
import JsonTree from '../ui/JsonTree.vue'
import AssistantStep from './nodes/AssistantStep.vue'
import ContextRow from './nodes/ContextRow.vue'
import GoalRow from './nodes/GoalRow.vue'
import ToolCallTree from './nodes/ToolCallTree.vue'
import TurnErrorRow from './nodes/TurnErrorRow.vue'
import TurnTail from './nodes/TurnTail.vue'
import UserBubble from './nodes/UserBubble.vue'

const props = withDefaults(
  defineProps<{
    handle: ConversationHandle
    nodeKey: string
    closing?: boolean
    part?: 'reasoning' | 'answer'
    dense?: boolean
  }>(),
  { closing: false, part: undefined, dense: false },
)

const RENDERERS: Partial<Record<ChatNodeKind, Component>> = {
  user: UserBubble,
  assistant: AssistantStep,
  tool: ToolCallTree,
  turnError: TurnErrorRow,
  context: ContextRow,
  turnTail: TurnTail,
  goal: GoalRow,
}

const nodeRef = computed(() => props.handle.node(props.nodeKey))
const node = computed(() => nodeRef.value.value)
const renderer = computed(() =>
  node.value === undefined ? undefined : RENDERERS[node.value.kind],
)
</script>

<template>
  <div
    v-if="node"
    class="chat-seat"
    :data-dense="dense || undefined"
    :data-chat-anchor-key="node.key"
    :data-chat-flow-kind="node.kind"
    :data-chat-turn="node.turn ?? undefined"
  >
    <component
      :is="renderer"
      v-if="renderer"
      :node="node"
      v-bind="node.kind === 'assistant' ? { closing, part } : {}"
    />
    <JsonTree v-else :value="node" />
  </div>
</template>

<style scoped>
.chat-seat {
  min-width: 0;
  padding-bottom: var(--space-3);
}

.chat-seat[data-chat-flow-kind='user'] {
  padding-bottom: var(--space-1);
}

.chat-seat[data-dense] {
  padding-bottom: var(--space-1);
}

.chat-seat[data-dense] :deep(.ds-md) {
  color: rgb(var(--text-2));
}

.chat-seat:empty {
  padding-bottom: 0;
}
</style>
