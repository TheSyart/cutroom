<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AlertCircle,
  ArrowLeft,
  AudioLines,
  Check,
  ChevronRight,
  Clapperboard,
  Film,
  Layers,
  Layers3,
  Lock,
  MonitorPlay,
  Redo2,
  RefreshCw,
  SquareSplitHorizontal,
  Undo2,
  Video,
} from 'lucide-vue-next'
import type {
  ResolvedStructureScene,
  VideoProject,
} from '@emperor/core/editing'
import Button from '../../ui/Button.vue'
import IconButton from '../../ui/IconButton.vue'
import Modal from '../../ui/Modal.vue'
import Select from '../../ui/Select.vue'
import { pushToast } from '../../ui/toasts'
import { useEditingWorkspace } from '../editingStore'
import { formatTimecode } from '../editingViewModel'
import { requestEditorAgentFocus } from '../editorAgentFocus'
import DirectorPreview from './DirectorPreview.vue'
import DirectorArchive from './DirectorArchive.vue'
import { useDirectorProject } from './useDirectorProject'
import {
  contextFor,
  engineLabel,
  groupTakes,
  subjects,
  takeLabel,
  type DirectorContext,
} from './directorModel'

const props = defineProps<{
  project: VideoProject
  scenes: readonly ResolvedStructureScene[]
}>()
const emit = defineEmits<{
  close: []
  activity: [message: string]
  context: [context?: DirectorContext]
  export: []
}>()
const workspace = useEditingWorkspace()
const { snapshot, locked, busy, failure, execute, review, history, refresh } =
  useDirectorProject(workspace)
const selected = ref(''),
  objectKey = ref(''),
  position = ref(0),
  compareId = ref('')
const player = ref<InstanceType<typeof DirectorPreview>>()
const packing = ref(false),
  showSource = ref(false),
  showDelivery = ref(false)
const shots = computed(() =>
  snapshot.value ? groupTakes(snapshot.value, props.scenes) : [],
)
const current = computed(
  () =>
    shots.value.find((s) => s.takes.some((t) => t.id === selected.value)) ??
    shots.value[0],
)
const takes = computed(() => current.value?.takes ?? [])
const active = computed(
  () =>
    takes.value.find((t) => t.id === selected.value) ??
    takes.value.find((t) => t.adopted) ??
    takes.value.at(-1),
)
const index = computed(() =>
  takes.value.findIndex((t) => t.id === active.value?.id),
)
const peer = computed(() =>
  takes.value.find((t) => t.id === compareId.value && t !== active.value),
)
const source = computed(
  () =>
    snapshot.value?.sources.find((s) => s.id === active.value?.sourceId) ??
    snapshot.value?.sources[0],
)
const sourceVersion = computed(() =>
  source.value?.versions.find(
    (v) => v.id === (active.value?.version ?? source.value?.head),
  ),
)
const parts = computed(() =>
  subjects(props.project, current.value, source.value, active.value),
)
const target = computed(
  () => parts.value.find((o) => o.key === objectKey.value) ?? parts.value[0],
)
const missing = computed(() => !!sourceVersion.value?.missing.length)
const title = computed(
  () => current.value?.title ?? sourceVersion.value?.note ?? '关键镜头试拍',
)
const choices = computed(() =>
  shots.value.map((s) => ({
    value: s.key,
    label: formatTimecode(s.start) + ' · ' + s.title,
  })),
)
const cue = computed(() => {
  const shot = current.value
  if (!shot) return
  for (const event of snapshot.value?.events ?? []) {
    const absolute =
      event.at ??
      props.project.subtitles.find((s) => s.id === event.subtitleId)?.start
    if (absolute === undefined) continue
    const at = absolute + (event.offset ?? 0)
    if (at >= shot.start && at < shot.end) return { label: event.id, at }
  }
  const at = shot.scene?.thumbnailTime
  if (at !== undefined && at >= shot.start && at < shot.end)
    return { label: '镜头定位', at }
  return undefined
})
const gaps = computed(() => [
  ...new Set([
    ...(snapshot.value?.deliveryBlock ? [snapshot.value.deliveryBlock] : []),
    ...(snapshot.value?.gaps ?? []),
    ...(active.value?.blocked ? [active.value.blocked] : []),
    ...(active.value && !active.value.adopted
      ? ['这版试拍尚未采用，导出将沿用正式时间线。']
      : []),
  ]),
])
const hasFilm = computed(
  () => !!(props.project.clips.length || props.project.motionScenes?.length),
)
const gap = computed(
  () =>
    active.value?.blocked ||
    active.value?.gaps[0] ||
    snapshot.value?.gaps[0] ||
    '查看交付复核',
)
const disabled = computed(() => locked.value || workspace.readOnly.value)
const heading = computed(
  () =>
    busy.value ||
    (failure.value
      ? '操作未完成'
      : snapshot.value?.feedback.open
        ? '待处理意见 · ' + snapshot.value.feedback.open
        : missing.value
          ? '制作源待恢复'
          : takes.value.length
            ? '试拍已就绪'
            : '导演工作台'),
)
watch(heading, (msg) => emit('activity', msg), { immediate: true })
watch(
  () => current.value?.key,
  () => {
    position.value = cue.value ? cue.value.at - (current.value?.start ?? 0) : 0
    compareId.value = ''
    objectKey.value = ''
  },
  { immediate: true },
)
const detached = ref(false)
function detach() {
  detached.value = true
}
function selectObject(key: string) {
  objectKey.value = key
  detached.value = false
}
watch([() => active.value?.id, () => target.value?.key], () => {
  detached.value = false
})
const reference = computed(() =>
  detached.value
    ? undefined
    : contextFor(
        workspace.state.sessionId,
        props.project.revision,
        active.value,
        target.value,
        position.value,
        title.value,
        peer.value,
      ),
)
watch(reference, (ctx) => emit('context', ctx), { immediate: true })
function choose(i: number) {
  const next = takes.value[i]
  if (!next) return
  player.value?.pause()
  if (peer.value?.id === next.id) compareId.value = active.value?.id ?? ''
  detached.value = false
  selected.value = next.id
}
function scene(key: string) {
  player.value?.pause()
  const shot = shots.value.find((s) => s.key === key)
  selected.value =
    shot?.takes.find((t) => t.adopted)?.id ?? shot?.takes.at(-1)?.id ?? ''
}
function compare() {
  player.value?.pause()
  const prev =
    takes.value.find((t) => t.adopted && t !== active.value) ??
    takes.value.find((t) => t !== active.value)
  compareId.value = peer.value ? '' : (prev?.id ?? '')
}
function reveal(which: 'pack' | 'source' | 'delivery') {
  player.value?.pause()
  failure.value = ''
  if (which === 'pack') packing.value = true
  if (which === 'source') showSource.value = true
  if (which === 'delivery') showDelivery.value = true
}
async function adopt() {
  const a = active.value
  if (!a || a.adopted || a.blocked || disabled.value) return
  player.value?.pause()
  const reason = '创作者在导演工作台选定了“' + a.concept.slice(0, 480) + '”。'
  const result = await execute({ kind: 'adopt', pilotId: a.id, reason })
  if (result?.pilots.find((t) => t.id === a.id)?.adopted) {
    selected.value = a.id
    pushToast('已采用“' + a.concept.slice(0, 40) + '”，可撤销。', {
      tone: 'ok',
    })
  }
}
async function recover() {
  if (!source.value || !sourceVersion.value) return
  const result = await execute({
    kind: 'recover',
    sourceId: source.value.id,
    version: sourceVersion.value.id,
  })
  if (result && !missing.value)
    pushToast('已恢复制作源并核对文件。', { tone: 'ok' })
}
async function launchReview(full = false) {
  player.value?.pause()
  const ids = full
    ? []
    : takes.value
        .filter((t) => t.url && t.id !== active.value?.id)
        .map((t) => t.id)
  if (!full && active.value?.url) ids.push(active.value.id)
  if (!full && active.value && !ids.length) {
    failure.value = '没有可播放的试拍，请检查制作源。'
    return
  }
  await review(ids)
}
async function confirmViewing() {
  const latest = snapshot.value?.latest
  if (!latest || latest.confirmed) return
  const result = await execute({
    kind: 'confirmViewing',
    versionId: latest.versionId,
    sha256: latest.sha256,
  })
  if (result?.latest?.confirmed)
    pushToast('已记录你对这版整片的复核。', { tone: 'ok' })
}
async function openProject(projectPath: string) {
  if (await workspace.openProject({ projectPath })) emit('close')
}
function ask() {
  detached.value = false
  player.value?.pause()
  requestEditorAgentFocus('composer', undefined, {
    sessionId: workspace.state.sessionId,
    prompt: active.value
      ? '保留原口播，为这个镜头生成另一种运镜方案，先给我对照试拍。'
      : '请为当前工程选择关键镜头，构思两种讲法，生成可对照的动态试拍，暂不采用。',
  })
}
function capture() {
  if (!player.value) throw Error('请先选择可播放的试拍。')
  return player.value.capture()
}
function exportFilm() {
  showDelivery.value = false
  emit('export')
}
defineExpose({ reveal, launchReview, capture, busy, detach })
</script>

<template>
  <section
    class="director"
    data-testid="director-studio"
    aria-label="导演工作台"
  >
    <div class="studio">
      <div class="toolbar">
        <div class="heading">
          <Button
            @click="emit('close')"
            data-testid="director-back"
            :disabled="!!busy"
            ><ArrowLeft :size="16" />工程画布</Button
          >
          <ChevronRight :size="14" />
          <Select
            v-if="choices.length > 1"
            :model-value="current?.key"
            :options="choices"
            aria-label="选择试拍镜头"
            @change="scene"
          />
          <h1 v-else>{{ title }}</h1>
        </div>
        <div class="tools">
          <IconButton
            label="撤销"
            :disabled="disabled || !workspace.state.canUndo"
            @click="history()"
            ><Undo2 :size="16"
          /></IconButton>
          <IconButton
            label="重做"
            :disabled="disabled || !workspace.state.canRedo"
            @click="history(true)"
            ><Redo2 :size="16"
          /></IconButton>
          <IconButton label="刷新试拍" :disabled="!!busy" @click="refresh"
            ><RefreshCw :size="16"
          /></IconButton>
          <Button
            v-if="takes.length > 1"
            data-testid="director-compare"
            :variant="peer ? 'secondary' : 'ghost'"
            class="compare"
            :aria-pressed="!!peer"
            @click="compare"
            ><SquareSplitHorizontal :size="16" />{{
              peer ? '单版' : '并排对照'
            }}</Button
          >
        </div>
      </div>
      <p class="error" v-if="failure" role="alert">{{ failure }}</p>
      <div v-if="snapshot" class="layout">
        <div class="primary-pane">
          <DirectorPreview
            v-if="active"
            ref="player"
            v-model:position="position"
            :take="active"
            :label="takeLabel(index)"
            :peer="peer"
            :peer-label="takeLabel(takes.findIndex((t) => t.id === peer?.id))"
            :cue="cue"
            @select="choose"
            @reload="refresh"
          />
          <div v-else class="empty">
            <Clapperboard :size="20" />
            <strong>{{
              hasFilm ? '还没有关键镜头试拍' : '还没有可播放的画面'
            }}</strong>
            <p>
              {{
                hasFilm
                  ? '让 Agent 先做几种不同的讲法，再挑选要用的镜头。'
                  : '在工程画布导入素材，或告诉 Agent 想做什么。'
              }}
            </p>
            <Button variant="secondary" @click="ask">构思试拍</Button>
          </div>
          <div v-if="takes.length" class="take-head">
            <h2>试拍对比</h2>
            <Select
              v-if="peer && takes.length > 2"
              v-model="compareId"
              aria-label="对照版本"
              size="sm"
              :options="
                takes.map((t, i) => ({
                  value: t.id,
                  label: takeLabel(i),
                  disabled: t === active,
                }))
              "
            />
            <small>{{
              peer ? '按原片时间同步 · 单路声音' : '按原片时间对齐'
            }}</small>
          </div>
          <div v-if="takes.length" class="takes">
            <Button
              v-for="(v, i) in takes"
              :key="v.id"
              :data-take="i"
              :aria-pressed="active?.id === v.id"
              class="take"
              :glass="false"
              @click="choose(i)"
            >
              <video
                v-if="v.url"
                muted
                playsinline
                preload="metadata"
                :src="v.url + '#t=0.04'"
              ></video
              ><Film v-else :size="20" />
              <span class="copy"
                ><small
                  >{{ takeLabel(i) }} <Check v-if="v.adopted" :size="14" />{{
                    v.stale && !v.adopted ? ' · 旧版' : ''
                  }}</small
                ><strong>{{ v.concept }}</strong></span
              >
            </Button>
          </div>
        </div>
        <aside>
          <div class="aside-head">
            <h2>镜头对象</h2>
            <Button
              v-if="source"
              size="sm"
              data-testid="director-source"
              @click="reveal('source')"
              ><Layers :size="16" />{{
                missing ? '源缺失' : engineLabel(source.engine)
              }}<ChevronRight :size="14"
            /></Button>
          </div>
          <div class="tree">
            <div class="tree-title">
              <Film :size="16" /><strong>{{ title }}</strong
              ><small>{{ formatTimecode(current?.start ?? 0) }}</small>
            </div>
            <Button
              v-for="part in parts"
              :key="part.key"
              class="object"
              :aria-pressed="part.key === target?.key"
              :glass="false"
              @click="selectObject(part.key)"
            >
              <span class="symbol"
                ><AudioLines v-if="part.kind === 'sound'" :size="20" /><Layers3
                  v-else-if="part.kind === 'group'"
                  :size="20" /><Video v-else :size="20"
              /></span>
              <span class="copy"
                ><strong>{{ part.title }}</strong
                ><small>{{ part.info }}</small></span
              >
              <Lock v-if="part.kind === 'exception'" :size="14" /><ChevronRight
                v-else
                :size="14"
              />
            </Button>
            <p v-if="target">{{ target.description }}</p>
            <p v-else>登记制作源或添加动效后，可以选中具体对象交给 Agent。</p>
          </div>
          <div class="decision">
            <div class="summary">
              <strong>{{
                active ? takeLabel(index) + ' · ' + active.concept : '当前工程'
              }}</strong
              ><small v-if="active?.adopted"><Check :size="14" />已采用</small>
            </div>
            <p v-if="active">{{ active.reasons || sourceVersion?.note }}</p>
            <Button class="gap" size="sm" @click="reveal('delivery')"
              ><AlertCircle :size="16" /><span>{{ gap }}</span
              ><ChevronRight :size="14"
            /></Button>
            <Button
              v-if="active && !active.adopted"
              size="lg"
              variant="primary"
              data-testid="director-adopt"
              :disabled="disabled || !!active.blocked"
              @click="adopt"
              >采用这一版<ChevronRight :size="16"
            /></Button>
            <Button
              v-else-if="active"
              size="lg"
              variant="secondary"
              @click="reveal('delivery')"
              >查看交付条件<ChevronRight :size="16"
            /></Button>
            <Button v-else size="lg" variant="secondary" @click="ask"
              >交给 Agent 试拍</Button
            >
          </div>
        </aside>
      </div>
      <p v-else-if="!failure" class="loading" role="status">正在读取制作源…</p>
    </div>
    <Modal v-model:open="showSource" title="制作源与依赖" :width="490">
      <div class="checks">
        <strong
          >{{ title }} · {{ source && engineLabel(source.engine) }}</strong
        >
        <p>
          {{
            missing
              ? '此前的试拍仍可播放。恢复下列文件后再继续修改。'
              : '当前版本的制作源已核对。外部运行环境需另行准备。'
          }}
        </p>
        <p
          v-for="file in missing
            ? sourceVersion?.missing
            : sourceVersion?.files"
          :key="file"
        >
          {{ file }}
        </p>
        <p v-if="missing && !sourceVersion?.recoverable">
          请把匹配原指纹的文件放回工程的 production 目录，再刷新。
        </p>
        <p v-if="failure" role="alert">{{ failure }}</p>
      </div>
      <template #footer>
        <Button @click="refresh" :disabled="!!busy">刷新</Button>
        <Button
          v-if="missing"
          variant="primary"
          :disabled="
            !sourceVersion?.recoverable || disabled || !!snapshot?.blocked
          "
          @click="recover"
          >恢复制作源</Button
        >
        <Button v-else variant="primary" @click="showSource = false"
          >完成</Button
        >
      </template>
    </Modal>
    <Modal v-model:open="showDelivery" title="交付复核" :width="490">
      <div class="checks">
        <strong
          >{{ project.name }} ·
          {{
            snapshot?.task?.mode === 'managed' ? '完全托管' : '普通剪辑'
          }}</strong
        >
        <p v-if="active">
          当前试拍 · {{ active.concept }}{{ active.adopted ? ' · 已采用' : '' }}
        </p>
        <p v-if="!hasFilm">正式时间线还没有画面。</p>
        <p v-for="item in gaps" :key="item">
          <AlertCircle :size="16" /> {{ item }}
        </p>
        <p>
          整片复核使用正式时间线。个人确认独立记录，审片 Agent
          的检查结果仍会保留。
        </p>
        <Button
          v-if="snapshot?.latest"
          variant="secondary"
          data-testid="director-confirm-viewing"
          :disabled="disabled || snapshot.latest.confirmed"
          @click="confirmViewing"
          >{{
            snapshot.latest.confirmed
              ? '你已确认看过并听过这一版'
              : '我已看过并听过这个版本'
          }}</Button
        >
        <p v-if="failure" role="alert">{{ failure }}</p>
      </div>
      <template #footer>
        <Button :disabled="disabled || !hasFilm" @click="launchReview(true)"
          ><MonitorPlay :size="16" />整片审片</Button
        >
        <Button
          variant="primary"
          :disabled="disabled || !hasFilm || !!snapshot?.deliveryBlock"
          @click="exportFilm"
          >导出视频</Button
        >
      </template>
    </Modal>
    <DirectorArchive
      v-model:open="packing"
      :project-id="project.projectId"
      :revision="project.revision"
      :name="project.name"
      :locked="disabled"
      :busy="busy"
      :error="failure"
      :blocked="snapshot?.blocked"
      :execute="execute"
      @open-project="openProject"
    />
  </section>
</template>
<style scoped src="./directorStudio.css"></style>
