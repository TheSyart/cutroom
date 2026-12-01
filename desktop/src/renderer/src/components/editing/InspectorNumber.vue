<script setup lang="ts">
import { useId } from 'vue'
import TextField from '../ui/TextField.vue'
import RangeInput from '../ui/RangeInput.vue'
const props = withDefaults(
  defineProps<{
    label: string
    field: string
    value: number
    min: number
    max: number
    step?: number
    unit?: string
    factor?: number
  }>(),
  { step: 1, unit: '', factor: 1 },
)
const inputId = useId()
const emit = defineEmits<{ change: [value: number] }>()
function change(event: Event, factor: number) {
  const el = event.target as HTMLInputElement
  const next = el.valueAsNumber / factor
  el.value = String(props.value * factor)
  if (
    Number.isFinite(next) &&
    next >= props.min &&
    next <= props.max &&
    next !== props.value
  )
    emit('change', next)
}
</script>
<template>
  <div class="inspector-number">
    <label :for="inputId">{{ label }}</label>
    <RangeInput
      tone="editor"
      :aria-label="label + '滑杆'"
      :data-field="field"
      :value="value"
      :min="min"
      :max="max"
      :step="step"
      @change="change($event, 1)"
    />
    <span
      ><TextField
        size="sm"
        :id="inputId"
        :data-field="field + '-number'"
        :aria-label="label + '数值'"
        type="number"
        :min="min * factor"
        :max="max * factor"
        :step="step * factor"
        :model-value="String(Number((value * factor).toFixed(3)))"
        @change="change($event, factor)"
      /><small>{{ unit }}</small></span
    >
  </div>
</template>
<style scoped>
.inspector-number {
  display: grid;
  grid-template-columns: minmax(48px, auto) minmax(32px, 1fr) 68px;
  gap: var(--space-2);
  align-items: center;
  font-size: var(--fs-xs);
}
.inspector-number > span {
  display: flex;
  align-items: center;
  background: rgb(var(--editor-panel-raised));
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  padding: var(--space-1);
  gap: var(--space-1);
}
.inspector-number :deep(.ds-text-field) {
  min-width: 0;
  width: 100%;
  background: transparent;
  box-shadow: none;
  height: var(--control-xs);
}
.inspector-number :deep(input[type='number']) {
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: inherit;
  text-align: right;
  border: 0;
  background: transparent;
  width: 100%;
  min-width: 0;
}
.inspector-number input::-webkit-inner-spin-button {
  appearance: none;
}
.inspector-number small {
  color: rgb(var(--editor-muted));
}
</style>
