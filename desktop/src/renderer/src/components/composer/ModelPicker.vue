<script setup lang="ts">
import CliModelReceipt from '../editing/CliModelReceipt.vue'
/**
 * ModelPicker — DS-02 v2.9 Dock model selector.
 *
 * Trigger: unified single-surface chip with generous whitespace gaps and
 * uniform primary text color (`--text-1`), showing:
 *   [Logo] [Model Name]   [Brain] 强度   [SparkleMotion] 强度
 * Hides thinking when off/unsupported; hides motion when 'none'.
 *
 * Popover: fixed 316px height, 3-column layout (44px vendor rail | 268px
 * search + scrollable models + pinned 34px single-row quota/balance footer |
 * 172px 50/50 split fixed-header 思考强度 & 动效强度 panes). Search collapses
 * the left rail cleanly across all providers. Zero stars, zero shortcut badges,
 * zero double-stacked Antigravity pools.
 */
import { computed, nextTick, ref, watch } from 'vue'
import { Brain, Check, Plug } from 'lucide-vue-next'
import type { MotionIntensity } from '@emperor/core/api'
import type {
  CliBridgeStatus,
  ModelEntry,
  ProviderAccountQuota,
  ProviderOption,
} from '../../types'
import {
  groupEntriesByProvider,
  isOfficialCliGroup,
  providerBillingCategory,
  type ProviderGroup,
} from '../../model/providerGroups'
import { isBuiltInKnownVendor } from '../../model/providerIcons'
import {
  formatDockQuotaSummary,
  type DockQuotaSummary,
} from '../../model/cliQuotaFormat'
import Avatar from '../ui/Avatar.vue'
import Button from '../ui/Button.vue'
import Chip from '../ui/Chip.vue'
import EmptyState from '../ui/EmptyState.vue'
import IconButton from '../ui/IconButton.vue'
import Popover from '../ui/Popover.vue'
import SearchField from '../ui/SearchField.vue'
import { elementOf } from '../ui/elementOf'

const motionOptions: ReadonlyArray<{
  value: MotionIntensity
  label: string
  description: string
}> = [
  { value: 'none', label: '无', description: '沿用已有画面，本次不新增动效。' },
  {
    value: 'low',
    label: '低',
    description: '强调，用克制的局部动作指出重点。',
  },
  {
    value: 'medium',
    label: '中',
    description: '解释，用前后状态讲清过程或关系。',
  },
  { value: 'high', label: '高', description: '编排，主次动作配合铺垫与交接。' },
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
  cliBridges?: readonly CliBridgeStatus[]
  providerQuotas?: Readonly<Record<string, ProviderAccountQuota>>
  motionIntensity?: MotionIntensity
  motionIntensityDisabled?: boolean
  disabled?: boolean
  title?: string
  brandOverride?: { iconId: string; label: string } | null
}>()

const emit = defineEmits<{
  'select-model': [entryId: string]
  'select-reasoning': [value: string | null]
  'select-motion-intensity': [value: MotionIntensity]
  'add-model': []
}>()

const open = ref(false)
const query = ref('')
const selectedRailKey = ref<string>('')
const quotaHover = ref(false)
const anchor = ref<HTMLElement | null>(null)
const panelContent = ref<HTMLElement | null>(null)

const entries = computed(() => props.entries.filter((entry) => entry.entryId))

const activeEntry = computed(() =>
  entries.value.find((entry) => entry.entryId === props.activeId),
)

const activeGroup = computed(() =>
  activeEntry.value
    ? groupEntriesByProvider([activeEntry.value], props.providerOptions)[0]
    : undefined,
)

const effectiveReasoningOptions = computed(() =>
  props.reasoningOptions.filter(
    (opt) => opt.value !== null && opt.value !== '',
  ),
)

const hasEffort = computed(
  () => entries.value.length > 0 && effectiveReasoningOptions.value.length > 0,
)

const hasMotion = computed(() => props.motionIntensity !== undefined)

const showRightColumn = computed(() => hasEffort.value || hasMotion.value)

const showTriggerEffort = computed(
  () =>
    hasEffort.value &&
    Boolean(props.reasoningValue) &&
    props.reasoningValue !== 'none',
)

const showTriggerMotion = computed(
  () => hasMotion.value && props.motionIntensity !== 'none',
)

const motionLabel = computed(
  () =>
    motionOptions.find((option) => option.value === props.motionIntensity)
      ?.label ?? '',
)

const triggerDisabled = computed(
  () => props.disabled && (!hasMotion.value || props.motionIntensityDisabled),
)

const allGroups = computed<ProviderGroup[]>(() => {
  const grouped = groupEntriesByProvider(entries.value, props.providerOptions)
  const acp = grouped.filter((g) => isOfficialCliGroup(g))
  const codingPlan = grouped.filter(
    (g) =>
      !isOfficialCliGroup(g) &&
      providerBillingCategory(g.provider, g.option) === 'coding_plan',
  )
  const knownApi = grouped.filter(
    (g) =>
      !isOfficialCliGroup(g) &&
      providerBillingCategory(g.provider, g.option) === 'api_key' &&
      isBuiltInKnownVendor(g.provider),
  )
  const custom = grouped.filter(
    (g) =>
      !isOfficialCliGroup(g) &&
      providerBillingCategory(g.provider, g.option) === 'api_key' &&
      !isBuiltInKnownVendor(g.provider),
  )
  return [...acp, ...codingPlan, ...knownApi, ...custom]
})

interface RailVendorItem {
  key: string
  label: string
  iconId: string
  isCustomBucket?: boolean
}

const acpRailItems = computed<RailVendorItem[]>(() =>
  allGroups.value
    .filter((g) => isOfficialCliGroup(g))
    .map((g) => ({ key: g.provider, label: g.label, iconId: g.iconId })),
)

const vendorRailItems = computed<RailVendorItem[]>(() => {
  const known: RailVendorItem[] = allGroups.value
    .filter((g) => !isOfficialCliGroup(g) && isBuiltInKnownVendor(g.provider))
    .map((g) => ({ key: g.provider, label: g.label, iconId: g.iconId }))
  const hasCustom = allGroups.value.some(
    (g) => !isOfficialCliGroup(g) && !isBuiltInKnownVendor(g.provider),
  )
  if (hasCustom) {
    known.push({
      key: '__custom__',
      label: '自定义',
      iconId: 'custom',
      isCustomBucket: true,
    })
  }
  return known
})

const isSearching = computed(() => query.value.trim().length > 0)

const showLeftRail = computed(
  () =>
    !isSearching.value &&
    acpRailItems.value.length + vendorRailItems.value.length > 0,
)

const popoverWidth = computed(() => (showRightColumn.value ? 484 : 316))

const visibleModels = computed<ModelEntry[]>(() => {
  const needle = query.value.trim().toLowerCase()
  if (needle) {
    return entries.value.filter((entry) =>
      `${entryLabel(entry)} ${entry.modelId} ${entry.provider}`
        .toLowerCase()
        .includes(needle),
    )
  }
  const rail = selectedRailKey.value
  if (!rail) return entries.value
  if (rail === '__custom__') {
    return entries.value.filter(
      (e) =>
        !allGroups.value.some(
          (g) =>
            g.provider === e.provider &&
            (isOfficialCliGroup(g) || isBuiltInKnownVendor(g.provider)),
        ),
    )
  }
  return entries.value.filter((e) => e.provider === rail)
})

const dockQuotaSummary = computed<DockQuotaSummary | null>(() => {
  const targetProvider =
    selectedRailKey.value && selectedRailKey.value !== '__custom__'
      ? selectedRailKey.value
      : activeEntry.value?.provider
  if (!targetProvider) return null
  const bridge = props.cliBridges?.find((b) => b.id === targetProvider)
  const providerQuota = props.providerQuotas?.[targetProvider] ?? null
  const targetModelId =
    activeEntry.value?.provider === targetProvider
      ? activeEntry.value.modelId
      : (visibleModels.value[0]?.modelId ?? null)
  const groupLabel =
    allGroups.value.find((g) => g.provider === targetProvider)?.label ??
    bridge?.title ??
    targetProvider
  return formatDockQuotaSummary({
    bridgeQuota: bridge?.quota ?? null,
    providerQuota,
    modelId: targetModelId,
    providerLabel: groupLabel,
  })
})

function entryLabel(entry: ModelEntry): string {
  const name =
    entry.effectiveDisplayName || entry.displayName || entry.modelId || '模型'
  const slug = entry.cliBridge?.slug
  // Some CLI catalogs assign several aliases the same server display name.
  return slug && !name.toLowerCase().includes(slug.toLowerCase())
    ? `${name} · ${slug}`
    : name
}

function railKeyForEntry(entry: ModelEntry | undefined): string {
  if (!entry)
    return acpRailItems.value[0]?.key ?? vendorRailItems.value[0]?.key ?? ''
  const grp = allGroups.value.find((g) => g.provider === entry.provider)
  if (grp && !isOfficialCliGroup(grp) && !isBuiltInKnownVendor(grp.provider)) {
    return '__custom__'
  }
  return entry.provider
}

function effortSelected(value: string | null): boolean {
  return (value || '') === props.reasoningValue
}

function ringDashOffset(percent: number): string {
  const r = 4.6
  const c = 2 * Math.PI * r
  const clamped = Math.min(100, Math.max(0, percent))
  return (c * (1 - clamped / 100)).toFixed(2)
}

const RING_CIRCUMFERENCE = (2 * Math.PI * 4.6).toFixed(2)

watch(open, (value) => {
  if (!value) {
    quotaHover.value = false
    return
  }
  query.value = ''
  selectedRailKey.value = railKeyForEntry(activeEntry.value)
})

async function toggleMenu(focusSearch: boolean): Promise<void> {
  open.value = !open.value
  if (!open.value || !focusSearch) return
  await nextTick()
  panelContent.value?.querySelector<HTMLElement>('input, button')?.focus()
}

function selectModel(entryId: string): void {
  emit('select-model', entryId)
}

function selectReasoning(value: string | null): void {
  emit('select-reasoning', value)
}

function selectMotion(value: MotionIntensity): void {
  emit('select-motion-intensity', value)
}
</script>

<template>
  <span class="model-picker">
    <Chip
      :ref="(element) => (anchor = elementOf(element))"
      class="model-trigger"
      :active="open"
      :disabled="triggerDisabled"
      :title="title"
      aria-haspopup="dialog"
      aria-label="模型与思考"
      :aria-expanded="open"
      data-testid="model-trigger"
      @click="toggleMenu($event.detail === 0)"
      @keydown.down.prevent="toggleMenu(true)"
    >
      <template v-if="brandOverride || activeGroup" #icon>
        <Avatar
          kind="logo"
          :icon-id="brandOverride?.iconId ?? activeGroup!.iconId"
          :label="brandOverride?.label ?? activeGroup!.label"
          :size="16"
        />
      </template>
      <span class="trigger-model-name">{{
        brandOverride
          ? brandOverride.label
          : entries.length
            ? activeEntry?.cliBridge
              ? entryLabel(activeEntry)
              : label
            : '选择模型'
      }}</span>
      <span
        v-if="showTriggerEffort"
        class="trigger-metric"
        data-testid="trigger-effort"
      >
        <Brain :size="12" class="trigger-icon" aria-hidden="true" />
        <span>{{ reasoningLabel }}</span>
      </span>
      <span
        v-if="showTriggerMotion"
        class="trigger-metric"
        data-testid="trigger-motion"
      >
        <svg
          class="trigger-icon"
          width="12"
          height="12"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10.5 2L11.6 5.4L15 6.5L11.6 7.6L10.5 11L9.4 7.6L6 6.5L9.4 5.4L10.5 2Z"
            stroke="currentColor"
            stroke-width="1.35"
            stroke-linejoin="round"
          />
          <path
            d="M2.2 10.5L5.2 7.5M2 13.8L6.2 9.6M5.5 14L7.8 11.7"
            stroke="currentColor"
            stroke-width="1.35"
            stroke-linecap="round"
          />
        </svg>
        <span>{{ motionLabel }}</span>
      </span>
    </Chip>
  </span>

  <Popover
    v-model:open="open"
    :anchor="anchor"
    :width="popoverWidth"
    placement="top"
    align="end"
    :padded="false"
    label="模型与思考"
  >
    <div
      ref="panelContent"
      class="picker-shell"
      :class="{
        'no-rail': !showLeftRail,
        'no-right': !showRightColumn,
      }"
      data-testid="model-picker-panel"
    >
      <!-- Column 1: Left Vendor Rail -->
      <div
        v-if="showLeftRail"
        class="rail-col"
        role="tablist"
        aria-label="模型供应商"
      >
        <IconButton
          v-for="item in acpRailItems"
          :key="item.key"
          size="sm"
          :variant="selectedRailKey === item.key ? 'tonal' : 'ghost'"
          :label="item.label"
          :tooltip="item.label"
          :aria-selected="selectedRailKey === item.key"
          :data-rail-vendor="item.key"
          @click="selectedRailKey = item.key"
        >
          <Avatar
            kind="logo"
            :icon-id="item.iconId"
            :label="item.label"
            :size="16"
          />
        </IconButton>

        <div
          v-if="acpRailItems.length && vendorRailItems.length"
          class="rail-divider"
          aria-hidden="true"
        />

        <IconButton
          v-for="item in vendorRailItems"
          :key="item.key"
          size="sm"
          :variant="selectedRailKey === item.key ? 'tonal' : 'ghost'"
          :label="item.label"
          :tooltip="item.label"
          :aria-selected="selectedRailKey === item.key"
          :data-rail-vendor="item.key"
          @click="selectedRailKey = item.key"
        >
          <Plug v-if="item.isCustomBucket" :size="16" aria-hidden="true" />
          <Avatar
            v-else
            kind="logo"
            :icon-id="item.iconId"
            :label="item.label"
            :size="16"
          />
        </IconButton>
      </div>

      <!-- Column 2: Search + Model List + Pinned Single-Row Quota/Balance Footer -->
      <div class="mid-col">
        <div class="mid-search">
          <SearchField
            v-model="query"
            placeholder="搜索模型"
            data-testid="model-search-input"
          />
        </div>

        <div class="mid-list" role="listbox" aria-label="可用模型">
          <template v-if="visibleModels.length">
            <Button
              v-for="entry in visibleModels"
              :key="entry.entryId"
              variant="ghost"
              size="sm"
              class="model-opt"
              :class="{ 'is-active': entry.entryId === activeId }"
              :disabled="disabled"
              :data-model-entry="entry.entryId"
              @click="selectModel(entry.entryId)"
            >
              <span class="model-opt-name">{{ entryLabel(entry) }}</span>
              <Check
                v-if="entry.entryId === activeId"
                :size="14"
                class="opt-check"
                aria-hidden="true"
              />
            </Button>
          </template>
          <div v-else class="mid-empty">
            <EmptyState
              :title="entries.length ? '没有匹配的模型' : '还没有配置模型'"
              variant="inline"
            />
          </div>
        </div>

        <!-- Pinned 34px Single-Row Quota / Balance Footer (No background box) -->
        <CliModelReceipt
          v-if="activeEntry?.cliBridge && activeId"
          :providers="[activeId]"
        />
        <div
          v-if="dockQuotaSummary"
          class="mid-foot"
          data-testid="dock-quota-footer"
          @mouseenter="quotaHover = true"
          @mouseleave="quotaHover = false"
        >
          <span class="foot-title">{{ dockQuotaSummary.title }}</span>

          <div v-if="dockQuotaSummary.kind === 'windows'" class="foot-metrics">
            <template
              v-for="(win, idx) in dockQuotaSummary.windows"
              :key="win.id"
            >
              <span v-if="idx > 0" class="foot-sep" aria-hidden="true">|</span>
              <span class="win-pill" :data-quota-window="win.shortLabel">
                <span class="win-tag">{{ win.shortLabel }}</span>
                <svg
                  class="mini-ring"
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  aria-hidden="true"
                >
                  <circle
                    class="mini-ring-track"
                    cx="6"
                    cy="6"
                    r="4.6"
                    fill="none"
                    stroke-width="1.5"
                  />
                  <circle
                    class="mini-ring-fill"
                    :data-tone="win.tone"
                    cx="6"
                    cy="6"
                    r="4.6"
                    fill="none"
                    stroke-width="1.5"
                    :stroke-dasharray="RING_CIRCUMFERENCE"
                    :stroke-dashoffset="ringDashOffset(win.percent)"
                    transform="rotate(-90 6 6)"
                  />
                </svg>
                <span class="win-pct">{{ win.percent }}%</span>
              </span>
            </template>
          </div>

          <div v-else class="foot-metrics" data-testid="dock-balance-value">
            <span class="balance-val" :data-tone="dockQuotaSummary.tone">
              {{ dockQuotaSummary.formatted }}
            </span>
          </div>

          <!-- Opaque Upward Tooltip -->
          <div
            v-if="quotaHover"
            class="quota-tooltip"
            role="tooltip"
            data-testid="dock-quota-tooltip"
          >
            <div class="tt-title">{{ dockQuotaSummary.tooltipTitle }}</div>
            <div
              v-for="line in dockQuotaSummary.tooltipLines"
              :key="line"
              class="tt-line"
            >
              {{ line }}
            </div>
          </div>
        </div>
      </div>

      <!-- Column 3: 50/50 Split Fixed-Header Panes (思考强度 & 动效强度) -->
      <div v-if="showRightColumn" class="right-col">
        <div v-if="hasEffort" class="right-pane" data-testid="effort-pane">
          <div class="pane-header">
            <span class="pane-title">思考强度</span>
            <span class="pane-count"
              >{{ effectiveReasoningOptions.length }}档</span
            >
          </div>
          <div class="pane-scroll">
            <Button
              v-for="opt in effectiveReasoningOptions"
              :key="opt.value ?? 'default'"
              variant="ghost"
              size="sm"
              class="opt-row"
              :class="{ 'is-active': effortSelected(opt.value) }"
              :disabled="disabled"
              :title="opt.description"
              :data-effort-option="opt.value"
              @click="selectReasoning(opt.value)"
            >
              <span class="opt-label">{{ opt.label }}</span>
              <Check
                v-if="effortSelected(opt.value)"
                :size="14"
                class="opt-check"
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>

        <div
          v-if="hasMotion"
          class="right-pane"
          :class="{ 'has-divider': hasEffort }"
          data-testid="motion-pane"
        >
          <div class="pane-header">
            <span class="pane-title">动效强度</span>
          </div>
          <div class="pane-scroll">
            <Button
              v-for="opt in motionOptions"
              :key="opt.value"
              variant="ghost"
              size="sm"
              class="opt-row"
              :class="{ 'is-active': motionIntensity === opt.value }"
              :disabled="motionIntensityDisabled"
              :title="opt.description"
              :data-motion-option="opt.value"
              @click="selectMotion(opt.value)"
            >
              <span class="opt-label">{{ opt.label }}</span>
              <Check
                v-if="motionIntensity === opt.value"
                :size="14"
                class="opt-check"
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>
      </div>
    </div>
  </Popover>
</template>

<style scoped>
.model-picker {
  display: inline-flex;
  min-width: 0;
}

.model-trigger {
  gap: var(--space-1-5);
  color: rgb(var(--text-1));
}

.trigger-model-name {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: rgb(var(--text-1));
  font-weight: var(--weight-medium);
}

.trigger-metric {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  margin-left: var(--space-1-5);
  color: rgb(var(--text-1));
  font-size: var(--fs-xs);
  font-weight: var(--weight-regular);
  white-space: nowrap;
}

.trigger-icon {
  flex: none;
  color: rgb(var(--text-1));
  opacity: 0.82;
}

.picker-shell {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 172px;
  height: 316px;
  min-height: 0;
  overflow: visible;
}

.picker-shell.no-rail {
  grid-template-columns: minmax(0, 1fr) 172px;
}

.picker-shell.no-right {
  grid-template-columns: 44px minmax(0, 1fr);
}

.picker-shell.no-rail.no-right {
  grid-template-columns: minmax(0, 1fr);
}

/* Column 1: Left Vendor Rail */
.rail-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-1);
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
  border-right: 0.5px solid var(--stroke-1);
}

.rail-col::-webkit-scrollbar,
.mid-list::-webkit-scrollbar,
.pane-scroll::-webkit-scrollbar {
  display: none;
}

.rail-divider {
  width: 20px;
  height: 0.5px;
  margin: var(--space-1) 0;
  background: var(--stroke-2);
  flex: none;
}

/* Column 2: Search + Model List + Pinned 34px Footer */
.mid-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.mid-search {
  flex: none;
  padding: var(--space-2) var(--space-2-5) var(--space-1-5);
  border-bottom: 0.5px solid var(--stroke-1);
}

.mid-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
  padding: var(--space-1-5);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.model-opt {
  width: 100%;
  justify-content: space-between;
  padding: 0 var(--space-2);
  height: 30px;
  color: rgb(var(--text-2));
  font-weight: var(--weight-regular);
}

.model-opt.is-active {
  background: var(--surface-active);
  color: rgb(var(--text-1));
  font-weight: var(--weight-medium);
}

.model-opt-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.opt-check {
  flex: none;
  color: rgb(var(--editor-accent));
}

.mid-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-2);
  flex: 1;
}

/* Pinned 34px Single-Row Quota / Balance Footer (No background box) */
.mid-foot {
  position: relative;
  flex: none;
  height: 34px;
  padding: 0 var(--space-2-5);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  border-top: 0.5px solid var(--stroke-1);
  background: transparent;
}

.foot-title {
  flex: none;
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--editor-accent));
  white-space: nowrap;
}

.foot-metrics {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1-5);
  font-variant-numeric: tabular-nums;
}

.foot-sep {
  color: var(--stroke-2);
  font-size: var(--fs-xxs);
}

.win-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  white-space: nowrap;
}

.win-tag {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
}

.win-pct {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.mini-ring {
  flex: none;
}

.mini-ring-track {
  stroke: var(--stroke-2);
}

.mini-ring-fill {
  stroke: rgb(var(--editor-accent));
  stroke-linecap: round;
}

.mini-ring-fill[data-tone='warn'] {
  stroke: rgb(var(--warn));
}

.mini-ring-fill[data-tone='error'] {
  stroke: rgb(var(--error));
}

.balance-val {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.balance-val[data-tone='warn'] {
  color: rgb(var(--warn));
}

.balance-val[data-tone='error'] {
  color: rgb(var(--error));
}

.quota-tooltip {
  position: absolute;
  left: var(--space-2);
  right: var(--space-2);
  bottom: calc(100% + 6px);
  z-index: var(--z-popover);
  padding: var(--space-2) var(--space-2-5);
  border-radius: var(--radius-cell);
  background: rgb(var(--surface-overlay));
  box-shadow:
    inset 0 0 0 0.5px var(--stroke-2),
    var(--elev-3);
  display: flex;
  flex-direction: column;
  gap: 2px;
  pointer-events: none;
}

.tt-title {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.tt-line {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
  font-variant-numeric: tabular-nums;
}

/* Column 3: 50/50 Split Fixed-Header Panes */
.right-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-left: 0.5px solid var(--stroke-1);
}

.right-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.right-pane.has-divider {
  border-top: 0.5px solid var(--stroke-1);
}

.pane-header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-2-5) var(--space-1);
}

.pane-title {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--editor-accent));
}

.pane-count {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  font-variant-numeric: tabular-nums;
}

.pane-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 0 var(--space-1-5) var(--space-1-5);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.opt-row {
  width: 100%;
  justify-content: space-between;
  padding: 0 var(--space-2);
  height: 28px;
  color: rgb(var(--text-2));
  font-weight: var(--weight-regular);
}

.opt-row.is-active {
  background: var(--surface-active);
  color: rgb(var(--text-1));
  font-weight: var(--weight-medium);
}

.opt-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
