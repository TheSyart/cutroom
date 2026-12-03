<script setup lang="ts">
/**
 * ContextMeter — compact context ring + percent pill in the composer bottom bar.
 * Hovering or focusing opens a ui/Popover (312px, above the ring) with a
 * 6-category calibrated token breakdown, stacked bar, auto-compact threshold
 * tick, and cache/remaining summary. Clicking the ring triggers /compact
 * directly without a secondary confirmation dialog.
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import type {
  CliBridgeQuota,
  ContextBreakdownCategoryKey,
  SessionContextBreakdown,
} from '../../types'
import { openExternal } from '../../api/backend'
import {
  formatLocalStatsSummary,
  formatQuotaPillText,
  formatResetCountdown,
  percentTone,
  poolTone,
  quotaTone,
} from '../../model/cliQuotaFormat'
import LinkButton from '../ui/LinkButton.vue'
import Popover from '../ui/Popover.vue'

const props = defineProps<{
  used: number
  max: number
  breakdown?: SessionContextBreakdown | null
  compacting?: boolean
  cliQuota?: CliBridgeQuota | null
  cliTitle?: string | null
  cliProtocol?: string | null
}>()

const emit = defineEmits<{
  compact: []
  hover: []
}>()

const open = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)

let openTimer: ReturnType<typeof setTimeout> | undefined
let closeTimer: ReturnType<typeof setTimeout> | undefined
let pointerInPopover = false

const effectiveUsed = computed(() =>
  props.breakdown ? props.breakdown.usedTokens : props.used,
)
const effectiveMax = computed(() =>
  (props.breakdown?.contextWindow ?? 0) > 0
    ? props.breakdown!.contextWindow
    : props.max,
)
const isExternalCli = computed(
  () =>
    props.breakdown?.source === 'external_cli' ||
    props.breakdown?.compactDisabledReason === 'external_cli',
)
const isCompacting = computed(() =>
  Boolean(props.compacting || props.breakdown?.isCompacting),
)

const ratio = computed(() => {
  if (
    isExternalCli.value &&
    props.cliQuota &&
    props.cliQuota.usedPercent !== null
  ) {
    return Math.min(1, Math.max(0, props.cliQuota.usedPercent / 100))
  }
  return effectiveMax.value > 0
    ? Math.min(1, Math.max(0, effectiveUsed.value / effectiveMax.value))
    : 0
})
const percent = computed(() => Math.round(ratio.value * 100))
const percentExact = computed(() => (ratio.value * 100).toFixed(1))

const radius = 9.5
const circumference = 2 * Math.PI * radius
const dashArray = computed(() =>
  isCompacting.value
    ? `${(circumference * 0.34).toFixed(2)} ${circumference.toFixed(2)}`
    : circumference.toFixed(2),
)
const dashOffset = computed(() =>
  isCompacting.value ? '0' : (circumference * (1 - ratio.value)).toFixed(2),
)

const tone = computed(() => {
  if (isCompacting.value) return 'compacting'
  if (isExternalCli.value) {
    if (props.cliQuota) {
      const qt = quotaTone(props.cliQuota)
      if (qt === 'error') return 'danger'
      if (qt === 'warn') return 'warn'
      return 'normal'
    }
    return 'readonly'
  }
  if (effectiveUsed.value <= 0) return 'idle'
  if (ratio.value >= 0.88) return 'danger'
  if (ratio.value >= 0.72) return 'warn'
  return 'normal'
})

const triggerText = computed(() => {
  if (isCompacting.value) return '压缩中'
  if (isExternalCli.value) {
    return props.cliQuota ? formatQuotaPillText(props.cliQuota) : 'CLI'
  }
  return `${percent.value}%`
})

const label = computed(() => {
  if (isCompacting.value) return '正在压缩上下文'
  if (isExternalCli.value) {
    if (props.cliQuota) {
      return `${props.cliTitle || '官方 Agent'} · ${formatQuotaPillText(props.cliQuota)}`
    }
    return `上下文外部托管，窗口 ${fmt(effectiveMax.value)}`
  }
  return `上下文 ${fmt(effectiveUsed.value)} / ${fmt(effectiveMax.value)}，已用 ${percent.value}%`
})

const cliResetLine = computed(() =>
  props.cliQuota ? formatResetCountdown(props.cliQuota.resetsAt) : '',
)
const cliLocalStats = computed(() =>
  props.cliQuota ? formatLocalStatsSummary(props.cliQuota) : '',
)

const categories = computed(() => props.breakdown?.categories ?? [])

const thresholdPercent = computed<number | null>(() => {
  const at = props.breakdown?.autoCompactAtTokens
  if (!at || effectiveMax.value <= 0) return null
  return Math.min(98, Math.max(2, Math.round((at / effectiveMax.value) * 100)))
})

const remainingTokens = computed(() =>
  props.breakdown
    ? props.breakdown.remainingTokens
    : Math.max(0, effectiveMax.value - effectiveUsed.value),
)

const leftMeta = computed(() => {
  if (isCompacting.value) return '正在压缩上下文…'
  if (isExternalCli.value) return '外部 CLI 托管'
  const hit = props.breakdown?.lastUsage?.cacheHitRate
  if (typeof hit === 'number' && Number.isFinite(hit))
    return `缓存命中 ${Math.round(hit * 100)}%`
  if (
    props.breakdown?.autoCompactEnabled &&
    props.breakdown.autoCompactAtTokens
  )
    return `自动压缩线 ${fmt(props.breakdown.autoCompactAtTokens)}`
  return effectiveUsed.value > 0 ? '就绪' : '空闲'
})

const emptyHint = computed(() => {
  if (isExternalCli.value)
    return '该会话由外部官方 CLI 托管，Cutroom 无法直接拆分其内部上下文。'
  if (effectiveUsed.value > 0)
    return '按系统提示词、工具定义、规则技能、对话与画面帧实时统计。'
  return '发送消息后将按系统提示词、工具定义、规则技能、对话与画面帧实时统计。'
})

function fmt(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(Math.round(value))
}

function segmentWidth(tokens: number): string {
  if (effectiveMax.value <= 0 || tokens <= 0) return '0%'
  const pct = Math.max(0.8, (tokens / effectiveMax.value) * 100)
  return `${pct.toFixed(2)}%`
}

function sharePercent(tokens: number, shareOfUsed?: number): number {
  if (typeof shareOfUsed === 'number' && Number.isFinite(shareOfUsed))
    return Math.round(shareOfUsed * 100)
  return effectiveUsed.value > 0
    ? Math.round((tokens / effectiveUsed.value) * 100)
    : 0
}

function categoryKey(key: ContextBreakdownCategoryKey): string {
  return key
}

function clearTimers(): void {
  if (openTimer !== undefined) {
    clearTimeout(openTimer)
    openTimer = undefined
  }
  if (closeTimer !== undefined) {
    clearTimeout(closeTimer)
    closeTimer = undefined
  }
}

function onTriggerEnter(): void {
  if (closeTimer !== undefined) {
    clearTimeout(closeTimer)
    closeTimer = undefined
  }
  emit('hover')
  if (open.value) return
  if (openTimer !== undefined) clearTimeout(openTimer)
  openTimer = setTimeout(() => {
    openTimer = undefined
    open.value = true
  }, 120)
}

function onTriggerLeave(): void {
  if (openTimer !== undefined) {
    clearTimeout(openTimer)
    openTimer = undefined
  }
  if (closeTimer !== undefined) clearTimeout(closeTimer)
  closeTimer = setTimeout(() => {
    closeTimer = undefined
    if (!pointerInPopover) open.value = false
  }, 180)
}

function onPopoverEnter(): void {
  pointerInPopover = true
  if (closeTimer !== undefined) {
    clearTimeout(closeTimer)
    closeTimer = undefined
  }
}

function onPopoverLeave(): void {
  pointerInPopover = false
  if (openTimer !== undefined) {
    clearTimeout(openTimer)
    openTimer = undefined
  }
  if (closeTimer !== undefined) clearTimeout(closeTimer)
  closeTimer = setTimeout(() => {
    closeTimer = undefined
    open.value = false
  }, 180)
}

function onTriggerFocus(): void {
  clearTimers()
  emit('hover')
  open.value = true
}

function onTriggerBlur(): void {
  if (openTimer !== undefined) {
    clearTimeout(openTimer)
    openTimer = undefined
  }
  if (closeTimer !== undefined) clearTimeout(closeTimer)
  closeTimer = setTimeout(() => {
    closeTimer = undefined
    if (!pointerInPopover) open.value = false
  }, 120)
}

function onTriggerClick(): void {
  if (isCompacting.value) return
  emit('compact')
}

onBeforeUnmount(clearTimers)
</script>

<template>
  <span
    class="context-meter"
    @mouseenter="onTriggerEnter"
    @mouseleave="onTriggerLeave"
  >
    <button
      ref="trigger"
      type="button"
      class="trigger"
      :aria-label="label"
      :aria-expanded="open"
      :data-tone="tone"
      @focus="onTriggerFocus"
      @blur="onTriggerBlur"
      @click="onTriggerClick"
    >
      <svg
        class="ring-svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle class="track" cx="12" cy="12" :r="radius" />
        <circle
          class="fill"
          cx="12"
          cy="12"
          :r="radius"
          :stroke-dasharray="dashArray"
          :stroke-dashoffset="dashOffset"
          transform="rotate(-90 12 12)"
        />
      </svg>
      <span class="trigger-pct">{{ triggerText }}</span>
    </button>

    <Popover
      v-model:open="open"
      :anchor="trigger"
      label="上下文用量"
      :width="312"
      placement="top"
      @mouseenter="onPopoverEnter"
      @mouseleave="onPopoverLeave"
    >
      <div v-if="isExternalCli && props.cliQuota" class="usage">
        <div class="header">
          <span class="headline">{{
            props.cliTitle || '官方 Agent 合规额度'
          }}</span>
          <span class="figures">
            {{ formatQuotaPillText(props.cliQuota) }}
            <span v-if="props.cliQuota.planLabel" class="figures-pct">
              {{ props.cliQuota.planLabel }}
            </span>
          </span>
        </div>

        <div
          v-if="props.cliQuota.pools && props.cliQuota.pools.length > 0"
          class="cli-pool-stack"
        >
          <div
            v-for="pool in props.cliQuota.pools"
            :key="pool.id"
            class="cli-pool-item"
            :class="{ 'is-limited': pool.limited }"
            :data-cli-pool="pool.id"
          >
            <div class="cli-pool-head">
              <span class="cli-pool-name">{{ pool.label }}</span>
              <span class="cli-pool-pct" :data-tone="poolTone(pool)">
                7d {{ pool.weeklyUsedPercent ?? 0 }}%
                <template v-if="pool.fiveHourUsedPercent !== null">
                  · 5h {{ pool.fiveHourUsedPercent }}%
                </template>
              </span>
            </div>
            <div v-if="pool.weeklyUsedPercent !== null" class="stacked-bar">
              <span
                class="cli-pool-fill"
                :data-tone="percentTone(pool.weeklyUsedPercent, pool.limited)"
                :style="{
                  transform: `scaleX(${Math.min(1, Math.max(0.02, pool.weeklyUsedPercent / 100))})`,
                }"
              />
            </div>
            <div class="cli-pool-resets">
              <span>
                7d：{{
                  formatResetCountdown(pool.weeklyResetsAt) || '满额可用'
                }}
              </span>
              <span>
                5h：{{
                  formatResetCountdown(pool.fiveHourResetsAt) || '满额可用'
                }}
              </span>
            </div>
          </div>
        </div>

        <template v-else>
          <div
            v-if="
              props.cliQuota.mode !== 'managed' &&
              props.cliQuota.usedPercent !== null
            "
            class="stacked-wrap"
          >
            <div class="stacked-bar">
              <span
                class="stacked-seg fallback-seg"
                :data-tone="tone"
                :style="{
                  width: `${Math.min(100, Math.max(2, props.cliQuota.usedPercent))}%`,
                }"
              />
            </div>
          </div>

          <p class="empty-hint">
            <template v-if="props.cliQuota.mode === 'managed'">
              {{
                props.cliQuota.limited
                  ? '已触发官方限流 (429)，建议稍候或切换其他引擎。'
                  : '由本机官方 CLI 套餐托管，官方暂未对第三方开放剩余百分比查询。'
              }}
            </template>
            <template v-else>
              {{
                cliResetLine ||
                (props.cliQuota.mode === 'passive'
                  ? '运行中通过官方流式事件被动同步，绝不触碰本机凭证。'
                  : '通过官方 app-server 协议同步。')
              }}
            </template>
          </p>
        </template>

        <div class="pop-meta">
          <span>{{ cliLocalStats || props.cliQuota.sourceTag }}</span>
          <LinkButton @click="openExternal(props.cliQuota.usageUrl)">
            查看用量 ↗
          </LinkButton>
        </div>
      </div>

      <div v-else class="usage">
        <div class="header">
          <span class="headline">上下文用量</span>
          <span v-if="isExternalCli" class="figures">
            外部托管
            <span class="figures-pct">{{ fmt(effectiveMax) }}</span>
          </span>
          <span v-else class="figures">
            {{ fmt(effectiveUsed) }} / {{ fmt(effectiveMax) }}
            <span class="figures-pct">{{ percentExact }}%</span>
          </span>
        </div>

        <div class="stacked-wrap">
          <div class="stacked-bar">
            <template v-if="categories.length">
              <span
                v-for="item in categories"
                :key="item.key"
                class="stacked-seg"
                :data-cat="categoryKey(item.key)"
                :style="{ width: segmentWidth(item.tokens) }"
                :title="`${item.label}: ${fmt(item.tokens)}`"
              />
            </template>
            <span
              v-else-if="effectiveUsed > 0 && !isExternalCli"
              class="stacked-seg fallback-seg"
              :data-tone="tone"
              :style="{ width: `${Math.max(2, percent)}%` }"
            />
          </div>
          <span
            v-if="thresholdPercent !== null"
            class="threshold-tick"
            :style="{ left: `${thresholdPercent}%` }"
            :title="`自动压缩阈值 ${thresholdPercent}%`"
          />
        </div>

        <ul v-if="categories.length" class="breakdown-list">
          <li v-for="item in categories" :key="item.key" class="breakdown-item">
            <span class="cat-dot" :data-cat="categoryKey(item.key)" />
            <span class="cat-name">
              <span>{{ item.label }}</span>
              <span v-if="item.detail" class="cat-detail">
                · {{ item.detail }}
              </span>
            </span>
            <span class="cat-val">{{ fmt(item.tokens) }}</span>
            <span class="cat-share">
              {{ sharePercent(item.tokens, item.shareOfUsed) }}%
            </span>
          </li>
        </ul>
        <p v-else class="empty-hint">{{ emptyHint }}</p>

        <div class="pop-meta">
          <span>{{ leftMeta }}</span>
          <span>剩余可用 {{ fmt(remainingTokens) }}</span>
        </div>
      </div>
    </Popover>
  </span>
</template>

<style scoped>
.context-meter {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  flex: none;
  height: var(--space-7);
  padding: 0 var(--space-2) 0 var(--space-1);
  border: none;
  border-radius: var(--radius-pill);
  background: transparent;
  color: rgb(var(--text-2));
  font-family: inherit;
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
  line-height: 1;
  cursor: pointer;
  transition:
    background 120ms var(--ease-out),
    color 120ms var(--ease-out);
}

.trigger:hover,
.trigger[aria-expanded='true'] {
  background: var(--surface-hover);
  color: rgb(var(--text-1));
}

.trigger[data-tone='normal'] .fill {
  stroke: rgb(var(--accent));
}

.trigger[data-tone='idle'] .fill {
  stroke: rgb(var(--text-4));
}

.trigger[data-tone='warn'] {
  color: rgb(var(--warn));
}

.trigger[data-tone='warn'] .fill {
  stroke: rgb(var(--warn));
}

.trigger[data-tone='danger'] {
  color: rgb(var(--error));
}

.trigger[data-tone='danger'] .fill {
  stroke: rgb(var(--error));
}

.trigger[data-tone='compacting'] {
  color: rgb(var(--accent));
  cursor: progress;
}

.trigger[data-tone='compacting'] .ring-svg {
  animation: context-ring-spin 900ms linear infinite;
}

.trigger[data-tone='compacting'] .fill {
  stroke: rgb(var(--accent));
}

.trigger[data-tone='readonly'] {
  color: rgb(var(--text-3));
}

.ring-svg {
  flex: none;
}

.track {
  fill: none;
  stroke: var(--stroke-3);
  stroke-width: 2.2;
}

.fill {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  transition: stroke-dashoffset 260ms var(--ease-out);
}

@container (max-width: 240px) {
  .trigger {
    justify-content: center;
    width: var(--space-7);
    padding: 0;
  }

  .trigger-pct {
    display: none;
  }
}

.usage {
  font-size: var(--fs-xxs);
  line-height: 18px;
  color: rgb(var(--text-2));
  cursor: default;
}

.header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
}

.headline {
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.figures {
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
  color: rgb(var(--text-1));
}

.figures-pct {
  margin-left: var(--space-1);
  font-weight: var(--weight-regular);
  color: rgb(var(--text-3));
}

.stacked-wrap {
  position: relative;
  margin: var(--space-2-5) 0 var(--space-3);
}

.stacked-bar {
  display: flex;
  height: 6px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--surface-hover);
}

.stacked-seg {
  min-width: 2px;
  height: 100%;
  transition: opacity 140ms var(--ease-out);
}

.stacked-seg + .stacked-seg {
  box-shadow: inset 1px 0 0 rgb(var(--menu-fill));
}

.fallback-seg {
  background: rgb(var(--accent));
}

.fallback-seg[data-tone='warn'] {
  background: rgb(var(--warn));
}

.fallback-seg[data-tone='danger'] {
  background: rgb(var(--error));
}

.cli-pool-stack {
  display: grid;
  gap: var(--space-1-5);
  margin: var(--space-2) 0 var(--space-1);
}

.cli-pool-item {
  display: grid;
  gap: var(--space-1);
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--radius-row);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.cli-pool-item.is-limited {
  background: rgb(var(--error-soft));
  box-shadow: inset 0 0 0 0.5px rgb(var(--error) / 0.35);
}

.cli-pool-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
  font-size: var(--fs-xxxs);
}

.cli-pool-name {
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.cli-pool-pct {
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
  color: rgb(var(--ok));
}

.cli-pool-pct[data-tone='warn'] {
  color: rgb(var(--warn));
}

.cli-pool-pct[data-tone='error'] {
  color: rgb(var(--error));
}

.cli-pool-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: var(--radius-pill);
  background: rgb(var(--ok));
  transform-origin: left center;
}

.cli-pool-fill[data-tone='warn'] {
  background: rgb(var(--warn));
}

.cli-pool-fill[data-tone='error'] {
  background: rgb(var(--error));
}

.cli-pool-resets {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1-5);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.threshold-tick {
  position: absolute;
  top: -2px;
  bottom: -2px;
  width: 1.5px;
  border-radius: var(--radius-pill);
  background: rgb(var(--text-2));
  opacity: 0.55;
  pointer-events: none;
}

.breakdown-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.breakdown-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-xxs);
  line-height: 18px;
}

.cat-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: var(--radius-pill);
}

[data-cat='system'] {
  background: rgb(var(--text-3));
}

[data-cat='tools'] {
  background: rgb(var(--info));
}

[data-cat='instructions'] {
  background: rgb(var(--editor-motion));
}

[data-cat='compactionSummary'] {
  background: rgb(var(--accent));
}

[data-cat='conversation'] {
  background: rgb(var(--editor-audio));
}

[data-cat='toolResults'] {
  background: rgb(var(--warn));
}

.cat-name {
  display: flex;
  align-items: baseline;
  gap: var(--space-1);
  flex: 1;
  min-width: 0;
  color: rgb(var(--text-2));
}

.cat-detail {
  overflow: hidden;
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cat-val {
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
  color: rgb(var(--text-1));
  white-space: nowrap;
}

.cat-share {
  flex: none;
  width: 34px;
  text-align: right;
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
  color: rgb(var(--text-3));
}

.empty-hint {
  margin: 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxs);
  line-height: 18px;
}

.pop-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-top: var(--space-2-5);
  padding-top: var(--space-2);
  box-shadow: inset 0 0.5px 0 0 var(--stroke-1);
  font-size: var(--fs-xxxs);
  font-variant-numeric: tabular-nums;
  color: rgb(var(--text-3));
}

@keyframes context-ring-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
