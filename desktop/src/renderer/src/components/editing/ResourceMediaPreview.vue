<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AudioLines,
  Expand,
  Film,
  Headphones,
  Image as ImageIcon,
  Pause,
  Play,
  Square,
  X,
} from 'lucide-vue-next'
import type { GeneratedResource } from '@emperor/core/api'
import type { VideoAsset } from '@emperor/core/editing'
import { core } from '../../api/http'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import RangeInput from '../ui/RangeInput.vue'
import {
  libraryAudio,
  originalWaveform,
  waveformBars,
} from './libraryAudioPreview'
import { activeSoundAudition } from './soundAudition'
import { useEditingWorkspace } from './editingStore'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import { useEditMediaSource } from './useEditMediaSource'

const props = defineProps<{
  asset?: VideoAsset
  sessionId?: string
  resource?: GeneratedResource
  candidate?: {
    candidateId: string
    kind: GeneratedResource['kind']
    name: string
  }
  mode: 'tile' | 'detail' | 'thumbnail' | 'catalog-audio' | 'catalog-visual'
}>()
const emit = defineEmits<{
  metadata: [duration: number]
  dimensions: [size: { width: number; height: number }]
  audition: []
}>()
const catalogAudio = computed(
  () =>
    !!props.resource &&
    (props.resource.kind === 'audio' || props.resource.kind === 'voice') &&
    (props.mode === 'catalog-audio' || props.mode === 'detail'),
)
const catalogDetail = computed(
  () => !!props.resource && props.mode === 'detail',
)
const format = computed(() =>
  props.resource?.extension.replace(/^\./, '').toUpperCase(),
)
const workspace = useEditingWorkspace()
const kind = computed(() => {
  const raw = props.asset?.kind ?? props.resource?.kind ?? props.candidate?.kind
  return raw === 'voice' ? 'audio' : raw
})
const name = computed(
  () =>
    props.asset?.displayName ?? props.resource?.name ?? props.candidate?.name,
)
const originalId = computed(
  () =>
    props.candidate?.candidateId ??
    props.resource?.id ??
    props.asset?.libraryResourceId,
)
const player = ref<HTMLMediaElement>()
const largePlayer = ref<HTMLVideoElement>()
const dialog = ref<HTMLDialogElement>()
const large = ref(false)
const token = Symbol('资源试听')
const owner = computed(() => activeSoundAudition.value === token)
const host = ref<HTMLElement>()
const visible = ref(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined' || !host.value) {
    visible.value = true
    return
  }
  observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      visible.value = true
      observer?.disconnect()
    }
  })
  // The audio row uses display: contents so the button is its visible box.
  observer.observe(
    props.mode === 'catalog-audio'
      ? (host.value.firstElementChild ?? host.value)
      : host.value,
  )
})
const target = computed(() =>
  props.asset && props.sessionId && visible.value && !originalId.value
    ? { sessionId: props.sessionId, asset: props.asset }
    : null,
)
const projectSource = useEditMediaSource(
  () => target.value,
  'playback',
  () => !!player.value && !player.value.paused,
)
const projectAddress = useMediaAddress(() =>
  editingMediaTarget(props.sessionId ?? '', projectSource.path.value),
)
const originalUrl = ref('')
const error = ref('')
const duration = ref<number>()
const size = ref<{ width: number; height: number }>()
const peaks = ref<number[]>([])
const bars = computed(() =>
  waveformBars(
    peaks.value,
    props.mode === 'catalog-audio'
      ? 32
      : catalogAudio.value
        ? 64
        : props.mode === 'tile'
          ? 24
          : 72,
  ),
)
const librarySeconds = computed(() =>
  duration.value === undefined ? '' : duration.value.toFixed(2) + ' s',
)
const matchingAudio = computed(
  () => catalogAudio.value && libraryAudio.id === props.resource?.id,
)
const catalogPlaying = computed(
  () =>
    matchingAudio.value &&
    libraryAudio.token !== null &&
    libraryAudio.token === activeSoundAudition.value,
)
const at = computed(() => (matchingAudio.value ? libraryAudio.position : 0))
const progress = computed(() =>
  duration.value
    ? Math.min(100, (100 * at.value) / duration.value) + '%'
    : '0%',
)
const auditionLabel = computed(
  () => (catalogPlaying.value ? '暂停' : '试听') + name.value,
)
const seconds = computed(() => {
  const n = duration.value ?? props.asset?.duration
  if (!n || !Number.isFinite(n)) return ''
  return n >= 60
    ? Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
    : Number(n.toFixed(2)) + ' s'
})
const src = computed(() =>
  originalId.value ? originalUrl.value : projectAddress.url.value,
)
async function grantOriginal(id: string) {
  return props.candidate && props.sessionId
    ? core('resourceLibrary.candidateMediaUrl', {
        sessionId: props.sessionId,
        candidateId: id,
      })
    : core('resourceLibrary.mediaUrl', { resourceId: id })
}
let retried = false
watch(
  [visible, originalId, () => props.sessionId],
  async ([seen, id], _, cleanup) => {
    let current = true
    cleanup(() => {
      current = false
    })
    retried = false
    originalUrl.value = ''
    error.value = ''
    if (!seen || !id) return
    try {
      const result = await grantOriginal(id)
      if (current) originalUrl.value = result.url
    } catch (cause) {
      if (current) error.value = String(cause)
    }
  },
  { immediate: true },
)
watch(
  [
    visible,
    () => props.sessionId,
    () => props.asset?.id,
    () => props.asset?.path,
  ],
  async ([seen, sessionId, assetId], _, cleanup) => {
    let current = true
    cleanup(() => {
      current = false
    })
    peaks.value = []
    if (!seen || !sessionId || !assetId || kind.value !== 'audio') return
    try {
      const result = await core('videoProject.waveform', { sessionId, assetId })
      if (current && result?.length) peaks.value = result
    } catch {
      /* Playback also works for media with no waveform. */
    }
  },
  { immediate: true },
)
let frame = 0
let playRequest = 0
function cancelFrame() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}
function releaseLibraryPlayer() {
  if (libraryAudio.token === token) {
    libraryAudio.id = ''
    libraryAudio.player = null
    libraryAudio.token = null
    libraryAudio.position = 0
    libraryAudio.finished = false
  }
}
watch(src, () => {
  pause()
  releaseLibraryPlayer()
  error.value = ''
  duration.value = undefined
  size.value = undefined
})
watch(
  [catalogAudio, visible, originalId],
  async ([catalog, seen, id], _, cleanup) => {
    if (!catalog) return
    let current = true
    cleanup(() => {
      current = false
    })
    peaks.value = []
    if (!seen || !id) return
    try {
      const result = await originalWaveform(id)
      if (current) peaks.value = result
    } catch {
      // The original media grant and transport work independently of analysis.
    }
  },
  { immediate: true },
)
function pause() {
  playRequest++
  cancelFrame()
  if (player.value && !player.value.paused) player.value.pause()
  if (largePlayer.value && !largePlayer.value.paused) largePlayer.value.pause()
  if (owner.value) activeSoundAudition.value = null
}
function claim() {
  workspace.stopAudition()
  workspace.state.playing = false
  activeSoundAudition.value = token
}
function syncTime() {
  if (libraryAudio.token === token && player.value)
    libraryAudio.position = player.value.currentTime
}
function tick() {
  cancelFrame()
  syncTime()
  if (owner.value && player.value && !player.value.paused)
    frame = requestAnimationFrame(tick)
}
function paused(event: Event) {
  const media = event.target as HTMLMediaElement
  if (owner.value && media.paused) activeSoundAudition.value = null
}
function ended() {
  syncTime()
  if (libraryAudio.token === token) libraryAudio.finished = true
  pause()
}
function seek(event: Event) {
  const audio = catalogPlaying.value ? libraryAudio.player : player.value
  if (!audio || !props.resource) return
  const position = (event.target as HTMLInputElement).valueAsNumber
  if (!Number.isFinite(position)) return
  audio.currentTime = position
  if (!catalogPlaying.value) {
    libraryAudio.id = props.resource.id
    libraryAudio.token = token
    libraryAudio.player = audio
  }
  libraryAudio.position = position
  libraryAudio.finished = false
}
async function listen() {
  if (props.mode === 'catalog-audio') emit('audition')
  if (catalogPlaying.value || owner.value) {
    activeSoundAudition.value = null
    return
  }
  const media = player.value
  if (!media || !src.value) return
  const position = matchingAudio.value && !libraryAudio.finished ? at.value : 0
  const request = ++playRequest
  claim()
  if (catalogAudio.value && props.resource) {
    libraryAudio.id = props.resource.id
    libraryAudio.player = media
    libraryAudio.token = token
    libraryAudio.position = position
    libraryAudio.finished = false
  }
  try {
    if (media.currentTime !== position) media.currentTime = position
    await media.play()
    if (!owner.value) media.pause()
  } catch (cause) {
    if (owner.value && request === playRequest) {
      error.value = '播放失败：' + String(cause)
      pause()
    }
  }
}
function dimensions(width: number, height: number) {
  if (!(width > 0 && height > 0)) return
  size.value = { width, height }
  emit('dimensions', size.value)
}
function imageLoaded(event: Event) {
  retried = false
  const image = event.target as HTMLImageElement
  dimensions(image.naturalWidth, image.naturalHeight)
}
function metadata(event: Event) {
  retried = false
  const media = event.target as HTMLMediaElement
  if (Number.isFinite(media.duration) && media.duration > 0) {
    duration.value = media.duration
    emit('metadata', media.duration)
  }
  if (media instanceof HTMLVideoElement) {
    dimensions(media.videoWidth, media.videoHeight)
    // A real early frame also appears on browsers that only preload the video header.
    if (
      (props.mode === 'catalog-visual' || props.mode === 'thumbnail') &&
      duration.value
    )
      media.currentTime = Math.min(0.1, duration.value / 2)
  }
}
function closeOriginal() {
  pause()
  large.value = false
}
async function viewOriginal() {
  pause()
  large.value = true
  await nextTick()
  dialog.value?.showModal()
}
async function failed() {
  const id = originalId.value
  const previous = originalUrl.value
  if (id && !retried) {
    retried = true
    try {
      const { url } = await grantOriginal(id)
      if (originalId.value !== id || previous !== originalUrl.value) return
      if (url !== previous) {
        originalUrl.value = url
        return
      }
    } catch {
      /* Report the playback error below. */
    }
  }
  if (
    !originalId.value &&
    ((await projectAddress.failed()) || projectSource.recover())
  )
    return
  error.value = '原文件暂时无法预览'
  pause()
}
watch(
  owner,
  (active) => {
    if (!active) pause()
  },
  { flush: 'sync' },
)
watch(
  () => workspace.state.playing,
  (active) => {
    if (active && owner.value) pause()
  },
  { flush: 'sync' },
)
onBeforeUnmount(() => {
  observer?.disconnect()
  pause()
  releaseLibraryPlayer()
})
</script>

<template>
  <div
    ref="host"
    class="resource-preview"
    :class="{ 'cr-thumb': mode === 'catalog-visual' }"
    :data-mode="mode"
    data-interactive-card
  >
    <!-- The workspace grants are cross-origin. Anonymous CORS keeps the
         approved media readable by the glass layer over these previews. -->
    <template v-if="mode === 'catalog-visual'">
      <img
        v-if="src && kind === 'image'"
        crossorigin="anonymous"
        :src="src"
        alt=""
        @load="imageLoaded"
        @error="failed"
      />
      <video
        v-else-if="src"
        crossorigin="anonymous"
        :src="src"
        muted
        playsinline
        preload="metadata"
        @loadedmetadata="metadata"
        @error="failed"
      />
      <span v-if="format" class="cr-format">{{ format }}</span>
      <span v-if="kind === 'video' && librarySeconds" class="cr-film-time"
        ><Play />{{ librarySeconds }}</span
      >
    </template>
    <template v-else-if="catalogAudio">
      <template v-if="mode === 'catalog-audio'">
        <IconButton
          size="md"
          shape="circle"
          :tooltip="false"
          class="cr-audition"
          :label="auditionLabel"
          :aria-pressed="catalogPlaying"
          :disabled="!src"
          @click.stop="listen"
        >
          <Pause v-if="catalogPlaying" /><Play v-else />
        </IconButton>
        <span class="cr-mini-wave" aria-hidden="true">
          <i
            v-for="(height, index) in bars"
            :key="index"
            :style="{ height: height + '%' }"
          />
        </span>
      </template>
      <div v-else class="cr-player">
        <div class="cr-player-top">
          <span>原声试听</span><span class="cr-player-type">{{ format }}</span>
        </div>
        <div class="cr-graph" :style="{ '--progress': progress }">
          <span class="cr-wave" aria-hidden="true"
            ><i
              v-for="(height, index) in bars"
              :key="index"
              :style="{ height: height + '%' }"
          /></span>
          <span class="cr-needle" aria-hidden="true" />
          <RangeInput
            class="cr-seek"
            min="0"
            :max="duration ?? 0"
            step=".01"
            :value="at"
            aria-label="原声试听位置"
            :aria-valuetext="at.toFixed(2) + ' 秒'"
            :disabled="!duration"
            @input="seek"
          />
        </div>
        <div class="cr-transport">
          <IconButton
            size="md"
            variant="tonal"
            shape="circle"
            :tooltip="false"
            class="cr-transport-play"
            :label="auditionLabel"
            :aria-pressed="catalogPlaying"
            :disabled="!src"
            @click.stop="listen"
          >
            <Pause v-if="catalogPlaying" /><Play v-else />
          </IconButton>
          <span class="cr-current">{{ at.toFixed(2) }}</span
          ><span v-if="librarySeconds" class="cr-end">
            / {{ librarySeconds }}</span
          >
          <span class="cr-play-state">{{
            catalogPlaying
              ? '播放中'
              : matchingAudio && libraryAudio.finished
                ? '已播完'
                : ''
          }}</span>
        </div>
      </div>
      <audio
        v-if="src"
        ref="player"
        :src="src"
        preload="metadata"
        @loadedmetadata="metadata"
        @pause="paused"
        @timeupdate="syncTime"
        @playing="tick"
        @ended="ended"
        @error="failed"
      />
    </template>
    <template v-else-if="catalogDetail">
      <div class="cr-visual-detail">
        <img
          v-if="src && kind === 'image'"
          crossorigin="anonymous"
          :src="src"
          :alt="name"
          @load="imageLoaded"
          @error="failed"
        />
        <video
          v-else-if="src"
          ref="player"
          crossorigin="anonymous"
          :src="src"
          controls
          playsinline
          preload="metadata"
          @loadedmetadata="metadata"
          @play="claim"
          @ended="pause"
          @error="failed"
        />
      </div>
      <div class="cr-visual-footer">
        <span
          >{{ size ? size.width + ' × ' + size.height : ''
          }}{{
            kind === 'video' && librarySeconds
              ? (size ? ' · ' : '') + librarySeconds
              : ''
          }}</span
        >
        <Button
          type="button"
          class="cr-expand"
          aria-label="放大原件"
          :disabled="!src"
          @click="viewOriginal"
        >
          <Expand />放大
        </Button>
      </div>
    </template>
    <template v-else-if="mode === 'thumbnail'">
      <template v-if="kind === 'audio'">
        <AudioLines /><audio
          v-if="src"
          :src="src"
          preload="metadata"
          @loadedmetadata="metadata"
        />
      </template>
      <img
        v-else-if="kind === 'image' && src"
        crossorigin="anonymous"
        :src="src"
        alt=""
      />
      <video
        v-else-if="kind === 'video' && src"
        crossorigin="anonymous"
        :src="src"
        muted
        playsinline
        preload="metadata"
        @loadedmetadata="metadata"
      />
      <ImageIcon v-else-if="kind === 'image'" /><Film v-else />
    </template>
    <template v-else-if="kind === 'audio'">
      <div class="wave-line">
        <IconButton
          size="md"
          shape="circle"
          :tooltip="false"
          class="asset-listen"
          :label="mode === 'detail' ? '试听 AI 原声' : '试听' + name"
          :aria-pressed="owner"
          :disabled="!src"
          @click.stop="listen"
        >
          <Square v-if="owner" /><Play v-else />
        </IconButton>
        <div class="track">
          <span v-if="peaks.length" class="waveform" aria-hidden="true"
            ><i
              v-for="(height, index) in bars"
              :key="index"
              :style="{ height: height + '%' }"
          /></span>
          <Headphones v-else class="no-wave" aria-hidden="true" />
          <small v-if="mode === 'detail'">AI 原声</small>
        </div>
        <small>{{ seconds }}</small>
      </div>
      <audio
        v-if="src"
        ref="player"
        :src="src"
        preload="metadata"
        @loadedmetadata="metadata"
        @ended="pause"
        @error="failed"
      />
    </template>
    <template v-else>
      <Button
        v-if="mode === 'tile'"
        class="gallery-visual"
        type="button"
        :aria-label="'查看' + name + '原文件'"
        :disabled="!src"
        @click="viewOriginal"
      >
        <img
          v-if="kind === 'image' && src"
          crossorigin="anonymous"
          :src="src"
          alt=""
          @error="failed"
        />
        <video
          v-else-if="src"
          muted
          playsinline
          preload="metadata"
          crossorigin="anonymous"
          :src="src"
          @loadedmetadata="metadata"
        />
        <span>{{ kind === 'image' ? '原图' : '▷ ' + seconds }}</span>
      </Button>
      <div v-else class="visual-detail">
        <img
          v-if="kind === 'image' && src"
          crossorigin="anonymous"
          :src="src"
          :alt="name"
          @error="failed"
        />
        <video
          v-else-if="src"
          ref="player"
          crossorigin="anonymous"
          :src="src"
          controls
          playsinline
          preload="metadata"
          @play="claim"
          @ended="pause"
          @loadedmetadata="metadata"
          @error="failed"
        />
        <Button type="button" :disabled="!src" @click="viewOriginal">
          <Expand /> 放大查看原文件
        </Button>
      </div>
    </template>
    <small
      v-if="error && mode !== 'thumbnail'"
      class="preview-error"
      role="alert"
      >{{ error }}</small
    >
  </div>
  <Teleport to="body">
    <dialog
      v-if="large"
      ref="dialog"
      class="original-dialog"
      :class="{ 'cr-original': catalogDetail }"
      :aria-label="name"
      @close="closeOriginal"
      @click.self="dialog?.close()"
    >
      <header>
        <strong>{{ name }}</strong
        ><IconButton
          size="md"
          shape="circle"
          :tooltip="false"
          label="关闭原文件"
          @click="dialog?.close()"
        >
          <X />
        </IconButton>
      </header>
      <div :class="{ 'cr-original-body': catalogDetail }">
        <img
          v-if="kind === 'image'"
          crossorigin="anonymous"
          :src="src"
          :alt="name"
          @error="failed"
        />
        <video
          v-else
          ref="largePlayer"
          crossorigin="anonymous"
          :src="src"
          controls
          playsinline
          @play="claim"
          @ended="pause"
          @error="failed"
        />
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.resource-preview {
  min-width: 0;
}
.resource-preview button:disabled {
  opacity: 0.55;
  cursor: default;
}
[data-mode='thumbnail'] {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
}
[data-mode='thumbnail'] img,
[data-mode='thumbnail'] video,
.gallery-visual img,
.gallery-visual video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
[data-mode='thumbnail'] svg {
  width: 17px;
  height: 17px;
}
.wave-line,
.waveform {
  display: flex;
  align-items: center;
  min-width: 0;
}
.wave-line {
  gap: var(--space-1-5);
  height: 25px;
  color: var(--editor-tree-asset);
}
.resource-preview .asset-listen.ds-icon-button {
  display: grid;
  place-items: center;
  flex: none;
  width: 24px;
  height: 24px;
  border: 0.5px solid var(--hairline);
  background: rgb(var(--surface-base));
  border-radius: 50%;
  padding: var(--space-1);
}
.asset-listen svg {
  width: 11px;
  height: 11px;
  fill: currentColor;
}
.track {
  min-width: 0;
  flex: 1;
}
.waveform {
  height: 22px;
  gap: 1.5px;
}
.waveform i {
  flex: 1;
  min-width: 0;
  border-radius: 2px;
  background: currentColor;
  opacity: 0.72;
}
.no-wave {
  width: 16px;
  height: 16px;
  opacity: 0.65;
}
.wave-line small {
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
[data-mode='detail'] .wave-line {
  height: auto;
  margin: var(--space-4) 0 var(--space-5);
  padding: var(--space-3);
  gap: var(--space-3);
  background: rgb(var(--editor-audio) / 0.07);
  border: 0.5px solid rgb(var(--editor-audio) / 0.25);
  color: rgb(var(--editor-audio));
  border-radius: var(--radius-cell);
}
[data-mode='detail'].resource-preview .asset-listen.ds-icon-button {
  background: rgb(var(--editor-audio));
  color: rgb(var(--media-overlay-fg));
  width: 35px;
  height: 35px;
  border: 0;
}
[data-mode='detail'] .waveform {
  height: 30px;
}
.resource-preview .gallery-visual.ds-button {
  display: block;
  position: relative;
  width: 100%;
  height: 25px;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--r-xs);
  background: rgb(var(--surface-raised));
}
.gallery-visual span {
  position: absolute;
  bottom: 1px;
  right: var(--space-0-5);
  background: rgb(var(--media-overlay-bg) / 0.7);
  color: rgb(var(--media-overlay-fg));
  border-radius: 2px;
  font-size: var(--fs-xxxs);
  padding: 1px var(--space-0-5);
}
.visual-detail {
  margin: var(--space-3-5) 0;
  border-radius: var(--r-sm);
  overflow: hidden;
  background: rgb(var(--surface-base));
  border: 0.5px solid var(--hairline);
}
.visual-detail img,
.visual-detail video {
  display: block;
  width: 100%;
  max-height: 206px;
  aspect-ratio: 16/9;
  object-fit: contain;
  background: rgb(var(--editor-stage));
}
.visual-detail button {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1-5);
  border: 0;
  background: none;
  color: rgb(var(--editor-accent));
  font-size: var(--fs-xxs);
}
.visual-detail svg,
.original-dialog svg {
  width: 15px;
  height: 15px;
}
.preview-error {
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
}
.original-dialog {
  margin: auto;
  max-width: 94vw;
  max-height: 94dvh;
  overflow: hidden;
  padding: 0;
  border: 0.5px solid var(--hairline);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  color: rgb(var(--text-1));
}
.original-dialog::backdrop {
  background: rgb(var(--media-overlay-bg) / 0.7);
}
.original-dialog header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
}
.original-dialog button {
  display: grid;
  place-items: center;
  border: 0;
  background: none;
}
.original-dialog img,
.original-dialog video {
  display: block;
  max-width: 92vw;
  max-height: 82dvh;
  object-fit: contain;
}

[data-mode='catalog-audio'] {
  display: contents;
}
[data-mode='catalog-audio'] audio,
[data-mode='detail'] audio {
  display: none;
}
:global(.cr-sound-row[data-selected='true']) .cr-mini-wave {
  color: var(--editor-library-accent);
  opacity: 1;
}
[data-mode='catalog-audio'] .preview-error {
  grid-column: 2 / -1;
  padding-bottom: var(--space-1-5);
}
.cr-player-type,
.cr-current,
.cr-end {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}
.cr-audition:focus-visible,
.cr-transport-play:focus-visible,
.cr-expand:focus-visible {
  outline: 2px solid var(--editor-library-focus);
  outline-offset: 2px;
}
.cr-thumb {
  position: relative;
  aspect-ratio: 2.63;
  background: rgb(var(--editor-preview-matte));
  isolation: isolate;
  overflow: hidden;
}
.cr-thumb > img,
.cr-thumb > video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.cr-format,
.cr-film-time {
  display: inline-flex;
  align-items: center;
  gap: var(--space-0-5);
  color: rgb(var(--media-overlay-fg));
  background: rgb(var(--media-overlay-bg) / 0.7);
  border: 0.5px solid rgb(var(--media-overlay-fg) / 0.2);
  backdrop-filter: blur(var(--backdrop-blur));
  position: absolute;
  border-radius: var(--r-xs);
  line-height: 15px;
  padding: 0 var(--space-1);
  font:
    var(--weight-medium) var(--fs-xxxs) / var(--lh-xxs) var(--font-mono),
    monospace;
}
.cr-format {
  top: var(--space-2);
  left: var(--space-2);
}
.cr-film-time {
  bottom: var(--space-1-5);
  right: var(--space-1-5);
}
.cr-film-time svg {
  width: 10px;
  height: 10px;
}
.resource-preview .cr-audition.ds-icon-button {
  display: grid;
  place-items: center;
  width: 31px;
  height: 31px;
  border-radius: 50%;
  border: 0.5px solid var(--editor-library-line);
  background: var(--editor-library-surface);
  flex: none;
}
.cr-audition svg,
.cr-transport-play svg {
  width: 14px;
  height: 14px;
}
.resource-preview .cr-audition[aria-pressed='true'] {
  color: var(--editor-library-accent);
  border-color: var(--editor-library-gold);
}
.cr-mini-wave,
.cr-wave {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-0-5);
}
.cr-mini-wave {
  width: clamp(48px, 6.8vw, 108px);
  height: 24px;
  color: var(--editor-library-muted);
  opacity: 0.68;
  flex: none;
}
.cr-mini-wave i,
.cr-wave i {
  min-width: 0;
  flex: 1;
  border-radius: var(--r-xs);
  background: currentColor;
}
.cr-player {
  padding: var(--space-3-5) var(--space-3-5) var(--space-3);
  color: var(--editor-library-preview-ink);
  border-radius: var(--r-sm);
  background: var(--editor-library-preview);
  border: 0.5px solid rgb(var(--media-overlay-fg) / 0.09);
}
.cr-player-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: var(--weight-semibold);
  font-size: var(--fs-xxs);
}
.cr-player-type {
  font-size: var(--fs-xxxs);
  color: color-mix(
    in srgb,
    rgb(var(--monitor-fs-muted)) 65%,
    rgb(var(--media-overlay-fg))
  );
  letter-spacing: 0.11em;
}
.cr-graph {
  --progress: 0%;
  position: relative;
  height: 64px;
  margin: var(--space-2-5) 0 var(--space-1-5);
  background-image:
    linear-gradient(
      to bottom,
      transparent calc(50% - 0.5px),
      rgb(var(--monitor-fs-muted) / 0.33) 50%,
      transparent calc(50% + 0.5px)
    ),
    repeating-linear-gradient(
      to right,
      rgb(var(--monitor-fs-muted) / 0.16) 0 1px,
      transparent 1px 12.5%
    );
  border-block: 0.5px solid rgb(var(--monitor-fs-muted) / 0.15);
}
.cr-wave {
  position: absolute;
  inset: var(--space-1) 0;
  color: color-mix(
    in srgb,
    rgb(var(--monitor-fs-accent)) 85%,
    rgb(var(--monitor-fs-muted))
  );
  gap: var(--space-0-5);
}
.cr-needle {
  position: absolute;
  left: clamp(0px, var(--progress), calc(100% - 1px));
  width: 1px;
  top: 0;
  bottom: 0;
  background: color-mix(
    in srgb,
    rgb(var(--monitor-fs-accent-hover)) 40%,
    rgb(var(--media-overlay-fg))
  );
  pointer-events: none;
}
.cr-needle::before {
  content: '';
  display: block;
  width: 5px;
  height: 4px;
  background: color-mix(
    in srgb,
    rgb(var(--monitor-fs-accent-hover)) 40%,
    rgb(var(--media-overlay-fg))
  );
  transform: translateX(-2px);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
.cr-seek {
  margin: 0;
  padding: 0;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  direction: ltr;
}
.cr-graph:focus-within {
  outline: 2px solid var(--editor-library-gold);
  outline-offset: 3px;
}
.cr-transport {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.cr-player .cr-transport-play.ds-icon-button {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  background: rgb(var(--monitor-fs-panel-raised));
  color: var(--editor-library-preview-ink);
  margin-right: var(--space-1);
}
.cr-player .cr-transport-play.ds-icon-button:hover {
  background: rgb(var(--monitor-fs-selected));
}
.cr-transport-play svg {
  position: relative;
  fill: currentColor;
}
.cr-current,
.cr-end {
  font-size: var(--fs-xxxs);
  letter-spacing: 0.03em;
}
.cr-end {
  color: rgb(var(--monitor-fs-text) / 0.78);
}
.cr-play-state {
  font-size: var(--fs-xxxs);
  color: rgb(var(--monitor-fs-accent-hover));
  margin-left: auto;
}
.cr-visual-detail {
  border-radius: var(--r-sm);
  background: rgb(var(--monitor-fs-panel));
  overflow: hidden;
}
.cr-visual-detail img,
.cr-visual-detail video {
  display: block;
  width: 100%;
  aspect-ratio: 16/9;
  object-fit: contain;
}
.cr-visual-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-top: var(--space-1-5);
  color: var(--editor-library-muted);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
}
.resource-preview .cr-expand.ds-button {
  height: auto;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  background: none;
  border: 0;
  padding: var(--space-1) 0;
  color: var(--editor-library-accent);
  font-size: var(--fs-xxs);
}
@media (min-width: 1450px) {
  .cr-thumb {
    aspect-ratio: 2.45;
  }
}
@media (max-width: 1060px) {
  .cr-mini-wave {
    width: 48px;
  }
}
.cr-expand svg {
  width: 13px;
  height: 13px;
}
.cr-original {
  width: fit-content;
  max-width: min(94vw, 1440px);
}
.cr-original-head {
  min-height: 45px;
  font-size: var(--fs-s);
}
.cr-original-body {
  background: rgb(var(--media-overlay-bg));
}
.cr-original-body video,
.cr-original-body img {
  max-width: 100%;
  max-height: calc(92dvh - 48px);
  margin: auto;
}
@media (max-width: 580px) {
  .resource-preview .cr-audition.ds-icon-button {
    width: 30px;
    height: 30px;
  }
  .cr-mini-wave {
    width: 36px;
    gap: 1px;
  }

  .cr-thumb {
    aspect-ratio: 1.85;
  }
}
@media (max-width: 375px) {
  .cr-mini-wave {
    display: none;
  }
}
</style>
