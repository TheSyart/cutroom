<script setup lang="ts">
import { computed, inject, type Ref } from 'vue'
import { useSessionConversation } from '../../composables/useSessionConversation'
const props = defineProps<{ providers: readonly string[] }>()
const session = inject<Readonly<Ref<string>> | null>(
  'cutroom-editing-session',
  null,
)
const conversation = useSessionConversation(() => session?.value || '')
const receipt = computed(() => {
  const history = conversation.value
  if (!history) return undefined
  const keys = history.order.value
  for (let i = keys.length - 1; i >= 0; i--) {
    const node = history.node(keys[i]!).value
    if (node?.kind !== 'assistant') continue
    const source = node.data.provenance
    if (source && props.providers.includes(source.provider))
      return source.cliModel
  }
  return undefined
})
</script>
<template>
  <div v-if="receipt" class="cli-receipt" data-testid="cli-model-receipt">
    <strong>本工程最近一次调用</strong>
    <span>选择 {{ receipt.selected || 'CLI 默认' }}</span>
    <span>发送 {{ receipt.sent || 'CLI 默认' }}</span>
    <span>服务端确认 {{ receipt.confirmed || '尚未回报' }}</span>
  </div>
</template>
<style scoped>
.cli-receipt {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  padding: var(--space-2);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  overflow-wrap: anywhere;
}
.cli-receipt strong {
  color: rgb(var(--editor-text));
}
</style>
