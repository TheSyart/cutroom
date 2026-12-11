<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ArrowDown, ArrowUpRight, Clapperboard } from 'lucide-vue-next'
import type { TimelineSnapshot } from '@emperor/core/editing'
import type { ConversationHandle } from '../../conversation/store'
import Avatar from '../ui/Avatar.vue'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import MarkdownBlock from '../chat/MarkdownBlock.vue'
import { provideChatContext, useChatContext } from '../conversation/chatContext'
import { currentExchange, replyLines } from './editingCurrentTurn'

const props = defineProps<{
  sessionId: string
  conversation: ConversationHandle | null
  asking: boolean
}>()
const emit = defineEmits<{ locate: [snapshot: TimelineSnapshot] }>()
provideChatContext({
  ...useChatContext(),
  sessionId: () => props.sessionId,
  rootSessionId: () => props.sessionId,
})

const exchange = computed(() => {
  const snapshot = props.conversation?.snapshot?.value
  return snapshot && currentExchange(snapshot)
})
const request = computed(() => {
  const key = exchange.value?.requestKey
  const node = key && props.conversation?.node(key).value
  return node && node.kind === 'user' ? node.data : undefined
})
const requestText = computed(
  () =>
    request.value?.text ||
    request.value?.attachments
      .map((a) => a.name)
      .filter(Boolean)
      .join('、') ||
    '',
)
const references = computed(
  () =>
    request.value?.references?.flatMap((ref) =>
      ref.kind === 'timeline' && ref.timeline.sessionId === props.sessionId
        ? [ref]
        : [],
    ) ?? [],
)
const lines = computed(() => {
  const current = exchange.value
  if (!current) return []
  return current.keys.flatMap((key) => {
    const node = props.conversation?.node(key).value
    if (!node) return []
    // An older step may settle after a steering message was admitted.
    if (request.value?.steering && node.step != null) {
      const step = current.turn?.steps.find((s) => s.step === node.step)
      if (step?.start && step.start.seq < request.value.seq) return []
    }
    return replyLines(node)
  })
})
const agents: Record<string, { label: string; icon: string }> = {
  codex_cli: { label: 'Codex', icon: 'codex' },
  claude_code: { label: 'Claude Code', icon: 'claude_code' },
  antigravity_cli: { label: 'Antigravity', icon: 'antigravity' },
  grok_cli: { label: 'Grok', icon: 'grok' },
}
const agent = computed(
  () => agents[exchange.value?.turn?.start?.data.source ?? ''],
)
const status = computed(() => {
  const turn = exchange.value?.turn
  const reason = turn?.end?.data.reason.kind
  if (reason === 'aborted' || reason === 'interrupted') return '已停止'
  if (reason === 'max-tokens') return '回复已达长度上限'
  if (reason === 'budget') return '已达到本轮执行上限'
  if (reason === 'blocked') return '本轮执行受阻'
  if (!props.asking && turn?.status === 'open' && !lines.value.length)
    return '正在回复…'
  return ''
})
// Reopened sessions can start halfway through a long reply. Read back only
// until we have its user message or the beginning of this turn.
let attemptedBefore: number | undefined
watch(
  () => {
    const handle = props.conversation
    const window = handle?.window?.value
    if (
      !handle ||
      !window?.hasMore ||
      window.openState !== 'open' ||
      window.loadingOlder ||
      window.error ||
      exchange.value?.requestKey ||
      exchange.value?.turn?.start
    )
      return
    return handle
  },
  (handle) => {
    const first = handle?.rawEvents()[0]?.seq
    if (handle && first !== undefined && first !== attemptedBefore) {
      attemptedBefore = first
      void handle.loadOlder()
    }
  },
  { immediate: true },
)

const scroller = ref<HTMLElement>()
const pinned = ref(true)
const unread = ref(false)
function measure() {
  const el = scroller.value
  if (!el) return
  pinned.value = el.scrollHeight - el.clientHeight - el.scrollTop < 4
  if (pinned.value) unread.value = false
}
function latest() {
  if (!scroller.value) return
  scroller.value.scrollTop = scroller.value.scrollHeight
  measure()
}
watch(
  [
    () => props.sessionId,
    () => exchange.value?.requestKey,
    () => exchange.value?.turn?.turn,
  ],
  () => {
    pinned.value = true
    unread.value = false
    void nextTick(latest)
  },
)
watch([lines, status, () => props.asking, requestText], async () => {
  const follow = pinned.value
  await nextTick()
  if (follow) latest()
  else {
    measure()
    unread.value = !pinned.value
  }
})
let resize: ResizeObserver | undefined
watch(
  scroller,
  (el) => {
    resize?.disconnect()
    if (!el) return
    latest()
    if (typeof ResizeObserver !== 'undefined') {
      resize = new ResizeObserver(() => (pinned.value ? latest() : measure()))
      resize.observe(el)
    }
  },
  { flush: 'post' },
)
onBeforeUnmount(() => resize?.disconnect())
</script>

<template>
  <section
    v-if="request"
    class="current-reply"
    data-glass-host=""
    :class="{ asking }"
    aria-label="画布上的剪辑会话"
  >
    <LiquidGlassLayer preset="card" />
    <div
      ref="scroller"
      class="reply-scroll"
      role="region"
      aria-label="滚动查看本轮对话"
      tabindex="0"
      @scroll.passive="measure"
      @wheel.stop
    >
      <div class="messages">
        <div class="line user">
          <span class="who">你</span>
          <p>{{ requestText }}</p>
        </div>
        <template v-for="line in lines" :key="line.key">
          <div v-if="line.role === 'user'" class="line user">
            <span class="who">你</span>
            <p>{{ line.text }}</p>
          </div>
          <div
            v-else
            class="line assistant"
            :class="{ continued: line.text.includes('\n\n') }"
          >
            <span class="byline"
              ><Avatar
                :kind="agent ? 'logo' : 'initials'"
                :icon-id="agent?.icon"
                :label="agent?.label ?? 'Agent'"
                :size="16"
              /><span>{{ agent?.label ?? 'Agent' }}</span></span
            >
            <div class="reply-text">
              <MarkdownBlock
                :content="line.text"
                :class="{ writing: line.streaming }"
              />
            </div>
          </div>
        </template>
        <p v-if="status" class="note" role="status">{{ status }}</p>
        <Button
          size="sm"
          v-for="item in references"
          :key="item.id"
          class="scene-link"
          @click="emit('locate', item.timeline)"
        >
          <Clapperboard :size="12" />{{ item.label }}<ArrowUpRight :size="12" />
        </Button>
      </div>
    </div>
    <IconButton
      size="xs"
      shape="circle"
      :tooltip="false"
      v-if="!pinned"
      class="jump"
      :class="{ unread }"
      :label="unread ? '有新内容' : '回到最新'"
      :title="unread ? '有新内容' : '回到最新'"
      @click="latest"
    >
      <ArrowDown :size="14" />
    </IconButton>
  </section>
</template>
<style scoped>
/* Composite the paper, type and controls together before applying opacity. */
.current-reply {
  --fade-depth: min(64px, 7.5dvh);
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  max-height: min(120px, 15dvh);
  color: rgb(var(--text-1));
  background: rgb(var(--composer-fill));
  border-radius: var(--r-lg);
  mask-image:
    linear-gradient(
      to bottom,
      transparent 0 2px,
      rgb(0 0 0 / 0.12) calc(var(--fade-depth) * 0.25),
      rgb(0 0 0 / 0.5) calc(var(--fade-depth) * 0.55),
      rgb(0 0 0 / 0.87) calc(var(--fade-depth) * 0.82),
      black var(--fade-depth)
    ),
    linear-gradient(
      to right,
      transparent,
      black 16px,
      black calc(100% - 16px),
      transparent
    );
  mask-composite: intersect;
}
.reply-scroll {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overflow-anchor: none;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--stroke-2) transparent;
  scroll-padding-top: var(--fade-depth);
}
.messages {
  padding: var(--fade-depth) calc(var(--space-8) + var(--space-3))
    var(--space-2) var(--space-5);
}
.line + .line {
  margin-top: var(--space-2-5);
}
.line {
  min-width: 0;
  font: var(--type-body) var(--font-sans);
  line-height: 23px;
  overflow-wrap: anywhere;
  user-select: text;
}
.line p {
  margin: 0;
  white-space: pre-line;
}
.line.user {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: var(--space-2);
  font-size: var(--fs-s);
  line-height: 21px;
  color: rgb(var(--text-2));
}
.line.user p {
  order: -1;
  max-width: 86%;
}
.who {
  flex: none;
  border-inline-start: 0.5px solid var(--stroke-2);
  padding-inline-start: var(--space-2);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-medium);
}
.line.assistant {
  display: grid;
  grid-template-columns: minmax(62px, max-content) minmax(0, 1fr);
  gap: var(--space-3);
  align-items: start;
}
.byline {
  white-space: nowrap;
  overflow-wrap: normal;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 23px;
  font-size: var(--fs-xxs);
  line-height: 16px;
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}
.continued .byline {
  position: sticky;
  top: var(--fade-depth);
}
.reply-text,
.reply-text :deep(.markdown-body) {
  min-width: 0;
  font: var(--type-body) var(--font-sans);
  line-height: 23px;
  color: rgb(var(--text-1));
}
.reply-text :deep(.markdown-body p) {
  margin: 0;
}
.reply-text :deep(.markdown-body:not(.writing) p) {
  text-wrap: balance;
}
.reply-text :deep(.markdown-body p + p) {
  margin-top: var(--space-2);
}
.reply-text :deep(.markdown-body strong) {
  font-weight: var(--weight-semibold);
}
.scene-link,
.jump {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--fs-xxs);
  line-height: 18px;
  color: rgb(var(--editor-accent));
}
.ds-button.scene-link {
  height: auto;
  padding: 0;
  margin-top: var(--space-1);
  font-weight: var(--weight-medium);
}
.ds-icon-button.jump {
  position: absolute;
  inset-inline-end: var(--space-3);
  bottom: var(--space-1-5);
  width: 24px;
  height: 24px;
  justify-content: center;
  border-radius: 50%;
  background: rgb(var(--surface-selected));
  color: rgb(var(--text-2));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}
.jump.unread {
  color: rgb(var(--editor-accent));
}
.jump.unread::after {
  content: '';
  position: absolute;
  right: 1px;
  top: 1px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}
:is(.scene-link, .jump):hover {
  text-decoration: underline;
}
:focus-visible {
  outline: 2px solid rgb(var(--focus-ring));
  outline-offset: -2px;
  border-radius: var(--r-xs);
}
.note {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}
.writing :deep(p:last-child)::after {
  display: inline-block;
  content: '';
  width: 2px;
  height: 0.9em;
  margin-inline-start: var(--space-0-5);
  vertical-align: -1px;
  background: rgb(var(--editor-accent));
  animation: blink 1.1s step-end infinite;
}
@keyframes blink {
  50% {
    opacity: 0;
  }
}
@media (max-width: 850px) {
  .current-reply {
    --fade-depth: 46px;
    max-height: min(96px, 14dvh);
  }
  .messages {
    padding-inline: var(--space-4) calc(var(--space-8) + var(--space-2-5));
  }
  .line.assistant {
    gap: var(--space-2);
  }
}
.current-reply.asking {
  --fade-depth: 17px;
  max-height: min(54px, 9dvh);
}
@media (max-height: 580px) {
  .current-reply {
    --fade-depth: 26px;
    max-height: 12dvh;
  }
  .current-reply.asking {
    --fade-depth: 12px;
    max-height: 8dvh;
  }
}
</style>
