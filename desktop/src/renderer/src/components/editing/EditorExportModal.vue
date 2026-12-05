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
  CheckCircle2,
  ChevronDown,
  Film,
  FolderOpen,
  Pencil,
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
import IconButton from '../ui/IconButton.vue'
import LinkButton from '../ui/LinkButton.vue'
import Modal from '../ui/Modal.vue'
import Select from '../ui/Select.vue'
import TextField from '../ui/TextField.vue'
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
const exportVideo = ref(true)
const resolutionPreset = ref<ExportResolutionPreset>('1080p')
const codec = ref<'h264' | 'hevc'>('h264')
const quality = ref<ExportQualityPreset>('recommended')
const format = ref<ExportContainerFormat>('mp4')
const fps = ref<ExportFps>(30)
const brandOutro = ref(true)
const outroPreviewOpen = ref(false)
const outroPlayer = ref<HTMLVideoElement | null>(null)
const exportAudio = ref(false)
const audioFormat = ref<ExportAudioFormat>('mp3')

const videoExpanded = ref(true)
const audioExpanded = ref(true)
const editingCover = ref(false)
const coverSource = ref<'auto' | 'gallery'>('auto')
const selectedGalleryVariant = ref<CoverVariant | null>(null)
function openCoverChat() {
  open.value = false
  emit('cover-chat')
}

function selectGalleryCover(variant: CoverVariant) {
  selectedGalleryVariant.value = variant
  coverSource.value = 'gallery'
}

const coverGallery = ref<Gallery | null>(null)
const copiedPath = ref(false)
const actionError = ref('')
let hydrating = false
let settingsRead = 0
let pendingSave: Promise<void> | undefined
const loadingDefaults = ref(false)

const resolutionOptions = [
  {
    value: 'canvas' as const,
    label: '原始',
    description: '按工程画布尺寸导出',
  },
  { value: '720p' as const, label: '720P', description: '轻量分享画质' },
  { value: '1080p' as const, label: '1080P', description: '全高清标准' },
  { value: '2k' as const, label: '2K', description: '超清桌面画质' },
  { value: '4k' as const, label: '4K', description: '超高清画质' },
]

const codecOptions = [
  { value: 'h264' as const, label: 'H.264', description: '通用兼容性最好' },
  { value: 'hevc' as const, label: 'HEVC', description: '同画质体积更小' },
]

const qualityOptions = [
  {
    value: 'recommended' as const,
    label: '推荐',
    description: '画质与体积均衡',
  },
  { value: 'high' as const, label: '更高', description: '高动态画面细节更稳' },
  {
    value: 'standard' as const,
    label: '标准',
    description: '适合快速审片与传输',
  },
]

const formatOptions = [
  { value: 'mp4' as const, label: 'MP4', description: '通用容器格式' },
  { value: 'mov' as const, label: 'MOV', description: '高清剪辑容器格式' },
]

const fpsOptions = [
  { value: 24 as const, label: '24 帧/秒' },
  { value: 25 as const, label: '25 帧/秒' },
  { value: 30 as const, label: '30 帧/秒' },
  { value: 50 as const, label: '50 帧/秒' },
  { value: 60 as const, label: '60 帧/秒' },
]

const audioFormatOptions = [
  { value: 'mp3' as const, label: 'MP3', description: '320 kbps 通用音频' },
  { value: 'wav' as const, label: 'WAV', description: '48 kHz 无损线性音频' },
  { value: 'm4a' as const, label: 'M4A', description: '192 kbps 兼容音频' },
]

const project = computed(() => workspace.state.project)
const totalDuration = computed(() => workspace.layout.value.totalDuration)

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

const readyGalleryVariants = computed(() =>
  (coverGallery.value?.sets ?? []).flatMap((set) =>
    set.variants
      .filter((variant) => variant.status === 'ready' && variant.path)
      .map((variant) => ({
        setTitle: set.brief.title,
        variant,
      })),
  ),
)

const outputDimensions = computed(() =>
  resolveExportDimensions(
    project.value?.canvas ?? { fit: 'contain', background: 'black' },
    resolutionPreset.value,
  ),
)

// These native clips are encoded with the same offline graph as the export.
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
// On a custom canvas the square plate scales with its short edge, just as in
// the exporter. Sample its matte after decoding so the surrounding area matches.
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
    // Keep the media surface fallback when the host restricts pixel access.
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
    brandOutro: brandOutro.value,
    width: outputDimensions.value.width,
    height: outputDimensions.value.height,
    fps: fps.value,
    codec: codec.value,
    quality: quality.value,
    exportAudio: exportAudio.value,
    audioFormat: audioFormat.value,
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

const formattedDuration = computed(() =>
  formatChineseDuration(totalDuration.value),
)
const formattedVideoDuration = computed(() =>
  formatChineseDuration(
    finalVideoDuration(totalDuration.value, fps.value, brandOutro.value),
  ),
)
const estimatedSizeLabel = computed(() =>
  exportVideo.value || exportAudio.value
    ? formatByteEstimate(sizeEstimate.value.totalBytes)
    : '请至少选择视频或音频导出',
)

const resolutionHelperText = computed(() => {
  const { width, height } = outputDimensions.value
  return resolutionPreset.value === 'canvas'
    ? `以工程尺寸 (${width}×${height}) 导出`
    : `按画布比例等比缩放字幕与动效 (${width}×${height})`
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

const activeSpec = computed(() => {
  const opts = currentExport.value?.options
  const vEnabled = opts ? opts.exportVideo !== false : exportVideo.value
  const res = opts?.resolutionPreset ?? resolutionPreset.value
  const dims = resolveExportDimensions(
    project.value?.canvas ?? { fit: 'contain', background: 'black' },
    res,
  )
  const usedCodec = opts?.codec ?? codec.value
  const usedQuality = opts?.quality ?? quality.value
  const usedFps = opts?.fps ?? fps.value
  const usedFormat = opts?.format ?? format.value
  const usedAudioFmt = opts?.audioFormat ?? audioFormat.value
  const usedTitle = (opts?.filename ?? title.value).trim() || props.projectName
  const resText =
    res === 'canvas'
      ? `原始 (${dims.width}×${dims.height})`
      : `${res.toUpperCase()} (${dims.width}×${dims.height})`
  const qualityText =
    usedQuality === 'high'
      ? '更高'
      : usedQuality === 'standard'
        ? '标准'
        : '推荐'
  const done =
    exportResult.value?.kind === 'done' ? exportResult.value : undefined
  const plannedOutro = opts?.brandOutro ?? brandOutro.value
  const plannedDuration = vEnabled
    ? finalVideoDuration(totalDuration.value, usedFps, plannedOutro)
    : totalDuration.value
  return {
    title: usedTitle,
    video: vEnabled,
    audio: opts?.exportAudio ?? exportAudio.value,
    brandOutro: vEnabled && (done?.brandOutro ?? plannedOutro),
    outputDuration: formatChineseDuration(done?.duration ?? plannedDuration),
    bodyDuration: formatChineseDuration(
      done?.bodyDuration ?? totalDuration.value,
    ),
    resolution: vEnabled ? resText : '仅导出音频',
    quality: vEnabled ? qualityText : '—',
    codec: vEnabled
      ? usedCodec === 'hevc'
        ? 'HEVC'
        : 'H.264'
      : usedAudioFmt.toUpperCase(),
    format: vEnabled ? usedFormat.toUpperCase() : usedAudioFmt.toUpperCase(),
    fps: vEnabled ? `${usedFps} 帧/秒` : '—',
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
  () =>
    loadingDefaults.value ||
    Boolean(props.exportBlock) ||
    offlineTimelineAssets.value.length > 0 ||
    (!exportVideo.value && !exportAudio.value),
)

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
    codec.value = saved?.codec ?? 'h264'
    quality.value = saved?.quality ?? 'recommended'
    format.value = saved?.format ?? 'mp4'
    resolutionPreset.value = saved?.resolutionPreset ?? 'canvas'
    exportVideo.value = saved?.exportVideo ?? true
    exportAudio.value = saved?.exportAudio ?? false
    audioFormat.value = saved?.audioFormat ?? 'mp3'
    brandOutro.value = saved?.brandOutro ?? true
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
  editingCover.value = false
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
    if (ready) {
      selectedGalleryVariant.value = ready
      coverSource.value = 'gallery'
    } else {
      selectedGalleryVariant.value = null
      coverSource.value = 'auto'
    }
  } catch {
    coverGallery.value = null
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
  format: format.value,
  resolutionPreset: resolutionPreset.value,
  exportVideo: exportVideo.value,
  exportAudio: exportAudio.value,
  audioFormat: audioFormat.value,
  brandOutro: brandOutro.value,
}))
watch(
  [savedExportOptions, fps],
  ([next, nextFps], [previous, previousFps]) => {
    const sessionId = workspace.state.sessionId
    if (hydrating || !open.value || !sessionId) return
    ++settingsRead
    loadingDefaults.value = false
    const changed = Object.fromEntries(
      Object.entries(next).filter(
        ([key, value]) => previous[key as keyof typeof next] !== value,
      ),
    )
    const settings = {
      ...(nextFps !== previousFps ? { fps: nextFps } : {}),
      ...(Object.keys(changed).length ? { defaultExport: changed } : {}),
    }
    const save = async () => {
      try {
        await core('videoProject.updateSettings', { sessionId, settings })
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
    brandOutro: brandOutro.value,
    resolutionPreset: resolutionPreset.value,
    format: format.value,
    codec: codec.value,
    quality: quality.value,
    fps: fps.value,
    exportAudio: exportAudio.value,
    audioFormat: audioFormat.value,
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

function backToConfig(): void {
  if (currentExport.value?.result)
    clearFinishedEditorExport(currentExport.value.owner)
}

function closeDone(): void {
  if (currentExport.value?.result)
    clearFinishedEditorExport(currentExport.value.owner)
  open.value = false
}

function focusOfflineAsset(): void {
  const target = offlineTimelineAssets.value[0]
  if (!target) return
  workspace.selectAsset(target.id)
  open.value = false
  emit('focus-offline', target.id)
}
</script>

<template>
  <Modal
    v-model:open="open"
    :title="`导出 - ${projectName || '未命名工程'}`"
    :width="680"
  >
    <div class="export-grid" data-testid="editor-export-modal">
      <!-- Left Column: Cover Preview & Offline Pre-flight -->
      <div class="cover-col">
        <div class="cover-box">
          <div
            v-if="offlineTimelineAssets.length"
            class="cover-offline"
            role="alert"
            data-testid="export-offline-alert"
          >
            <strong>媒体丢失</strong>
            <span>{{ offlineTimelineAssets[0]!.displayName }} 离线</span>
          </div>
          <template v-else>
            <CoverImage
              v-if="
                coverSource === 'gallery' &&
                selectedGalleryVariant?.path &&
                workspace.state.sessionId
              "
              class="cover-img"
              :session-id="workspace.state.sessionId"
              :path="selectedGalleryVariant.path"
              :alt="`${projectName} 封面`"
            />
            <AssetThumbnail
              v-else-if="firstVisualPoster && workspace.state.sessionId"
              class="cover-img"
              :asset="firstVisualPoster.asset"
              :session-id="workspace.state.sessionId"
              :poster-time="firstVisualPoster.posterTime"
            />
            <div v-else class="cover-fallback">
              <strong>{{ projectName }}</strong>
              <span
                >{{ outputDimensions.width }} ×
                {{ outputDimensions.height }}</span
              >
            </div>
            <Button
              v-if="!isProgressView"
              type="button"
              size="sm"
              variant="secondary"
              class="edit-cover-btn"
              @click="editingCover = !editingCover"
            >
              <Pencil :size="12" />
              <span>编辑封面</span>
            </Button>
          </template>
        </div>

        <div
          class="cover-caption"
          :data-error="offlineTimelineAssets.length > 0 || undefined"
        >
          <template v-if="offlineTimelineAssets.length">
            <span
              >存在
              {{ offlineTimelineAssets.length }} 段离线片段，无法导出</span
            >
            <LinkButton type="button" @click="focusOfflineAsset"
              >去重连</LinkButton
            >
          </template>
          <template v-else>
            <span
              >封面：{{
                coverSource === 'gallery' ? '工程封面' : '首帧画面'
              }}</span
            >
            <LinkButton
              v-if="!isProgressView"
              type="button"
              @click="editingCover = !editingCover"
            >
              {{ editingCover ? '收起' : '修改封面' }}
            </LinkButton>
          </template>
        </div>

        <div
          v-if="
            editingCover && !isProgressView && !offlineTimelineAssets.length
          "
          class="cover-picker"
        >
          <div class="cover-picker-head">
            <span>选择封面</span>
            <LinkButton type="button" @click="openCoverChat">
              生成封面
            </LinkButton>
          </div>
          <div class="cover-options">
            <Button
              type="button"
              size="sm"
              :variant="coverSource === 'auto' ? 'secondary' : 'ghost'"
              @click="coverSource = 'auto'"
            >
              首帧画面
            </Button>
            <Button
              v-for="item in readyGalleryVariants.slice(0, 2)"
              :key="item.variant.id"
              type="button"
              size="sm"
              :variant="
                coverSource === 'gallery' &&
                selectedGalleryVariant?.id === item.variant.id
                  ? 'secondary'
                  : 'ghost'
              "
              @click="selectGalleryCover(item.variant)"
            >
              {{ item.variant.ratio }} 封面
            </Button>
          </div>
        </div>
        <div
          v-if="
            outroPreviewOpen && exportVideo && brandOutro && !isProgressView
          "
          class="outro-preview"
        >
          <div class="outro-preview-head">
            <span
              >片尾预览 · {{ outputDimensions.width }} ×
              {{ outputDimensions.height }}</span
            >
            <LinkButton
              data-testid="export-brand-outro-replay"
              @click="replayOutro"
              >重播</LinkButton
            >
          </div>
          <video
            :key="previewSource"
            ref="outroPlayer"
            class="outro-player"
            :style="{
              '--outro-ratio': String(previewRatio),
              maxWidth: `${210 * previewRatio}px`,
            }"
            :src="previewSource"
            data-testid="export-brand-outro-preview"
            aria-label="Cutroom 品牌片尾预览"
            autoplay
            muted
            playsinline
            @loadeddata="matchPreviewMatte"
          />
        </div>
      </div>

      <!-- Right Column A: Pre-Export Configuration -->
      <div
        v-if="!isProgressView"
        class="form-col"
        :inert="loadingDefaults"
        data-testid="export-config-form"
      >
        <div class="form-stack">
          <div class="form-row">
            <span class="form-label">导出时间线</span>
            <span class="form-static">主时间线 ({{ formattedDuration }})</span>
          </div>
          <div class="form-row">
            <label class="form-label" for="export-title-input">标题</label>
            <TextField
              id="export-title-input"
              v-model="title"
              aria-label="导出标题"
              placeholder="输入导出名称"
            />
          </div>
          <div class="form-row">
            <span class="form-label">导出至</span>
            <div class="path-row">
              <TextField
                :model-value="directory || workspace.state.projectPath"
                readonly
                monospace
                aria-label="导出目录"
              />
              <IconButton
                class="dir-btn"
                label="更改导出目录"
                @click="pickDirectory"
              >
                <FolderOpen :size="16" />
              </IconButton>
            </div>
          </div>
        </div>

        <div class="form-divider" />

        <div class="section-header-row">
          <Checkbox
            v-model="exportVideo"
            data-testid="export-video-toggle"
            aria-label="启用视频导出"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            class="section-disclosure"
            :aria-expanded="videoExpanded"
            @click="videoExpanded = !videoExpanded"
          >
            <span>视频导出</span>
            <ChevronDown
              :size="14"
              class="disclosure-chevron"
              :data-collapsed="!videoExpanded || undefined"
            />
          </Button>
        </div>

        <div
          v-show="videoExpanded"
          class="form-stack"
          :data-disabled="!exportVideo || undefined"
        >
          <div class="form-row">
            <span class="form-label">分辨率</span>
            <Select
              v-model="resolutionPreset"
              block
              aria-label="分辨率"
              :disabled="!exportVideo"
              :options="resolutionOptions"
            />
          </div>
          <div class="form-row helper-row">
            <span class="field-helper" data-testid="export-res-helper">
              {{ resolutionHelperText }}
            </span>
          </div>
          <div class="form-row">
            <span class="form-label">编码</span>
            <Select
              v-model="codec"
              block
              aria-label="视频编码"
              :disabled="!exportVideo"
              :options="codecOptions"
            />
          </div>
          <div class="form-row">
            <span class="form-label">码率</span>
            <Select
              v-model="quality"
              block
              aria-label="视频码率"
              :disabled="!exportVideo"
              :options="qualityOptions"
            />
          </div>
          <div class="form-row">
            <span class="form-label">格式</span>
            <Select
              v-model="format"
              block
              aria-label="视频格式"
              :disabled="!exportVideo"
              :options="formatOptions"
            />
          </div>
          <div class="form-row">
            <span class="form-label">帧率</span>
            <Select
              v-model="fps"
              block
              aria-label="视频帧率"
              :disabled="!exportVideo"
              :options="fpsOptions"
            />
          </div>
          <div class="form-row">
            <span class="form-label">品牌片尾</span>
            <Checkbox
              v-model="brandOutro"
              :disabled="!exportVideo || loadingDefaults"
              label="添加 Cutroom 片尾"
              data-testid="export-brand-outro-toggle"
            />
          </div>
          <div class="form-row helper-row">
            <div class="field-helper outro-helper">
              <span>2 秒 · 静音</span>
              <LinkButton
                :disabled="!brandOutro || !exportVideo"
                :aria-expanded="outroPreviewOpen && brandOutro && exportVideo"
                data-testid="export-brand-outro-preview-toggle"
                @click="outroPreviewOpen = !outroPreviewOpen"
                >{{
                  outroPreviewOpen && brandOutro && exportVideo
                    ? '收起预览'
                    : '预览片尾'
                }}</LinkButton
              >
            </div>
          </div>
        </div>

        <div class="form-divider" />

        <div class="section-header-row">
          <Checkbox
            v-model="exportAudio"
            data-testid="export-audio-toggle"
            aria-label="启用音频导出"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            class="section-disclosure"
            :aria-expanded="audioExpanded"
            @click="audioExpanded = !audioExpanded"
          >
            <span>音频导出</span>
            <ChevronDown
              :size="14"
              class="disclosure-chevron"
              :data-collapsed="!audioExpanded || undefined"
            />
          </Button>
        </div>

        <div
          v-show="audioExpanded"
          class="form-stack"
          :data-disabled="!exportAudio || undefined"
        >
          <div class="form-row">
            <span class="form-label">格式</span>
            <Select
              v-model="audioFormat"
              block
              aria-label="音频格式"
              :disabled="!exportAudio"
              :options="audioFormatOptions"
            />
          </div>
        </div>
      </div>

      <!-- Right Column B: Exporting / Done / Failed Spec Summary -->
      <div v-else class="form-col" data-testid="export-progress-panel">
        <div class="spec-card">
          <div
            class="spec-card-head"
            :data-status="exportResult?.kind ?? 'running'"
          >
            <CheckCircle2
              v-if="exportResult?.kind === 'done'"
              :size="16"
              class="done-icon"
            />
            <AlertCircle
              v-else-if="exportResult?.kind === 'failed'"
              :size="16"
              class="error-icon"
            />
            <strong>{{
              exportResult?.kind === 'done'
                ? '导出已完成'
                : exportResult?.kind === 'failed'
                  ? '导出失败'
                  : exportResult?.kind === 'cancelled'
                    ? '导出已取消'
                    : '正在导出'
            }}</strong>
          </div>

          <div class="spec-grid">
            <span class="spec-k">作品名称：</span>
            <span class="spec-v">{{ activeSpec.title }}</span>
            <span class="spec-k">{{
              activeSpec.video ? '成片时长' : '音频时长'
            }}</span>
            <span class="spec-v">{{ activeSpec.outputDuration }}</span>
            <template v-if="activeSpec.video">
              <span class="spec-k">品牌片尾</span>
              <span class="spec-v" data-testid="export-brand-outro-result">{{
                activeSpec.brandOutro ? '已添加 · 2 秒 · 静音' : '已关闭'
              }}</span>
            </template>
            <template v-if="activeSpec.audio && activeSpec.video">
              <span class="spec-k">独立音频</span>
              <span class="spec-v">{{ activeSpec.bodyDuration }}</span>
            </template>
            <span class="spec-k">大小：</span>
            <span class="spec-v">{{
              exportResult?.kind === 'done' && exportResult.sizeBytes
                ? formatByteEstimate(exportResult.sizeBytes)
                : estimatedSizeLabel
            }}</span>
            <span class="spec-k">分辨率：</span>
            <span class="spec-v">{{ activeSpec.resolution }}</span>
            <span class="spec-k">码率：</span>
            <span class="spec-v">{{ activeSpec.quality }}</span>
            <span class="spec-k">编码：</span>
            <span class="spec-v">{{ activeSpec.codec }}</span>
            <span class="spec-k">格式：</span>
            <span class="spec-v">{{ activeSpec.format }}</span>
            <span class="spec-k">色彩空间：</span>
            <span class="spec-v"><code>Rec.709 SDR</code></span>
            <span class="spec-k">帧率：</span>
            <span class="spec-v">{{ activeSpec.fps }}</span>
          </div>

          <div v-if="exportResult?.kind === 'done'" class="spec-stage">
            <code class="done-path">{{ exportResult.path }}</code>
          </div>
          <p
            v-else-if="exportResult?.kind === 'failed'"
            class="spec-stage is-error"
            role="alert"
          >
            {{ exportResult.message }}
          </p>
          <div v-else class="spec-stage">
            <span>{{ phaseLabel }}</span>
            <span v-if="currentExport?.etaMs">
              预计剩余 {{ formatClock(currentExport.etaMs) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <p v-if="actionError" class="action-error" role="alert">
      {{ actionError }}
    </p>

    <div
      v-if="exporting || exportResult?.kind === 'done'"
      class="progress-strip"
    >
      <div class="progress-meta">
        <span>{{ progressPercentLabel }}</span>
        <span v-if="currentExport?.elapsedMs !== undefined">
          已用时 {{ formatClock(currentExport.elapsedMs) }}
        </span>
      </div>
      <div class="progress-track" aria-hidden="true">
        <div
          class="progress-fill"
          :data-done="exportResult?.kind === 'done' || undefined"
          :style="{ transform: `scaleX(${progressRatio})` }"
        />
      </div>
    </div>

    <template #footer>
      <div class="modal-footer-inner">
        <div
          v-if="!isProgressView"
          class="foot-summary"
          data-testid="export-footer-summary"
        >
          <Film :size="14" />
          <span v-if="exportVideo">成片 {{ formattedVideoDuration }}</span>
          <span v-if="exportAudio"
            >{{ exportVideo ? '独立音频' : '音频' }}
            {{ formattedDuration }}</span
          >
          <span
            v-if="exportVideo || exportAudio"
            class="foot-sep"
            aria-hidden="true"
            >|</span
          >
          <span>{{ estimatedSizeLabel }}</span>
        </div>

        <div class="foot-actions">
          <template v-if="!isProgressView">
            <Button type="button" variant="secondary" @click="open = false">
              取消
            </Button>
            <Button
              type="button"
              variant="primary"
              data-testid="editor-export-confirm"
              :disabled="cannotStartExport"
              @click="confirmStartExport"
            >
              导出
            </Button>
          </template>
          <template v-else-if="exporting">
            <Button
              type="button"
              variant="secondary"
              data-testid="editor-export-modal-cancel"
              :disabled="currentExport?.cancelling"
              @click="onCancelExport"
            >
              取消导出
            </Button>
            <Button
              type="button"
              variant="primary"
              data-testid="editor-export-collapse"
              @click="open = false"
            >
              收起至顶栏
            </Button>
          </template>
          <template v-else-if="exportResult?.kind === 'done'">
            <Button type="button" variant="ghost" @click="copyOutputPath">
              {{ copiedPath ? '已复制' : '复制路径' }}
            </Button>
            <Button type="button" variant="secondary" @click="closeDone">
              关闭
            </Button>
            <Button
              type="button"
              variant="primary"
              data-testid="editor-export-reveal"
              @click="onRevealExport"
            >
              在访达中显示
            </Button>
          </template>
          <template v-else>
            <Button type="button" variant="secondary" @click="backToConfig">
              返回修改
            </Button>
            <Button
              type="button"
              variant="primary"
              :disabled="cannotStartExport"
              @click="confirmStartExport"
            >
              重新导出
            </Button>
          </template>
        </div>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.export-grid {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  column-gap: var(--space-6);
  align-items: start;
}
.cover-col {
  display: flex;
  flex-direction: column;
}
.cover-box {
  position: relative;
  width: 248px;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--r-sm);
  background: rgb(var(--surface-sunken));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cover-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  width: 100%;
  height: 100%;
  padding: var(--space-4);
  background: rgb(var(--editor-stage));
  color: rgb(var(--text-1));
  text-align: center;
}
.cover-fallback strong {
  font-size: var(--fs-s);
  font-weight: var(--weight-semibold);
}
.cover-fallback span {
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
.cover-offline {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  width: 100%;
  height: 100%;
  padding: var(--space-3);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  text-align: center;
}
.cover-offline strong {
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
}
.cover-offline span {
  font-size: var(--fs-xxxs);
}
.edit-cover-btn {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  height: 26px;
  padding: 0 var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--media-overlay-bg) / 0.72);
  color: rgb(var(--media-overlay-fg));
  box-shadow: inset 0 0 0 0.5px var(--stroke-3);
}
.edit-cover-btn:hover:not(:disabled) {
  background: rgb(var(--media-overlay-bg) / 0.88);
}
.cover-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-top: var(--space-2-5);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
}
.cover-caption[data-error] {
  color: rgb(var(--error));
}
.cover-picker {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-2-5);
  padding: var(--space-2-5);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-base));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.cover-picker-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}
.outro-preview {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-4);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
}
.outro-player {
  display: block;
  width: 100%;
  height: auto;
  margin-inline: auto;
  border-radius: var(--r-sm);
  background-color: rgb(var(--media-overlay-bg));
  object-fit: contain;
  aspect-ratio: var(--outro-ratio);
}
.outro-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.outro-helper {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
}
.cover-options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5);
}

.form-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.form-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-2-5);
}
.form-stack[data-disabled] {
  opacity: 0.42;
  pointer-events: none;
}
.form-row {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  column-gap: var(--space-3);
  align-items: center;
  min-height: var(--field-h);
}
.helper-row {
  min-height: 0;
}
.form-label {
  color: rgb(var(--text-2));
  font-size: var(--fs-xs);
  white-space: nowrap;
}
.form-static {
  color: rgb(var(--text-1));
  font-size: var(--fs-xs);
}
.path-row {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  min-width: 0;
}
.dir-btn {
  flex: none;
  width: var(--field-h);
  height: var(--field-h);
  border-radius: var(--r-sm);
  background: rgb(var(--field-fill));
  box-shadow: inset 0 0 0 0.5px var(--stroke-3);
  color: rgb(var(--text-2));
}
.field-helper {
  grid-column: 2;
  margin-top: calc(var(--space-1) * -1);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
  line-height: 18px;
}
.form-divider {
  height: 0.5px;
  margin: var(--space-3-5) 0 var(--space-3);
  background: var(--hairline);
}
.section-header-row {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  height: var(--control-sm);
  margin-bottom: var(--space-2);
}
.section-disclosure {
  padding-inline: var(--space-1-5);
  font-weight: var(--weight-medium);
}
.disclosure-chevron {
  color: rgb(var(--text-3));
  transition: transform var(--motion-fast) var(--ease-standard);
}
.disclosure-chevron[data-collapsed] {
  transform: rotate(-90deg);
}

.spec-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.spec-card-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-s);
}
.spec-card-head strong {
  font-weight: var(--weight-semibold);
}
.done-icon {
  color: rgb(var(--ok));
}
.error-icon {
  color: rgb(var(--error));
}
.spec-grid {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr);
  row-gap: var(--space-1-5);
  column-gap: var(--space-3);
  font-size: var(--fs-xxs);
}
.spec-k {
  color: rgb(var(--text-3));
}
.spec-v {
  overflow: hidden;
  color: rgb(var(--text-1));
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.spec-stage {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin: 0;
  padding-top: var(--space-2-5);
  box-shadow: 0 -0.5px 0 var(--stroke-1);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
}
.spec-stage.is-error {
  color: rgb(var(--error));
}
.done-path {
  overflow-wrap: anywhere;
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
.action-error {
  margin: var(--space-2) 0 0;
  color: rgb(var(--error));
  font-size: var(--fs-xxs);
}
.progress-strip {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  margin-top: var(--space-4);
}
.progress-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
  font-variant-numeric: tabular-nums;
}
.progress-track {
  height: var(--space-1);
  overflow: hidden;
  border-radius: var(--r-full);
  background: var(--surface-active);
}
.progress-fill {
  width: 100%;
  height: 100%;
  background: rgb(var(--accent));
  transform-origin: left center;
  transition: transform var(--motion-base) var(--ease-standard);
}
.progress-fill[data-done] {
  background: rgb(var(--ok));
}

.modal-footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
}
.foot-summary {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.foot-sep {
  opacity: 0.4;
}
.foot-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
}
</style>
