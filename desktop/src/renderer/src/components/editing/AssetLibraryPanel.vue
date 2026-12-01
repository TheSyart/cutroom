<script setup lang="ts">
/** CapCut-style media library: search, filter, click-select + drag, dblclick source monitor, action menu. */
import emptyMedia from '../../assets/editor-empty-media.png'
import { computed, ref, watch } from 'vue'
import { core } from '../../api/http'
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Import,
  Loader2,
  MoreHorizontal,
  Music,
  Unlink2,
  X,
} from 'lucide-vue-next'
import type { VideoAsset } from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import Menu from '../ui/Menu.vue'
import MenuItem from '../ui/MenuItem.vue'
import SearchField from '../ui/SearchField.vue'
import AssetThumbnail from './AssetThumbnail.vue'
import { formatTimecode } from './editingViewModel'
import { useEditingWorkspace } from './editingStore'

const emit = defineEmits<{ import: []; 'inspect-clip': [] }>()
const workspace = useEditingWorkspace()
const query = ref('')
const filter = ref<'all' | 'video' | 'image' | 'audio'>('all')
const project = workspace.displayProject
const readOnly = workspace.readOnly
const importJob = computed(() => workspace.state.importJob)
const importBusy = computed(() => {
  const phase = importJob.value?.phase
  return (
    phase === 'copying' ||
    phase === 'finalizing' ||
    phase === 'probing' ||
    phase === 'transcribing'
  )
})
const importStageLabel = computed(() => {
  const job = importJob.value
  if (!job) return ''
  const current = Math.min(job.completed + 1, Math.max(1, job.total))
  switch (job.phase) {
    case 'copying':
      return job.total > 1
        ? `正在导入素材 ${current}/${job.total}`
        : '正在导入素材'
    case 'finalizing':
      return '正在写入工程清单'
    case 'probing':
      return job.total > 1
        ? `正在读取媒体信息 ${current}/${job.total}`
        : '正在读取媒体信息'
    case 'transcribing':
      return job.total > 1
        ? `正在自动转写 ${current}/${job.total}`
        : '正在自动转写'
    case 'done':
      return job.message || `已导入 ${job.total} 个素材`
    case 'error':
      return '素材导入失败'
    default:
      return ''
  }
})
const importBytesLabel = computed(() => {
  const job = importJob.value
  if (!job || job.totalBytes <= 0) return ''
  if (job.phase !== 'copying' && job.phase !== 'finalizing') return ''
  return `${formatBytes(job.copiedBytes)} / ${formatBytes(job.totalBytes)}`
})

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(value >= 100 || unit === 0 ? 0 : 1)} ${units[unit]}`
}

const redrawPending = ref(false)
const redrawError = ref('')
const menuOpen = ref(false)
const menuAnchor = ref<HTMLElement | null>(null)
const menuAssetId = ref<string | null>(null)
const menuAsset = computed(
  () => project.value?.assets.find((asset) => asset.id === menuAssetId.value) ?? null,
)
watch(
  () => workspace.state.selectedAssetId,
  () => {
    redrawError.value = ''
  },
)

async function redraw(asset: VideoAsset) {
  if (!asset.generation || readOnly.value || redrawPending.value) return
  const origin = workspace.captureProject()
  redrawPending.value = true
  redrawError.value = ''
  try {
    const generated = await core('imageGeneration.redraw', {
      sessionId: origin.sessionId,
      assetId: asset.id,
      expectedRevision: origin.revision,
    })
    if (!workspace.isCurrent(origin)) return
    await workspace.refreshFromDisk(origin.sessionId)
    if (workspace.isCurrent(origin) && generated.assetId)
      workspace.selectAsset(generated.assetId)
  } catch (cause) {
    if (workspace.isCurrent(origin))
      redrawError.value =
        cause instanceof Error ? cause.message : '生成新版本失败。'
  } finally {
    redrawPending.value = false
  }
}

const assets = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return (project.value?.assets ?? []).filter(
    (asset) =>
      (filter.value === 'all' || asset.kind === filter.value) &&
      (!needle || asset.displayName.toLowerCase().includes(needle)),
  )
})
const filters = [
  { id: 'all' as const, label: '全部' },
  { id: 'video' as const, label: '视频' },
  { id: 'audio' as const, label: '音频' },
  { id: 'image' as const, label: '图片' },
]

function missing(id: string): boolean {
  return workspace.displayMissingAssetIds.value.includes(id)
}
function offline(asset: VideoAsset): boolean {
  return Boolean(
    asset.kind === 'video' && asset.linkedSource && missing(asset.id),
  )
}
function relink(asset: VideoAsset): void {
  if (readOnly.value) return
  if (offline(asset)) workspace.openOfflineRelink(asset.id)
  else void workspace.relinkAsset(asset.id).catch(() => undefined)
}
function canPlace(asset: VideoAsset): boolean {
  return (
    !readOnly.value &&
    !missing(asset.id) &&
    (asset.kind === 'image' || asset.duration !== null)
  )
}
function add(asset: VideoAsset): void {
  if (!canPlace(asset)) return
  const origin = workspace.captureProject()
  void workspace
    .mutate({
      type: 'addClip',
      assetId: asset.id,
      placement: 'available',
      timelineStart: workspace.state.playhead,
    })
    .then(() => {
      if (!workspace.isCurrent(origin) || readOnly.value) return
      const clip = project.value?.clips.find(
        (c) => c.id === workspace.state.selectedClipId,
      )
      if (clip?.assetId === asset.id) {
        workspace.selectClip(clip.id)
        emit('inspect-clip')
      }
    })
    .catch(() => undefined)
}

function previewInMainMonitor(asset: VideoAsset): void {
  if (missing(asset.id)) {
    relink(asset)
    return
  }
  workspace.openSourcePreview?.(asset.id, asset.kind !== 'image')
}

function openAssetMenu(event: Event, asset: VideoAsset): void {
  const el = event.currentTarget as HTMLElement | null
  menuAnchor.value =
    el?.querySelector<HTMLElement>('.asset-menu-btn') ?? el
  menuAssetId.value = asset.id
  workspace.selectAsset(asset.id)
  menuOpen.value = true
}

function openAssetMenuFromButton(event: Event, asset: VideoAsset): void {
  menuAnchor.value = event.currentTarget as HTMLElement | null
  menuAssetId.value = asset.id
  workspace.selectAsset(asset.id)
  menuOpen.value = true
}

function startDrag(event: DragEvent, asset: VideoAsset): void {
  if (!canPlace(asset)) {
    event.preventDefault()
    return
  }
  workspace.state.draggedAssetId = asset.id
  event.dataTransfer?.setData('text/x-video-asset', asset.id)
  event.dataTransfer?.setData('text/plain', asset.displayName)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}
</script>

<template>
  <section class="asset-library" aria-label="素材库">
    <header class="library-header">
      <div class="library-title">
        <strong>素材</strong>
        <span :title="project?.name"
          >{{ project?.name }} · {{ project?.assets.length ?? 0 }} 项</span
        >
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        data-testid="asset-import"
        :disabled="readOnly || importBusy"
        @click="emit('import')"
      >
        <Loader2 v-if="importBusy" :size="14" class="spin" aria-hidden="true" />
        <Import v-else :size="14" aria-hidden="true" />
        {{ importBusy ? '导入中…' : '导入' }}
      </Button>
    </header>

    <div
      v-if="importJob"
      class="import-banner"
      :data-phase="importJob.phase"
      data-testid="asset-import-progress"
      :role="importJob.phase === 'error' ? 'alert' : 'status'"
    >
      <div class="import-banner-head">
        <span class="import-banner-title">
          <Loader2
            v-if="importBusy"
            :size="14"
            class="spin"
            aria-hidden="true"
          />
          <CheckCircle2
            v-else-if="importJob.phase === 'done'"
            :size="14"
            class="done-icon"
            aria-hidden="true"
          />
          <AlertCircle
            v-else
            :size="14"
            class="error-icon"
            aria-hidden="true"
          />
          <span>{{ importStageLabel }}</span>
        </span>
        <span v-if="importBusy" class="import-percent"
          >{{ importJob.percent }}%</span
        >
        <IconButton
          v-else
          size="sm"
          label="关闭导入提示"
          @click="workspace.dismissImportJob()"
        >
          <X :size="12" aria-hidden="true" />
        </IconButton>
      </div>
      <p
        v-if="importJob.phase === 'error' && importJob.message"
        class="import-banner-detail"
      >
        {{ importJob.message }}
      </p>
      <p
        v-else-if="importJob.currentFile || importBytesLabel"
        class="import-banner-detail"
        :title="importJob.currentFile"
      >
        <span class="import-file">{{ importJob.currentFile }}</span>
        <span v-if="importBytesLabel" class="import-bytes">{{
          importBytesLabel
        }}</span>
      </p>
      <div v-if="importBusy" class="import-track" aria-hidden="true">
        <span
          class="import-fill"
          :style="{
            transform: `scaleX(${Math.max(0.04, importJob.percent / 100)})`,
          }"
        />
      </div>
    </div>

    <p v-if="redrawError" class="redraw-error" role="alert">
      {{ redrawError }}
    </p>

    <SearchField
      v-model="query"
      class="library-search"
      aria-label="搜索素材"
      placeholder="搜索素材名称"
      size="sm"
    />

    <div class="filters" role="group" aria-label="素材筛选">
      <Button
        v-for="item in filters"
        :key="item.id"
        type="button"
        size="sm"
        class="filter"
        :class="{ active: filter === item.id }"
        :aria-pressed="filter === item.id"
        @click="filter = item.id"
      >
        {{ item.label }}
      </Button>
    </div>

    <div v-if="assets.length" class="asset-grid">
      <div
        v-for="asset in assets"
        :key="asset.id"
        class="asset-item"
        :class="{
          selected: workspace.state.selectedAssetId === asset.id,
          missing: missing(asset.id),
        }"
        @contextmenu.prevent="openAssetMenu($event, asset)"
      >
        <Button
          type="button"
          variant="ghost"
          class="asset-card"
          :class="{ selected: workspace.state.selectedAssetId === asset.id }"
          :data-testid="`asset-${asset.id}`"
          :data-offline-source="offline(asset) || undefined"
          :draggable="canPlace(asset)"
          :title="
            missing(asset.id)
              ? asset.displayName + (offline(asset) ? ' · 原片离线' : ' · 素材缺失')
              : `${asset.displayName} · 拖入时间线或双击预览`
          "
          @click="workspace.selectAsset(asset.id)"
          @dblclick="previewInMainMonitor(asset)"
          @dragstart="startDrag($event, asset)"
          @dragend="workspace.state.draggedAssetId = ''"
        >
          <span class="thumb">
            <span v-if="offline(asset)" class="offline-thumb" aria-hidden="true">
              <Unlink2 :size="18" />
            </span>
            <AssetThumbnail
              v-else
              :asset="asset"
              :session-id="workspace.state.sessionId"
            />
            <span v-if="missing(asset.id)" class="duration">
              {{ offline(asset) ? '原片离线' : '素材缺失' }}
            </span>
            <span
              v-else-if="
                asset.generation || asset.path?.startsWith('assets/generated/')
              "
              class="ai-badge"
              aria-label="AI 生成"
              >AI</span
            >
            <span
              v-if="!missing(asset.id) && asset.kind !== 'image'"
              class="duration"
            >
              {{ asset.duration ? formatTimecode(asset.duration) : '…' }}
            </span>
          </span>
          <span class="card-copy">
            <span class="kind">
              <Film v-if="asset.kind === 'video'" :size="12" />
              <Music v-else-if="asset.kind === 'audio'" :size="12" />
              <ImageIcon v-else :size="12" />
              {{
                asset.kind === 'audio'
                  ? '音频'
                  : asset.kind === 'video'
                    ? '视频'
                    : '图片'
              }}
            </span>
            <strong>{{ asset.displayName }}</strong>
          </span>
        </Button>
        <IconButton
          size="sm"
          class="asset-menu-btn"
          :data-testid="`asset-menu-${asset.id}`"
          label="素材操作"
          @click.stop="openAssetMenuFromButton($event, asset)"
          @dblclick.stop
        >
          <MoreHorizontal :size="14" />
        </IconButton>
      </div>
    </div>
    <div v-else-if="importBusy" class="library-importing">
      <Loader2 :size="20" class="spin" aria-hidden="true" />
      <strong>{{ importStageLabel }}</strong>
      <span v-if="importJob?.currentFile" class="importing-file">{{
        importJob.currentFile
      }}</span>
      <span v-if="importBytesLabel" class="importing-bytes">{{
        importBytesLabel
      }}</span>
    </div>
    <div v-else class="library-empty">
      <img
        v-if="!query && filter === 'all'"
        :src="emptyMedia"
        class="empty-illustration"
        alt=""
      />
      <span>{{
        query || filter !== 'all'
          ? '没有匹配的素材'
          : readOnly
            ? '草稿中没有素材'
            : '导入素材开始剪辑'
      }}</span>
      <Button v-if="!readOnly" type="button" size="sm" @click="emit('import')">
        <Import :size="14" />导入视频、音频或图片
      </Button>
    </div>

    <Menu
      v-model:open="menuOpen"
      :anchor="menuAnchor"
      label="素材操作"
      placement="bottom"
      align="end"
      dense
      :width="176"
    >
      <template v-if="menuAsset">
        <MenuItem
          data-testid="asset-menu-preview"
          :disabled="missing(menuAsset.id)"
          @select="previewInMainMonitor(menuAsset)"
        >
          在主框中预览
        </MenuItem>
        <MenuItem
          v-if="!readOnly"
          data-testid="asset-menu-add"
          :disabled="!canPlace(menuAsset)"
          @select="add(menuAsset)"
        >
          添加到播放头
        </MenuItem>
        <MenuItem
          v-if="!readOnly && menuAsset.generation"
          data-testid="redraw-image"
          :disabled="redrawPending"
          @select="redraw(menuAsset)"
        >
          {{ redrawPending ? '正在生成…' : '重绘为新素材' }}
        </MenuItem>
        <MenuItem
          v-if="!readOnly && missing(menuAsset.id)"
          data-testid="asset-menu-relink"
          @select="relink(menuAsset)"
        >
          {{ offline(menuAsset) ? '重新链接原片' : '重新链接文件' }}
        </MenuItem>
        <MenuItem
          v-if="!readOnly && missing(menuAsset.id)"
          data-testid="asset-menu-remove"
          tone="danger"
          @select="
            workspace.removeMissingAsset(menuAsset.id).catch(() => undefined)
          "
        >
          移除缺失素材
        </MenuItem>
        <MenuItem
          v-if="!readOnly && workspace.state.metadataErrors[menuAsset.id]"
          data-testid="asset-menu-retry-probe"
          @select="workspace.probeAssets([menuAsset], workspace.captureProject())"
        >
          重试读取媒体信息
        </MenuItem>
      </template>
    </Menu>
  </section>
</template>

<style scoped>
.asset-library {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: var(--space-2);
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 0 0 var(--space-2-5);
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-text));
}
.library-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  height: var(--editor-pane-header-h);
  padding: 0 var(--space-2-5) 0 var(--space-3);
  border-bottom: 0.5px solid rgb(var(--editor-line));
  background: rgb(var(--editor-panel-raised));
}
.library-header > div {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  min-width: 0;
}
.library-title span {
  overflow: hidden;
  max-width: 110px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.library-header strong {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
}
.library-header span {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.library-search {
  width: calc(100% - var(--space-5));
  margin-inline: var(--space-2-5);
}
.import-banner {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: var(--space-1);
  margin-inline: var(--space-2-5);
  padding: var(--space-2) var(--space-2-5);
  border: 0.5px solid rgb(var(--editor-accent) / 0.35);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-accent-soft) / 0.55);
}
.import-banner[data-phase='done'] {
  border-color: rgb(var(--ok) / 0.35);
  background: rgb(var(--ok-soft));
}
.import-banner[data-phase='error'] {
  border-color: rgb(var(--error) / 0.35);
  background: rgb(var(--error-soft));
}
.import-banner-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
}
.import-banner-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  min-width: 0;
  color: rgb(var(--editor-text));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}
.import-percent {
  flex: none;
  color: rgb(var(--editor-accent));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
}
.done-icon {
  flex: none;
  color: rgb(var(--ok));
}
.error-icon {
  flex: none;
  color: rgb(var(--error));
}
.import-banner-detail {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin: 0;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.import-file {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.import-bytes {
  flex: none;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.import-track {
  position: relative;
  height: 3px;
  overflow: hidden;
  border-radius: var(--r-full);
  background: rgb(var(--editor-line));
}
.import-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent));
  transform-origin: left center;
  transition: transform var(--motion-fast) var(--ease-standard);
}
.redraw-error {
  margin: 0 var(--space-2-5);
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  font-size: var(--fs-xxxs);
}
.library-importing {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1-5);
  padding: var(--space-5);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  text-align: center;
}
.library-importing strong {
  color: rgb(var(--editor-text));
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
}
.importing-file {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-xxxs);
}
.importing-bytes {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
}
.spin {
  flex: none;
  color: rgb(var(--editor-accent));
  animation: import-spin 1s linear infinite;
}
@keyframes import-spin {
  to {
    transform: rotate(360deg);
  }
}
.filters {
  display: flex;
  gap: 2px;
  margin-inline: var(--space-2-5);
  padding: 2px;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--editor-canvas));
}
.filter {
  flex: 1;
  height: 24px;
  padding: 0 var(--space-1-5);
  border-radius: var(--r-xs);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.filter.active {
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
}
.asset-grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: max-content;
  align-content: start;
  gap: var(--space-2);
  min-height: 0;
  overflow-y: auto;
  padding: 0 var(--space-2-5);
}
.asset-item {
  position: relative;
  min-width: 0;
  border: 0.5px solid transparent;
  border-radius: var(--r-sm);
}
.asset-item.selected {
  border-color: rgb(var(--editor-accent));
  background: rgb(var(--editor-accent-soft) / 0.45);
  box-shadow: 0 0 0 0.5px rgb(var(--editor-accent));
}
.asset-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  width: 100%;
  height: auto;
  min-width: 0;
  overflow: hidden;
  padding: 0;
  white-space: normal;
  border-radius: var(--r-sm);
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: grab;
}
.asset-grid .asset-card {
  height: auto;
  padding: 0;
  white-space: normal;
}
.asset-card:hover {
  background: var(--surface-hover);
}
.asset-menu-btn {
  position: absolute;
  top: var(--space-1);
  right: var(--space-1);
  z-index: var(--z-raised);
  width: var(--space-5);
  height: var(--space-5);
  border-radius: var(--r-xs);
  background: rgb(var(--media-overlay-bg) / 0.72);
  color: rgb(var(--media-overlay-fg));
  opacity: 0;
  transition: opacity var(--motion-fast) var(--ease-standard);
}
.asset-item:hover .asset-menu-btn,
.asset-item:focus-within .asset-menu-btn,
.asset-item.missing .asset-menu-btn {
  opacity: 1;
}
.asset-item .ai-badge {
  inset: var(--space-1) auto auto var(--space-1);
}
.thumb {
  position: relative;
  display: block;
  width: 100%;
  height: 82px;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-radius: var(--r-xs);
  background: rgb(var(--editor-canvas));
}
.duration {
  position: absolute;
  right: var(--space-1);
  bottom: var(--space-1);
  padding: 0 var(--space-1);
  border-radius: var(--r-xs);
  background: rgb(var(--media-overlay-bg) / 0.78);
  color: rgb(var(--media-overlay-fg));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
}
.asset-card[data-offline-source] {
  cursor: pointer;
}
.asset-card[data-offline-source] .duration,
.offline-thumb {
  color: rgb(var(--error));
  background: rgb(var(--error-soft));
}
.offline-thumb {
  display: grid;
  height: 100%;
  place-items: center;
  box-shadow: inset 0 0 0 1px rgb(var(--error) / 0.24);
}
.card-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  padding: 0 2px 2px;
}
.card-copy strong {
  display: block;
  max-width: 100%;
  overflow: hidden;
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-regular);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kind {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxxs);
}
.empty-illustration {
  width: min(125px, 28vh);
  height: auto;
}
.library-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 160px;
  padding: 0 var(--space-3);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  text-align: center;
}
.ai-badge {
  position: absolute;
  padding: 0 var(--space-1);
  border-radius: var(--r-xs);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
}
</style>
