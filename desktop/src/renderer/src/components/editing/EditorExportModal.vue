<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import type { CoreOperationResult } from '@emperor/core/api'
import {
  estimateExportSizeBytes,
  finalVideoDuration,
  resolveExportDimensions,
  type ExportAudioFormat,
  type ExportContainerFormat,
  type ExportFps,
  type ExportQualityPreset,
  type ExportResolutionPreset,
} from '@emperor/core/editing'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Film,
  FolderOpen,
  Headphones,
  Sparkles,
  Subtitles,
} from 'lucide-vue-next'
import type { VideoExportOptions } from '../../../../shared/ipc-contract'
import {
  onCoreEvent,
  revealVideoExport,
  selectDirectory,
} from '../../api/backend'
import { core } from '../../api/http'
import Button from '../ui/Button.vue'
import Checkbox from '../ui/Checkbox.vue'
import LinkButton from '../ui/LinkButton.vue'
import Modal from '../ui/Modal.vue'
import TextField from '../ui/TextField.vue'
import { triggerLiquidGlassSweep } from '../ui/liquidGlassKit'
import AssetThumbnail from './AssetThumbnail.vue'
import CoverImage from './CoverImage.vue'
import {
  cancelEditorExport,
  clearFinishedEditorExport,
  editorExport,
  startEditorExport,
} from './exportState'
import { useEditingWorkspace } from './editingStore'

type Gallery = CoreOperationResult<'videoCover.get'>
type CoverVariant = Gallery['sets'][number]['variants'][number]
type DeliveryTierId = 'recommended' | '4k' | 'audio_only'

interface DeliveryTier {
  id: DeliveryTierId
  title: string
  spec: string
  hint: string
}

const DELIVERY_TIERS: readonly DeliveryTier[] = [
  {
    id: 'recommended',
    title: '推荐成片',
    spec: '1080P · MP4',
    hint: '画质与体积均衡，适合抖音 / B 站 / 微信视频号等主流平台',
  },
  {
    id: '4k',
    title: '4K 超清',
    spec: '2160P · MP4',
    hint: '高动态细节更稳，适合大屏演示、归档与高码率发布',
  },
  {
    id: 'audio_only',
    title: '仅导出音频',
    spec: 'MP3 · 320 kbps',
    hint: '提取完整混音音轨，适合播客、配音复核或二次剪辑',
  },
] as const

const props = defineProps<{
  projectName: string
  exportBlock: string
}>()

const emit = defineEmits<{
  'cover-chat': []
  'focus-offline': [assetId: string]
}>()

const open = defineModel<boolean>('open', { default: false })
const workspace = useEditingWorkspace()

const title = ref('')
const directory = ref('')
const deliveryTier = ref<DeliveryTierId>('recommended')
const fps = ref<ExportFps>(30)
const brandOutro = ref(true)
const exportSrt = ref(false)
const outroPreviewOpen = ref(false)
const outroPlayer = ref<HTMLVideoElement | null>(null)
const selectedGalleryVariant = ref<CoverVariant | null>(null)
const coverGallery = ref<Gallery | null>(null)
const copiedPath = ref(false)
const actionError = ref('')
const loadingDefaults = ref(false)

let hydrating = false
let settingsRead = 0
let pendingSave: Promise<void> | undefined

const project = computed(() => workspace.state.project)
const totalDuration = computed(() => workspace.layout.value.totalDuration)
const subtitleCount = computed(() => project.value?.subtitles?.length ?? 0)

const isAudioOnly = computed(() => deliveryTier.value === 'audio_only')
const exportVideo = computed(() => !isAudioOnly.value)
const exportAudio = computed(() => isAudioOnly.value)
const resolutionPreset = computed<ExportResolutionPreset>(() =>
  deliveryTier.value === '4k' ? '4k' : '1080p',
)
const codec = computed<'h264' | 'hevc'>(() =>
  deliveryTier.value === '4k' ? 'hevc' : 'h264',
)
const quality = computed<ExportQualityPreset>(() =>
  deliveryTier.value === '4k' ? 'high' : 'recommended',
)
const format: ExportContainerFormat = 'mp4'
const audioFormat: ExportAudioFormat = 'mp3'

const offlineTimelineAssets = computed(() => {
  const current = project.value
  if (!current) return []
  const missingSet = new Set(workspace.state.missingAssetIds ?? [])
  if (!missingSet.size) return []
  const seen = new Set<string>()
  const result: Array<{ id: string; displayName: string }> = []
  for (const clip of current.clips) {
    if (!missingSet.has(clip.assetId) || seen.has(clip.assetId)) continue
    seen.add(clip.assetId)
    const asset = current.assets.find((item) => item.id === clip.assetId)
    if (asset) result.push({ id: asset.id, displayName: asset.displayName })
  }
  return result
})

const firstVisualPoster = computed(() => {
  const current = project.value
  if (!current) return null
  for (const clip of current.clips) {
    const asset = current.assets.find((item) => item.id === clip.assetId)
    if (asset && (asset.kind === 'video' || asset.kind === 'image')) {
      return { asset, posterTime: clip.sourceIn }
    }
  }
  return null
})

const outputDimensions = computed(() =>
  resolveExportDimensions(
    project.value?.canvas ?? { fit: 'contain', background: 'black' },
    resolutionPreset.value,
  ),
)

const outroClips = import.meta.glob<string>('../../assets/brand-outro/*.mp4', {
  eager: true,
  import: 'default',
  query: '?url',
})
const previewRatios = [
  [16 / 9, 'landscape'],
  [9 / 16, 'portrait'],
  [1, 'square'],
  [4 / 3, 'classic'],
  [3 / 4, 'upright'],
  [21 / 9, 'wide'],
] as const
const previewRatio = computed(
  () => outputDimensions.value.width / outputDimensions.value.height,
)
const previewSource = computed(() => {
  const match = previewRatios.find(
    ([ratio]) => Math.abs(previewRatio.value - ratio) < 0.003,
  )
  return outroClips[
    `../../assets/brand-outro/outro-${match?.[1] ?? 'square'}.mp4`
  ]
})

function matchPreviewMatte(event: Event): void {
  const video = event.currentTarget as HTMLVideoElement
  if (!video.videoWidth) return
  const pixel = document.createElement('canvas')
  pixel.width = pixel.height = 1
  const context = pixel.getContext('2d')
  if (!context) return
  try {
    context.drawImage(video, 0, 0, 1, 1, 0, 0, 1, 1)
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data
    video.style.backgroundColor = `rgb(${r}, ${g}, ${b})`
  } catch {
    // Keep default matte surface.
  }
}

async function replayOutro(): Promise<void> {
  const video = outroPlayer.value
  if (!video) return
  video.currentTime = 0
  try {
    await video.play()
  } catch (error) {
    if (video === outroPlayer.value)
      actionError.value = error instanceof Error ? error.message : String(error)
  }
}

const sizeEstimate = computed(() =>
  estimateExportSizeBytes(totalDuration.value, {
    exportVideo: exportVideo.value,
    brandOutro: exportVideo.value && brandOutro.value,
    width: outputDimensions.value.width,
    height: outputDimensions.value.height,
    fps: fps.value,
    codec: codec.value,
    quality: quality.value,
    exportAudio: exportAudio.value,
    audioFormat,
  }),
)

function formatChineseDuration(seconds: number): string {
  const totalSec = Math.max(0, Math.round(seconds * 100) / 100)
  const hours = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = Number((totalSec % 60).toFixed(2))
  if (hours > 0) return `${hours} 时 ${mins} 分 ${secs} 秒`
  if (mins > 0) return `${mins} 分 ${secs} 秒`
  return `${secs} 秒`
}

function formatByteEstimate(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB'
  const mb = bytes / (1024 * 1024)
  if (mb >= 1024) return `约 ${(mb / 1024).toFixed(2)} GB`
  if (mb >= 1) return `约 ${Math.round(mb)} MB`
  return `约 ${Math.max(1, Math.round(bytes / 1024))} KB`
}

function formatClock(ms?: number | null): string {
  if (ms === undefined || ms === null || !Number.isFinite(ms) || ms < 0)
    return ''
  const sec = Math.round(ms / 1000)
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

const formattedBodyDuration = computed(() =>
  formatChineseDuration(totalDuration.value),
)
const formattedVideoDuration = computed(() =>
  formatChineseDuration(
    finalVideoDuration(totalDuration.value, fps.value, brandOutro.value),
  ),
)
const estimatedSizeLabel = computed(() =>
  formatByteEstimate(sizeEstimate.value.totalBytes),
)

const deliveryFilePreview = computed(() => {
  const stem = title.value.trim() || props.projectName || '成片'
  const primary = isAudioOnly.value ? `${stem}.mp3` : `${stem}.mp4`
  const list = [primary]
  if (exportSrt.value) list.push(`${stem}.srt`)
  return list
})

const footerSummaryText = computed(() => {
  if (isAudioOnly.value) {
    return `音频 ${formattedBodyDuration.value} · ${estimatedSizeLabel.value}${exportSrt.value ? ' · 含 .srt 字幕' : ''}`
  }
  return `成片 ${formattedVideoDuration.value} · ${outputDimensions.value.width}×${outputDimensions.value.height} · ${estimatedSizeLabel.value}${exportSrt.value ? ' · 含 .srt 字幕' : ''}`
})

const currentExport = computed(() => {
  const job = editorExport.value
  return job?.owner.projectId === project.value?.projectId &&
    job?.owner.sessionId === workspace.state.sessionId
    ? job
    : null
})
const exporting = computed(() =>
  Boolean(currentExport.value && !currentExport.value.result),
)
const exportResult = computed(() => currentExport.value?.result ?? null)
const isProgressView = computed(() => Boolean(currentExport.value))

watch(
  () => exportResult.value?.kind,
  (next, prev) => {
    if (next === 'done' && prev !== 'done') {
      const anchor =
        document.querySelector('[data-testid="export-progress-panel"]') ??
        document.querySelector('[data-testid="editor-export"]')
      triggerLiquidGlassSweep(anchor, () => {})
    }
  },
)

const activeSpec = computed(() => {
  const opts = currentExport.value?.options
  const vEnabled = opts ? opts.exportVideo !== false : exportVideo.value
  const done =
    exportResult.value?.kind === 'done' ? exportResult.value : undefined
  const plannedOutro = opts?.brandOutro ?? brandOutro.value
  const usedFps = opts?.fps ?? fps.value
  const plannedDuration = vEnabled
    ? finalVideoDuration(totalDuration.value, usedFps, plannedOutro)
    : totalDuration.value
  return {
    title: (opts?.filename ?? title.value).trim() || props.projectName,
    video: vEnabled,
    brandOutro: vEnabled && (done?.brandOutro ?? plannedOutro),
    outputDuration: formatChineseDuration(done?.duration ?? plannedDuration),
    bodyDuration: formatChineseDuration(
      done?.bodyDuration ?? totalDuration.value,
    ),
    srtPath: done?.srtPath,
  }
})

const phaseLabel = computed(() => {
  if (currentExport.value?.cancelling) return '正在取消导出…'
  switch (currentExport.value?.phase) {
    case 'preparing':
      return '正在准备导出资源…'
    case 'motion':
      return '正在渲染动效图层…'
    case 'audio':
      return '正在编码并校验音频…'
    case 'encoding':
      return '正在编码视频轨…'
    default:
      return '正在准备导出…'
  }
})

const progressRatio = computed(() => {
  if (exportResult.value?.kind === 'done') return 1
  const pct = currentExport.value?.percent
  if (pct === null || pct === undefined) return 0.04
  return Math.max(0.02, Math.min(1, pct / 100))
})

const progressPercentLabel = computed(() => {
  if (exportResult.value?.kind === 'done') return '100%'
  const pct = currentExport.value?.percent
  return pct === null || pct === undefined ? '准备中' : `${pct}%`
})

const cannotStartExport = computed(
  () => Boolean(props.exportBlock) || offlineTimelineAssets.value.length > 0,
)

function tierFromSaved(saved?: {
  exportVideo?: boolean
  exportAudio?: boolean
  resolutionPreset?: ExportResolutionPreset
}): DeliveryTierId {
  if (saved?.exportVideo === false && saved?.exportAudio) return 'audio_only'
  if (saved?.resolutionPreset === '4k') return '4k'
  return 'recommended'
}

async function refreshExportDefaults(sessionId: string): Promise<void> {
  const request = ++settingsRead
  try {
    if (pendingSave) await pendingSave
    const manifest = await core('videoProject.getManifest', { sessionId })
    if (
      workspace.state.sessionId !== sessionId ||
      !open.value ||
      request !== settingsRead
    )
      return
    const saved = manifest?.settings?.defaultExport
    hydrating = true
    deliveryTier.value = tierFromSaved(saved)
    brandOutro.value = saved?.brandOutro ?? true
    exportSrt.value = saved?.exportSrt ?? false
    fps.value = manifest?.settings?.fps ?? 30
  } catch (error) {
    if (request === settingsRead)
      actionError.value = error instanceof Error ? error.message : String(error)
  } finally {
    hydrating = false
    if (request === settingsRead) loadingDefaults.value = false
  }
}

async function loadDefaultsAndCover(): Promise<void> {
  const sessionId = workspace.state.sessionId
  const currentProject = project.value
  if (!sessionId || !currentProject) return
  loadingDefaults.value = true
  actionError.value = ''
  outroPreviewOpen.value = false
  if (!title.value || title.value === props.projectName) {
    title.value = currentProject.name || props.projectName
  }
  if (!directory.value) directory.value = workspace.state.projectPath || ''
  await refreshExportDefaults(sessionId)
  try {
    const gallery = await core('videoCover.get', {
      sessionId,
      projectId: currentProject.projectId,
    })
    if (workspace.state.sessionId !== sessionId) return
    coverGallery.value = gallery
    const ready = gallery.sets
      .flatMap((set) => set.variants)
      .find((variant) => variant.status === 'ready' && variant.path)
    selectedGalleryVariant.value = ready ?? null
  } catch {
    coverGallery.value = null
    selectedGalleryVariant.value = null
  }
}

watch(
  () =>
    [open.value, workspace.state.sessionId, project.value?.projectId] as const,
  ([isOpen]) => {
    if (isOpen) void loadDefaultsAndCover()
  },
  { immediate: true },
)

const savedExportOptions = computed(() => ({
  codec: codec.value,
  quality: quality.value,
  format,
  resolutionPreset: resolutionPreset.value,
  exportVideo: exportVideo.value,
  exportAudio: exportAudio.value,
  audioFormat,
  brandOutro: brandOutro.value,
  exportSrt: exportSrt.value,
}))

watch(
  savedExportOptions,
  (next, previous) => {
    const sessionId = workspace.state.sessionId
    if (hydrating || !open.value || !sessionId) return
    ++settingsRead
    loadingDefaults.value = false
    const changed = Object.fromEntries(
      Object.entries(next).filter(
        ([key, value]) => previous[key as keyof typeof next] !== value,
      ),
    )
    if (!Object.keys(changed).length) return
    const save = async () => {
      try {
        await core('videoProject.updateSettings', {
          sessionId,
          settings: { defaultExport: changed },
        })
      } catch (error) {
        if (workspace.state.sessionId === sessionId)
          actionError.value =
            error instanceof Error ? error.message : String(error)
      }
    }
    const write = pendingSave ? pendingSave.then(save) : save()
    pendingSave = write
    void write.then(() => {
      if (pendingSave === write) pendingSave = undefined
    })
  },
  { flush: 'sync' },
)

watch([brandOutro, exportVideo], ([brand, video]) => {
  if (!brand || !video) outroPreviewOpen.value = false
})

const unsubscribe = onCoreEvent((event) => {
  if (!open.value || !event || typeof event !== 'object') return
  const data = event as Record<string, unknown>
  if (
    data.event === 'video_project_changed' &&
    data.session_id === workspace.state.sessionId
  )
    void refreshExportDefaults(workspace.state.sessionId)
})
onUnmounted(unsubscribe)

function openCoverChat(): void {
  open.value = false
  emit('cover-chat')
}

async function pickDirectory(): Promise<void> {
  const chosen = await selectDirectory({
    title: '选择导出位置',
    createDirectory: true,
  })
  if (chosen) directory.value = chosen
}

function buildOptions(): VideoExportOptions {
  return {
    ...(directory.value.trim() ? { directory: directory.value.trim() } : {}),
    ...(title.value.trim() ? { filename: title.value.trim() } : {}),
    exportVideo: exportVideo.value,
    brandOutro: exportVideo.value ? brandOutro.value : false,
    exportSrt: exportSrt.value,
    resolutionPreset: resolutionPreset.value,
    format,
    codec: codec.value,
    quality: quality.value,
    fps: fps.value,
    exportAudio: exportAudio.value,
    audioFormat,
  }
}

function confirmStartExport(): void {
  const current = project.value
  if (!current || cannotStartExport.value || exporting.value) return
  actionError.value = ''
  if (currentExport.value?.result)
    clearFinishedEditorExport(currentExport.value.owner)
  void startEditorExport(
    workspace.state.sessionId,
    current.projectId,
    current.revision,
    buildOptions(),
  )
}

async function onCancelExport(): Promise<void> {
  const job = currentExport.value
  if (!job || !exporting.value) return
  try {
    await cancelEditorExport(job.owner)
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : String(error)
  }
}

async function onRevealExport(): Promise<void> {
  const job = currentExport.value
  if (!job) return
  try {
    await revealVideoExport(job.owner)
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : String(error)
  }
}

async function copyOutputPath(): Promise<void> {
  if (exportResult.value?.kind !== 'done') return
  try {
    await navigator.clipboard?.writeText(exportResult.value.path)
    copiedPath.value = true
    setTimeout(() => {
      copiedPath.value = false
    }, 1400)
  } catch {
    copiedPath.value = false
  }
}

function resetFinishedExport(): void {
  if (currentExport.value?.result)
    clearFinishedEditorExport(currentExport.value.owner)
}
</script>

<template>
  <Modal v-model:open="open" title="导出成片" :width="720">
    <!-- Progress / Result View -->
    <div
      v-if="isProgressView"
      class="progress-view"
      data-testid="export-progress-panel"
    >
      <div class="progress-head">
        <div class="progress-title-row">
          <CheckCircle2
            v-if="exportResult?.kind === 'done'"
            :size="16"
            class="icon-ok"
            aria-hidden="true"
          />
          <AlertCircle
            v-else-if="exportResult?.kind === 'failed'"
            :size="16"
            class="icon-err"
            aria-hidden="true"
          />
          <Film v-else :size="16" class="icon-live" aria-hidden="true" />
          <strong>{{
            exportResult?.kind === 'done'
              ? '导出已完成'
              : exportResult?.kind === 'failed'
                ? '导出未完成'
                : exportResult?.kind === 'cancelled'
                  ? '导出已取消'
                  : phaseLabel
          }}</strong>
        </div>
        <span class="progress-pct">{{ progressPercentLabel }}</span>
      </div>

      <div
        class="progress-track"
        role="progressbar"
        :aria-valuenow="Math.round(progressRatio * 100)"
      >
        <div
          class="progress-fill"
          :data-done="exportResult?.kind === 'done' || undefined"
          :style="{ transform: `scaleX(${progressRatio})` }"
        />
      </div>

      <div
        v-if="exporting && (currentExport?.elapsedMs || currentExport?.etaMs)"
        class="progress-timing"
      >
        <span v-if="currentExport?.elapsedMs">
          已用时 {{ formatClock(currentExport.elapsedMs) }}
        </span>
        <span v-if="currentExport?.etaMs">
          预计剩余 {{ formatClock(currentExport.etaMs) }}
        </span>
      </div>

      <div class="receipt-grid">
        <div class="receipt-row">
          <span class="receipt-key">成片标题</span>
          <span class="receipt-val">{{ activeSpec.title }}</span>
        </div>
        <div class="receipt-row">
          <span class="receipt-key">{{
            activeSpec.video ? '成片时长' : '音频时长'
          }}</span>
          <span class="receipt-val">
            {{ activeSpec.outputDuration }}
            <span
              v-if="activeSpec.video && activeSpec.brandOutro"
              class="receipt-sub"
            >
              （正文 {{ activeSpec.bodyDuration }}）
            </span>
          </span>
        </div>
        <div v-if="activeSpec.video" class="receipt-row">
          <span class="receipt-key">Cutroom 片尾</span>
          <span class="receipt-val" data-testid="export-brand-outro-result">
            {{ activeSpec.brandOutro ? '已添加' : '已关闭' }}
          </span>
        </div>
        <div v-if="exportResult?.kind === 'done'" class="receipt-row">
          <span class="receipt-key">输出文件</span>
          <span class="receipt-path">{{ exportResult.path }}</span>
        </div>
        <div
          v-if="exportResult?.kind === 'done' && activeSpec.srtPath"
          class="receipt-row"
          data-testid="export-srt-result"
        >
          <span class="receipt-key">字幕文件</span>
          <span class="receipt-path">{{ activeSpec.srtPath }}</span>
        </div>
      </div>

      <p
        v-if="exportResult?.kind === 'failed'"
        class="export-error"
        role="alert"
      >
        {{ exportResult.message }}
      </p>
    </div>

    <!-- Minimal 1-Screen Delivery Card -->
    <div v-else class="delivery-grid" data-testid="export-delivery-card">
      <!-- Left: Visual Preview & Delivery Manifest -->
      <aside class="delivery-preview">
        <div class="cover-frame">
          <CoverImage
            v-if="selectedGalleryVariant?.path && workspace.state.sessionId"
            :session-id="workspace.state.sessionId"
            :path="selectedGalleryVariant.path"
            :alt="title || projectName"
          />
          <AssetThumbnail
            v-else-if="firstVisualPoster && workspace.state.sessionId"
            :session-id="workspace.state.sessionId"
            :asset="firstVisualPoster.asset"
            :poster-time="firstVisualPoster.posterTime"
            fit="cover"
          />
          <div v-else class="cover-empty">
            <Film :size="16" aria-hidden="true" />
            <span>暂无画面封面</span>
          </div>
          <span class="cover-spec-pill">
            {{
              isAudioOnly
                ? 'MP3 音频'
                : `${outputDimensions.width}×${outputDimensions.height}`
            }}
          </span>
        </div>

        <Button
          size="sm"
          variant="ghost"
          class="cover-agent-btn"
          @click="openCoverChat"
        >
          <Sparkles :size="12" aria-hidden="true" />
          让 Agent 生成或微调封面
        </Button>

        <div class="manifest-box">
          <div class="manifest-title">本次交付清单</div>
          <ul class="manifest-files">
            <li v-for="file in deliveryFilePreview" :key="file">{{ file }}</li>
          </ul>
          <div class="manifest-note">
            Cutroom 已按素材原生规格自动匹配最优编码与帧率，无需手动调参。
          </div>
        </div>
      </aside>

      <!-- Right: Clean Delivery Choices -->
      <div class="delivery-form">
        <div
          v-if="offlineTimelineAssets.length"
          class="offline-alert"
          role="alert"
        >
          <span
            >有
            {{ offlineTimelineAssets.length }} 个素材离线，请先重新定位。</span
          >
        </div>
        <p v-if="actionError" class="export-error" role="alert">
          {{ actionError }}
        </p>

        <div class="field-group">
          <label class="field-label" for="export-title-input">成片标题</label>
          <TextField
            id="export-title-input"
            v-model="title"
            size="sm"
            placeholder="输入导出文件名"
            data-testid="export-title-input"
          />
        </div>

        <div class="field-group">
          <span class="field-label">导出位置</span>
          <div class="dir-row">
            <span class="dir-path" :title="directory">{{
              directory || '默认导出到当前工程目录'
            }}</span>
            <Button
              size="sm"
              variant="secondary"
              data-testid="export-pick-dir"
              @click="pickDirectory"
            >
              <FolderOpen :size="12" aria-hidden="true" />
              更改
            </Button>
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">交付规格</span>
          <div class="tier-list" role="radiogroup" aria-label="交付规格">
            <Button
              v-for="tier in DELIVERY_TIERS"
              :key="tier.id"
              variant="ghost"
              size="sm"
              :glass="false"
              class="tier-card"
              :class="{ 'is-selected': deliveryTier === tier.id }"
              role="radio"
              :aria-checked="deliveryTier === tier.id"
              :data-export-tier="tier.id"
              @click="deliveryTier = tier.id"
            >
              <span class="tier-head">
                <span class="tier-name">
                  <Headphones
                    v-if="tier.id === 'audio_only'"
                    :size="14"
                    aria-hidden="true"
                  />
                  <Film v-else :size="14" aria-hidden="true" />
                  <span>{{ tier.title }}</span>
                  <span class="tier-spec">{{ tier.spec }}</span>
                </span>
                <Check
                  v-if="deliveryTier === tier.id"
                  :size="14"
                  class="tier-check"
                  aria-hidden="true"
                />
              </span>
              <span class="tier-hint">{{ tier.hint }}</span>
            </Button>
          </div>
        </div>

        <div class="toggles-box">
          <div class="toggle-row">
            <Checkbox v-model="exportSrt" data-testid="export-srt-toggle">
              <span class="toggle-text">
                <Subtitles :size="14" aria-hidden="true" />
                <span>同时导出 .srt 字幕文件</span>
              </span>
            </Checkbox>
            <span class="toggle-meta">
              {{
                subtitleCount > 0
                  ? `${subtitleCount} 条字幕`
                  : '有字幕时自动生成'
              }}
            </span>
          </div>

          <div class="toggle-row">
            <Checkbox
              v-model="brandOutro"
              :disabled="isAudioOnly"
              data-testid="export-brand-outro-toggle"
            >
              <span class="toggle-text"
                >添加 Cutroom 品牌片尾（2 秒 · 静音）</span
              >
            </Checkbox>
            <LinkButton
              v-if="brandOutro && !isAudioOnly && previewSource"
              class="outro-link"
              data-testid="export-brand-outro-preview-toggle"
              @click="outroPreviewOpen = !outroPreviewOpen"
            >
              {{ outroPreviewOpen ? '收起预览' : '预览片尾' }}
            </LinkButton>
          </div>

          <div
            v-if="
              outroPreviewOpen && brandOutro && !isAudioOnly && previewSource
            "
            class="outro-preview-wrap"
          >
            <video
              ref="outroPlayer"
              class="outro-video"
              :src="previewSource"
              :style="{ '--outro-ratio': String(previewRatio) }"
              autoplay
              muted
              playsinline
              data-testid="export-brand-outro-preview"
              @loadeddata="matchPreviewMatte"
            />
            <LinkButton
              data-testid="export-brand-outro-replay"
              @click="replayOutro"
            >
              重播片尾
            </LinkButton>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="modal-footer-bar">
        <span
          v-if="!isProgressView"
          class="footer-summary"
          data-testid="export-footer-summary"
        >
          {{ footerSummaryText }}
        </span>
        <span v-else class="footer-summary">
          {{
            exportResult?.kind === 'done'
              ? '交付文件已写入本地磁盘'
              : '导出任务进行中'
          }}
        </span>

        <div class="footer-actions">
          <template v-if="isProgressView">
            <Button
              v-if="exporting"
              size="sm"
              variant="secondary"
              :disabled="currentExport?.cancelling"
              @click="onCancelExport"
            >
              取消导出
            </Button>
            <template v-else-if="exportResult?.kind === 'done'">
              <Button size="sm" variant="ghost" @click="copyOutputPath">
                {{ copiedPath ? '已复制路径' : '复制路径' }}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                @click="resetFinishedExport"
              >
                再次导出
              </Button>
              <Button
                size="sm"
                variant="primary"
                data-testid="editor-export-reveal"
                @click="onRevealExport"
              >
                在访达中显示
              </Button>
            </template>
            <template v-else>
              <Button
                size="sm"
                variant="secondary"
                @click="resetFinishedExport"
              >
                返回修改
              </Button>
            </template>
          </template>
          <template v-else>
            <Button size="sm" variant="ghost" @click="open = false">
              取消
            </Button>
            <Button
              size="sm"
              variant="primary"
              data-testid="editor-export-confirm"
              :disabled="cannotStartExport"
              @click="confirmStartExport"
            >
              {{ isAudioOnly ? '导出音频' : '立即导出' }}
            </Button>
          </template>
        </div>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.delivery-grid {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.delivery-preview {
  display: flex;
  flex-direction: column;
  gap: var(--space-2-5);
}

.cover-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md);
  overflow: hidden;
  background: rgb(var(--editor-canvas));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.cover-empty {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
}

.cover-spec-pill {
  position: absolute;
  right: var(--space-1-5);
  bottom: var(--space-1-5);
  padding: 2px var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-overlay) / 0.92);
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  color: rgb(var(--text-1));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.cover-agent-btn {
  width: 100%;
  justify-content: center;
}

.manifest-box {
  padding: var(--space-2-5);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.manifest-title {
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-2));
}

.manifest-files {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-1));
  overflow-wrap: anywhere;
}

.manifest-note {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  line-height: 1.45;
}

.delivery-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.field-label {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-2));
}

.dir-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.dir-path {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}

.tier-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.ds-button.tier-card {
  height: auto;
  width: 100%;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: var(--space-1);
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--r-md);
  border: 0.5px solid var(--stroke-1);
  background: rgb(var(--surface-raised));
  white-space: normal;
  text-align: left;
}

.ds-button.tier-card.is-selected {
  border-color: rgb(var(--editor-accent));
  background: var(--surface-active);
}

.tier-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.tier-name {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.tier-spec {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-2));
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-overlay));
}

.tier-check {
  color: rgb(var(--editor-accent));
  flex: none;
}

.tier-hint {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  line-height: 1.4;
  white-space: normal;
}

.toggles-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-top: var(--space-2);
  border-top: 0.5px solid var(--stroke-1);
}

.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.toggle-text {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
  color: rgb(var(--text-1));
}

.toggle-meta {
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  white-space: nowrap;
}

.outro-link {
  font-size: var(--fs-xxs);
}

.outro-preview-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
}

.outro-video {
  height: 72px;
  aspect-ratio: var(--outro-ratio, 1.777);
  border-radius: var(--r-xs);
  background: rgb(var(--editor-canvas));
}

.offline-alert {
  padding: var(--space-2) var(--space-2-5);
  border-radius: var(--r-sm);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  font-size: var(--fs-xxs);
}

.export-error {
  margin: 0;
  color: rgb(var(--error));
  font-size: var(--fs-xxs);
}

/* Progress / Result View */
.progress-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.progress-title-row {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-base);
  color: rgb(var(--text-1));
}

.icon-ok {
  color: rgb(var(--status-ok));
}

.icon-err {
  color: rgb(var(--status-error));
}

.icon-live {
  color: rgb(var(--ai-live));
}

.progress-pct {
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  color: rgb(var(--text-2));
}

.progress-track {
  width: 100%;
  height: 6px;
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised));
  overflow: hidden;
}

.progress-fill {
  width: 100%;
  height: 100%;
  transform-origin: left center;
  background: linear-gradient(
    90deg,
    rgb(var(--ai-live)),
    rgb(var(--ai-live-2))
  );
  transition: transform var(--motion-fast) var(--ease-standard);
}

.progress-fill[data-done] {
  background: rgb(var(--status-ok));
}

.progress-timing {
  display: flex;
  gap: var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.receipt-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  padding: var(--space-3);
  border-radius: var(--r-md);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.receipt-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  font-size: var(--fs-xs);
}

.receipt-key {
  color: rgb(var(--text-3));
  flex: none;
}

.receipt-val,
.receipt-path {
  color: rgb(var(--text-1));
  text-align: right;
  overflow-wrap: anywhere;
}

.receipt-path {
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
}

.receipt-sub {
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
}

.modal-footer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
}

.footer-summary {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  font-variant-numeric: tabular-nums;
}

.footer-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
}

@media (max-width: 680px) {
  .delivery-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
