<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  Check,
  GitCompareArrows,
  ChevronRight,
  Clapperboard,
  Eye,
  LocateFixed,
  Play,
  Scissors,
  Search,
  Sparkles,
} from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import DraftConflictReview from './DraftConflictReview.vue'
import LinkButton from '../ui/LinkButton.vue'
import { core } from '../../api/http'
import { formatTimecode } from './editingViewModel'
import {
  editRunLabels,
  isEditing,
  type EditRunAction,
  type EditRunStatus,
} from './editorPrecisionRun'

const props = defineProps<{
  status: EditRunStatus
  sessionId: string
  currentRevision?: number
  busy: boolean
  failure?: { action: EditRunAction; message: string } | null
}>()
const emit = defineEmits<{
  action: [action: EditRunAction, expectedRevision?: number]
  inspectStructure: []
  seek: [time: number]
}>()

const reviewedPair = defineModel<string | null>('reviewedPair', {
  required: true,
})
const expanded = ref(false)
const previewOpen = ref(false)
const preview = ref<HTMLVideoElement | null>(null)
const previewUrl = ref('')
const previewError = ref('')
const loadingPreview = ref(false)
let pendingCue: number | null = null

watch(
  () => props.status.runId,
  () => {
    expanded.value = false
  },
)

watch([() => props.sessionId, () => props.status.previewPath], () => {
  previewUrl.value = ''
  previewError.value = ''
  loadingPreview.value = false
  pendingCue = null
  previewOpen.value = false
})

async function openPreview(): Promise<void> {
  const path = props.status.previewPath
  const sessionId = props.sessionId
  if (!path || !previewOpen.value || previewUrl.value || loadingPreview.value)
    return
  loadingPreview.value = true
  previewError.value = ''
  try {
    const { url } = await core('files.mediaUrl', {
      source: 'project',
      sessionId,
      path,
    })
    if (path === props.status.previewPath && sessionId === props.sessionId)
      previewUrl.value = url
  } catch {
    if (path === props.status.previewPath && sessionId === props.sessionId)
      previewError.value = '无法载入审片预览，请重试。'
  } finally {
    if (path === props.status.previewPath && sessionId === props.sessionId)
      loadingPreview.value = false
  }
}

function togglePreview(): void {
  previewOpen.value = !previewOpen.value
  if (previewOpen.value) void openPreview()
  else preview.value?.pause()
}

function previewPlaybackFailed(): void {
  previewUrl.value = ''
  previewError.value = '无法播放审片预览，请重试。'
}

function applyPreviewCue(): void {
  if (!preview.value?.readyState || pendingCue === null) return
  preview.value.pause()
  preview.value.currentTime = pendingCue
  pendingCue = null
}

function seek(time: number): void {
  if (reviewMatchesTimeline.value || !props.status.previewPath) {
    emit('seek', time)
    return
  }
  pendingCue = time
  expanded.value = true
  previewOpen.value = true
  void openPreview().then(() => nextTick(applyPreviewCue))
}

const editingNow = computed(() => isEditing(props.status.state))
const stageLabel = computed(() => editRunLabels[props.status.state])
const tone = computed<'accent' | 'ok' | 'warn' | 'neutral'>(() => {
  if (props.status.state === 'delivered') return 'ok'
  if (
    props.status.state === 'awaiting_approval' ||
    props.status.state === 'paused' ||
    props.status.state === 'blocked' ||
    props.status.state === 'conflict'
  )
    return 'warn'
  if (props.status.state === 'cancelled') return 'neutral'
  return 'accent'
})
const stageIcon = computed(() => {
  switch (props.status.state) {
    case 'analyzing':
      return Search
    case 'awaiting_approval':
      return Sparkles
    case 'rough_cut':
    case 'fine_cut':
    case 'repairing':
      return Scissors
    case 'reviewing':
      return Eye
    case 'delivered':
      return Check
    case 'conflict':
      return GitCompareArrows
    default:
      return Clapperboard
  }
})
const liveSyncLabel = computed(() => {
  if (
    props.status.state === 'rough_cut' ||
    props.status.state === 'fine_cut' ||
    props.status.state === 'reviewing' ||
    props.status.state === 'repairing'
  )
    return '实时同步'
  if (props.status.state === 'delivered') return '已同步时间线'
  return ''
})
const canCancel = computed(
  () =>
    editingNow.value ||
    props.status.state === 'awaiting_approval' ||
    props.status.state === 'paused',
)
const reviewMatchesTimeline = computed(
  () =>
    props.status.state === 'delivered' &&
    (props.status.revision === undefined ||
      props.status.revision === props.currentRevision),
)
const revisionLabel = computed(() => {
  const { revision, duration } = props.status
  return [
    revision !== undefined ? `r${revision}` : '',
    duration !== undefined && duration > 0 ? formatTimecode(duration) : '',
  ]
    .filter(Boolean)
    .join(' · ')
})

type StepState = 'done' | 'active' | 'pending'
const pipelineSteps = computed<Array<{ label: string; state: StepState }>>(
  () => {
    const s = props.status.state
    const pausedStage =
      props.status.furthestStage ??
      (props.status.issues?.length ||
      props.status.previewPath ||
      props.status.captionReview
        ? 4
        : props.status.treatment
          ? 2
          : 1)
    const states: [StepState, StepState, StepState, StepState] =
      s === 'analyzing'
        ? ['active', 'pending', 'pending', 'pending']
        : s === 'awaiting_approval'
          ? ['done', 'active', 'pending', 'pending']
          : s === 'rough_cut' || s === 'fine_cut' || s === 'repairing'
            ? ['done', 'done', 'active', 'pending']
            : s === 'reviewing'
              ? ['done', 'done', 'done', 'active']
              : s === 'delivered'
                ? ['done', 'done', 'done', 'done']
                : pausedStage === 4
                  ? ['done', 'done', 'done', 'active']
                  : pausedStage === 3
                    ? ['done', 'done', 'active', 'pending']
                    : pausedStage === 2
                      ? ['done', 'active', 'pending', 'pending']
                      : ['active', 'pending', 'pending', 'pending']
    return [
      { label: '1 分析', state: states[0] },
      { label: '2 思路', state: states[1] },
      { label: '3 粗剪', state: states[2] },
      { label: '4 审片', state: states[3] },
    ]
  },
)

const hasDrawerContent = computed(() =>
  Boolean(
    props.status.state === 'conflict' ||
    props.status.canResume ||
    props.status.canRestore ||
    props.status.treatment ||
    props.status.issues?.length ||
    props.status.bookmarks?.length ||
    props.status.previewPath ||
    props.status.captionReview ||
    props.failure,
  ),
)

type MessagePart =
  { kind: 'text'; text: string } | { kind: 'cue'; label: string; time: number }

const messageParts = computed<MessagePart[]>(() => {
  const text = props.status.message
  if (!text) return []
  const parts: MessagePart[] = []
  const re = /\[([^\]]+)\]\(#ve-cut-([0-9]+(?:\.[0-9]+)?)\)/g
  let last = 0
  for (const match of text.matchAll(re)) {
    const start = match.index ?? 0
    if (start > last)
      parts.push({ kind: 'text', text: text.slice(last, start) })
    const time = Number(match[2])
    if (Number.isFinite(time))
      parts.push({ kind: 'cue', label: match[1] ?? '', time })
    else parts.push({ kind: 'text', text: match[0] })
    last = start + match[0].length
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) })
  return parts
})

function toggleExpanded(): void {
  expanded.value = !expanded.value
}
</script>

<template>
  <section
    class="precision-run"
    :data-tone="tone"
    :data-open="expanded || undefined"
    aria-label="精剪任务"
  >
    <div
      class="pr-head interactive"
      aria-live="polite"
      aria-atomic="true"
      @click="toggleExpanded"
    >
      <div class="pr-row1">
        <span class="pr-orb" aria-hidden="true">
          <span v-if="editingNow" class="pr-pulse" />
          <component :is="stageIcon" :size="14" />
        </span>
        <strong class="pr-title">{{ stageLabel }}</strong>
        <span v-if="liveSyncLabel" class="live-sync-pill">
          {{ liveSyncLabel }}
        </span>
        <span v-if="revisionLabel" class="pr-meta">{{ revisionLabel }}</span>
        <div class="pr-head-actions" @click.stop>
          <Button
            v-if="canCancel"
            type="button"
            size="sm"
            variant="ghost"
            class="pr-quick-cancel"
            :disabled="busy"
            @click="emit('action', 'cancel')"
          >
            {{ failure?.action === 'cancel' ? '重试取消' : '取消' }}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            class="pr-chevron-btn"
            :aria-expanded="expanded"
            aria-label="展开或收起精剪详情"
            @click="toggleExpanded"
          >
            <ChevronRight class="pr-chevron" :size="14" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div
        v-if="
          expanded &&
          status.state !== 'cancelled' &&
          status.state !== 'conflict'
        "
        class="pr-stepper"
        aria-hidden="true"
      >
        <div
          v-for="step in pipelineSteps"
          :key="step.label"
          class="pr-step"
          :data-state="step.state"
        >
          <span class="pr-step-bar" />
          <span class="pr-step-label">{{ step.label }}</span>
        </div>
      </div>

      <p
        v-if="expanded && status.message && status.message !== stageLabel"
        class="pr-caption"
      >
        <template v-for="(part, index) in messageParts" :key="index">
          <LinkButton
            v-if="part.kind === 'cue'"
            class="time-chip"
            @click.stop="seek(part.time)"
          >
            {{ part.label }}
          </LinkButton>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>
      <p v-if="expanded && reviewMatchesTimeline" class="pr-hint-inline">
        可直接播放预览或在结构树中调整，完成后从工具栏导出。
      </p>
    </div>

    <div v-if="expanded && hasDrawerContent" class="pr-drawer">
      <DraftConflictReview
        v-model:reviewed-pair="reviewedPair"
        v-if="status.state === 'conflict'"
        :run-id="status.runId"
        :session-id="sessionId"
        :busy="busy"
        :can-adopt="status.canAdopt"
        :failure="failure?.action === 'adopt' ? failure : null"
        @adopt="emit('action', 'adopt', $event)"
        @keep="emit('action', 'cancel')"
        @inspect-structure="emit('inspectStructure')"
      />
      <p v-if="status.captionReview" class="pr-hint">
        字幕成片检查 {{ status.captionReview.checked }} /
        {{ status.captionReview.total }} 条
      </p>
      <p v-if="failure" class="pr-error" role="alert">
        {{ failure.message }}
      </p>

      <div v-if="status.canResume || status.canRestore" class="pr-actions">
        <Button
          v-if="status.canResume"
          type="button"
          size="sm"
          variant="primary"
          :disabled="busy"
          @click="emit('action', 'resume')"
        >
          {{ failure?.action === 'resume' ? '重试继续精剪' : '继续精剪' }}
        </Button>
        <Button
          v-if="status.canRestore"
          type="button"
          size="sm"
          variant="ghost"
          :disabled="busy"
          @click="emit('action', 'restore')"
        >
          {{
            failure?.action === 'restore'
              ? '重试恢复剪辑前版本'
              : '撤销本次精剪（恢复剪辑前版本）'
          }}
        </Button>
      </div>

      <div v-if="status.treatment" class="pr-card">
        <strong class="pr-card-title">剪辑思路</strong>
        <p class="pr-card-summary">{{ status.treatment.summary }}</p>
        <dl class="pr-dl">
          <template v-if="status.treatment.sections?.length">
            <dt>段落</dt>
            <dd>
              <ul>
                <li
                  v-for="(section, index) in status.treatment.sections"
                  :key="index"
                >
                  {{ section }}
                </li>
              </ul>
            </dd>
          </template>
          <template v-if="status.treatment.mustKeep.length">
            <dt>保留</dt>
            <dd>
              <ul>
                <li
                  v-for="(item, index) in status.treatment.mustKeep"
                  :key="index"
                >
                  {{ item }}
                </li>
              </ul>
            </dd>
          </template>
          <dt>节奏</dt>
          <dd>{{ status.treatment.pacing }}</dd>
          <dt>画面</dt>
          <dd>{{ status.treatment.picture }}</dd>
        </dl>
      </div>

      <div
        v-if="status.issues?.length || status.bookmarks?.length"
        class="pr-card"
      >
        <strong class="pr-card-title">
          {{
            status.issues?.length
              ? `审片问题 · ${status.issues.length}`
              : '时间线关键检查点'
          }}
        </strong>
        <div class="cue-list">
          <Button
            v-for="(issue, index) in status.issues"
            :key="`${issue.code}-${index}`"
            type="button"
            size="sm"
            variant="ghost"
            :data-severity="issue.severity"
            class="cue"
            @click="seek(issue.start)"
          >
            <template #icon><LocateFixed :size="12" /></template>
            <time>{{ formatTimecode(issue.start) }}</time>
            {{ issue.message }}
          </Button>
          <Button
            v-for="(bookmark, index) in status.bookmarks"
            :key="`bookmark-${index}`"
            type="button"
            size="sm"
            variant="ghost"
            class="cue"
            @click="seek(bookmark.time)"
          >
            <template #icon><LocateFixed :size="12" /></template>
            <time>{{ formatTimecode(bookmark.time) }}</time>
            {{ bookmark.label }}
          </Button>
        </div>
      </div>

      <div v-if="status.previewPath" class="pr-preview-wrap">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          data-testid="toggle-review-preview"
          @click="togglePreview"
        >
          <Play :size="12" aria-hidden="true" />
          {{ previewOpen ? '收起审片预览' : '播放审片预览' }}
        </Button>
        <div v-if="previewOpen" class="pr-card">
          <video
            v-if="previewUrl"
            ref="preview"
            :src="previewUrl"
            aria-label="精剪审片预览"
            controls
            playsinline
            preload="metadata"
            @loadedmetadata="applyPreviewCue"
            @error="previewPlaybackFailed"
          />
          <p v-if="loadingPreview" role="status" class="pr-hint">
            正在加载审片预览…
          </p>
          <p v-if="previewError" role="alert" class="pr-error">
            {{ previewError }}
          </p>
          <Button
            v-if="previewError"
            type="button"
            size="sm"
            variant="ghost"
            @click="openPreview"
          >
            重试
          </Button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.precision-run {
  min-width: 0;
  background: linear-gradient(
    180deg,
    rgb(var(--editor-accent-soft) / 0.55) 0%,
    rgb(var(--editor-panel)) 100%
  );
  color: rgb(var(--editor-text));
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
}
.precision-run[data-tone='ok'] {
  background: linear-gradient(
    180deg,
    rgb(var(--ok-soft) / 0.55) 0%,
    rgb(var(--editor-panel)) 100%
  );
}
.precision-run[data-tone='warn'] {
  background: linear-gradient(
    180deg,
    rgb(var(--warn-soft) / 0.55) 0%,
    rgb(var(--editor-panel)) 100%
  );
}
.precision-run[data-tone='neutral'] {
  background: rgb(var(--editor-panel-raised));
}

.pr-head {
  padding: var(--space-2-5) var(--space-3-5);
}
.pr-head.interactive {
  cursor: pointer;
}
.pr-row1 {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}
.pr-orb {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: var(--space-6);
  height: var(--space-6);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-accent) / 0.14);
  color: rgb(var(--editor-accent));
}
.precision-run[data-tone='ok'] .pr-orb {
  background: rgb(var(--ok) / 0.15);
  color: rgb(var(--ok));
}
.precision-run[data-tone='warn'] .pr-orb {
  background: rgb(var(--warn) / 0.15);
  color: rgb(var(--warn));
}
.precision-run[data-tone='neutral'] .pr-orb {
  background: rgb(var(--editor-line) / 0.35);
  color: rgb(var(--editor-muted));
}
.pr-pulse {
  position: absolute;
  inset: -2px;
  border-radius: var(--r-md);
  border: 0.5px solid rgb(var(--editor-accent) / 0.5);
  animation: pr-pulse 1.8s ease-out infinite;
}
@keyframes pr-pulse {
  0% {
    transform: scale(0.92);
    opacity: 0.85;
  }
  100% {
    transform: scale(1.22);
    opacity: 0;
  }
}
.pr-title {
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  white-space: nowrap;
}
.live-sync-pill {
  flex: none;
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--ok-soft));
  color: rgb(var(--ok));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  white-space: nowrap;
}
.pr-meta {
  flex: none;
  padding: 0 var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-sunken));
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
}
.pr-head-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-0-5);
  margin-left: auto;
  flex: none;
}
.pr-quick-cancel {
  padding-inline: var(--space-1-5);
  font-size: var(--fs-xxxs);
}
.pr-chevron-btn {
  padding-inline: var(--space-1);
}
.pr-chevron {
  color: rgb(var(--text-3));
  transition: transform var(--motion-fast) var(--ease-standard);
}
.precision-run[data-open] .pr-chevron {
  transform: rotate(90deg);
}

.pr-stepper {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-1-5);
  margin-top: var(--space-2);
}
.pr-step {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.pr-step-bar {
  position: relative;
  display: block;
  height: 3px;
  border-radius: var(--r-full);
  background: var(--stroke-2);
  overflow: hidden;
}
.pr-step[data-state='done'] .pr-step-bar {
  background: rgb(var(--editor-accent));
}
.precision-run[data-tone='ok'] .pr-step[data-state='done'] .pr-step-bar {
  background: rgb(var(--ok));
}
.pr-step[data-state='active'] .pr-step-bar {
  background: rgb(var(--editor-accent) / 0.25);
}
.pr-step[data-state='active'] .pr-step-bar::after {
  content: '';
  position: absolute;
  inset: 0;
  width: 58%;
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent));
  animation: pr-slide 1.6s ease-in-out infinite;
}
@keyframes pr-slide {
  0% {
    transform: translateX(-60%);
  }
  100% {
    transform: translateX(180%);
  }
}
.pr-step-label {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-4));
}
.pr-step[data-state='done'] .pr-step-label {
  color: rgb(var(--text-3));
}
.pr-step[data-state='active'] .pr-step-label {
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
}
.precision-run[data-tone='ok'] .pr-step[data-state='done'] .pr-step-label {
  color: rgb(var(--ok));
}

.pr-caption {
  margin: var(--space-2) 0 0;
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  overflow-wrap: anywhere;
}
.pr-hint-inline {
  margin: var(--space-1) 0 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxs);
}
.time-chip {
  display: inline-flex;
  align-items: center;
  padding: 0 var(--space-1-5);
  margin-inline: var(--space-0-5);
  border: 0.5px solid rgb(var(--editor-accent) / 0.35);
  border-radius: var(--r-xs);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
}

.pr-drawer {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0 var(--space-3-5) var(--space-3);
}
.pr-hint {
  margin: 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
}
.pr-error {
  margin: 0;
  color: rgb(var(--error));
  font-size: var(--fs-xxs);
}
.pr-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5);
}
.pr-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  padding: var(--space-2) var(--space-2-5);
  border: 0.5px solid var(--stroke-1);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
  overflow-wrap: anywhere;
}
.pr-card-title {
  color: rgb(var(--text-1));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
}
.pr-card-summary,
.pr-dl,
.pr-dl dd,
.pr-card ul {
  margin: 0;
}
.pr-dl {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--space-1) var(--space-2);
}
.pr-dl dt {
  color: rgb(var(--text-3));
}
.pr-card ul {
  padding-left: var(--space-3-5);
}
.cue-list {
  display: grid;
  gap: var(--space-1);
}
.cue {
  justify-content: flex-start;
  gap: var(--space-1);
  width: 100%;
  height: auto;
  min-height: var(--control-sm);
  text-align: left;
  white-space: normal;
}
.cue time {
  flex: none;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: rgb(var(--text-3));
}
.cue[data-severity='error'] time {
  color: rgb(var(--error));
}
.pr-preview-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
video {
  display: block;
  width: 100%;
  max-height: 168px;
  border-radius: var(--r-xs);
  background: rgb(var(--media-overlay-bg));
}
</style>
