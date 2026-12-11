<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown, ChevronRight, Headphones, Pause } from 'lucide-vue-next'
import type { NarrativeReview } from '../../../types'
import Button from '../../ui/Button.vue'
import LinkButton from '../../ui/LinkButton.vue'
import LiquidGlassLayer from '../../ui/LiquidGlassLayer.vue'
import TextArea from '../../ui/TextArea.vue'
import IconButton from '../../ui/IconButton.vue'
import MarkdownBlock from '../../chat/MarkdownBlock.vue'
import {
  cueSources,
  narrativeRange,
  narrativeTime,
  quoteFor,
  reviewHighlights,
  type Passage,
} from './narrativeModel'
import { useNarrativeAudition } from './useNarrativeAudition'

const props = defineProps<{
  review: NarrativeReview
  sessionId?: string
  receipt?: string
  busy?: boolean
  failure?: string
}>()
const emit = defineEmits<{
  decide: [id: 'approve' | 'revise', feedback: string]
  fold: []
}>()
const full = ref(false),
  revising = ref(false),
  feedback = ref(''),
  moreSplices = ref(false),
  planOpen = ref(false)
const tab = ref<'candidate' | 'source' | 'removed' | 'protectedSections'>(
  'candidate',
)
const transcript = ref<'captions' | 'speech'>('captions')
const edits = computed(() => reviewHighlights(props.review))
const audition = useNarrativeAudition(() => props.sessionId)
const captions = computed(() =>
  tab.value === 'source'
    ? props.review.sourceCaptions
    : props.review.candidateCaptions,
)
const rows = computed(() => props.review[tab.value])
const tabs = [
  { id: 'candidate', label: '候选稿' },
  { id: 'source', label: '原稿' },
  { id: 'removed', label: '删去的原声' },
  { id: 'protectedSections', label: '受保护段落' },
] as const
const cuesVisible = computed(
  () =>
    ['candidate', 'source'].includes(tab.value) &&
    transcript.value === 'captions',
)
const quoteCards = computed(() => {
  const h = edits.value
  const items: Array<{ title: string; quote: string; row: Passage }> = []
  if (h.opening) {
    items.push({
      title: h.openingChanged ? '新的第一句' : '保留的开场',
      quote: quoteFor(h.opening, props.review.candidateCaptions),
      row: h.opening,
    })
  }
  if (h.openingChanged && h.originalOpening) {
    const when = h.originalRetainedAt?.timelineStart
    items.push({
      title:
        when !== undefined
          ? '原开场移至成片 ' + narrativeTime(when)
          : '原开场已删去',
      row: h.originalOpening,
      quote: quoteFor(h.originalOpening, props.review.sourceCaptions),
    })
  }
  return items
})
const removedSample = computed(
  () => props.review.removed.find((r) => r.text) ?? props.review.removed[0],
)
const shownSplices = computed(() =>
  moreSplices.value ? edits.value.splices : edits.value.splices.slice(0, 2),
)
function selectTab(value: typeof tab.value) {
  tab.value = value
  audition.stop()
}
function toggleFull(value?: typeof tab.value) {
  if (value) {
    selectTab(value)
    full.value = true
  } else {
    full.value = !full.value
    audition.stop()
  }
}
function fold() {
  audition.stop()
  emit('fold')
}
function selectTranscript(value: typeof transcript.value) {
  transcript.value = value
  audition.stop()
}
const captionRows = computed(() =>
  cuesVisible.value && full.value
    ? captions.value.map((cue) => ({
        cue,
        sources: cueSources(rows.value, cue),
      }))
    : [],
)
function playLabel(r: Passage) {
  return audition.active.value === audition.key(r)
    ? audition.loading.value
      ? '取消载入'
      : '停止试听'
    : '试听'
}
function submit(id: 'approve' | 'revise') {
  if (props.busy || props.receipt) return
  audition.stop()
  emit('decide', id, id === 'revise' ? feedback.value.trim() : '')
}
watch(
  () => props.review.proposalId,
  () => {
    audition.stop()
    full.value = false
    revising.value = false
    feedback.value = ''
    tab.value = 'candidate'
    transcript.value = 'captions'
  },
)
watch(
  () => props.receipt,
  () => audition.stop(),
)
</script>

<template>
  <section
    class="narrative-card"
    data-glass-host=""
    aria-label="叙事结构确认"
    data-testid="narrative-review-card"
    :data-replay="receipt ? true : undefined"
    :aria-busy="busy"
  >
    <LiquidGlassLayer preset="card" :live="true" />
    <header class="review-header">
      <div>
        <p class="eyebrow">Cutroom Agent · 结构调整</p>
        <h2>确认剪辑后的叙事顺序</h2>
      </div>
      <IconButton
        v-if="!receipt"
        shape="circle"
        label="收起结构确认"
        @click="fold"
        ><ChevronDown :size="16"
      /></IconButton>
    </header>
    <div class="review-content">
      <p v-if="review.reasons.length" class="reason">
        {{ review.reasons.join(' · ') }}
      </p>
      <article v-for="item in quoteCards" :key="item.title" class="excerpt">
        <h3>{{ item.title }}</h3>
        <p>{{ item.quote }}</p>
        <LinkButton
          v-if="sessionId"
          class="listen"
          type="button"
          :aria-label="playLabel(item.row) + ' ' + item.title"
          @click="audition.toggle(item.row)"
        >
          <component
            :is="
              audition.active.value === audition.key(item.row)
                ? Pause
                : Headphones
            "
            :size="14"
          />
          {{ playLabel(item.row) }} · {{ narrativeTime(item.row.sourceStart) }}
        </LinkButton>
      </article>
      <div v-if="shownSplices.length" class="changes">
        <h3>改变的剪接点</h3>
        <div v-for="(splice, i) in shownSplices" :key="i" class="splice">
          <span class="stamp"
            >成片 {{ narrativeTime(splice.right.timelineStart ?? 0) }}</span
          >
          <p>
            {{ quoteFor(splice.left, review.candidateCaptions) }}
            <span aria-label="接到">→</span>
            {{ quoteFor(splice.right, review.candidateCaptions) }}
          </p>
          <LinkButton
            v-if="sessionId"
            class="listen"
            type="button"
            @click="audition.toggle(splice.right)"
          >
            {{ playLabel(splice.right) }}接入句 · {{ splice.right.assetName }}
            {{
              narrativeRange(splice.right.sourceStart, splice.right.sourceEnd)
            }}
          </LinkButton>
        </div>
        <LinkButton
          v-if="edits.splices.length > 2"
          class="text-action"
          @click="moreSplices = !moreSplices"
        >
          {{
            moreSplices
              ? '收起剪接点'
              : '查看全部 ' + edits.splices.length + ' 处剪接点'
          }}
        </LinkButton>
      </div>
      <div v-if="removedSample" class="changes">
        <h3>删去的原声</h3>
        <p>{{ removedSample.text || '该区间没有可靠文字，可试听原片。' }}</p>
        <LinkButton
          v-if="sessionId"
          class="listen"
          @click="audition.toggle(removedSample)"
        >
          {{ playLabel(removedSample) }} · {{ removedSample.assetName }}
          {{
            narrativeRange(removedSample.sourceStart, removedSample.sourceEnd)
          }}
        </LinkButton>
        <LinkButton
          v-if="review.removed.length > 1"
          class="text-action"
          @click="toggleFull('removed')"
        >
          查看全部删段
        </LinkButton>
      </div>
      <div v-if="edits.protectedLabels.length" class="changes">
        <h3>保留内容</h3>
        <p>
          {{ edits.protectedLabels.slice(0, 4).join('、')
          }}<template v-if="edits.protectedLabels.length > 4">
            等 {{ edits.protectedLabels.length }} 项</template
          >
        </p>
      </div>
      <p
        v-for="(warning, i) in review.captionWarnings"
        :key="i"
        class="warning"
      >
        {{ warning }}
      </p>
      <LinkButton
        class="disclose"
        type="button"
        data-action="narrative-transcript"
        :aria-expanded="full"
        @click="toggleFull()"
      >
        <component :is="full ? ChevronDown : ChevronRight" :size="14" />{{
          full ? '收起' : '展开'
        }}完整字幕与原声
      </LinkButton>
      <div v-if="full" class="full">
        <nav aria-label="对读内容">
          <LinkButton
            v-for="item in tabs"
            :key="item.id"
            type="button"
            :aria-pressed="tab === item.id"
            @click="selectTab(item.id)"
          >
            {{ item.label }}
          </LinkButton>
        </nav>
        <div v-if="tab === 'source' || tab === 'candidate'" class="subtabs">
          <LinkButton
            :aria-pressed="transcript === 'captions'"
            @click="selectTranscript('captions')"
          >
            时间线字幕</LinkButton
          ><LinkButton
            :aria-pressed="transcript === 'speech'"
            @click="selectTranscript('speech')"
          >
            原声转写
          </LinkButton>
        </div>
        <ol v-if="cuesVisible && captionRows.length" class="transcript">
          <li v-for="({ cue, sources }, i) in captionRows" :key="i">
            <small
              >成片 {{ narrativeRange(cue.timelineStart, cue.timelineEnd)
              }}<template v-if="cue.placeholder"> · 占位字幕</template></small
            >
            <p>{{ cue.text }}</p>
            <div v-if="sessionId" class="cue-sources">
              <LinkButton
                v-for="(source, j) in sources"
                :key="j"
                class="listen"
                @click="audition.toggle(source)"
              >
                {{ playLabel(source)
                }}{{
                  sources.length > 1 ? '第 ' + (j + 1) + ' 段原片' : '对应原片'
                }}
                · {{ source.assetName }}
                {{ narrativeRange(source.sourceStart, source.sourceEnd) }}
              </LinkButton>
            </div>
          </li>
        </ol>
        <p v-else-if="cuesVisible" class="empty">
          这版时间线没有字幕。<LinkButton
            class="text-action"
            @click="transcript = 'speech'"
          >
            查看原声转写
          </LinkButton>
        </p>
        <ol v-else-if="rows.length" class="transcript">
          <li v-for="(row, i) in rows" :key="i">
            <small
              >{{ row.label ? row.label + ' · ' : '' }}{{ row.assetName }} · 源
              {{ narrativeRange(row.sourceStart, row.sourceEnd) }}</small
            >
            <p>
              {{
                row.text ||
                (row.muted ? '原片段已静音。' : '该区间没有可靠文字。')
              }}
            </p>
            <LinkButton
              v-if="sessionId"
              class="listen"
              @click="audition.toggle(row)"
            >
              {{ playLabel(row) }}原片
            </LinkButton>
          </li>
        </ol>
        <p v-else class="empty">没有对应区间。</p>
      </div>
      <template v-if="review.treatmentMarkdown">
        <LinkButton
          class="disclose"
          :aria-expanded="planOpen"
          @click="planOpen = !planOpen"
        >
          <component
            :is="planOpen ? ChevronDown : ChevronRight"
            :size="14"
          />本次同时确认的精剪方案</LinkButton
        ><MarkdownBlock v-if="planOpen" :content="review.treatmentMarkdown" />
      </template>
      <p v-if="audition.error.value" role="alert">{{ audition.error.value }}</p>
    </div>
    <footer v-if="receipt" class="receipt" role="status">{{ receipt }}</footer>
    <footer v-else class="decisions">
      <label v-if="revising"
        >希望调整哪里？<TextArea
          v-model="feedback"
          maxlength="4000"
          placeholder="例如，保留原开场，把问答放到介绍之后。"
          :disabled="busy"
        />
      </label>
      <p v-if="failure" role="alert">{{ failure }}</p>
      <div v-if="revising" class="actions">
        <Button
          variant="primary"
          data-action="narrative-send"
          :disabled="busy || !feedback.trim()"
          @click="submit('revise')"
          >提交修改意见</Button
        ><Button variant="ghost" :disabled="busy" @click="revising = false"
          >返回</Button
        >
      </div>
      <div v-else class="actions">
        <Button
          variant="primary"
          data-action="narrative-approve"
          :disabled="busy"
          @click="submit('approve')"
          >采用这个剪法</Button
        ><Button
          variant="secondary"
          data-action="narrative-revise"
          :disabled="busy"
          @click="revising = true"
          >退回修改</Button
        >
      </div>
    </footer>
  </section>
</template>

<style scoped>
.narrative-card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
  max-width: var(--chat-content-width, 748px);
  max-height: min(64vh, 660px);
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
  border-radius: var(--radius-takeover);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-1));
  overflow: hidden;
}
.narrative-card[data-replay] {
  max-height: 530px;
}
.review-header,
.decisions,
.receipt {
  flex: none;
  padding: var(--space-2-5) var(--space-3-5);
}
.review-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-2);
}
.eyebrow {
  margin: 0 0 var(--space-1);
  font-size: var(--fs-xs);
  color: rgb(var(--editor-accent, var(--accent)));
}
h2 {
  margin: 0;
  font-size: var(--fs-md);
  line-height: 1.35;
}
h3 {
  margin: 0 0 var(--space-0-5);
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
}
.review-content {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 var(--space-3-5) var(--space-2-5);
  font-size: var(--fs-s);
  line-height: 1.5;
}
.review-content p {
  margin: 0;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.review-content .reason,
.stamp,
.transcript small,
.empty {
  color: rgb(var(--text-3));
  font-size: var(--fs-xs);
}
.excerpt {
  padding: var(--space-2) var(--space-2-5);
  margin-top: var(--space-2);
  border-inline-start: 2px solid rgb(var(--editor-accent, var(--accent)));
  background: rgb(var(--surface-selected));
  border-radius: var(--r-xs);
}
.changes,
.full,
.warning,
.disclose {
  margin-top: var(--space-2-5);
}
.splice + .splice,
.transcript li + li {
  box-shadow: inset 0 0.5px var(--stroke-1);
  margin-top: var(--space-1-5);
  padding-top: var(--space-1-5);
}
button.listen,
button.text-action,
button.disclose,
nav button,
.subtabs button {
  border: 0;
  cursor: pointer;
  background: transparent;
  color: rgb(var(--editor-accent, var(--accent)));
  font: inherit;
  text-align: left;
}
.listen,
.text-action,
.disclose {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) 0;
}
.review-content .listen,
.text-action {
  font-size: var(--fs-xs);
}
.text-action {
  margin-inline-start: var(--space-1);
}
.disclose {
  display: flex;
  width: 100%;
  box-shadow: inset 0 0.5px var(--stroke-2);
}
.transcript {
  list-style: none;
  padding: 0;
  margin: var(--space-2) 0;
}
.transcript small,
.stamp,
.listen {
  font-variant-numeric: tabular-nums;
}
.warning {
  padding: var(--space-1) var(--space-2);
  border-left: 2px solid rgb(var(--editor-accent, var(--accent)));
  font-size: var(--fs-xs);
}
.cue-sources,
nav,
.subtabs,
.actions {
  display: flex;
  gap: var(--space-1-5);
  flex-wrap: wrap;
}
nav button,
.subtabs button {
  font-size: var(--fs-xs);
  padding: var(--space-1) var(--space-1-5);
  color: rgb(var(--text-2));
  border-radius: var(--r-sm);
}
nav button[aria-pressed='true'],
.subtabs button[aria-pressed='true'] {
  background: rgb(var(--surface-selected));
  color: rgb(var(--editor-accent, var(--accent)));
}
.decisions,
.receipt {
  box-shadow: inset 0 0.5px var(--stroke-1);
}
.decisions label {
  display: grid;
  gap: var(--space-1);
  font-size: var(--fs-xs);
}
.decisions label + .actions {
  margin-top: var(--space-2);
}
.actions {
  align-items: center;
}
.receipt {
  font-size: var(--fs-xs);
  color: rgb(var(--text-2));
}
button:focus-visible,
textarea:focus-visible {
  outline: 2px solid rgb(var(--focus-ring));
  outline-offset: 1px;
}
</style>
