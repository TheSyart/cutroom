<script setup lang="ts">
/**
 * FallbackRow — the rest of the turn moved to the fallback route: one dim
 * 13/20 line (`已切换到备用模型 backup · 限流`) with a details disclosure
 * naming the failure that triggered it.
 */
import { computed } from 'vue'
import type { FallbackChatNode } from '../../../conversation/types'
import { useExpansion } from '../chatContext'

const props = defineProps<{ node: FallbackChatNode }>()
const open = useExpansion(() => `${props.node.key}:details`)

const TRIGGER_LABEL: Record<string, string> = {
  rate_limit: '限流',
  transient: '临时故障',
}
const trigger = computed(
  () =>
    TRIGGER_LABEL[String(props.node.data.trigger)] ??
    String(props.node.data.trigger),
)
</script>

<template>
  <div class="fallback" data-process-step>
    <button
      type="button"
      class="summary"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span role="status"
        >已切换到备用模型 {{ node.data.to }} · {{ trigger }}</span
      >
      <span class="chevron" :data-open="open || undefined" aria-hidden="true" />
    </button>
    <div v-if="open" class="details">
      <div><span class="label">原模型</span>{{ node.data.from }}</div>
      <div>
        <span class="label">失败原因</span>{{ node.data.message }}
        <code v-if="node.data.code" class="code">{{ node.data.code }}</code>
      </div>
    </div>
  </div>
</template>

<style scoped src="./model-disclosure.css"></style>
<style scoped>
.fallback {
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-3));
}
</style>
