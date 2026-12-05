<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { AudioLines } from 'lucide-vue-next'
import { DEFAULT_MASTER_LOUDNESS } from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import DisclosureRow from '../ui/DisclosureRow.vue'
import { useEditingWorkspace } from './editingStore'
import { requestMasterPreview } from './useMasterPreviewAudio'

const props = defineProps<{ visible: boolean }>()
const workspace = useEditingWorkspace()
const open = ref(true)
const project = workspace.displayProject
const settings = computed(() => project.value?.masterLoudness)
const reference = computed(
  () =>
    settings.value?.targetLufs === DEFAULT_MASTER_LOUDNESS.targetLufs &&
    settings.value.truePeakDbtp === DEFAULT_MASTER_LOUDNESS.truePeakDbtp,
)
type Receipt = NonNullable<Awaited<ReturnType<typeof requestMasterPreview>>>
const calibration = shallowRef<Receipt['calibration'] | null>(null)
const loading = ref(false)
const error = ref('')
const target = computed(() => {
  const sessionId = workspace.state.sessionId
  const current = project.value
  if (!open.value || !props.visible || !sessionId || !current) return null
  const draft = workspace.state.view === 'draft' ? workspace.state.draft : null
  if (workspace.state.view === 'draft' && !draft) return null
  return {
    sessionId,
    revision: current.revision,
    ...(draft ? { runId: draft.runId, generation: draft.generation } : {}),
  }
})

watch(
  target,
  async (value, _, onCleanup) => {
    let active = true
    onCleanup(() => {
      active = false
    })
    calibration.value = null
    error.value = ''
    loading.value = Boolean(value)
    if (!value) return
    try {
      const result = await requestMasterPreview(value)
      if (active) calibration.value = result?.calibration ?? null
    } catch {
      if (active) error.value = '无法测量当前工程混音'
    } finally {
      if (active) loading.value = false
    }
  },
  { immediate: true },
)

const measured = computed(() =>
  settings.value ? calibration.value?.encoded : calibration.value?.input,
)
function level(value: number | null | undefined, digits = 2) {
  return value == null ? '—' : value.toFixed(digits).replace('-', '−')
}
function select(referenceOn: boolean) {
  if (
    workspace.readOnly.value ||
    workspace.state.saving ||
    referenceOn === !!settings.value
  )
    return
  void workspace
    .mutate({
      type: 'setMasterLoudness',
      settings: referenceOn ? { ...DEFAULT_MASTER_LOUDNESS } : null,
    })
    .catch(() => undefined)
}
</script>

<template>
  <DisclosureRow v-model:open="open" title="整体响度" class="project-loudness">
    <template #icon><AudioLines :size="14" /></template>
    <div role="group" aria-label="混音方式" class="mix-options">
      <Button
        size="sm"
        variant="ghost"
        :disabled="workspace.readOnly.value || workspace.state.saving"
        :aria-pressed="!settings"
        @click="select(false)"
        >原始混音</Button
      >
      <Button
        size="sm"
        variant="ghost"
        :disabled="workspace.readOnly.value || workspace.state.saving"
        :aria-pressed="!!settings"
        @click="select(true)"
        >参考响度</Button
      >
    </div>
    <section v-if="settings" class="mix-target">
      <small>工程目标</small>
      <strong>{{ level(settings.targetLufs, 1) }} <small>LUFS</small></strong>
      <dl>
        <dt>真峰值上限</dt>
        <dd>{{ level(settings.truePeakDbtp, 1) }} dBTP</dd>
        <template v-if="reference"
          ><dt>参考视频</dt>
          <dd>9月8日.mov</dd></template
        >
      </dl>
    </section>
    <section class="measured" aria-live="polite">
      <small>工程混音实测</small>
      <p v-if="loading">正在测量…</p>
      <p v-else-if="error">{{ error }}</p>
      <p v-else-if="measured?.integratedLufs == null">暂无可测响度</p>
      <dl v-else>
        <dt>综合响度</dt>
        <dd>{{ level(measured.integratedLufs) }} LUFS</dd>
        <dt>最高真峰值</dt>
        <dd>{{ level(measured.truePeakDbtp) }} dBTP</dd>
      </dl>
    </section>
  </DisclosureRow>
</template>

<style scoped>
.project-loudness {
  flex: none;
  max-height: 48%;
  overflow: auto;
  padding: var(--space-2) var(--space-3);
  border-bottom: 0.5px solid rgb(var(--editor-line));
}
.mix-options {
  display: flex;
  gap: var(--space-1);
  padding: var(--space-0-5);
  background: rgb(var(--editor-panel-raised));
  border-radius: var(--r-md);
}
.mix-options :deep(button) {
  flex: 1;
}
.mix-options :deep([aria-pressed='true']) {
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}
.mix-target,
.measured {
  padding-block: var(--space-2);
}
.mix-target {
  border-bottom: 0.5px solid rgb(var(--editor-line));
}
.mix-target strong {
  display: block;
  font-size: var(--fs-hero);
  font-variant-numeric: tabular-nums;
}
small,
dt,
p {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
}
dl {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--space-1) var(--space-3);
  margin: var(--space-1) 0 0;
}
dd {
  margin: 0;
  text-align: right;
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
}
p {
  margin: var(--space-1) 0 0;
}
</style>
