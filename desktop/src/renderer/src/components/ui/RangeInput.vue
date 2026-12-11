<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, watch } from 'vue'
import { useTheme } from '../../composables/useTheme'
import { AsyncGlassSlider, useLiquidGlassEnabled } from './liquidGlassKit'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    tone?: 'default' | 'editor'
    value?: number | string
    min?: number | string
    max?: number | string
    step?: number | string
    glass?: boolean
  }>(),
  {
    tone: 'default',
    value: undefined,
    min: undefined,
    max: undefined,
    step: undefined,
    glass: false,
  },
)

const emit = defineEmits<{ 'update:value': [value: number] }>()
const attrs = useAttrs()
const { theme } = useTheme()
const glassEnabled = useLiquidGlassEnabled()
const useGlassSlider = computed(() => props.glass && glassEnabled.value)

const numericMin = computed(() => {
  const n = Number(props.min)
  return Number.isFinite(n) ? n : 0
})
const numericMax = computed(() => {
  const n = Number(props.max)
  return Number.isFinite(n) ? n : 100
})
const numericStep = computed(() => {
  const n = Number(props.step)
  return Number.isFinite(n) && n > 0 ? n : 1
})
const numericValue = computed(() => {
  const n = Number(props.value)
  return Number.isFinite(n) ? n : numericMin.value
})

function onGlassSlide(next: number): void {
  emit('update:value', next)
  const synthetic = {
    target: { value: String(next) },
    currentTarget: { value: String(next) },
  }
  const onInput = attrs.onInput as ((event: unknown) => void) | undefined
  onInput?.(synthetic)
}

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
  <AsyncGlassSlider
    v-if="useGlassSlider"
    class="ds-range-glass"
    :class="attrs.class"
    :model-value="numericValue"
    :min="numericMin"
    :max="numericMax"
    :step="numericStep"
    :disabled="Boolean(attrs.disabled)"
    :aria-label="
      typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined
    "
    :theme="theme"
    size="sm"
    @update:model-value="onGlassSlide"
  />
  <input
    v-else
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
.ds-range-glass {
  width: 100%;
  min-width: 0;
}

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
