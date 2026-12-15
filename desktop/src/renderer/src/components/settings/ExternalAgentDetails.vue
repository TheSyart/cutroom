<script setup lang="ts">
defineProps<{
  paths: readonly string[]
  pathLabel: string
  items?: readonly string[]
  itemsLabel: string
}>()
</script>

<template>
  <div class="host-details">
    <span>{{ pathLabel }}</span>
    <code v-for="path in paths" :key="path">{{ path }}</code>
    <template v-if="items?.length">
      <span>{{ itemsLabel }}</span>
      <div class="chips">
        <span v-for="item in items" :key="item">{{ item }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.host-details {
  display: grid;
  gap: var(--space-1-5);
  padding-top: var(--space-2-5);
  border-top: 0.5px solid var(--stroke-2);
  color: rgb(var(--text-2));
  font: var(--font-xxs);
}
code,
.chips span {
  background: rgb(var(--surface-raised));
  border-radius: var(--r-xs);
  padding: var(--space-1) var(--space-2);
  overflow-wrap: anywhere;
}
code {
  font: var(--font-code-small);
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5);
}
</style>
