<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  Loader2,
  Plug,
  Sparkles,
  XCircle,
} from 'lucide-vue-next'
import type {
  VideoAgentActivityEvent,
  VideoAgentVisualEffect,
} from '@emperor/core/editing'
import type { TodoBoardPayload } from '@emperor/core/runtime-contract'
import type { BridgeContinuitySummary } from '../../conversation/types'
import { formatContinuityDisplay } from '../../conversation/continuityLabels'
import { resolveExternalMcpIdentity } from '../../model/mcpClientIdentity'
import Button from '../ui/Button.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import Popover from '../ui/Popover.vue'
import { elementOf } from '../ui/elementOf'
import { formatTimecode } from './editingViewModel'

export interface ActivityFeedEntry {
  id: string
  agentLabel: string
  origin: 'in_app' | 'external_mcp'
  actionLabel: string
  visualEffect?: VideoAgentVisualEffect
  phase: 'start' | 'done'
  isError?: boolean
  time?: number
  revisionAfter?: number | null
  timestamp: number
}

const EFFECT_LABELS: Record<VideoAgentVisualEffect, string> = {
  thinking: '思考',
  scan_frames: '看帧',
  listen_audio: '听音',
  edit_cut: '精剪',
  draw_motion: '动效',
  write_caption: '字幕',
  search_asset: '素材',
  export_render: '交付',
}

const props = defineProps<{
  activity: VideoAgentActivityEvent | null
  feed: readonly ActivityFeedEntry[]
  todoBoard?: TodoBoardPayload | null
  continuity?: BridgeContinuitySummary | null
  saveLabel?: string
  canUndo?: boolean
  hasDraft?: boolean
  draftView?: boolean
}>()

const continuityDisplay = computed(() =>
  props.continuity ? formatContinuityDisplay(props.continuity) : null,
)

const emit = defineEmits<{
  seek: [time: number]
  'toggle-view': [view: 'live' | 'draft']
  'open-mcp': []
}>()

const open = ref(false)
const anchor = ref<HTMLElement | null>(null)

const isLive = computed(
  () =>
    props.activity?.phase === 'start' ||
    Boolean(props.todoBoard?.todos.some((t) => t.status === 'in_progress')),
)

const isExternal = computed(
  () =>
    props.activity?.origin === 'external_mcp' ||
    props.activity?.source === 'external_mcp' ||
    (!props.activity && props.feed[0]?.origin === 'external_mcp'),
)

const todoProgress = computed(() => {
  const todos = props.todoBoard?.todos ?? []
  if (!todos.length) return null
  const done = todos.filter((item) => item.status === 'completed').length
  const current = todos.find((item) => item.status === 'in_progress')
  return {
    done,
    total: todos.length,
    percent: Math.round((done / todos.length) * 100),
    activeLabel: current?.content || '',
  }
})

function formatExternalLabel(raw?: string | null): string {
  return (
    resolveExternalMcpIdentity({ agentLabel: raw })?.displayName || '外部 MCP'
  )
}

const originLabel = computed(() => {
  if (
    props.activity?.origin === 'external_mcp' ||
    props.activity?.source === 'external_mcp'
  ) {
    return formatExternalLabel(props.activity.agentLabel)
  }
  if (isLive.value) return props.activity?.agentLabel || 'Cutroom Agent'
  if (props.feed[0]?.origin === 'external_mcp') {
    return formatExternalLabel(props.feed[0].agentLabel)
  }
  return ''
})

const pillHeadline = computed(() => {
  if (props.activity?.phase === 'start') {
    return props.activity.actionLabel
  }
  if (todoProgress.value?.activeLabel) {
    return todoProgress.value.activeLabel
  }
  if (props.activity?.phase === 'done') {
    const suffix = props.activity.isError ? ' · 未完成' : ' · 已更新'
    return `${props.activity.actionLabel}${suffix}`
  }
  if (props.hasDraft) {
    return props.draftView ? '正在查看精剪草稿' : '有精剪草稿可切换'
  }
  return props.saveLabel || 'Cutroom 就绪'
})

function effectTag(effect?: VideoAgentVisualEffect): string {
  return effect ? (EFFECT_LABELS[effect] ?? '动作') : '动作'
}

function handleSeek(time: number): void {
  emit('seek', time)
  open.value = false
}
</script>

<template>
  <span class="activity-island-wrap">
    <Button
      :ref="(el) => (anchor = elementOf(el))"
      type="button"
      variant="ghost"
      size="sm"
      :glass="false"
      class="activity-island"
      data-glass-host=""
      :data-live="isLive || undefined"
      :data-external="isExternal || undefined"
      :aria-expanded="open"
      aria-haspopup="dialog"
      aria-label="Agent 实时活动灵动岛"
      data-testid="activity-island-trigger"
      @click="open = !open"
    >
      <LiquidGlassLayer preset="pill" :live="isLive" />
      <span
        class="island-orb"
        :data-live="isLive || undefined"
        aria-hidden="true"
      />
      <span v-if="originLabel" class="island-origin">{{ originLabel }}</span>
      <span class="island-label">{{ pillHeadline }}</span>
      <span v-if="todoProgress" class="island-ratio">
        {{ todoProgress.done }}/{{ todoProgress.total }}
      </span>
      <ChevronDown :size="14" class="island-chev" aria-hidden="true" />
      <span v-if="isLive" class="island-progress" aria-hidden="true" />
    </Button>
  </span>

  <Popover
    v-model:open="open"
    :anchor="anchor"
    :width="380"
    placement="bottom"
    align="start"
    :padded="false"
    label="Agent 实时演播与跨端协同"
  >
    <div class="island-popover" data-testid="activity-island-popover">
      <header class="popover-head">
        <div class="head-title">
          <Sparkles :size="14" class="head-icon" aria-hidden="true" />
          <span>{{
            isLive
              ? isExternal
                ? '外部 MCP 实时操控中'
                : 'Agent 正在协同剪辑'
              : '实时演播与跨端协同'
          }}</span>
        </div>
        <div class="head-actions">
          <Button
            size="sm"
            variant="ghost"
            data-testid="island-open-mcp"
            @click="
              () => {
                open = false
                emit('open-mcp')
              }
            "
          >
            <Plug :size="12" aria-hidden="true" />
            外部 MCP
          </Button>
        </div>
      </header>

      <div
        v-if="continuityDisplay"
        class="continuity-strip"
        data-testid="island-continuity-strip"
      >
        <span class="continuity-driver">{{
          continuityDisplay.driverLabel
        }}</span>
        <span class="continuity-detail">{{
          continuityDisplay.summaryLine
        }}</span>
      </div>

      <div
        v-if="hasDraft"
        class="draft-switch"
        data-testid="island-draft-switch"
      >
        <span class="draft-hint">检测到自主精剪草稿</span>
        <div class="draft-actions">
          <Button
            size="sm"
            :variant="!draftView ? 'secondary' : 'ghost'"
            @click="emit('toggle-view', 'live')"
          >
            当前成片
          </Button>
          <Button
            size="sm"
            :variant="draftView ? 'secondary' : 'ghost'"
            @click="emit('toggle-view', 'draft')"
          >
            精剪草稿
          </Button>
        </div>
      </div>

      <section v-if="todoBoard?.todos.length" class="popover-section">
        <div class="section-label">
          <span>当前步骤</span>
          <span v-if="todoProgress" class="mono-count">
            {{ todoProgress.done }}/{{ todoProgress.total }}
          </span>
        </div>
        <ul class="todo-list">
          <li
            v-for="(item, idx) in todoBoard.todos"
            :key="idx"
            class="todo-row"
            :data-status="item.status"
          >
            <CheckCircle2
              v-if="item.status === 'completed'"
              :size="14"
              class="row-icon is-done"
              aria-hidden="true"
            />
            <Loader2
              v-else-if="item.status === 'in_progress'"
              :size="14"
              class="row-icon is-live"
              aria-hidden="true"
            />
            <Circle v-else :size="14" class="row-icon" aria-hidden="true" />
            <span class="todo-text">{{ item.content }}</span>
          </li>
        </ul>
      </section>

      <section class="popover-section">
        <div class="section-label">
          <span>最近操作轨迹</span>
          <span class="mono-count">{{ feed.length }} 条</span>
        </div>
        <ul v-if="feed.length" class="feed-list" data-testid="island-feed-list">
          <li
            v-for="entry in feed"
            :key="entry.id"
            class="feed-row"
            :data-phase="entry.phase"
            :data-origin="entry.origin"
          >
            <Loader2
              v-if="entry.phase === 'start'"
              :size="14"
              class="row-icon is-live"
              aria-hidden="true"
            />
            <XCircle
              v-else-if="entry.isError"
              :size="14"
              class="row-icon is-err"
              aria-hidden="true"
            />
            <CheckCircle2
              v-else
              :size="14"
              class="row-icon is-done"
              aria-hidden="true"
            />
            <div class="feed-main">
              <div class="feed-top">
                <span class="feed-action">{{ entry.actionLabel }}</span>
                <span class="feed-fx">{{ effectTag(entry.visualEffect) }}</span>
              </div>
              <div class="feed-meta">
                <span class="feed-origin">{{
                  entry.origin === 'external_mcp'
                    ? formatExternalLabel(entry.agentLabel)
                    : entry.agentLabel || 'Cutroom Agent'
                }}</span>
                <span v-if="entry.revisionAfter != null" class="feed-rev">
                  r{{ entry.revisionAfter }}
                </span>
              </div>
            </div>
            <Button
              v-if="entry.time !== undefined"
              size="sm"
              variant="ghost"
              class="feed-seek"
              @click="handleSeek(entry.time)"
            >
              {{ formatTimecode(entry.time) }}
            </Button>
          </li>
        </ul>
        <p v-else class="feed-empty">
          还没有实时动作记录。可在底部向 Agent 下达剪辑指令，或在 Codex / Claude
          Code 中通过 MCP 操控本工程。
        </p>
      </section>
    </div>
  </Popover>
</template>

<style scoped>
.activity-island-wrap {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

.continuity-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1-5) var(--space-3);
  box-shadow: inset 0 -0.5px 0 var(--stroke-2);
  background: rgb(var(--surface-base));
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
}

.continuity-driver {
  font-weight: var(--weight-medium);
  color: rgb(var(--text-1));
}

.continuity-detail {
  color: rgb(var(--text-2));
  text-align: right;
}

.activity-island {
  position: relative;
  overflow: hidden;
  max-width: 400px;
  height: 48px;
  padding: 0 var(--space-4);
  gap: var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised) / 0.78);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  color: rgb(var(--text-1));
  font-size: var(--fs-s);
}

.activity-island[data-live] {
  box-shadow:
    inset 0 0 0 0.75px rgb(var(--ai-live) / 0.55),
    0 0 18px rgb(var(--ai-live) / 0.18);
}

.island-orb {
  width: var(--dot-md);
  height: var(--dot-md);
  flex: none;
  border-radius: var(--r-full);
  background: rgb(var(--text-3));
}

.island-orb[data-live] {
  background: rgb(var(--ai-live));
  box-shadow: 0 0 0 3px rgb(var(--ai-live) / 0.25);
  animation: island-pulse 1.5s var(--ease-standard) infinite;
}

@keyframes island-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.65;
    transform: scale(0.84);
  }
}

.island-origin {
  flex: none;
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-full);
  background: rgb(var(--ai-live) / 0.14);
  color: rgb(var(--ai-live));
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  line-height: 1.5;
}

.island-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: var(--weight-medium);
}

.island-ratio {
  flex: none;
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  font-variant-numeric: tabular-nums;
}

.island-chev {
  flex: none;
  color: rgb(var(--text-3));
}

.island-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    rgb(var(--ai-live)),
    rgb(var(--ai-live-2)),
    rgb(var(--ai-live-cyan))
  );
  animation: island-sweep 1.8s linear infinite;
}

@keyframes island-sweep {
  0% {
    opacity: 0.45;
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0.45;
  }
}

.island-popover {
  display: flex;
  flex-direction: column;
  padding: var(--space-3);
  gap: var(--space-2-5);
  max-height: 440px;
  overflow-y: auto;
}

.popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.head-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.head-icon {
  color: rgb(var(--ai-live));
  flex: none;
}

.head-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.draft-switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-1-5) var(--space-2);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
}

.draft-hint {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}

.draft-actions {
  display: inline-flex;
  gap: var(--space-1);
}

.popover-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  padding-top: var(--space-2);
  border-top: 0.5px solid var(--stroke-1);
}

.section-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--fs-xxxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-3));
}

.mono-count {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.todo-list,
.feed-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.todo-row,
.feed-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-1-5);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised) / 0.65);
}

.todo-row[data-status='in_progress'],
.feed-row[data-phase='start'] {
  background: rgb(var(--ai-live) / 0.08);
  box-shadow: inset 0 0 0 0.5px rgb(var(--ai-live) / 0.25);
}

.row-icon {
  flex: none;
  color: rgb(var(--text-3));
}

.row-icon.is-live {
  color: rgb(var(--ai-live));
  animation: island-spin 1s linear infinite;
}

.row-icon.is-done {
  color: rgb(var(--status-ok));
}

.row-icon.is-err {
  color: rgb(var(--status-error));
}

@keyframes island-spin {
  to {
    transform: rotate(360deg);
  }
}

.todo-text {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-1));
  line-height: 1.4;
}

.todo-row[data-status='completed'] .todo-text {
  color: rgb(var(--text-3));
  text-decoration: line-through;
}

.feed-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.feed-top {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  min-width: 0;
}

.feed-action {
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-1));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.feed-fx {
  flex: none;
  padding: 0 var(--space-1);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-overlay));
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
}

.feed-meta {
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.feed-row[data-origin='external_mcp'] .feed-origin {
  color: rgb(var(--ai-live));
  font-weight: var(--weight-medium);
}

.feed-rev {
  font-family: var(--font-mono);
}

.feed-seek {
  flex: none;
  font-family: var(--font-mono);
  font-size: var(--fs-xxxs);
}

.feed-empty {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
  line-height: 1.5;
}
</style>
