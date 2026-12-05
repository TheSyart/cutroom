<script setup lang="ts">
/** Standalone Source Monitor for double-clicked assets in the Asset Library. */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  Film,
  Image as ImageIcon,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import type { VideoAsset } from '@emperor/core/editing'
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import RangeInput from '../ui/RangeInput.vue'
import { formatTimecode } from './editingViewModel'
import { useEditMediaSource } from './useEditMediaSource'
import { useEditingWorkspace } from './editingStore'

const props = defineProps<{
  asset: VideoAsset
  sessionId: string
  muted: boolean
}>()

const emit = defineEmits<{
  'toggle-mute': []
}>()

const workspace = useEditingWorkspace()
const videoRef = ref<HTMLVideoElement | null>(null)
const audioRef = ref<HTMLAudioElement | null>(null)
const loading = ref(true)
const errorMessage = ref('')

const source = useEditMediaSource(
  () => ({ sessionId: props.sessionId, asset: props.asset }),
  'playback',
)
const media = useMediaAddress(() =>
  editingMediaTarget(props.sessionId, source.path.value),
)

const totalDuration = computed(() => {
  if (typeof props.asset.duration === 'number' && props.asset.duration > 0)
    return props.asset.duration
  const el = videoRef.value ?? audioRef.value
  if (el && Number.isFinite(el.duration) && el.duration > 0) return el.duration
  return 0
})

const progressPct = computed(() => {
  if (totalDuration.value <= 0) return 0
  return Math.max(
    0,
    Math.min(100, (workspace.state.sourcePlayhead / totalDuration.value) * 100),
  )
})

const activeElement = computed<HTMLMediaElement | null>(
  () => videoRef.value ?? audioRef.value,
)

function syncPlayback(): void {
  const el = activeElement.value
  if (!el || media.state.value !== 'ready') return
  el.muted = props.muted
  if (workspace.state.sourcePlaying) {
    if (
      totalDuration.value > 0 &&
      el.currentTime >= totalDuration.value - 0.05
    ) {
      el.currentTime = 0
      workspace.state.sourcePlayhead = 0
    }
    const maybePromise = el.play?.()
    if (maybePromise && typeof maybePromise.catch === 'function') {
      void maybePromise.catch(() => undefined)
    }
  } else {
    el.pause?.()
  }
}

watch(
  () => [props.asset.id, media.url.value] as const,
  () => {
    loading.value =
      props.asset.kind !== 'image' ? media.state.value !== 'ready' : false
    errorMessage.value = ''
  },
  { immediate: true },
)

watch(
  () =>
    [workspace.state.sourcePlaying, props.muted, media.state.value] as const,
  () => syncPlayback(),
)

function onImageLoad(): void {
  media.loaded()
  loading.value = false
}

function onMediaReady(): void {
  loading.value = false
  errorMessage.value = ''
  const el = activeElement.value
  if (el && Number.isFinite(workspace.state.sourcePlayhead)) {
    try {
      el.currentTime = workspace.state.sourcePlayhead
    } catch {
      /* ignore seek before metadata in tests */
    }
  }
  syncPlayback()
}

function onTimeUpdate(): void {
  const el = activeElement.value
  if (!el) return
  workspace.state.sourcePlayhead = el.currentTime || 0
}

function onEnded(): void {
  workspace.state.sourcePlaying = false
  workspace.state.sourcePlayhead = totalDuration.value
}

function onMediaError(): void {
  loading.value = false
  workspace.state.sourcePlaying = false
  errorMessage.value = `无法加载素材「${props.asset.displayName}」`
  void media.failed()
}

function onSeek(event: Event): void {
  const next = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(next)) return
  workspace.state.sourcePlayhead = Math.max(0, next)
  const el = activeElement.value
  if (el) {
    try {
      el.currentTime = workspace.state.sourcePlayhead
    } catch {
      /* ignore */
    }
  }
}

function togglePlay(): void {
  if (props.asset.kind === 'image') return
  workspace.state.sourcePlaying = !workspace.state.sourcePlaying
}

onBeforeUnmount(() => {
  activeElement.value?.pause?.()
})
</script>

<template>
  <div class="source-monitor" data-testid="source-monitor">
    <div class="source-stage">
      <div class="source-frame" :data-kind="asset.kind">
        <template v-if="media.url.value">
          <video
            v-if="asset.kind === 'video'"
            :key="media.url.value"
            ref="videoRef"
            class="source-video"
            data-testid="source-monitor-video"
            :src="media.url.value"
            preload="auto"
            playsinline
            @loadeddata="onMediaReady"
            @canplay="onMediaReady"
            @timeupdate="onTimeUpdate"
            @ended="onEnded"
            @error="onMediaError"
            @click="togglePlay"
          />
          <template v-else-if="asset.kind === 'audio'">
            <audio
              :key="media.url.value"
              ref="audioRef"
              data-testid="source-monitor-audio"
              :src="media.url.value"
              preload="auto"
              @loadeddata="onMediaReady"
              @canplay="onMediaReady"
              @timeupdate="onTimeUpdate"
              @ended="onEnded"
              @error="onMediaError"
            />
            <div class="audio-showcase">
              <span class="audio-emblem"><Music :size="20" /></span>
              <strong>{{ asset.displayName }}</strong>
              <span class="showcase-sub">
                {{
                  workspace.state.sourcePlaying
                    ? '正在试听音频素材'
                    : '音频素材已暂停'
                }}
                <template v-if="asset.duration">
                  · {{ formatTimecode(asset.duration) }}</template
                >
              </span>
            </div>
          </template>
          <img
            v-else
            :key="media.url.value"
            class="source-image"
            data-testid="source-monitor-image"
            :src="media.url.value"
            :alt="asset.displayName"
            @load="onImageLoad"
            @error="onMediaError"
          />
        </template>
        <div v-else class="source-placeholder">
          <Film v-if="asset.kind === 'video'" :size="20" />
          <Music v-else-if="asset.kind === 'audio'" :size="20" />
          <ImageIcon v-else :size="20" />
          <span>{{ asset.displayName }}</span>
        </div>

        <div v-if="errorMessage" class="source-error" role="alert">
          {{ errorMessage }}
        </div>
      </div>
    </div>

    <div class="source-transport">
      <div
        v-if="asset.kind !== 'image'"
        class="source-scrubber"
        :style="{ '--progress-pct': `${progressPct.toFixed(2)}%` }"
      >
        <div class="source-scrubber-fill" aria-hidden="true" />
        <RangeInput
          tone="editor"
          class="source-range"
          aria-label="素材播放位置"
          min="0"
          :max="Math.max(0.01, totalDuration)"
          step="0.01"
          :value="workspace.state.sourcePlayhead"
          @input="onSeek"
        />
      </div>

      <div class="source-controls">
        <span class="source-timecode">
          <template v-if="asset.kind === 'image'">
            静态图片<template v-if="asset.width && asset.height">
              · {{ asset.width }} × {{ asset.height }}</template
            >
          </template>
          <template v-else>
            {{ formatTimecode(workspace.state.sourcePlayhead) }} /
            {{ formatTimecode(totalDuration) }}
          </template>
        </span>

        <div v-if="asset.kind !== 'image'" class="source-center-btn">
          <Button
            type="button"
            class="source-play-btn"
            :aria-label="workspace.state.sourcePlaying ? '暂停' : '播放'"
            @click="togglePlay"
          >
            <Pause
              v-if="workspace.state.sourcePlaying"
              :size="16"
              fill="currentColor"
            />
            <Play v-else :size="16" fill="currentColor" />
          </Button>
        </div>

        <div class="source-right-actions">
          <IconButton
            v-if="asset.kind !== 'image'"
            :label="muted ? '开启监听' : '静音监听'"
            :aria-pressed="muted"
            size="sm"
            @click="emit('toggle-mute')"
          >
            <VolumeX v-if="muted" :size="16" />
            <Volume2 v-else :size="16" />
          </IconButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.source-monitor {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
.source-stage {
  display: grid;
  flex: 1;
  place-items: center;
  min-width: 0;
  min-height: 0;
  padding: var(--space-3);
  background: rgb(var(--editor-stage));
}
.source-frame {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  overflow: hidden;
  border-radius: var(--r-sm);
  background: rgb(var(--surface-sunken));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.source-video,
.source-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.source-video {
  cursor: pointer;
}
.audio-showcase,
.source-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-5);
  color: rgb(var(--editor-text));
  text-align: center;
}
.audio-emblem {
  display: grid;
  place-items: center;
  width: var(--space-8);
  height: var(--space-8);
  border-radius: var(--r-full);
  background: rgb(var(--editor-audio) / 0.16);
  color: rgb(var(--editor-audio));
}
.showcase-sub {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
}
.source-error {
  position: absolute;
  inset: auto var(--space-4) var(--space-4);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--r-sm);
  background: rgb(var(--error-soft));
  color: rgb(var(--error));
  font-size: var(--fs-xxs);
  text-align: center;
}
.source-transport {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: var(--space-1-5);
  padding: var(--space-2) var(--space-3) var(--space-2-5);
  border-top: 0.5px solid rgb(var(--editor-line));
  background: rgb(var(--editor-panel));
}
.source-scrubber {
  position: relative;
  display: flex;
  align-items: center;
  height: var(--space-3-5);
}
.source-scrubber-fill {
  position: absolute;
  inset-inline: 0;
  height: 3px;
  border-radius: var(--r-full);
  background: linear-gradient(
    to right,
    rgb(var(--editor-accent)) var(--progress-pct),
    rgb(var(--editor-line)) var(--progress-pct)
  );
  pointer-events: none;
}
.source-range {
  position: relative;
  width: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.source-controls {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--space-2);
}
.source-timecode {
  color: rgb(var(--editor-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.source-center-btn {
  display: flex;
  justify-content: center;
}
.source-play-btn {
  width: var(--control-md);
  height: var(--control-md);
  padding: 0;
  border-radius: var(--r-full);
  background: rgb(var(--editor-panel-raised));
  color: rgb(var(--editor-text));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.source-play-btn:hover:not(:disabled) {
  background: rgb(var(--surface-selected));
}
.source-right-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
