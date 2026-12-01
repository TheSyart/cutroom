<script setup lang="ts">
/**
 * ModelPicker — dsh ModelSelect: a 28px trigger (provider logo + model name
 * + caption effort + chevron) opening an upward two-level menu. The root
 * pane opens the model list, reasoning choices, and project motion choices
 * when the editor supplies them. Escape returns to the previous root row
 * before closing; ↑ / ↓ move between rows.
 */
import EmptyState from '../ui/EmptyState.vue'
import IconButton from '../ui/IconButton.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { Box, Spline } from 'lucide-vue-next'
import type { MotionIntensity } from '@emperor/core/api'
import type { ModelEntry, ProviderOption } from '../../types'
import { DsChevronLeft, DsChevronRight, DsThink } from '../icons/ds'
import {
  accessModeLabel,
  groupEntriesByProvider,
} from '../../model/providerGroups'
import Badge from '../ui/Badge.vue'
import Chip from '../ui/Chip.vue'
import Menu from '../ui/Menu.vue'
import MenuItem from '../ui/MenuItem.vue'
import Avatar from '../ui/Avatar.vue'
import SearchField from '../ui/SearchField.vue'
import { elementOf } from '../ui/elementOf'

/** Entries above this count get a search box in the model list. */
const SEARCH_THRESHOLD = 6

const motionOptions: ReadonlyArray<{
  value: MotionIntensity
  label: string
  description: string
}> = [
  { value: 'none', label: '无', description: '沿用已有画面，本次不新增动效。' },
  { value: 'low', label: '低', description: '强调。用克制的局部动作指出重点。' },
  { value: 'medium', label: '中', description: '解释。用前后状态讲清过程或关系。' },
  { value: 'high', label: '高', description: '编排。主次动作配合铺垫、重音、交接与停留。' },
]

const props = defineProps<{
  entries: ModelEntry[]
  activeId: string
  label: string
  reasoningLabel: string
  reasoningValue: string
  reasoningOptions: Array<{
    value: string | null
    label: string
    description?: string
  }>
  providerOptions: readonly ProviderOption[]
  motionIntensity?: MotionIntensity
  motionIntensityDisabled?: boolean
  disabled?: boolean
  title?: string
}>()

const emit = defineEmits<{
  'select-model': [entryId: string]
  'select-reasoning': [value: string | null]
  'select-motion-intensity': [value: MotionIntensity]
  /** 添加模型… at the bottom of the model pane (MOD-04). */
  'add-model': []
}>()

type Section = 'model' | 'effort' | 'motion'
type Pane = 'root' | Section

const open = ref(false)
const pane = ref<Pane>('root')
const query = ref('')
const anchor = ref<HTMLElement | null>(null)
const panes = ref<HTMLElement | null>(null)

const entries = computed(() => props.entries.filter((entry) => entry.entryId))
const hasEffort = computed(
  () => entries.value.length > 0 && props.reasoningOptions.length > 1,
)
const hasMotion = computed(() => props.motionIntensity !== undefined)
const hasRoot = computed(() => hasEffort.value || hasMotion.value)
const motionLabel = computed(
  () => motionOptions.find((option) => option.value === props.motionIntensity)?.label,
)
const triggerDisabled = computed(
  () => props.disabled && (!hasMotion.value || props.motionIntensityDisabled),
)
const showEffort = computed(
  () => hasEffort.value && props.reasoningValue !== '',
)
const activeEntry = computed(() =>
  entries.value.find((entry) => entry.entryId === props.activeId),
)
const activeGroup = computed(() =>
  activeEntry.value
    ? groupEntriesByProvider([activeEntry.value], props.providerOptions)[0]
    : undefined,
)
const searchable = computed(() => entries.value.length > SEARCH_THRESHOLD)
const groups = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const visible = needle
    ? entries.value.filter((entry) =>
        `${entryLabel(entry)} ${entry.modelId}`.toLowerCase().includes(needle),
      )
    : entries.value
  return groupEntriesByProvider(visible, props.providerOptions)
})

function entryLabel(entry: ModelEntry): string {
  return entry.effectiveDisplayName || entry.modelId || '模型'
}

function effortSelected(value: string | null): boolean {
  return (value || '') === props.reasoningValue
}

watch(open, (value) => {
  if (!value) return
  query.value = ''
  pane.value = hasRoot.value ? 'root' : 'model'
})

async function toggleMenu(focus: boolean): Promise<void> {
  open.value = !open.value
  if (!open.value || !focus) return
  await nextTick()
  focusRow(0)
}

async function show(next: Section): Promise<void> {
  pane.value = next
  await nextTick()
  focusRow(0)
}

async function backToRoot(): Promise<void> {
  const previous = pane.value
  pane.value = 'root'
  await nextTick()
  panes.value?.querySelector<HTMLElement>(`[data-pane-target="${previous}"]`)?.focus()
}

function selectMotion(value: MotionIntensity): void {
  emit('select-motion-intensity', value)
  anchor.value?.focus()
}

function rows(): HTMLElement[] {
  return [
    ...(panes.value?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not(:disabled), [data-pane-back], input',
    ) ?? []),
  ]
}

function focusRow(index: number): void {
  const list = rows()
  if (!list.length) return
  list[(index + list.length) % list.length]?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && pane.value !== 'root' && hasRoot.value) {
    // Escape backs out of a drilled list first; the Menu closes on the next.
    event.stopPropagation()
    void backToRoot()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const list = rows()
  const current = list.indexOf(document.activeElement as HTMLElement)
  focusRow(event.key === 'ArrowDown' ? current + 1 : Math.max(current, 0) - 1)
}
</script>

<template>
  <span class="model-picker">
    <Chip
      :ref="(element) => (anchor = elementOf(element))"
      chevron
      :active="open"
      :disabled="triggerDisabled"
      :title="title"
      aria-haspopup="menu"
      aria-label="模型与思考"
      :aria-expanded="open"
      @click="toggleMenu($event.detail === 0)"
      @keydown.down.prevent="open ? focusRow(0) : toggleMenu(true)"
    >
      <template v-if="activeGroup" #icon>
        <Avatar
          kind="logo"
          :icon-id="activeGroup.iconId"
          :label="activeGroup.label"
          :size="16"
        />
      </template>
      <span class="name">{{ entries.length ? label : '模型与思考' }}</span>
      <span v-if="showEffort" class="effort">{{ reasoningLabel }}</span>
    </Chip>
  </span>
  <Menu v-model:open="open" :anchor="anchor" :width="300" label="模型与思考">
    <div ref="panes" class="panes" :data-pane="pane" @keydown="onKeydown">
      <template v-if="pane === 'root'">
        <MenuItem
          :disabled="disabled"
          data-pane-target="model"
          keep-open
          @select="show('model')"
        >
          <template #icon>
            <Avatar
              kind="logo"
              v-if="activeGroup"
              :icon-id="activeGroup.iconId"
              :label="activeGroup.label"
              :size="16"
            />
            <Box v-else :size="16" />
          </template>
          模型
          <template #trailing>
            <span class="cell-value">{{ entries.length ? label : '未配置' }}</span>
            <DsChevronRight :size="14" class="cell-chevron" />
          </template>
        </MenuItem>
        <MenuItem
          v-if="hasEffort"
          :disabled="disabled"
          data-pane-target="effort"
          keep-open
          @select="show('effort')"
        >
          <template #icon><DsThink :size="16" /></template>
          思考强度
          <template #trailing>
            <span class="cell-value">{{ reasoningLabel }}</span>
            <DsChevronRight :size="14" class="cell-chevron" />
          </template>
        </MenuItem>
        <MenuItem
          v-if="hasMotion"
          data-pane-target="motion"
          data-testid="motion-intensity-menu"
          keep-open
          @select="show('motion')"
        >
          <template #icon><Spline :size="16" /></template>
          动效强度
          <template #trailing>
            <span class="cell-value">{{ motionLabel }}</span>
            <DsChevronRight :size="14" class="cell-chevron" />
          </template>
        </MenuItem>
      </template>

      <template v-else-if="pane === 'model'">
        <div class="pane-head">
          <IconButton
            v-if="hasRoot"
            class="back"
            data-pane-back
            label="返回"
            size="xs"
            @click="backToRoot"
          >
            <DsChevronLeft :size="14" />
          </IconButton>
          <span class="pane-title">模型 · 下一轮生效</span>
        </div>
        <SearchField
          v-if="searchable"
          v-model="query"
          class="search"
          placeholder="搜索模型"
        />
        <section
          v-for="group in groups"
          :key="group.provider"
          class="group"
          role="group"
          :aria-label="group.label"
        >
          <div class="group-title">
            <Avatar
              kind="logo"
              :icon-id="group.iconId"
              :label="group.label"
              :size="16"
            />
            <span>{{ group.label }}</span>
            <Badge
              v-if="accessModeLabel(group)"
              :tone="
                accessModeLabel(group) === 'GPT 订阅' ? 'accent' : 'info'
              "
            >
              {{ accessModeLabel(group) }}
            </Badge>
          </div>
          <MenuItem
            v-for="entry in group.entries"
            :key="entry.entryId"
            :selected="entry.entryId === activeId"
            :description="entry.modelId || '未配置'"
            :disabled="disabled"
            @select="emit('select-model', entry.entryId)"
          >
            {{ entryLabel(entry) }}
          </MenuItem>
        </section>
        <EmptyState
          v-if="!groups.length"
          class="empty"
          variant="inline"
          title="没有匹配的模型"
        />
        <MenuItem data-add-model @select="emit('add-model')">
          添加模型…
        </MenuItem>
      </template>

      <template v-else-if="pane === 'effort'">
        <div class="pane-head">
          <IconButton
            class="back"
            data-pane-back
            label="返回"
            size="xs"
            @click="backToRoot"
          >
            <DsChevronLeft :size="14" />
          </IconButton>
          <span class="pane-title">思考强度</span>
        </div>
        <div role="group" aria-label="思考强度">
          <MenuItem
            v-for="option in reasoningOptions"
            :key="option.label"
            :description="option.description"
            :selected="effortSelected(option.value)"
            :disabled="disabled"
            @select="emit('select-reasoning', option.value)"
          >
            {{ option.label }}
          </MenuItem>
        </div>
      </template>

      <template v-else>
        <div class="pane-head">
          <IconButton class="back" data-pane-back label="返回" size="xs" @click="backToRoot">
            <DsChevronLeft :size="14" />
          </IconButton>
          <span class="pane-title">动效强度</span>
        </div>
        <div role="group" aria-label="动效强度">
          <MenuItem
            v-for="option in motionOptions"
            :key="option.value"
            :description="option.description"
            :selected="option.value === motionIntensity"
            :disabled="motionIntensityDisabled"
            @select="selectMotion(option.value)"
          >
            {{ option.label }}
          </MenuItem>
          <MenuItem variant="separator" />
          <p class="motion-hint">
            随工程保存 · 仅影响新建或返修的动效，保留字幕与原声。
          </p>
        </div>
      </template>
    </div>
  </Menu>
</template>

<style scoped>
.model-picker {
  display: inline-flex;
  min-width: 0;
  max-width: min(360px, 45cqw);
}

.model-picker :deep(.ds-chip) {
  max-width: 100%;
}

.name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.effort {
  margin-left: var(--space-1);
  color: rgb(var(--text-3));
}

.panes {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.cell-value {
  max-width: calc(var(--space-8) * 4);
  overflow: hidden;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-3));
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cell-chevron {
  flex: none;
  color: rgb(var(--text-3));
}

.pane-head {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--space-7);
  padding: 0 var(--space-2) 0 var(--space-1);
}

.pane-title {
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-3));
}

.motion-hint {
  margin: 0;
  padding: var(--space-1-5) var(--space-2);
  color: rgb(var(--text-3));
  font: var(--font-xxxs);
}

.back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--space-6);
  height: var(--space-6);
  padding: 0;
  border: 0;
  border-radius: var(--r-sm);
  background: transparent;
  color: rgb(var(--text-2));
  cursor: pointer;
}

.back:hover {
  background: var(--surface-hover);
}

.back:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px rgb(var(--focus-ring) / 0.5);
}

.search {
  width: auto;
  margin: 0 var(--space-1) var(--space-1);
}

.group + .group {
  margin-top: var(--space-1);
}

.group-title {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  padding: var(--space-1-5) var(--space-2-5) var(--space-1);
  background: rgb(var(--menu-fill));
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-3));
}

.empty {
  margin: 0 var(--space-2-5);
}
</style>
