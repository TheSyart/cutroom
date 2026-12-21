<script setup lang="ts">
import { useSlots, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronLeft, X } from 'lucide-vue-next'
import Button from '../ui/Button.vue'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import SearchField from '../ui/SearchField.vue'

const props = defineProps<{
  title: string
  placeholder: string
  detailLabel: string
  standalone?: boolean
  expanded?: boolean
  catalogClass?: string
  searchTestId?: string
}>()
const emit = defineEmits<{ close: []; back: []; collapse: [] }>()
const slots = useSlots()
const query = defineModel<string>({ required: true })
const dialog = ref<HTMLDialogElement>()
const search = ref<InstanceType<typeof SearchField>>()
const view = ref<'list' | 'detail'>('list')

function close() {
  dialog.value?.close()
}

function resetList() {
  view.value = 'list'
  dialog.value?.querySelector('.cr-results')?.scrollTo?.(0, 0)
}

async function showDetail() {
  view.value = 'detail'
  await nextTick()
  // The back button is only focusable in the single-column layout.
  dialog.value?.querySelector<HTMLButtonElement>('.cr-back')?.focus()
}

async function back() {
  view.value = 'list'
  emit('back')
  await nextTick()
  dialog.value
    ?.querySelector<HTMLButtonElement>('.cr-select[aria-pressed="true"]')
    ?.focus()
}

async function focusSearch() {
  view.value = 'list'
  await nextTick()
  search.value?.focus()
}

function cancel(e: Event) {
  if (!props.expanded) return
  e.preventDefault()
  emit('collapse')
}

function keyboard(e: KeyboardEvent) {
  if (
    !!slots.content ||
    e.key !== '/' ||
    e.metaKey ||
    e.altKey ||
    e.ctrlKey ||
    e.isComposing ||
    !(e.target instanceof HTMLElement) ||
    e.target.closest('input,textarea,[contenteditable]') ||
    e.target.closest('dialog') !== dialog.value
  )
    return
  e.preventDefault()
  if (props.expanded) emit('collapse')
  void focusSearch()
}

onMounted(() => dialog.value?.showModal?.())
onBeforeUnmount(() => {
  if (dialog.value?.open) close()
})
defineExpose({ close, resetList, showDetail, focusSearch })
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="cr-catalog"
      data-glass-host=""
      :class="[
        catalogClass,
        { 'cr-page': standalone, 'cr-expanded': expanded },
      ]"
      :data-view="view"
      :aria-label="title"
      @cancel="cancel"
      @close="emit('close')"
      @keydown="keyboard"
    >
      <LiquidGlassLayer preset="modal" />
      <slot v-if="$slots.content" name="content" />
      <div v-else class="cr-surface">
        <slot name="appbar" />
        <header class="cr-head">
          <div class="cr-title-group">
            <h1>{{ title }}</h1>
            <span class="cr-total"><slot name="count" /></span>
          </div>
          <div class="cr-head-actions">
            <SearchField
              ref="search"
              v-model="query"
              class="cr-search"
              maxlength="1000"
              :placeholder="placeholder"
              :data-testid="searchTestId"
              autofocus
            >
              <template #trailing><kbd v-if="!query">/</kbd></template>
            </SearchField>
            <slot name="actions" />
            <Button
              class="cr-icon cr-close"
              :aria-label="'关闭' + title"
              @click="close"
              ><X
            /></Button>
          </div>
        </header>
        <slot name="drawer" />
        <div class="cr-body">
          <section class="cr-browser" :aria-label="title"><slot /></section>
          <aside
            v-if="$slots.detail"
            class="cr-inspector"
            :aria-label="detailLabel"
          >
            <div class="cr-inspector-top">
              <Button class="cr-back" @click="back"
                ><ChevronLeft />返回列表</Button
              >
              <span class="cr-detail-label">{{ detailLabel }}</span>
              <slot name="identifier" />
            </div>
            <slot name="detail" />
          </aside>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<style src="./resourceCatalog.css"></style>
