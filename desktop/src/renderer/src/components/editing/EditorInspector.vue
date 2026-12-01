<script setup lang="ts">
import DisclosureRow from '../ui/DisclosureRow.vue'
import { computed, ref, watch } from 'vue'
import {
  Captions,
  ChevronDown,
  ChevronRight,
  Film,
  Gauge,
  Scan,
  Volume2,
} from 'lucide-vue-next'
import {
  MOTION_FPS,
  resolveCanvasSize,
  type VideoProjectCommand,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import TextField from '../ui/TextField.vue'
import TextArea from '../ui/TextArea.vue'
import Select from '../ui/Select.vue'
import ProjectLoudness from './ProjectLoudness.vue'
import InspectorNumber from './InspectorNumber.vue'
import SubtitleStyleControls from './SubtitleStyleControls.vue'
import ColorInput from '../ui/ColorInput.vue'
import Switch from '../ui/Switch.vue'
import { formatTimecode } from './editingViewModel'
import { ASPECT_RATIO_OPTIONS } from './monitorFit'
import { useEditingWorkspace, type InspectorTab } from './editingStore'

withDefaults(defineProps<{ visible?: boolean }>(), { visible: true })
const workspace = useEditingWorkspace()
const baseTabs = [
  { id: 'canvas' as const, label: '画面', icon: Scan },
  { id: 'speed' as const, label: '变速', icon: Gauge },
  { id: 'audio' as const, label: '音频', icon: Volume2 },
]
const aspectRatioOptions = ASPECT_RATIO_OPTIONS.map((item) => ({
  value: item.value,
  label: `${item.value} ${item.label} (${item.dimensions})`,
}))
const project = workspace.displayProject
const canvasSize = computed(() => resolveCanvasSize(project.value?.canvas))
const readOnly = workspace.readOnly
const clip = computed(
  () =>
    project.value?.clips.find(
      (item) => item.id === workspace.state.selectedClipId,
    ) ?? null,
)
const asset = computed(
  () =>
    project.value?.assets.find((item) => item.id === clip.value?.assetId) ??
    null,
)
const clipIndex = computed(
  () =>
    project.value?.clips.findIndex((item) => item.id === clip.value?.id) ?? -1,
)
const subtitle = computed(
  () =>
    project.value?.subtitles.find(
      (item) => item.id === workspace.state.selectedSubtitleId,
    ) ?? null,
)
const subtitleIndex = computed(
  () =>
    project.value?.subtitles.findIndex(
      (item) => item.id === subtitle.value?.id,
    ) ?? -1,
)
const tabs = computed(() => {
  if (subtitle.value)
    return [{ id: 'subtitle' as const, label: '字幕', icon: Captions }]
  if (!clip.value) return baseTabs.filter((tab) => tab.id === 'canvas')
  if (asset.value?.kind === 'audio') return [baseTabs[2]!, baseTabs[1]!]
  if (asset.value?.kind === 'image')
    return baseTabs.filter((tab) => tab.id === 'canvas')
  return [baseTabs[0]!, baseTabs[2]!, baseTabs[1]!]
})
const panel = computed(
  () =>
    tabs.value.find((tab) => tab.id === workspace.state.activeTab)?.id ??
    tabs.value[0]?.id,
)
const expanded = ref({ picture: true, speed: true, audio: true })
const projectCanvasOpen = ref(false)
watch(
  () => !!clip.value,
  (selected) => {
    projectCanvasOpen.value = !selected
  },
  { immediate: true },
)
const heading = computed(() =>
  subtitle.value
    ? `第 ${subtitleIndex.value + 1} 条字幕`
    : (asset.value?.displayName ?? project.value?.name ?? '工程参数'),
)
const duration = computed(() =>
  clip.value
    ? (clip.value.sourceOut - clip.value.sourceIn) / clip.value.speed
    : 0,
)
function run(command: VideoProjectCommand): void {
  if (readOnly.value) return
  void workspace.mutate(command).catch(() => undefined)
}
function numberValue(event: Event): number {
  return Number((event.target as HTMLInputElement).value)
}
function trim(event: Event, edge: 'sourceIn' | 'sourceOut'): void {
  if (!clip.value || !asset.value) return
  const value = numberValue(event)
  const sourceIn = edge === 'sourceIn' ? value : clip.value.sourceIn
  const sourceOut = edge === 'sourceOut' ? value : clip.value.sourceOut
  run({
    type: 'trimClip',
    clipId: clip.value.id,
    edge: edge === 'sourceIn' ? 'left' : 'right',
    sourceIn,
    sourceOut,
  })
}
function updateTransform(
  patch: Partial<{ scale: number; x: number; y: number }>,
): void {
  if (!clip.value) return
  run({
    type: 'updateClip',
    clipId: clip.value.id,
    transform: patch,
  })
}
function selectTab(tab: InspectorTab): void {
  workspace.state.activeTab = tab
}
function updateSubtitle(patch: {
  start?: number
  end?: number
  text?: string
}): void {
  if (!subtitle.value) return
  run({
    type: 'updateSubtitle',
    subtitleId: subtitle.value.id,
    ...patch,
  })
}
function subtitleTime(event: Event, edge: 'start' | 'end'): void {
  const value = numberValue(event)
  if (!Number.isFinite(value)) return
  updateSubtitle({ [edge]: value })
}
function subtitleText(event: Event): void {
  const value = (event.target as HTMLTextAreaElement).value.trim()
  if (!value) return
  updateSubtitle({ text: value })
}
function deleteSubtitle(): void {
  if (!subtitle.value) return
  run({ type: 'deleteSubtitle', subtitleId: subtitle.value.id })
}
</script>

<template>
  <aside class="editor-inspector" aria-label="剪辑检查器">
    <ProjectLoudness :visible="visible" />
    <header class="inspector-heading">
      <Film :size="20" />
      <div>
        <small>{{
          clip
            ? '第 ' + (clipIndex + 1) + ' 段'
            : subtitle
              ? '选中字幕'
              : '当前工程'
        }}</small
        ><strong>{{ heading }}</strong>
      </div>
      <span v-if="readOnly">只读</span
      ><span v-else-if="workspace.state.saving">保存中</span>
    </header>
    <nav class="inspector-tabs" aria-label="检查器任务">
      <Button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        :data-inspector-tab="tab.id"
        :class="{ active: panel === tab.id }"
        :aria-label="tab.label"
        :aria-pressed="panel === tab.id"
        @click="selectTab(tab.id)"
        >{{ tab.label }}</Button
      >
    </nav>
    <fieldset
      :key="workspace.state.view"
      class="inspector-scroll"
      :disabled="readOnly"
      aria-label="剪辑参数"
    >
      <template v-if="panel === 'canvas'">
        <section
          v-if="clip && asset?.kind !== 'audio'"
          class="inspector-section"
        >
          <div class="group-title">
            <Button
              size="sm"
              variant="ghost"
              :aria-expanded="expanded.picture"
              @click="expanded.picture = !expanded.picture"
              ><component
                :is="expanded.picture ? ChevronDown : ChevronRight"
                :size="14"
              />位置与大小</Button
            >
            <Button
              size="sm"
              aria-label="重置位置与大小"
              @click="updateTransform({ scale: 1, x: 0, y: 0 })"
              >重置</Button
            >
          </div>
          <template v-if="expanded.picture">
            <InspectorNumber
              label="缩放"
              field="scale"
              :value="clip.transform.scale"
              :min="0.1"
              :max="2.4"
              :step="0.01"
              :factor="100"
              unit="%"
              @change="(scale) => updateTransform({ scale })"
            />
            <div class="field-grid">
              <label v-for="axis in ['x', 'y'] as const" :key="axis"
                >{{ axis === 'x' ? '水平 X (%)' : '垂直 Y (%)' }}
                <TextField
                  type="number"
                  :data-field="axis"
                  min="-100"
                  max="100"
                  :model-value="String(clip.transform[axis])"
                  @change="updateTransform({ [axis]: numberValue($event) })"
              /></label>
            </div>
          </template>
        </section>
        <section v-if="!clip" class="inspector-section">
          <h3>工程信息</h3>
          <div class="readout">
            <span>分辨率</span
            ><strong>{{ canvasSize.width }} × {{ canvasSize.height }}</strong>
          </div>
          <div class="readout"><span>帧率</span><strong>{{ MOTION_FPS }} 帧/秒</strong></div>
          <div class="readout">
            <span>时长</span
            ><strong>{{
              formatTimecode(workspace.layout.value.totalDuration)
            }}</strong>
          </div>
        </section>
        <DisclosureRow
          title="工程画布"
          class="inspector-section"
          v-model:open="projectCanvasOpen"
        >
          <label class="field"
            ><span>画布比例</span>
            <Select
              data-field="aspect-ratio"
              aria-label="画布比例"
              :model-value="canvasSize.aspectRatio"
              :options="aspectRatioOptions"
              @change="
                (aspectRatio) => run({ type: 'updateCanvas', aspectRatio })
              "
            />
          </label>
          <label class="field"
            ><span>适配方式</span
            ><Select
              aria-label="适配方式"
              data-field="canvas-fit"
              :model-value="project?.canvas.fit ?? 'contain'"
              :options="[
                { value: 'contain' as const, label: '完整显示' },
                { value: 'cover' as const, label: '填满画布' },
              ]"
              @change="(fit) => run({ type: 'updateCanvas', fit })"
          /></label>
          <label class="field color-field"
            ><span>背景色</span>
            <ColorInput
              type="color"
              :value="project?.canvas.background"
              @change="
                run({
                  type: 'updateCanvas',
                  background: ($event.target as HTMLInputElement).value,
                })
              "
            />
            <code>{{ project?.canvas.background }}</code>
          </label>
        </DisclosureRow>
      </template>
      <section v-if="panel === 'speed' && clip" class="inspector-section">
        <div class="group-title">
          <Button
            size="sm"
            variant="ghost"
            :aria-expanded="expanded.speed"
            @click="expanded.speed = !expanded.speed"
            ><component
              :is="expanded.speed ? ChevronDown : ChevronRight"
              :size="14"
            />常规变速</Button
          >
          <Button
            size="sm"
            aria-label="重置变速"
            @click="run({ type: 'updateClip', clipId: clip.id, speed: 1 })"
            >重置</Button
          >
        </div>
        <template v-if="expanded.speed">
          <InspectorNumber
            label="播放倍速"
            field="speed"
            :value="clip.speed"
            :min="0.25"
            :max="4"
            :step="0.05"
            unit="×"
            @change="
              (speed) =>
                clip && run({ type: 'updateClip', clipId: clip.id, speed })
            "
          />
          <div class="readout">
            <span>变速后时长</span
            ><strong>{{ formatTimecode(duration) }}</strong>
          </div>
        </template>
      </section>
      <section v-if="panel === 'audio' && clip" class="inspector-section">
        <div class="group-title">
          <Button
            size="sm"
            variant="ghost"
            :aria-expanded="expanded.audio"
            @click="expanded.audio = !expanded.audio"
            ><component
              :is="expanded.audio ? ChevronDown : ChevronRight"
              :size="14"
            />原声</Button
          >
          <Button
            size="sm"
            aria-label="重置原声"
            @click="
              run({
                type: 'updateClip',
                clipId: clip.id,
                volume: 1,
                muted: false,
                fadeIn: 0,
                fadeOut: 0,
              })
            "
            >重置</Button
          >
        </div>
        <template v-if="expanded.audio">
          <InspectorNumber
            label="原声音量"
            field="volume"
            :value="clip.volume"
            :min="0"
            :max="1"
            :step="0.01"
            :factor="100"
            unit="%"
            @change="
              (volume) =>
                clip && run({ type: 'updateClip', clipId: clip.id, volume })
            "
          />
          <InspectorNumber
            v-for="k in ['fadeIn', 'fadeOut'] as const"
            :key="k"
            :label="k === 'fadeIn' ? '淡入' : '淡出'"
            :field="k"
            :value="clip[k] ?? 0"
            :min="0"
            :max="duration"
            :step="0.01"
            unit="s"
            @change="
              (n) =>
                clip && run({ type: 'updateClip', clipId: clip.id, [k]: n })
            "
          />
          <label class="toggle-row"
            >静音<Switch
              aria-label="静音"
              :model-value="clip.muted"
              @change="
                (muted) =>
                  clip && run({ type: 'updateClip', clipId: clip.id, muted })
              "
          /></label>
        </template>
      </section>
      <template v-if="clip && !subtitle">
        <section class="inspector-section">
          <h3>片段信息</h3>
          <div class="readout">
            <span>轨道</span
            ><strong>{{
              project?.tracks.find((t) => t.id === clip?.trackId)?.name
            }}</strong>
          </div>
          <div class="readout">
            <span>起止时间</span
            ><strong
              >{{ formatTimecode(clip.timelineStart) }} –
              {{ formatTimecode(clip.timelineStart + duration) }}</strong
            >
          </div>
        </section>
        <DisclosureRow
          v-if="clip && asset"
          title="源剪口"
          class="inspector-section"
        >
          <div class="selected-name">
            <span>当前素材</span>
            <strong>{{ asset.displayName }}</strong>
          </div>
          <div class="field-grid">
            <label>
              <span>源入点（秒）</span>
              <TextField
                data-field="source-in"
                type="number"
                min="0"
                :max="asset.duration ?? undefined"
                step="0.1"
                :model-value="String(clip.sourceIn)"
                @change="trim($event, 'sourceIn')"
              />
            </label>
            <label>
              <span>源出点（秒）</span>
              <TextField
                data-field="source-out"
                type="number"
                min="0.1"
                :max="asset.duration ?? undefined"
                step="0.1"
                :model-value="String(clip.sourceOut)"
                @change="trim($event, 'sourceOut')"
              />
            </label>
          </div>
          <div class="readout">
            <span>时间线时长</span
            ><strong>{{
              formatTimecode((clip.sourceOut - clip.sourceIn) / clip.speed)
            }}</strong>
          </div>
        </DisclosureRow>
      </template>
      <template v-if="panel === 'subtitle'">
        <section v-if="subtitle" class="inspector-section">
          <SubtitleStyleControls :cue="subtitle" />
          <h3>字幕</h3>
          <label class="field">
            <span>文本</span>
            <TextArea
              data-field="subtitle-text"
              :model-value="subtitle.text"
              :min-rows="3"
              :max-rows="6"
              @change="subtitleText"
            />
          </label>
          <div class="field-grid">
            <label>
              <span>开始（秒）</span>
              <TextField
                data-field="subtitle-start"
                type="number"
                min="0"
                step="0.01"
                :model-value="String(subtitle.start)"
                @change="subtitleTime($event, 'start')"
              />
            </label>
            <label>
              <span>结束（秒）</span>
              <TextField
                data-field="subtitle-end"
                type="number"
                min="0.05"
                step="0.01"
                :model-value="String(subtitle.end)"
                @change="subtitleTime($event, 'end')"
              />
            </label>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            class="full"
            @click="deleteSubtitle"
          >
            删除字幕
          </Button>
        </section>
        <p v-else class="empty-copy padded">从字幕轨选择一条字幕后编辑。</p>
      </template>
    </fieldset>
  </aside>
</template>

<style scoped>
.group-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.inspector-heading div {
  display: grid;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.inspector-heading div small {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
}

.editor-inspector {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  background: rgb(var(--editor-panel));
  color: rgb(var(--editor-text));
}
.inspector-tabs {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
  margin: var(--space-2) var(--space-2-5) 0;
  padding: 2px;
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--editor-canvas));
}
.inspector-tabs :deep(.ds-button) {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  min-width: 0;
  height: 26px;
  padding: 0 var(--space-1);
  border-radius: var(--r-xs);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.inspector-tabs :deep(.ds-button:hover) {
  background: var(--surface-hover);
  color: rgb(var(--editor-text));
}
.inspector-tabs :deep(.ds-button.active) {
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
  font-weight: var(--weight-semibold);
}
.inspector-heading {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  height: 58px;
  padding: 0 var(--space-3);
  border-bottom: 0.5px solid rgb(var(--editor-line));
}
.inspector-heading strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: rgb(var(--editor-text));
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
}
.inspector-heading span {
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
  font-size: var(--fs-xxxs);
}
.inspector-scroll {
  flex: 1;
  min-height: 0;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  overflow-y: auto;
}
.inspector-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-3-5);
  border-bottom: 0.5px solid rgb(var(--editor-line));
}
.inspector-section h3 {
  margin: 0;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-medium);
  letter-spacing: 0.04em;
}
.selected-name {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.selected-name span {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.selected-name strong {
  overflow: hidden;
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}
.field-grid label,
.field,
.slider-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.field-grid label > span,
.field > span,
.slider-field > span {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
}
.inspector-section details {
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.inspector-section details[open] > summary {
  margin-bottom: var(--space-2);
}
.slider-field output {
  color: rgb(var(--editor-text));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}
.readout,
.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxxs);
}
.readout strong {
  color: rgb(var(--editor-text));
  font-family: var(--font-mono);
  font-weight: var(--weight-regular);
}
.toggle-row span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.toggle-row strong {
  color: rgb(var(--editor-text));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-regular);
}
.toggle-row small {
  color: rgb(var(--editor-muted));
}
.color-field {
  flex-direction: row;
  align-items: center;
  padding: var(--space-1-5) var(--space-2-5);
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
}
.color-field > span {
  flex: 1;
  color: rgb(var(--editor-text));
}
.color-field code {
  color: rgb(var(--editor-muted));
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
  text-transform: uppercase;
}
.empty-copy {
  margin: 0;
  color: rgb(var(--editor-muted));
  font-size: var(--fs-xxs);
  line-height: 1.6;
  text-align: center;
}
.padded {
  margin: var(--space-3-5);
  padding: var(--space-5) var(--space-4);
  border: 0.5px solid rgb(var(--editor-line));
  border-radius: var(--r-md);
  background: rgb(var(--editor-panel-raised));
}
</style>
