<script setup lang="ts">
import { computed, inject, type Ref } from 'vue'
import { useSessionConversation } from '../../composables/useSessionConversation'
import { formatContinuityDisplay } from '../../conversation/continuityLabels'
import type { BridgeContinuitySummary } from '../../conversation/types'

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
const continuity = computed(() => {
  const byDriver =
    conversation.value?.snapshot.value.bridgeContinuityByDriver ?? {}
  let latest: BridgeContinuitySummary | undefined
  for (const provider of props.providers) {
    const candidate = byDriver[provider]
    if (candidate && (!latest || candidate.seq > latest.seq)) latest = candidate
  }
  return latest ? formatContinuityDisplay(latest) : undefined
})
</script>
<template>
  <div
    v-if="receipt || continuity"
    class="cli-receipt"
    data-testid="cli-model-receipt"
  >
    <strong>本工程最近一次调用</strong>
    <template v-if="receipt">
      <span>选择 {{ receipt.selected || 'CLI 默认' }}</span>
      <span>发送 {{ receipt.sent || 'CLI 默认' }}</span>
      <span>服务端确认 {{ receipt.confirmed || '尚未回报' }}</span>
    </template>
    <span
      v-if="continuity"
      class="cli-continuity-pill"
      data-testid="cli-continuity-receipt"
    >
      {{ continuity.summaryLine }}
    </span>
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
.cli-continuity-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px var(--space-1-5);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  border-radius: var(--radius-pill);
  background: rgb(var(--surface-base));
  color: rgb(var(--editor-text));
  font-size: var(--fs-xxxs);
  line-height: 16px;
}
</style>
