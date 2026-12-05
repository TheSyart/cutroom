<script setup lang="ts">
import { computed, ref } from 'vue'
import { Maximize2 } from 'lucide-vue-next'
import type { EditorialTreeNode, VideoProject } from '@emperor/core/editing'
import Modal from '../ui/Modal.vue'
import LinkButton from '../ui/LinkButton.vue'
import EditorialPoster from './EditorialPoster.vue'
import { formatTimecode } from './editingViewModel'
const props = defineProps<{
  node: EditorialTreeNode
  project: VideoProject
  sessionId: string
  draft: boolean
}>()
const selected = ref<number | null>(null)
const section = computed(() =>
  selected.value == null ? undefined : props.node.sections?.[selected.value],
)
const open = computed({
  get: () => !!section.value,
  set: (v: boolean) => {
    if (!v) selected.value = null
  },
})
</script>
<template>
  <div class="outline-items">
    <LinkButton
      v-for="(item, i) in node.sections"
      :key="item.title"
      class="outline-button"
      :aria-label="'放大查看' + item.title"
      @click.stop="selected = i"
    >
      <strong>{{ item.title }} <Maximize2 :size="12" /></strong
      ><span>{{ item.summary }}</span>
    </LinkButton>
  </div>
  <Modal v-model:open="open" :title="section?.title" :width="650">
    <div v-if="section" class="outline-document">
      <p>{{ section.summary }}</p>
      <section v-for="(row, i) in section.items" :key="i">
        <EditorialPoster
          v-if="section.title.includes('分镜') && row.start != null"
          class="shot-still"
          :project="project"
          :start="row.start"
          :end="row.end"
          :session-id="sessionId"
          :draft="draft"
        />
        <div>
          <strong>{{ row.title }}</strong
          ><small v-if="row.start != null && row.end != null"
            >{{ formatTimecode(row.start) }} –
            {{ formatTimecode(row.end) }}</small
          >
          <p>{{ row.body }}</p>
          <ol v-if="row.cues?.length" class="story-cues">
            <li v-for="cue in row.cues" :key="cue.subtitleId">
              <small
                >{{ formatTimecode(cue.start) }} –
                {{ formatTimecode(cue.end) }}</small
              >{{ cue.text }}
            </li>
          </ol>
        </div>
      </section>
    </div>
  </Modal>
</template>
<style scoped>
.outline-items {
  display: grid;
}
.outline-items .outline-button {
  display: grid;
  gap: var(--space-1);
  border: 0;
  padding: var(--space-2) 0;
  color: inherit;
  background: transparent;
  text-align: start;
  cursor: zoom-in;
}
.outline-items .outline-button:not(:focus-visible) {
  box-shadow: inset 0 0.5px var(--hairline);
}
.outline-items strong {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--fs-xs);
}
.outline-items span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}
.outline-document {
  max-height: 68vh;
  overflow: auto;
}
.outline-document section {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  box-shadow: inset 0 0.5px var(--stroke-1);
}
.outline-document small {
  display: block;
  color: rgb(var(--text-3));
  font-family: var(--font-mono);
}
.outline-document p {
  white-space: pre-line;
  margin: var(--space-1) 0;
  color: rgb(var(--text-2));
}
.story-cues {
  display: grid;
  gap: var(--space-2);
  padding-inline-start: var(--space-4);
  margin: var(--space-2) 0 0;
}
.story-cues small {
  color: rgb(var(--text-2));
}
.shot-still {
  width: 30%;
  min-width: 92px;
  align-self: start;
  border-radius: var(--r-sm);
  overflow: hidden;
}
</style>
