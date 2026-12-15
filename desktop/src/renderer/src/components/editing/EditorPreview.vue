<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Unlink2,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import { MOTION_FPS } from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import LinkButton from '../ui/LinkButton.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import Popover from '../ui/Popover.vue'
import RangeInput from '../ui/RangeInput.vue'
import { ASPECT_RATIO_OPTIONS } from './monitorFit'
import MotionImage from './MotionImage.vue'
import PreviewLayer from './PreviewLayer.vue'
import PictureBoundaryVideo from './PictureBoundaryVideo.vue'
import SourceMonitor from './SourceMonitor.vue'
import { useMonitorFit } from './useMonitorFit'
import { usePreviewChrome } from './usePreviewChrome'
import { usePreviewClock } from './usePreviewClock'
import { usePreviewComposition } from './usePreviewComposition'
import { usePreviewMotionPrefetch } from './usePreviewMotionPrefetch'
import { useDualVideoSlots } from './useDualVideoSlots'
import { usePreviewTransport } from './usePreviewTransport'
import { useEditingWorkspace } from './editingStore'

const props = defineProps<{
  compact?: boolean
  cinemaHosted?: boolean
  loopRange?: { start: number; end: number }
  still?: boolean
  paused?: boolean
}>()
const emit = defineEmits<{
  'open-cinema': []
}>()

const workspace = useEditingWorkspace()
const project = workspace.displayProject
const playback = usePreviewTransport(workspace, props)
const { transport, sourceAsset, seekPlayhead, monitorMuted, masterAudio } =
  playback
const timeline = useDualVideoSlots(workspace, playback)
const { total, displayTime, playableSlots, offlinePreviewAsset, hasContent } =
  timeline
const masterElement = masterAudio.audio
const {
  canvasSize,
  currentRatioOption,
  stageRef,
  measureStage,
  fittedBox,
  monitorCanvasStyle,
  previewQuality,
  previewHeight,
  motionPreviewWidth,
  cacheScope,
} = useMonitorFit(workspace)
const qualityOptions = [
  { value: 'auto', label: '自动' },
  { value: 540, label: '流畅 540p' },
  { value: 720, label: '标准 720p' },
  { value: 1080, label: '高清 1080p' },
] as const
const qualityAnchor = ref<HTMLElement | null>(null)
const qualityOpen = ref(false)
const cinemaOptionsAnchor = ref<HTMLElement | null>(null)
const cinemaOptionsOpen = ref(false)
function selectPreviewQuality(
  mode: (typeof qualityOptions)[number]['value'],
): void {
  qualityOpen.value = false
  cinemaOptionsOpen.value = false
  void Promise.resolve(workspace.setPreviewQuality(mode)).catch(() => undefined)
}
watch(
  () => [props.compact, props.cinemaHosted],
  () => {
    cinemaOptionsOpen.value = false
    void nextTick(() => {
      measureStage()
      if (typeof requestAnimationFrame === 'function')
        requestAnimationFrame(measureStage)
    })
  },
)

const composition = usePreviewComposition(
  workspace,
  playback,
  timeline,
  fittedBox,
  canvasSize,
)
const {
  upcomingDissolve,
  inDissolve,
  annotations,
  caption,
  underPipMotions,
  overMotions,
  activeStageBackdrop,
  activePip,
  presenterFrame,
  pictureSpaceStyle,
  mainCameraStyle,
  layerCamera,
  cameraBlur,
  presenterStyle,
  pictureStackStyle,
  pipCrop,
  showBlurBackdrop,
  highlight,
} = composition

const prepareAhead = usePreviewMotionPrefetch(workspace, transport, total, {
  motionPreviewWidth,
  canvasSize,
  cacheScope,
})
const {
  buffering,
  showBuffering,
  failure,
  retryRevision,
  setPlayer,
  slotReady,
  slotError,
  togglePlayback,
  onMotionError,
  retryPreview,
} = usePreviewClock(workspace, playback, timeline, prepareAhead)

function onCanvasClick(event: MouseEvent): void {
  if (props.loopRange) return
  if (!hasContent.value) return
  const target = event.target as HTMLElement | null
  if (target?.closest('.media-error')) return
  togglePlayback()
}

function stepFrame(delta: number): void {
  transport.playing = false
  seekPlayhead(
    (Math.floor(transport.playhead * MOTION_FPS + 1e-8) + delta) / MOTION_FPS,
  )
}

function jumpToEnd(): void {
  transport.playing = false
  seekPlayhead(total.value)
}

function seek(event: Event): void {
  seekPlayhead(Number((event.target as HTMLInputElement).value))
}

const {
  progressPct,
  currentTimeParts,
  totalTimeParts,
  motionMarkers,
  scrubberWrap,
  scrubberDragging,
  hoverPct,
  tipPct,
  tipLabel,
  onScrubberPointerMove,
  onScrubberPointerDown,
  onScrubberEnd,
  ratioMenuOpen,
  ratioAnchor,
  selectAspectRatio,
  fullscreen,
  hudHidden,
  onHudPointerEnter,
  onHudPointerLeave,
  wakeHud,
  toggleFullscreen,
  exitFullscreen,
  isFullscreen,
  monitor,
  captureFrame,
} = usePreviewChrome(workspace, playback, timeline, composition, props, {
  canvasSize,
  project,
  qualityOpen,
  measureStage,
})

defineExpose({
  togglePlayback,
  toggleFullscreen,
  exitFullscreen,
  isFullscreen,
  stepFrame,
  jumpToEnd,
  captureFrame,
})
</script>

<template>
  <section
    class="program-monitor"
    aria-label="节目预览"
    :data-compact="props.compact || undefined"
    :data-cinema="props.cinemaHosted || undefined"
    :data-fullscreen="fullscreen || undefined"
    :data-hud-hidden="(fullscreen && hudHidden) || undefined"
    @pointermove="wakeHud"
  >
    <audio
      v-if="masterAudio.receipt.value"
      :key="masterAudio.receipt.value.url"
      ref="masterElement"
      data-testid="master-preview-audio"
      :src="masterAudio.receipt.value.url"
      preload="auto"
      muted
      @loadeddata="masterAudio.sync"
      @canplay="masterAudio.sync"
      @seeked="masterAudio.sync"
      @error="masterAudio.onError"
    />
    <header
      v-if="!props.compact && !props.cinemaHosted"
      class="monitor-heading"
    >
      <div class="monitor-heading-left">
        <span
          class="tally-dot"
          :data-live="transport.playing || undefined"
          aria-hidden="true"
        />
        <strong>播放器</strong>
        <span class="heading-sep" aria-hidden="true" />
        <span class="monitor-spec" data-testid="monitor-spec">
          {{ canvasSize.aspectRatio }} · {{ canvasSize.width }} ×
          {{ canvasSize.height }}
        </span>
      </div>
      <div class="monitor-heading-right">
        <template v-if="sourceAsset">
          <span class="monitor-mode" data-source="true"
            >素材预览 · {{ sourceAsset.displayName }}</span
          >
          <Button
            type="button"
            size="sm"
            variant="secondary"
            data-testid="exit-source-preview"
            @click="workspace.closeSourcePreview?.()"
            >返回时间线</Button
          >
        </template>
        <template v-else>
          <LinkButton
            v-if="workspace.activeMotion.value"
            type="button"
            class="follow"
            data-testid="motion-follow"
            :aria-pressed="workspace.state.motionFollow"
            @click="
              workspace.state.motionFollow
                ? workspace.takeMotionControl()
                : workspace.resumeMotionFollow()
            "
          >
            {{ workspace.state.motionFollow ? '正在跟随绘制' : '跟随绘制' }}
          </LinkButton>
          <span
            class="monitor-mode"
            :data-draft="workspace.readOnly.value || undefined"
            >{{ workspace.readOnly.value ? 'Agent 草稿' : '当前工程' }}</span
          >
        </template>
      </div>
    </header>
    <header
      v-if="fullscreen"
      class="fs-top-hud"
      data-testid="preview-fullscreen-hud"
      @pointerenter="onHudPointerEnter"
      @pointerleave="onHudPointerLeave"
    >
      <div class="fs-hud-left">
        <span
          class="tally-dot"
          :data-live="transport.playing || undefined"
          aria-hidden="true"
        />
        <strong class="fs-hud-title">{{ project?.name || '播放器' }}</strong>
        <span class="fs-hud-sep" aria-hidden="true" />
        <span class="fs-hud-spec">
          {{ canvasSize.aspectRatio }} · {{ canvasSize.width }} ×
          {{ canvasSize.height }}
        </span>
        <span class="fs-hud-hint"
          >播放时静止 2.5s 自动隐退 · Space 播停 · F 切换全屏</span
        >
      </div>
      <div class="fs-hud-right">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          class="fs-exit-pill"
          data-testid="preview-fullscreen-exit"
          title="退出全屏 (Esc)"
          @click="exitFullscreen"
        >
          <Minimize2 :size="14" class="fs-exit-icon" />
          <span>退出全屏</span>
          <span class="fs-kbd">Esc</span>
        </Button>
      </div>
    </header>
    <SourceMonitor
      v-if="sourceAsset && !offlinePreviewAsset"
      :asset="sourceAsset"
      :session-id="workspace.state.sessionId"
      :muted="monitorMuted"
      @toggle-mute="monitorMuted = !monitorMuted"
    />
    <div
      v-show="!sourceAsset || offlinePreviewAsset"
      ref="stageRef"
      class="monitor-stage"
    >
      <div
        ref="monitor"
        class="monitor-canvas"
        :data-playable="(!props.loopRange && hasContent) || undefined"
        :style="monitorCanvasStyle"
        @click="onCanvasClick"
      >
        <div class="monitor-viewport">
          <div
            v-if="showBlurBackdrop"
            class="backdrop-blur"
            data-testid="canvas-blur-backdrop"
            aria-hidden="true"
          />
          <div
            v-if="underPipMotions.length"
            class="motion-stack motion-under-pip"
            :key="'under-' + workspace.state.view"
          >
            <MotionImage
              v-for="{ scene, frame, validatedFrame } in underPipMotions"
              :key="scene.id"
              data-testid="motion-preview"
              :data-scene-id="scene.id"
              :scene="scene"
              :frame="frame"
              :validated-frame="validatedFrame"
              :width="motionPreviewWidth"
              :cache-scope="cacheScope"
              :draft="workspace.state.view === 'draft'"
              @error="onMotionError"
              :playing="transport.playing"
              :canvas="canvasSize"
              layer-filter="under-pip"
              :session-id="workspace.state.sessionId"
              :seek-revision="transport.seekRevision"
              :seq="
                workspace.visibleMotionWork.value?.scene?.id === scene.id
                  ? workspace.visibleMotionWork.value?.seq
                  : undefined
              "
            />
          </div>
          <div
            class="picture-stack"
            :data-motion-pip="Boolean(activePip) || undefined"
            :style="pictureStackStyle"
          >
            <div class="camera-plane" :style="presenterStyle">
              <div class="camera-plane" :style="pictureSpaceStyle">
                <div class="camera-plane" :style="mainCameraStyle">
                  <PreviewLayer
                    v-for="layer in playableSlots"
                    :key="layer.slot"
                    :ref="(player) => setPlayer(layer.slot, player)"
                    :edit-key="layer.key"
                    :clip="layer.clip"
                    :asset="layer.asset"
                    :session-id="workspace.state.sessionId"
                    :fit="project?.canvas.fit ?? 'contain'"
                    :start="layer.start"
                    :end="layer.end"
                    :playhead="displayTime"
                    :playing="transport.playing && !buffering"
                    :playback-in-progress="transport.playing"
                    :active="layer.active"
                    :audio-only="layer.track.kind === 'audio'"
                    :mute-audio="monitorMuted || masterAudio.active.value"
                    :preview-height="previewHeight"
                    :seek-revision="transport.seekRevision"
                    :retry-revision="retryRevision"
                    :z-index="layer.track.index * 2 + (layer.active ? 2 : 1)"
                    :camera="layerCamera(layer)"
                    :camera-blur="cameraBlur(layer)"
                    :pip-crop="presenterFrame ? null : pipCrop"
                    @ready="slotReady(layer, $event, layer.active)"
                    @error="slotError(layer, $event, layer.active)"
                  />
                </div>
              </div>
            </div>
          </div>
          <div class="motion-stack" :key="workspace.state.view">
            <div
              v-if="activeStageBackdrop"
              class="motion-stage-backdrop"
              data-testid="motion-stage-backdrop"
              :style="{ background: activeStageBackdrop }"
              aria-hidden="true"
            />
            <MotionImage
              v-for="{
                scene,
                frame,
                validatedFrame,
                layerFilter,
              } in overMotions"
              :key="scene.id + '-' + layerFilter"
              data-testid="motion-preview"
              :data-scene-id="scene.id"
              :scene="scene"
              :frame="frame"
              :validated-frame="validatedFrame"
              :work-id="workspace.visibleMotionWork.value?.id"
              :width="motionPreviewWidth"
              :cache-scope="cacheScope"
              :draft="workspace.state.view === 'draft'"
              @error="onMotionError"
              :playing="transport.playing"
              :canvas="canvasSize"
              :layer-filter="layerFilter"
              :session-id="workspace.state.sessionId"
              :seek-revision="transport.seekRevision"
              :seq="
                workspace.visibleMotionWork.value?.scene?.id === scene.id
                  ? workspace.visibleMotionWork.value?.seq
                  : undefined
              "
            />
            <div
              v-if="highlight"
              class="motion-highlight"
              data-testid="motion-highlight"
              :data-object-id="highlight.id"
              :style="highlight.style"
            />
          </div>
          <div
            v-for="a in annotations.filter((a) => a.kind === 'box')"
            :key="a.id"
            class="annotation-box"
            :style="{
              left: a.x * 100 + '%',
              top: a.y * 100 + '%',
              width: a.width * 100 + '%',
              height: a.height * 100 + '%',
              borderColor: a.color,
            }"
          />
          <div
            v-if="caption && !inDissolve"
            :style="caption.style"
            class="subtitle-overlay"
            role="status"
          >
            <span :style="caption.box">
              <template v-if="caption.words">
                <template v-for="(word, index) in caption.words" :key="index">
                  <span
                    v-if="word.highlighted"
                    class="subtitle-word-highlight"
                    :style="{ color: caption.wordColor }"
                    >{{ word.text }}</span
                  >
                  <template v-else>{{ word.text }}</template>
                </template>
              </template>
              <template v-else>{{ caption.text }}</template>
            </span>
          </div>
          <PictureBoundaryVideo
            v-if="upcomingDissolve && !sourceAsset"
            v-show="inDissolve"
            class="monitor-dissolve"
            :data-active="inDissolve || undefined"
            :boundary="upcomingDissolve"
            :playhead="displayTime"
            :playing="transport.playing && !buffering && Boolean(inDissolve)"
          />
          <div v-if="!hasContent" class="monitor-empty">
            <Clapperboard :size="20" stroke-width="1.4" />
            <strong>{{
              workspace.readOnly.value
                ? '草稿时间线为空'
                : '从素材开始你的第一剪'
            }}</strong>
            <span v-if="!workspace.readOnly.value"
              >导入视频、音频或图片，再添加到时间线</span
            >
          </div>
          <div
            v-if="!offlinePreviewAsset && (failure || showBuffering)"
            class="media-error"
            :role="failure ? 'alert' : 'status'"
          >
            <span>{{ failure || '正在缓冲预览' }}</span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              class="media-retry"
              @click="retryPreview"
            >
              重试加载
            </Button>
          </div>
          <div
            v-if="offlinePreviewAsset"
            class="offline-media"
            data-testid="preview-offline-original"
          >
            <div class="offline-media-copy" role="status">
              <Unlink2 :size="20" aria-hidden="true" />
              <strong>原片离线</strong>
              <span :title="offlinePreviewAsset.displayName">{{
                offlinePreviewAsset.displayName
              }}</span>
            </div>
            <Button
              v-if="!workspace.readOnly.value"
              type="button"
              size="sm"
              variant="secondary"
              data-testid="preview-relink-original"
              @click.stop="workspace.openOfflineRelink(offlinePreviewAsset.id)"
            >
              重新链接原片
            </Button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="props.compact && !props.loopRange && !sourceAsset"
      class="compact-overlay-hud"
      data-testid="preview-compact-hud"
    >
      <div class="compact-hud-row">
        <div class="compact-hud-group">
          <IconButton
            size="sm"
            class="compact-hud-btn"
            :label="transport.playing ? '暂停' : '播放'"
            @click.stop="togglePlayback"
          >
            <Pause v-if="transport.playing" :size="12" />
            <Play v-else :size="12" />
          </IconButton>
          <IconButton
            size="sm"
            class="compact-hud-btn"
            :label="monitorMuted ? '取消静音' : '静音'"
            @click.stop="monitorMuted = !monitorMuted"
          >
            <VolumeX v-if="monitorMuted" :size="12" />
            <Volume2 v-else :size="12" />
          </IconButton>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          :glass="true"
          class="compact-fs-pill"
          data-testid="compact-fullscreen-btn"
          aria-label="全屏观看"
          @click.stop="emit('open-cinema')"
        >
          <Maximize2 :size="12" aria-hidden="true" />
          <span>全屏观看</span>
        </Button>
      </div>
      <div class="compact-progress-track" aria-hidden="true">
        <div
          class="compact-progress-fill"
          :style="{ width: `${progressPct.toFixed(2)}%` }"
        />
      </div>
    </div>

    <div
      v-show="!sourceAsset && !props.compact"
      class="transport-deck"
      data-glass-host=""
      @pointerenter="onHudPointerEnter"
      @pointerleave="onHudPointerLeave"
    >
      <LiquidGlassLayer
        :preset="props.cinemaHosted || fullscreen ? 'tinted' : 'pill'"
        :swell="false"
      />
      <div
        ref="scrubberWrap"
        class="scrubber-wrap"
        :data-dragging="scrubberDragging || undefined"
        :data-disabled="!hasContent || undefined"
        :style="{
          '--progress-pct': `${progressPct.toFixed(3)}%`,
          '--hover-pct': `${hoverPct.toFixed(2)}%`,
          '--tip-pct': `${tipPct.toFixed(2)}%`,
        }"
        @pointermove="onScrubberPointerMove"
      >
        <div v-if="hasContent" class="scrubber-tooltip" aria-hidden="true">
          {{ tipLabel }}
        </div>
        <div class="scrubber-rail" aria-hidden="true">
          <div class="scrubber-hover-fill" />
          <span
            v-for="marker in motionMarkers"
            :key="marker.id"
            class="scrubber-marker"
            :style="{ left: marker.left, width: marker.width }"
          />
          <div class="scrubber-progress" />
        </div>
        <div v-if="hasContent" class="scrubber-thumb" aria-hidden="true" />
        <RangeInput
          tone="editor"
          class="playback-scrubber"
          aria-label="播放位置"
          min="0"
          :max="Math.max(0.01, total)"
          step="0.01"
          :value="transport.playhead"
          :disabled="!hasContent"
          @pointerdown="onScrubberPointerDown"
          @pointerup="onScrubberEnd"
          @pointercancel="onScrubberEnd"
          @change="onScrubberEnd"
          @input="seek"
        />
      </div>

      <div class="transport-row">
        <div class="transport-left">
          <div class="timecode-capsule" aria-label="当前播放时间与总时长">
            <span class="tc-cur">
              <span>{{ currentTimeParts.main }}</span
              ><span class="tc-sub">{{ currentTimeParts.sub }}</span>
            </span>
            <span class="tc-slash" aria-hidden="true">/</span>
            <span class="tc-total">
              <span>{{ totalTimeParts.main }}</span
              ><span class="tc-sub">{{ totalTimeParts.sub }}</span>
            </span>
          </div>
        </div>

        <div class="transport-center" role="group" aria-label="播放控制">
          <IconButton
            class="transport-step"
            label="回到开头"
            shortcut="Home"
            size="sm"
            :disabled="!hasContent"
            @click="seekPlayhead(0)"
          >
            <SkipBack :size="14" />
          </IconButton>
          <IconButton
            class="transport-step"
            label="上一帧"
            shortcut="←"
            size="sm"
            data-testid="motion-step-back"
            :disabled="!hasContent"
            @click="stepFrame(-1)"
          >
            <ChevronLeft :size="16" />
          </IconButton>
          <Button
            type="button"
            class="play-button"
            :data-playing="transport.playing || undefined"
            :aria-label="transport.playing ? '暂停' : '播放'"
            :title="transport.playing ? '暂停 (Space)' : '播放 (Space)'"
            :disabled="!hasContent"
            @click="togglePlayback"
          >
            <Pause v-if="transport.playing" :size="16" fill="currentColor" />
            <Play v-else class="play-glyph" :size="16" fill="currentColor" />
          </Button>
          <IconButton
            class="transport-step"
            label="下一帧"
            shortcut="→"
            size="sm"
            data-testid="motion-step-forward"
            :disabled="!hasContent"
            @click="stepFrame(1)"
          >
            <ChevronRight :size="16" />
          </IconButton>
          <IconButton
            class="transport-step"
            label="跳到末尾"
            shortcut="End"
            size="sm"
            :disabled="!hasContent"
            @click="jumpToEnd"
          >
            <SkipForward :size="14" />
          </IconButton>
        </div>

        <div class="transport-right">
          <template v-if="props.cinemaHosted">
            <IconButton
              class="monitor-mute"
              data-testid="preview-monitor-mute"
              :label="monitorMuted ? '开启监听' : '静音监听'"
              :aria-pressed="monitorMuted"
              size="sm"
              @click="monitorMuted = !monitorMuted"
            >
              <VolumeX v-if="monitorMuted" :size="16" />
              <Volume2 v-else :size="16" />
            </IconButton>
            <span ref="cinemaOptionsAnchor" class="ratio-anchor">
              <IconButton
                class="monitor-mute"
                data-testid="cinema-options-trigger"
                label="画面清晰度与比例"
                aria-haspopup="dialog"
                :aria-expanded="cinemaOptionsOpen"
                size="sm"
                @click="cinemaOptionsOpen = !cinemaOptionsOpen"
              >
                <MoreHorizontal :size="16" />
              </IconButton>
            </span>
            <Popover
              v-model:open="cinemaOptionsOpen"
              :anchor="cinemaOptionsAnchor"
              label="预览清晰度与画布比例"
              :width="228"
              placement="top"
              align="end"
              :padded="false"
            >
              <div class="ratio-menu">
                <span class="ratio-menu-title">预览清晰度</span>
                <Button
                  v-for="option in qualityOptions"
                  :key="option.value"
                  type="button"
                  variant="ghost"
                  class="ratio-option"
                  :data-quality-option="option.value"
                  :data-active="previewQuality === option.value || undefined"
                  :aria-pressed="previewQuality === option.value"
                  @click="selectPreviewQuality(option.value)"
                >
                  <span class="ratio-opt-main">{{ option.label }}</span>
                  <Check
                    v-if="previewQuality === option.value"
                    class="ratio-opt-check"
                    :size="14"
                  />
                </Button>
                <span class="ratio-menu-divider" aria-hidden="true" />
                <span class="ratio-menu-title">画布比例</span>
                <Button
                  v-for="opt in ASPECT_RATIO_OPTIONS"
                  :key="opt.value"
                  type="button"
                  variant="ghost"
                  class="ratio-option"
                  :disabled="!project || workspace.readOnly.value"
                  :data-ratio-option="opt.value"
                  :data-active="
                    canvasSize.aspectRatio === opt.value || undefined
                  "
                  @click="
                    () => {
                      cinemaOptionsOpen = false
                      selectAspectRatio(opt.value)
                    }
                  "
                >
                  <span class="ratio-glyph-box" aria-hidden="true">
                    <span
                      class="ratio-glyph"
                      :style="{
                        width: `${opt.glyphWidth}px`,
                        height: `${opt.glyphHeight}px`,
                      }"
                    />
                  </span>
                  <span class="ratio-opt-main">
                    <span class="ratio-opt-label">
                      <span class="ratio-opt-code">{{ opt.value }}</span>
                      <span>{{ opt.label }}</span>
                    </span>
                    <span class="ratio-opt-dim">{{ opt.dimensions }}</span>
                  </span>
                  <Check
                    v-if="canvasSize.aspectRatio === opt.value"
                    class="ratio-opt-check"
                    :size="14"
                  />
                </Button>
              </div>
            </Popover>
          </template>
          <template v-else>
            <span ref="qualityAnchor" class="ratio-anchor">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                class="ratio-trigger"
                data-testid="preview-quality"
                aria-label="预览清晰度"
                aria-haspopup="dialog"
                :aria-expanded="qualityOpen"
                @click="qualityOpen = !qualityOpen"
              >
                <span>{{
                  qualityOptions.find(
                    (option) => option.value === previewQuality,
                  )?.label
                }}</span>
                <ChevronDown
                  class="ratio-chevron"
                  :size="12"
                  :data-open="qualityOpen || undefined"
                />
              </Button>
            </span>
            <Popover
              v-model:open="qualityOpen"
              :anchor="qualityAnchor"
              label="选择预览清晰度"
              :width="172"
              placement="top"
              align="end"
              :padded="false"
            >
              <div class="ratio-menu">
                <span class="ratio-menu-title">预览清晰度</span>
                <Button
                  v-for="option in qualityOptions"
                  :key="option.value"
                  type="button"
                  variant="ghost"
                  class="ratio-option"
                  :data-quality-option="option.value"
                  :data-active="previewQuality === option.value || undefined"
                  :aria-pressed="previewQuality === option.value"
                  @click="selectPreviewQuality(option.value)"
                >
                  <span class="ratio-opt-main">{{ option.label }}</span>
                  <Check
                    v-if="previewQuality === option.value"
                    class="ratio-opt-check"
                    :size="14"
                  />
                </Button>
              </div>
            </Popover>
            <IconButton
              class="monitor-mute"
              data-testid="preview-monitor-mute"
              :label="monitorMuted ? '开启监听' : '静音监听'"
              :aria-pressed="monitorMuted"
              size="sm"
              @click="monitorMuted = !monitorMuted"
            >
              <VolumeX v-if="monitorMuted" :size="16" />
              <Volume2 v-else :size="16" />
            </IconButton>
            <span ref="ratioAnchor" class="ratio-anchor">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                class="ratio-trigger"
                data-testid="canvas-aspect-ratio"
                :aria-expanded="ratioMenuOpen"
                aria-haspopup="dialog"
                :disabled="!project || workspace.readOnly.value"
                :title="`当前画布比例 ${canvasSize.aspectRatio}（${canvasSize.width}×${canvasSize.height}），点击切换`"
                @click="ratioMenuOpen = !ratioMenuOpen"
              >
                <span class="ratio-glyph-box" aria-hidden="true">
                  <span
                    class="ratio-glyph"
                    :style="{
                      width: `${currentRatioOption.glyphWidth}px`,
                      height: `${currentRatioOption.glyphHeight}px`,
                    }"
                  />
                </span>
                <span class="ratio-code">{{ canvasSize.aspectRatio }}</span>
                <ChevronDown
                  class="ratio-chevron"
                  :data-open="ratioMenuOpen || undefined"
                  :size="12"
                />
              </Button>
            </span>
            <Popover
              v-model:open="ratioMenuOpen"
              :anchor="ratioAnchor"
              label="画布比例"
              :width="224"
              placement="top"
              align="end"
              :padded="false"
            >
              <div class="ratio-menu">
                <span class="ratio-menu-title">画布比例</span>
                <Button
                  v-for="opt in ASPECT_RATIO_OPTIONS"
                  :key="opt.value"
                  type="button"
                  variant="ghost"
                  class="ratio-option"
                  :data-ratio-option="opt.value"
                  :data-active="
                    canvasSize.aspectRatio === opt.value || undefined
                  "
                  @click="selectAspectRatio(opt.value)"
                >
                  <span class="ratio-glyph-box" aria-hidden="true">
                    <span
                      class="ratio-glyph"
                      :style="{
                        width: `${opt.glyphWidth}px`,
                        height: `${opt.glyphHeight}px`,
                      }"
                    />
                  </span>
                  <span class="ratio-opt-main">
                    <span class="ratio-opt-label">
                      <span class="ratio-opt-code">{{ opt.value }}</span>
                      <span>{{ opt.label }}</span>
                    </span>
                    <span class="ratio-opt-dim">{{ opt.dimensions }}</span>
                  </span>
                  <Check
                    v-if="canvasSize.aspectRatio === opt.value"
                    class="ratio-opt-check"
                    :size="14"
                  />
                </Button>
              </div>
            </Popover>
            <IconButton
              class="fs-toggle"
              data-testid="preview-fullscreen-toggle"
              :label="fullscreen ? '退出全屏' : '全屏播放'"
              :shortcut="fullscreen ? 'Esc' : 'F'"
              :aria-pressed="fullscreen"
              size="sm"
              @click="toggleFullscreen"
            >
              <Minimize2 v-if="fullscreen" :size="14" />
              <Maximize2 v-else :size="14" />
            </IconButton>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped src="./EditorPreview.css"></style>
