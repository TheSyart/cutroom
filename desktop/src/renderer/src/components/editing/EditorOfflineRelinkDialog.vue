<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, Unlink } from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import Modal from '../ui/Modal.vue'
import { useEditingWorkspace } from './editingStore'
import { formatTimecode } from './editingViewModel'

const workspace = useEditingWorkspace()
const selected = ref('')
const busy = ref<'file' | 'folder' | null>(null)
const feedback = ref('')
const failed = ref(false)
const request = computed(() => workspace.state.offlineRelink)
const open = computed({
  get: () => Boolean(request.value),
  set: (value: boolean) => {
    if (!value && !busy.value) workspace.closeOfflineRelink()
  },
})
const rows = computed(() => {
  const assets = new Map(
    workspace.state.project?.assets.map((asset) => [asset.id, asset]),
  )
  const missing = new Set(workspace.state.missingAssetIds)
  return (request.value?.assetIds ?? []).flatMap((id) => {
    const asset = assets.get(id)
    return asset?.linkedSource
      ? [
          {
            id,
            name: asset.displayName,
            path: asset.linkedSource.path,
            duration: asset.duration,
            missing: missing.has(id),
          },
        ]
      : []
  })
})
const remaining = computed(() => rows.value.filter((row) => row.missing))
const restored = computed(() => rows.value.length - remaining.value.length)

watch(
  request,
  (next) => {
    selected.value = next?.selectedId ?? ''
    feedback.value = ''
    failed.value = false
  },
  { immediate: true },
)

watch(remaining, (next) => {
  if (!next.some((row) => row.id === selected.value))
    selected.value = next[0]?.id ?? ''
})

function shortPath(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts.length > 4
    ? [parts[0], parts[1], '…', parts.at(-1)].join(' / ')
    : path
}

async function reconnect(kind: 'file' | 'folder'): Promise<void> {
  if (busy.value || workspace.readOnly.value) return
  const ids =
    kind === 'file'
      ? selected.value
        ? [selected.value]
        : []
      : remaining.value.map((row) => row.id)
  if (!ids.length) return
  const current = request.value
  busy.value = kind
  feedback.value = ''
  failed.value = false
  try {
    const matched = await workspace.reconnectOfflineVideos(kind, ids)
    if (request.value !== current || matched === undefined) return
    failed.value = matched.length === 0
    feedback.value = matched.length
      ? `已恢复 ${matched.length} 个原片。时间线和字幕保持原位。`
      : kind === 'file'
        ? '文件内容与原片不一致，请选择原文件。'
        : '这个文件夹没有找到尚未链接的原片。'
  } catch (cause) {
    if (request.value !== current) return
    failed.value = true
    feedback.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <Modal
    v-model:open="open"
    title="链接原片"
    description="选择移动后的原文件，或从文件夹中匹配多条素材。"
    :width="760"
    :closable="!busy"
    :close-on-mask="false"
  >
    <div class="relink-table" :aria-busy="Boolean(busy)">
      <table>
        <thead>
          <tr>
            <th scope="col">素材</th>
            <th scope="col">文件位置</th>
            <th scope="col" class="time">时长</th>
            <th scope="col">状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id" :data-asset-id="row.id">
            <td>
              <Button
                size="sm"
                v-if="row.missing"
                type="button"
                class="row-select"
                :aria-pressed="selected === row.id"
                :disabled="Boolean(busy)"
                :title="row.name"
                @click="selected = row.id"
              >
                {{ row.name }}
              </Button>
              <span v-else :title="row.name" class="row-name">{{
                row.name
              }}</span>
            </td>
            <td>
              <span class="path" :title="row.path">{{
                shortPath(row.path)
              }}</span>
            </td>
            <td class="time">
              {{ row.duration == null ? '—' : formatTimecode(row.duration) }}
            </td>
            <td>
              <span class="row-status" :class="{ ready: !row.missing }">
                <Unlink v-if="row.missing" :size="14" aria-hidden="true" />
                <Check v-else :size="14" aria-hidden="true" />
                {{ row.missing ? '待链接' : '已链接' }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div
      class="relink-progress"
      role="status"
      data-testid="offline-relink-progress"
    >
      <strong>已链接 {{ restored }} / {{ rows.length }}</strong>
      <span>{{
        remaining.length ? `待链接 ${remaining.length} 个` : '全部原片可用'
      }}</span>
    </div>
    <p
      v-if="busy || feedback"
      class="relink-feedback"
      :class="{ failed }"
      role="status"
    >
      {{ busy ? '正在选择或校验原片…' : feedback }}
    </p>
    <template #footer>
      <div class="relink-actions">
        <Button
          v-if="remaining.length"
          variant="secondary"
          :disabled="Boolean(busy)"
          @click="open = false"
        >
          稍后处理
        </Button>
        <div class="relink-right">
          <template v-if="remaining.length">
            <Button
              variant="secondary"
              :disabled="Boolean(busy) || !selected || workspace.readOnly.value"
              :loading="busy === 'file'"
              @click="reconnect('file')"
              >选择原片</Button
            >
            <Button
              variant="primary"
              :disabled="Boolean(busy) || workspace.readOnly.value"
              :loading="busy === 'folder'"
              @click="reconnect('folder')"
              >选择文件夹匹配</Button
            >
          </template>
          <Button v-else variant="primary" @click="open = false">完成</Button>
        </div>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.relink-table {
  max-height: min(30vh, 252px);
  overflow: auto;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
}

table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  text-align: left;
  font: var(--font-xs);
}

th,
td {
  padding: var(--space-2) var(--space-3);
}

th {
  position: sticky;
  z-index: var(--z-raised);
  top: 0;
  color: rgb(var(--editor-muted));
  background: rgb(var(--surface-raised));
  font-weight: var(--weight-medium);
}

th:nth-child(1) {
  width: 28%;
}
th:nth-child(2) {
  width: 44%;
}
th:nth-child(3) {
  width: 11%;
}
th:nth-child(4) {
  width: 17%;
}

td {
  border-top: 0.5px solid rgb(var(--editor-line));
}

.row-select,
.row-name,
.path {
  display: block;
  width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.row-select {
  padding: var(--space-1) 0;
  border: 0;
  color: rgb(var(--editor-text));
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.row-select:focus-visible {
  outline: 2px solid rgb(var(--editor-accent));
  outline-offset: 2px;
  border-radius: var(--r-sm);
}

.row-select[aria-pressed='true'] {
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
}

.path {
  color: rgb(var(--editor-muted));
}
.time {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.row-status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: rgb(var(--error));
  white-space: nowrap;
}

.row-status.ready {
  color: rgb(var(--ok));
}

.relink-progress,
.relink-actions,
.relink-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.relink-progress,
.relink-actions {
  justify-content: space-between;
}

.relink-progress {
  margin-top: var(--space-3);
  color: rgb(var(--editor-muted));
  font: var(--font-xs);
}

.relink-progress strong {
  color: rgb(var(--editor-accent));
}

.relink-feedback {
  margin: var(--space-2) 0 0;
  color: rgb(var(--editor-muted));
  overflow-wrap: anywhere;
  font: var(--font-xs);
}

.relink-feedback.failed {
  color: rgb(var(--error));
}

.relink-actions {
  width: 100%;
}
.relink-right {
  margin-left: auto;
  justify-content: flex-end;
}

@media (max-width: 540px) {
  th,
  td {
    padding: var(--space-2) var(--space-1-5);
  }
  th:nth-child(1) {
    width: 37%;
  }
  th:nth-child(2) {
    width: 36%;
  }
  th:nth-child(4) {
    width: 27%;
  }
  .time {
    display: none;
  }
}
</style>
