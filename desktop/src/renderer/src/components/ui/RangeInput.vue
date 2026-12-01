<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    tone?: 'default' | 'editor'
    value?: number | string
    min?: number | string
    max?: number | string
    step?: number | string
  }>(),
  {
    tone: 'default',
    value: undefined,
    min: undefined,
    max: undefined,
    step: undefined,
  },
)

const inputRef = ref<HTMLInputElement | null>(null)

function syncElement(): void {
  const el = inputRef.value
  if (!el) return
  if (props.min !== undefined) el.min = String(props.min)
  if (props.max !== undefined) el.max = String(props.max)
  if (props.step !== undefined) el.step = String(props.step)
  if (props.value !== undefined) {
    const next = String(props.value)
    if (el.value !== next) el.value = next
  }
}

onMounted(syncElement)
watch(
  () => [props.min, props.max, props.step, props.value] as const,
  syncElement,
  { flush: 'post' },
)
</script>

<template>
  <input
    ref="inputRef"
    v-bind="$attrs"
    class="ds-range-input"
    :data-tone="tone"
    type="range"
    :min="min"
    :max="max"
    :step="step"
    :value="value"
  />
</template>

<style scoped>
.ds-range-input {
  width: 100%;
  min-width: 0;
  height: var(--control-xs);
  margin: 0;
  padding: 0;
  accent-color: rgb(var(--accent));
  cursor: pointer;
}
.ds-range-input[data-tone='editor'] {
  accent-color: rgb(var(--editor-accent));
}
.ds-range-input:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
