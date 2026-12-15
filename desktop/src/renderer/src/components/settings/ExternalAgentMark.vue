<script setup lang="ts">
import type { ExternalAgentPluginId } from '@emperor/core/api'

defineProps<{ id: ExternalAgentPluginId }>()
const codes: Record<ExternalAgentPluginId, string> = {
  antigravity: 'AG',
  claude_code: 'CC',
  codex: 'CX',
  cursor: 'CU',
  claude_desktop: 'CD',
}
</script>

<template>
  <span class="host-mark" aria-hidden="true">{{ codes[id] }}</span>
</template>

<style scoped>
.host-mark {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--control-sm);
  height: var(--control-sm);
  border-radius: var(--r-sm);
  font: var(--weight-semibold) var(--type-caption) var(--font-sans);
  color: rgb(var(--text-1));
  background: rgb(var(--surface-selected));
}
</style>
