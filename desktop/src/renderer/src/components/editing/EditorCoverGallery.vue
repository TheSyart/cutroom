<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import type { CoreOperationResult } from '@emperor/core/api'
import { core } from '../../api/http'
import Button from '../ui/Button.vue'
import {
  openImageViewer,
  updateImageViewerGroup,
  type ViewerImage,
} from '../ui/imageViewer'
import Segmented from '../ui/Segmented.vue'
import Select from '../ui/Select.vue'
import CoverImage from './CoverImage.vue'

type Gallery = CoreOperationResult<'videoCover.get'>
type Variant = Gallery['sets'][number]['variants'][number]
const props = defineProps<{
  sessionId: string
  projectId: string
  visible: boolean
  revision: number
  request: { setId: string } | null
}>()

const gallery = shallowRef<Gallery | null>(null)
const error = ref('')
const setId = ref('')
const ratio = ref<Variant['ratio']>()
const versionId = ref('')
const mode = ref<'original' | 'thumbnail'>('original')
const modes = [
  { value: 'original', label: '原图' },
  { value: 'thumbnail', label: '缩略图' },
] as const

watch(
  () => props.request,
  (request) => {
    if (request) pickSet(request.setId)
  },
  { immediate: true },
)

// A switched project or a newer update invalidates the preceding read, including errors.
watch(
  () =>
    [props.visible, props.revision, props.sessionId, props.projectId] as const,
  async ([visible, , sessionId, projectId], _, onCleanup) => {
    if (!visible) return
    let current = true
    onCleanup(() => {
      current = false
    })
    error.value = ''
    try {
      const data = await core('videoCover.get', { sessionId, projectId })
      if (current) gallery.value = data
    } catch (cause) {
      if (current)
        error.value = cause instanceof Error ? cause.message : String(cause)
    }
  },
  { immediate: true },
)

const sets = computed(() => gallery.value?.sets ?? [])
const group = computed(() =>
  setId.value
    ? sets.value.find((item) => item.id === setId.value)
    : sets.value[0],
)
const groups = computed(() =>
  sets.value.map((item, index) => ({
    value: item.id,
    label: `第 ${sets.value.length - index} 组 · ${item.brief.title}`,
  })),
)
const byRatio = computed(() => {
  const versions = new Map<Variant['ratio'], Variant[]>()
  for (const item of group.value?.variants ?? []) {
    const entries = versions.get(item.ratio) ?? []
    entries.push(item)
    versions.set(item.ratio, entries)
  }
  return versions
})
const latest = computed(() =>
  [...byRatio.value.values()].map((entries) => entries[entries.length - 1]!),
)
const versions = computed(() => {
  const active = ratio.value && byRatio.value.get(ratio.value)
  return active || byRatio.value.values().next().value || []
})
const selected = computed(
  () =>
    versions.value.find((v) => v.id === versionId.value) ??
    versions.value.at(-1),
)
const ready = computed(
  () => latest.value.filter((v) => v.status === 'ready').length,
)
const statusText = {
  ready: '已生成',
  'needs-repair': '画幅待修正',
  pending: '正在生成',
  failed: '生成失败',
}
const viewerGroup = computed(() => 'gallery:' + (group.value?.id ?? ''))
const previewItems = computed<ViewerImage[]>(() =>
  latest.value.flatMap((last) => {
    // When inspecting an older version, open that exact original at the ratio's position.
    const v = selected.value?.ratio === last.ratio ? selected.value : last
    return v.path ? [{ id: v.id, path: v.path, name: previewName(v) }] : []
  }),
)
function previewName(v: Variant) {
  return `${group.value?.brief.title}，${v.ratio}，版本 ${v.version}`
}
function enlarge(v: Variant, event: MouseEvent) {
  openImageViewer({
    owner: props.sessionId,
    groupId: viewerGroup.value,
    items: previewItems.value,
    index: previewItems.value.findIndex((item) => item.id === v.id),
    trigger: event.currentTarget as HTMLElement,
  })
}
watch(previewItems, (items) =>
  updateImageViewerGroup(props.sessionId, viewerGroup.value, items),
)
function activateTile(v: Variant, event: MouseEvent) {
  if (v.path && selected.value?.id === v.id) enlarge(v, event)
  else pickRatio(v.ratio)
}
function pickSet(id: string) {
  setId.value = id
  ratio.value = undefined
  versionId.value = ''
}
function pickRatio(value: Variant['ratio']) {
  ratio.value = value
  versionId.value = ''
}
</script>

<template>
  <section class="cover-gallery" aria-label="工程封面">
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="!gallery" role="status">正在读取工程封面…</p>
    <Select
      v-if="groups.length > 1 || (groups.length && !group)"
      size="sm"
      aria-label="选择封面组"
      :options="groups"
      :model-value="group?.id"
      @update:model-value="$event && pickSet($event)"
    />
    <template v-if="group && selected">
      <h2>{{ group.brief.title }}</h2>
      <div class="cover-preview">
        <div class="cover-bar">
          <strong>{{ selected.ratio }}</strong>
          <Segmented v-model="mode" aria-label="预览大小" :options="modes" />
        </div>
        <Button
          v-if="selected.path"
          class="cover-stage cover-open"
          :data-mode="mode"
          :aria-label="'放大预览 ' + previewName(selected)"
          @click="enlarge(selected, $event)"
        >
          <CoverImage
            :session-id="sessionId"
            :path="selected.path"
            :alt="`${group.brief.title}，${selected.ratio}，版本 ${selected.version}`"
          />
        </Button>
        <div v-else class="cover-stage" :data-mode="mode">
          <span role="status">{{
            selected.error?.message || statusText[selected.status]
          }}</span>
        </div>
        <div class="cover-bar">
          <Select
            size="sm"
            aria-label="预览版本"
            :model-value="selected.id"
            :options="
              versions.map((v) => ({
                value: v.id,
                label: '版本 ' + v.version,
                description: v.baseVariantId
                  ? '基于版本 ' +
                    versions.find((base) => base.id === v.baseVariantId)
                      ?.version
                  : undefined,
              }))
            "
            @update:model-value="versionId = $event ?? ''"
          />
          <span v-if="selected.width && selected.height"
            >{{ selected.width }} × {{ selected.height }}</span
          >
        </div>
        <p v-if="selected.status === 'needs-repair'" role="status">
          {{ selected.error?.message }}
        </p>
      </div>
      <div class="cover-count">
        <h3>各比例封面</h3>
        <span>{{ ready }} / {{ latest.length }} 已生成</span>
      </div>
      <div class="cover-tiles" role="group" aria-label="切换预览画幅">
        <Button
          v-for="v in latest"
          :key="v.ratio"
          type="button"
          :aria-label="'预览 ' + v.ratio"
          :aria-pressed="selected.ratio === v.ratio"
          @click="activateTile(v, $event)"
        >
          <span class="cover-tile-image">
            <CoverImage
              v-if="v.path"
              :session-id="sessionId"
              :path="v.path"
              alt=""
            />
            <span v-else>{{ statusText[v.status] }}</span>
          </span>
          <span class="cover-caption"
            ><strong>{{ v.ratio }}</strong
            ><span>V{{ v.version }}</span></span
          >
        </Button>
      </div>
    </template>
    <div v-else-if="gallery && !error" class="cover-empty">
      <h2>{{ setId && !group ? '未找到这组封面' : '暂无封面' }}</h2>
      <p>在 Cutroom Agent 对话中说「生成封面」。</p>
    </div>
  </section>
</template>

<style scoped>
.cover-gallery {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: var(--space-3);
  color: rgb(var(--editor-text));
  font-size: var(--fs-xs);
}
h2,
h3,
p {
  margin: 0;
}
h2 {
  margin-block: var(--space-2) var(--space-3);
  font-size: var(--fs-s);
  overflow-wrap: anywhere;
}
h3 {
  font-size: var(--fs-xs);
}
.cover-preview,
.cover-tiles button {
  border: 0.5px solid var(--stroke-2);
  border-radius: var(--r-sm);
  overflow: hidden;
}
.cover-bar,
.cover-count,
.cover-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.cover-bar {
  padding: var(--space-1) var(--space-2);
}
.cover-bar > span,
.cover-count > span,
.cover-caption > span {
  color: rgb(var(--editor-muted));
  font-variant-numeric: tabular-nums;
}
.cover-stage,
.cover-tile-image {
  display: grid;
  place-items: center;
  background: rgb(var(--surface-sunken));
  color: rgb(var(--editor-muted));
  text-align: center;
  overflow: hidden;
}
.cover-stage {
  height: clamp(180px, 36vh, 420px);
  padding: var(--space-2);
}
.cover-open {
  width: 100%;
  border-radius: 0;
  cursor: zoom-in;
}
.cover-stage img,
.cover-tile-image img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: contain;
}
.cover-stage[data-mode='thumbnail'] img {
  max-width: 160px;
  max-height: 160px;
}
.cover-count {
  margin-block: var(--space-4) var(--space-2);
}
.cover-tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}
.cover-tiles button {
  display: block;
  height: auto;
  min-width: 0;
  padding: var(--space-1);
  color: inherit;
  font: inherit;
  background: transparent;
  cursor: pointer;
}
.cover-tiles button[aria-pressed='true'] {
  border-color: rgb(var(--editor-accent));
}
.cover-tiles button:focus-visible {
  outline: 2px solid rgb(var(--editor-accent));
  outline-offset: 1px;
}
.cover-tile-image {
  aspect-ratio: 16 / 9;
}
.cover-caption {
  padding-block-start: var(--space-1);
}
.cover-empty {
  padding-block: var(--space-6);
  text-align: center;
  color: rgb(var(--editor-muted));
}
</style>
