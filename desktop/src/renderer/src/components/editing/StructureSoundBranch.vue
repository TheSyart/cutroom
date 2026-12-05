<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { AudioLines, ChevronDown, Play, Settings2 } from 'lucide-vue-next'
import {
  type FilmStructureFacts,
  type ResolvedStructureScene,
  type SoundClipCommand,
  type VideoClip,
  type VideoProject,
  type TranscriptSegment,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import Checkbox from '../ui/Checkbox.vue'
import Select from '../ui/Select.vue'
import TextField from '../ui/TextField.vue'
import { core } from '../../api/http'
import { useEditingWorkspace } from './editingStore'
import { formatTimecode, speechLinesForRange } from './editingViewModel'
import StructureSoundSolo from './StructureSoundSolo.vue'

const props = defineProps<{
  project: VideoProject
  sessionId: string
  owner: { kind: 'project' | 'chapter' | 'scene'; id: string }
  facts: FilmStructureFacts
  scenes: ResolvedStructureScene[]
  scene?: ResolvedStructureScene
}>()
const emit = defineEmits<{
  'play-scene': [scene: ResolvedStructureScene, start: number]
  'show-owner': [kind: 'project' | 'chapter', id: string, useId: string]
  layout: []
}>()
const node = ref<HTMLElement | null>(null)
watch(
  node,
  (el, _, onCleanup) => {
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => emit('layout'))
    observer.observe(el)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' },
)
const roles = {
  narration: '旁白',
  dialogue: '对白',
  music: '配乐',
  soundEffect: '音效',
  ambience: '环境音',
} as const
const roleOptions = [
  { value: '', label: '用途未标注' },
  ...Object.entries(roles).map(([value, label]) => ({ value, label })),
]
type Role = keyof typeof roles
const workspace = useEditingWorkspace()
const details = ref('')
const entriesFor = ref('')
const busy = ref(false)
const readback = ref(0)
const transcript = ref<{
  segments: TranscriptSegment[]
  tokens: TranscriptSegment[]
} | null>(null)
const clips = computed(() => new Map(props.project.clips.map((c) => [c.id, c])))
const assets = computed(
  () => new Map(props.project.assets.map((a) => [a.id, a])),
)
const rows = computed(() => {
  const entries = new Map(
    props.facts.sceneEntries
      .filter((e) => e.sceneId === props.owner.id)
      .map((e) => [e.useId, e]),
  )
  return props.facts.uses.flatMap((use) => {
    if (use.kind !== 'clip' || !use.audio) return []
    const entry = entries.get(use.id)
    const local = props.owner.kind === 'scene'
    if (
      local
        ? !entry
        : use.parent.kind !== props.owner.kind ||
          use.parent.id !== props.owner.id
    )
      return []
    const clip = clips.value.get(use.clipId)
    const asset = assets.value.get(use.assetId)
    if (!clip || !asset) return []
    const start = entry?.start ?? use.start
    const end = entry?.end ?? use.end
    return [
      {
        use,
        audio: use.audio,
        clip,
        asset,
        start,
        end,
        entry,
        sourceIn: entry?.sourceIn ?? use.sourceIn,
        sourceOut: entry?.sourceOut ?? use.sourceOut,
      },
    ]
  })
})
const locatedUse = ref('')
async function revealUse(useId: string): Promise<HTMLElement | null> {
  const row = rows.value.find((row) => row.use.id === useId && !row.entry)
  if (!row) return null
  locatedUse.value = useId
  details.value = useId
  entriesFor.value = useId
  await nextTick()
  return (
    [
      ...(node.value?.querySelectorAll<HTMLElement>('article[data-use-id]') ??
        []),
    ].find((element) => element.dataset.useId === useId) ?? null
  )
}
defineExpose({ revealUse })

const current = computed(() =>
  rows.value.find((r) => r.use.id === details.value),
)
const sentenceSource = computed(() => {
  const row = current.value
  return row && ['narration', 'dialogue'].includes(row.audio.role)
    ? row.asset.id
    : ''
})
watch(
  [() => props.sessionId, sentenceSource],
  async ([sessionId, assetId], _, onCleanup) => {
    let valid = true
    onCleanup(() => {
      valid = false
    })
    transcript.value = null
    if (!assetId) return
    try {
      const receipt = await core('videoProject.transcript', {
        sessionId,
        assetId,
      })
      if (valid && receipt?.asset.id === assetId)
        transcript.value = {
          segments: receipt.transcript.segments,
          tokens: receipt.transcript.tokens ?? [],
        }
    } catch {
      /* A source without a cached transcript has no attributable lines. */
    }
  },
  { immediate: true },
)
const lines = computed(() => {
  const row = current.value
  const source = transcript.value
  return row && source
    ? speechLinesForRange(
        source.segments,
        source.tokens,
        row.sourceIn,
        row.sourceOut,
      )
    : []
})
function matchingEntries(id: string) {
  const lookup = new Map(props.scenes.map((scene) => [scene.id, scene]))
  return props.facts.sceneEntries
    .filter((entry) => entry.useId === id)
    .flatMap((entry) => {
      const scene = lookup.get(entry.sceneId)
      return scene ? [{ ...entry, scene }] : []
    })
}
const writable = computed(
  () =>
    workspace.state.view !== 'draft' ||
    ['rough_cut', 'fine_cut', 'repairing', 'reviewing', 'analyzing'].includes(
      workspace.state.draft?.state ?? '',
    ),
)
async function save(
  id: string,
  patch: Partial<Omit<SoundClipCommand, 'type' | 'clipId'>>,
) {
  if (busy.value || !writable.value) return
  busy.value = true
  try {
    await workspace.mutateSound({ type: 'updateClip', clipId: id, ...patch })
  } finally {
    busy.value = false
    readback.value++
  }
}
function field(event: Event) {
  return (event.target as HTMLInputElement).value
}
function setRole(clip: VideoClip, value: string) {
  void save(clip.id, {
    audioUsage: {
      role: (value || null) as Role | null,
      ...(value !== 'soundEffect' &&
        clip.audioUsage?.action && { action: null }),
    },
  })
}
const settings = [
  {
    key: 'volume',
    label: '音量',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
    factor: 100,
  },
  {
    key: 'speed',
    label: '速度',
    unit: '×',
    min: 0.25,
    max: 4,
    step: 0.05,
    factor: 1,
  },
  {
    key: 'fadeIn',
    label: '淡入',
    unit: '秒',
    min: 0,
    max: 86400,
    step: 0.05,
    factor: 1,
  },
  {
    key: 'fadeOut',
    label: '淡出',
    unit: '秒',
    min: 0,
    max: 86400,
    step: 0.05,
    factor: 1,
  },
] as const
function saveNumber(
  clip: VideoClip,
  setting: (typeof settings)[number],
  event: Event,
) {
  const input = event.target as HTMLInputElement
  if (!input.value || !input.reportValidity()) {
    input.value = String((clip[setting.key] ?? 0) * setting.factor)
    return
  }
  void save(clip.id, { [setting.key]: input.valueAsNumber / setting.factor })
}
</script>
<template>
  <section
    v-if="rows.length"
    ref="node"
    class="sound-branch"
    :aria-label="owner.kind === 'scene' ? '本幕声音' : '连续声音'"
    @pointerdown.stop
    @click.stop
  >
    <header>
      <AudioLines :size="14" /><strong>{{
        owner.kind === 'project'
          ? '全片声音'
          : owner.kind === 'chapter'
            ? '章节声音'
            : '本幕声音'
      }}</strong>
      <Button
        size="sm"
        variant="ghost"
        v-if="scene"
        class="mix"
        :data-scene-id="scene.id"
        :data-start="scene.start"
        :data-end="scene.end"
        @click="emit('play-scene', scene, scene.start)"
        ><Play :size="12" />本幕混音</Button
      >
    </header>
    <article
      v-for="row in rows"
      :key="row.use.id"
      :data-use-id="row.use.id"
      :data-entry-id="row.entry?.id"
      :data-role="row.audio.role"
      :aria-current="locatedUse === row.use.id ? true : undefined"
    >
      <div class="name">
        {{ row.audio.speaker ? row.audio.speaker + ' · ' : ''
        }}{{
          row.audio.role === 'unmarked' ? '用途未标注' : roles[row.audio.role]
        }}<span v-if="row.audio.stream === 'unknown'"> · 音轨待核实</span>
      </div>
      <strong class="filename" :title="row.asset.displayName">{{
        row.asset.displayName
      }}</strong>
      <small
        >{{ formatTimecode(row.start) }} – {{ formatTimecode(row.end)
        }}<span v-if="row.clip.muted"> · 已静音</span></small
      >
      <div class="actions">
        <StructureSoundSolo
          :clip="row.clip"
          :asset="row.asset"
          :session-id="sessionId"
          :start="row.start"
          :end="row.end"
          :label="row.entry ? '单听片段' : '试听整条'"
        />
        <Button
          v-if="row.entry && row.use.parent.kind !== 'scene'"
          size="sm"
          variant="ghost"
          @click="
            emit(
              'show-owner',
              row.use.parent.kind,
              row.use.parent.id,
              row.use.id,
            )
          "
          >查看整条</Button
        >
        <Button
          size="sm"
          variant="ghost"
          v-if="!row.entry"
          :aria-expanded="entriesFor === row.use.id"
          @click="entriesFor = entriesFor === row.use.id ? '' : row.use.id"
          ><ChevronDown :size="12" />逐幕入口</Button
        >
        <Button
          size="sm"
          variant="ghost"
          :aria-expanded="details === row.use.id"
          aria-label="声音设置"
          title="声音设置"
          @click="details = details === row.use.id ? '' : row.use.id"
          ><Settings2 :size="12"
        /></Button>
      </div>
      <div v-if="entriesFor === row.use.id" class="entries">
        <div
          v-for="entry in matchingEntries(row.use.id)"
          :key="entry.id"
          :data-entry-id="entry.id"
        >
          <strong>{{ entry.scene.code }} · {{ entry.scene.title }}</strong>
          <small
            >{{ formatTimecode(entry.start) }} –
            {{ formatTimecode(entry.end) }}</small
          >
          <div class="actions">
            <StructureSoundSolo
              :clip="row.clip"
              :asset="row.asset"
              :session-id="sessionId"
              :start="entry.start"
              :end="entry.end"
              :label="row.audio.role === 'music' ? '单听配乐' : '单听片段'"
            />
            <Button
              size="sm"
              variant="ghost"
              :data-scene-id="entry.sceneId"
              @click="emit('play-scene', entry.scene, entry.scene.start)"
              ><Play :size="12" />本幕混音</Button
            >
          </div>
        </div>
      </div>
      <fieldset
        v-if="details === row.use.id"
        :key="readback"
        :disabled="busy || !writable"
      >
        <label
          >用途<Select
            size="sm"
            aria-label="用途"
            :options="roleOptions"
            :model-value="row.audio.role === 'unmarked' ? '' : row.audio.role"
            @change="setRole(row.clip, $event)"
        /></label>
        <label v-if="['narration', 'dialogue'].includes(row.audio.role)"
          >人物<TextField
            size="sm"
            :model-value="row.audio.speaker ?? ''"
            maxlength="128"
            placeholder="未标注"
            @change="
              save(row.clip.id, {
                audioUsage: { speaker: field($event).trim() || null },
              })
            "
        /></label>
        <label v-for="setting in settings" :key="setting.key"
          >{{ setting.label }}（{{ setting.unit }}）<TextField
            size="sm"
            type="number"
            :aria-label="setting.label"
            :step="setting.step"
            :min="setting.min"
            :max="setting.max"
            :model-value="
              String(
                Math.round(
                  (row.clip[setting.key] ?? 0) * setting.factor * 1000,
                ) / 1000,
              )
            "
            @change="saveNumber(row.clip, setting, $event)"
        /></label>
        <Checkbox
          label="静音"
          :model-value="row.clip.muted"
          @change="save(row.clip.id, { muted: $event })"
        />
      </fieldset>
      <div v-if="details === row.use.id && lines.length" class="segments">
        <small>素材转写</small>
        <p
          v-for="line in lines"
          :key="line.start"
          :data-source-in="line.start"
          :data-source-out="line.end"
        >
          {{ line.text }}
        </p>
      </div>
    </article>
  </section>
</template>
<style scoped>
.sound-branch {
  color: rgb(var(--editor-text));
  background: rgb(var(--editor-panel));
  border: 0.5px solid var(--hairline);
  border-radius: var(--r-sm);
  padding: var(--space-2);
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  font-size: var(--fs-xxxs);
}
header,
.actions,
button {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
header {
  font-size: var(--fs-xxs);
}
header svg,
.name {
  color: rgb(var(--editor-accent));
}
.mix {
  margin-left: auto;
}
article,
.entries > div,
fieldset {
  display: grid;
  gap: var(--space-1);
  border: 0;
  border-top: 0.5px solid var(--hairline);
  margin: var(--space-2) 0 0;
  padding: var(--space-2) 0 0;
}
article[aria-current='true'] > .filename {
  color: rgb(var(--editor-accent));
}
.filename {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
small,
.name span {
  color: rgb(var(--editor-muted));
  font-variant-numeric: tabular-nums;
}
.actions {
  flex-wrap: wrap;
}
.entries {
  border-left: 0.5px solid var(--hairline);
  padding-left: var(--space-2);
}
fieldset {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
label {
  display: grid;
  gap: var(--space-0-5);
  min-width: 0;
  color: rgb(var(--editor-muted));
}
.segments {
  line-height: 1.5;
}
.segments p {
  margin: var(--space-0-5) 0;
}
</style>
