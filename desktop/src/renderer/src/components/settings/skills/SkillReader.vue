<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import ConversationMarkdown from '../../conversation/parts/ConversationMarkdown.vue'
import SearchField from '../../ui/SearchField.vue'
import Button from '../../ui/Button.vue'
const props = defineProps<{ text: string }>()
const body = computed(() =>
  props.text.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, ''),
)
const query = ref('')
const outline = ref(false)
const article = ref<HTMLElement>()
const headings = ref<string[]>([])
const index = ref(0)
const hits = ref<HTMLElement[]>([])
const selected = ref<Element>()
function find() {
  selected.value?.removeAttribute('data-skill-hit')
  const root = article.value
  if (!root) return
  const nodes = Array.from(
    root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,p,li,td,th,pre'),
  )
  const term = query.value.trim().toLowerCase()
  hits.value = term
    ? nodes.filter(
        (n) =>
          n.textContent?.toLowerCase().includes(term) &&
          !n.querySelector('p,li,pre'),
      )
    : []
  index.value = 0
}
watch(
  [article, body],
  () => {
    headings.value = Array.from(
      article.value?.querySelectorAll('h1,h2,h3') ?? [],
      (el) => el.textContent ?? '',
    )
    find()
  },
  { flush: 'post' },
)
watch(query, find)
function jump(el?: Element) {
  if (!el) return
  selected.value?.removeAttribute('data-skill-hit')
  selected.value = el
  el.setAttribute('data-skill-hit', '')
  outline.value = false
  void nextTick(() => {
    const viewport = article.value
    if (!viewport || !viewport.contains(el)) return
    const top =
      el.getBoundingClientRect().top - viewport.getBoundingClientRect().top
    viewport.scrollTop += top - viewport.clientHeight * 0.15
  })
}
function next() {
  if (!hits.value.length) return
  jump(hits.value[index.value])
  index.value = (index.value + 1) % hits.value.length
}
</script>
<template>
  <div class="reading">
    <div class="controls">
      <Button
        v-if="headings.length"
        size="sm"
        :aria-expanded="outline"
        @click="outline = !outline"
        >目录</Button
      >
      <SearchField
        v-model="query"
        placeholder="搜索文档"
        aria-label="搜索文档"
        @keydown.enter.prevent="next"
      />
      <Button v-if="query" size="sm" :disabled="!hits.length" @click="next">{{
        hits.length ? '下一处 · ' + hits.length : '无匹配'
      }}</Button>
    </div>
    <nav v-if="outline" aria-label="技能文档目录">
      <Button
        v-for="(title, i) in headings"
        :key="i"
        variant="ghost"
        size="sm"
        @click="jump(article?.querySelectorAll('h1,h2,h3')[i])"
        >{{ title }}</Button
      >
    </nav>
    <div v-show="!outline" ref="article" class="doc">
      <ConversationMarkdown :text="body" />
    </div>
  </div>
</template>
<style scoped>
.reading {
  min-width: 0;
  display: flex;
  flex-direction: column;
  max-height: min(55vh, 460px);
  min-height: 0;
}
.doc,
nav {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.controls {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: none;
  background: rgb(var(--surface-raised));
  padding: var(--space-2);
}
nav {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
}
nav :deep(button) {
  justify-content: flex-start;
  overflow: hidden;
}
.doc :deep(.ds-md) {
  font-size: var(--fs-s);
  line-height: var(--lh-s);
}
.doc :deep([data-skill-hit]) {
  background: rgb(var(--surface-selected));
  box-shadow: inset 2px 0 rgb(var(--focus-ring));
}
.doc :deep(table) {
  display: block;
  overflow: auto;
}
</style>
