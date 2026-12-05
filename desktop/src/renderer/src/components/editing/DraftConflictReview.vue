<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  MOTION_FPS,
  resolveCanvasSize,
  type VideoProject,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import Modal from '../ui/Modal.vue'
import { useEditingWorkspace } from './editingStore'
import { formatTimecode } from './editingViewModel'

const props = defineProps<{
  runId: string
  sessionId: string
  canAdopt: boolean
  busy: boolean
  failure?: { message: string } | null
}>()
const emit = defineEmits<{
  adopt: [revision: number]
  keep: []
  inspectStructure: []
}>()
const workspace = useEditingWorkspace()
const open = ref(false)
const loading = ref(false)
const error = ref('')
// The history modal unmounts when the reviewer goes back to the canvas.
const reviewedPair = defineModel<string | null>('reviewedPair', {
  required: true,
})
const draft = computed(() => {
  const snapshot = workspace.state.draft
  return snapshot?.runId === props.runId && snapshot.state === 'conflict'
    ? snapshot
    : null
})
const current = computed(() => draft.value?.currentProject)
const pair = computed(() => {
  const snapshot = draft.value
  if (
    !snapshot ||
    !current.value ||
    current.value.revision !== workspace.state.project?.revision
  )
    return null
  return [
    props.sessionId,
    props.runId,
    snapshot.generation,
    current.value.revision,
  ].join('/')
})
watch([pair, () => props.failure], () => {
  reviewedPair.value = null
})
async function compare() {
  open.value = true
  error.value = ''
  if (pair.value) return
  loading.value = true
  try {
    await Promise.all([
      workspace.refreshDraft(props.sessionId),
      workspace.refreshFromDisk(props.sessionId),
    ])
    if (!pair.value) error.value = '工程已变化，请重新加载两版结构。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
}
function inspect(view: 'draft' | 'live') {
  if (!pair.value) return
  workspace.selectView(view)
  if (view === 'draft') reviewedPair.value = pair.value
  open.value = false
  emit('inspectStructure')
}
function adopt() {
  if (
    !pair.value ||
    reviewedPair.value !== pair.value ||
    !current.value ||
    props.busy ||
    !props.canAdopt
  )
    return
  const revision = current.value.revision
  open.value = false
  emit('adopt', revision)
}
function changes(project: VideoProject, other: VideoProject) {
  const details: string[] = []
  function changed<T extends { id: string }>(
    rows: readonly T[],
    others: readonly T[],
    describe: (row: T) => string,
  ) {
    const byId = new Map(others.map((row) => [row.id, row]))
    for (const row of rows)
      if (JSON.stringify(row) !== JSON.stringify(byId.get(row.id)))
        details.push(describe(row))
  }
  changed(
    project.subtitles,
    other.subtitles,
    (cue) => formatTimecode(cue.start) + ' 字幕 · ' + cue.text,
  )
  changed(
    project.clips,
    other.clips,
    (clip) =>
      formatTimecode(clip.timelineStart) +
      ' 片段 · ' +
      (project.assets.find((asset) => asset.id === clip.assetId)?.displayName ??
        '离线素材') +
      '（源 ' +
      formatTimecode(clip.sourceIn) +
      '–' +
      formatTimecode(clip.sourceOut) +
      '）',
  )
  changed(
    project.motionScenes ?? [],
    other.motionScenes ?? [],
    (scene) =>
      formatTimecode(scene.startFrame / MOTION_FPS) +
      ' 动效 · ' +
      scene.name +
      ' · 第 ' +
      scene.version +
      ' 版',
  )
  changed(project.tracks, other.tracks, (track) => '轨道 · ' + track.name)
  changed(
    project.annotations ?? [],
    other.annotations ?? [],
    (item) => formatTimecode(item.start) + ' 标注',
  )
  if (JSON.stringify(project.canvas) !== JSON.stringify(other.canvas)) {
    const size = resolveCanvasSize(project.canvas)
    details.push(
      '画布 · ' +
        size.width +
        ' × ' +
        size.height +
        ' · ' +
        project.canvas.background,
    )
  }
  if (
    JSON.stringify(project.captionStyle) !== JSON.stringify(other.captionStyle)
  )
    details.push('字幕样式 · ' + (project.captionStyle?.fontSize ?? 54) + ' px')
  return details
}
const columns = computed(() => {
  const a = current.value,
    b = draft.value?.project
  if (!open.value || !a || !b) return []
  return [
    {
      label: '当前工程',
      version: 'r' + a.revision,
      project: a,
      details: changes(a, b),
      view: 'live' as const,
    },
    {
      label: '候选草稿',
      version: '第 ' + draft.value!.generation + ' 版',
      project: b,
      details: changes(b, a),
      view: 'draft' as const,
    },
  ]
})
</script>
<template>
  <div class="conflict-actions">
    <Button size="sm" variant="primary" :disabled="busy" @click="compare"
      >比较两版</Button
    >
    <Button size="sm" variant="ghost" :disabled="busy" @click="emit('keep')"
      >保留当前工程</Button
    >
  </div>
  <Modal v-model:open="open" title="比较当前工程与候选草稿" :width="680">
    <div v-if="pair" class="compare-pair">
      <section v-for="col in columns" :key="col.view" class="compare-version">
        <h3>
          {{ col.label }} <small>{{ col.version }}</small>
        </h3>
        <p>
          {{ col.project.clips.length }} 个片段 ·
          {{ col.project.subtitles.length }} 条字幕 ·
          {{ col.project.motionScenes?.length ?? 0 }} 幕动效
        </p>
        <ul
          v-if="col.details.length"
          tabindex="0"
          :aria-label="col.label + '的变动内容'"
        >
          <li v-for="(detail, i) in col.details" :key="i">{{ detail }}</li>
        </ul>
        <p v-else>此版没有新增或改写的内容。</p>
        <Button size="sm" @click="inspect(col.view)"
          >回看{{ col.label }}</Button
        >
      </section>
    </div>
    <p v-else role="status">
      {{ loading ? '正在读取两个版本…' : error || '工程已更新，请重新读取。' }}
      <Button v-if="!loading" size="sm" @click="compare">重新加载</Button>
    </p>
    <p class="compare-note">
      回看候选草稿后可替换当前时间线。采用后可通过撤销恢复当前工程。
    </p>
    <template #footer>
      <Button size="sm" @click="open = false">关闭</Button>
      <Button
        size="sm"
        variant="primary"
        :disabled="!pair || reviewedPair !== pair || !canAdopt || busy"
        @click="adopt"
        >采用此草稿</Button
      >
    </template>
  </Modal>
</template>
<style scoped>
.conflict-actions {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}
.compare-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}
.compare-version {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: var(--space-2);
  align-items: flex-start;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-md);
  padding: var(--space-3);
  background: rgb(var(--editor-panel));
}
.compare-version h3,
.compare-version p,
.compare-version ul,
.compare-note {
  margin: 0;
  overflow-wrap: anywhere;
}
.compare-version h3 {
  font-size: var(--fs-s);
  color: rgb(var(--editor-text));
}
.compare-version small,
.compare-version p,
.compare-note {
  font-size: var(--fs-xs);
  color: rgb(var(--editor-muted));
}
.compare-version ul {
  flex: 1;
  max-height: 24vh;
  width: 100%;
  box-sizing: border-box;
  overflow: auto;
  padding-left: var(--space-4);
  font-size: var(--fs-xs);
  line-height: 1.55;
}
.compare-note {
  margin-top: var(--space-3);
}
@media (max-width: 600px) {
  .compare-pair {
    gap: var(--space-2);
  }
  .compare-version {
    padding: var(--space-2);
  }
}
</style>
