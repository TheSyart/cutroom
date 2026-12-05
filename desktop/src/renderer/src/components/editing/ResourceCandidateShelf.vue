<script setup lang="ts">
import { ref, watch } from 'vue'
import { BookmarkPlus, ChevronDown } from 'lucide-vue-next'
import type { CoreOperationResult } from '@emperor/core/api'
import type { VideoAgentActivityEvent } from '@emperor/core/editing'
import { onCoreEvent } from '../../api/backend'
import { core } from '../../api/http'
import LinkButton from '../ui/LinkButton.vue'
import ResourceMediaPreview from './ResourceMediaPreview.vue'

const props = defineProps<{ sessionId: string }>()
const emit = defineEmits<{ collected: [] }>()
const rows = ref<CoreOperationResult<'resourceLibrary.candidates'>>([])
const expanded = ref(false)
const selected = ref('')
const busy = ref(false)
const error = ref('')
const candidateTools = new Set([
  'video_resource_generate',
  'video_generate_image',
  'video_generate_sound',
  'video_resource_collect',
  'video_resource_use',
])
let sessionVersion = 0
let readVersion = 0
let reading = false
async function refresh() {
  const id = ++readVersion
  reading = true
  try {
    const all = await core('resourceLibrary.candidates', {
      sessionId: props.sessionId,
    })
    if (id !== readVersion) return
    rows.value = all.filter((candidate) => !candidate.collected)
    if (
      !rows.value.some((candidate) => candidate.candidateId === selected.value)
    )
      selected.value = ''
    error.value = ''
  } catch (cause) {
    if (id === readVersion) error.value = String(cause)
  } finally {
    if (id === readVersion) reading = false
  }
}
watch(
  () => props.sessionId,
  (sessionId, _, cleanup) => {
    rows.value = []
    expanded.value = false
    selected.value = ''
    error.value = ''
    busy.value = false
    const unsubscribe = onCoreEvent((event) => {
      const activity = event as Partial<VideoAgentActivityEvent> | null
      if (
        activity?.event === 'video_agent_activity' &&
        activity.session_id === sessionId &&
        activity.phase === 'done' &&
        activity.toolName &&
        candidateTools.has(activity.toolName)
      )
        void refresh()
    })
    void refresh()
    cleanup(() => {
      sessionVersion++
      readVersion++
      unsubscribe?.()
    })
  },
  { immediate: true },
)
async function collect(candidateId: string) {
  if (busy.value) return
  const id = sessionVersion
  busy.value = true
  error.value = ''
  try {
    const added = await core('resourceLibrary.collectCandidate', {
      sessionId: props.sessionId,
      candidateId,
    })
    if (id === sessionVersion) {
      rows.value = rows.value.filter((c) => c.resourceId !== added.id)
      if (selected.value === candidateId) selected.value = ''
      if (reading) void refresh()
      emit('collected')
    }
  } catch (cause) {
    if (id === sessionVersion) error.value = String(cause)
  } finally {
    if (id === sessionVersion) busy.value = false
  }
}
</script>
<template>
  <section v-if="rows.length || error" class="candidate-shelf">
    <LinkButton
      v-if="rows.length"
      class="shelf-toggle"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <BookmarkPlus />本工程生成候选 · {{ rows.length }} <ChevronDown />
    </LinkButton>
    <div v-if="expanded" class="candidate-list">
      <article v-for="c in rows" :key="c.candidateId">
        <div>
          <strong>{{ c.name }}</strong
          ><span>{{ c.purpose }}</span>
        </div>
        <LinkButton
          :aria-expanded="selected === c.candidateId"
          @click="selected = selected === c.candidateId ? '' : c.candidateId"
        >
          {{ selected === c.candidateId ? '关闭预览' : '预览' }}
        </LinkButton>
        <LinkButton :disabled="busy" @click="collect(c.candidateId)">
          收藏
        </LinkButton>
        <ResourceMediaPreview
          v-if="selected === c.candidateId"
          mode="detail"
          :session-id="sessionId"
          :candidate="c"
        />
      </article>
    </div>
    <small v-if="error" role="alert">{{ error }}</small>
  </section>
</template>
<style scoped>
.candidate-shelf {
  margin: var(--space-0-5) 0 var(--space-2);
  padding: var(--space-1) var(--space-1-5);
  box-shadow: inset 0 0 0 1px var(--hairline);
  border-radius: var(--r-sm);
}
.candidate-shelf .ds-link-button {
  border: 0;
  background: none;
  color: rgb(var(--editor-accent));
  cursor: pointer;
}
.shelf-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--space-1-5);
  padding: var(--space-1-5);
  font-size: var(--fs-xxs);
}
.shelf-toggle svg {
  width: var(--icon-sm);
  height: var(--icon-sm);
}
.shelf-toggle svg:last-child {
  margin-left: auto;
}
.candidate-list article {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: var(--space-1-5);
  padding: var(--space-2) var(--space-1);
  font-size: var(--fs-xxs);
  box-shadow: inset 0 1px var(--hairline);
}
.candidate-list article > div:first-child {
  display: grid;
  gap: var(--space-1);
}
.candidate-list article > div:first-child span {
  color: rgb(var(--text-2));
}
.candidate-list .resource-preview {
  grid-column: 1/-1;
}
.candidate-shelf small {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-2));
}
</style>
