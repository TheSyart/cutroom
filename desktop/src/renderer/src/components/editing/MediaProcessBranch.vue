<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, AudioLines, FileImage, Film } from 'lucide-vue-next'
import type {
  EditingProcessNode,
  FilmStructureFacts,
  VideoAsset,
} from '@emperor/core/editing'
import LinkButton from '../ui/LinkButton.vue'
import EditingProcessCard from './EditingProcessCard.vue'
import GeneratedFilePlayback from './GeneratedFilePlayback.vue'

const props = defineProps<{
  node: EditingProcessNode
  file?: FilmStructureFacts['files'][number]
  asset?: VideoAsset
  owner?: string
  sessionId: string
  imageUrl?: string
}>()
const emit = defineEmits<{
  locate: [useId: string]
  file: [assetId: string]
  preview: [url: string, title: string]
}>()
const historyOpen = ref(false)
const receipt = computed(() => props.node.media)
const product = computed(
  () =>
    !!receipt.value?.materialized &&
    props.node.state === 'done' &&
    !!props.file,
)
</script>

<template>
  <div
    class="media-branch"
    data-interactive-card
    :data-media-call-id="receipt?.callId"
    :data-phase="receipt?.phase"
    :data-media-state="product ? 'product' : node.state"
    :data-media-object="receipt?.objectId"
  >
    <small v-if="owner" class="media-owner">{{ owner }}</small>
    <EditingProcessCard
      v-if="!product"
      :node="node"
      :progress="
        receipt?.progress != null && node.state === 'working'
          ? node.body + ' · ' + receipt.progress + '%'
          : undefined
      "
    />
    <article
      v-else-if="file"
      class="media-product"
      :data-asset-id="file.assetId"
      :data-use-count="file.useCount"
      :data-use-id="receipt?.useId"
    >
      <small
        ><component
          :is="
            file.kind === 'image'
              ? FileImage
              : file.kind === 'audio'
                ? AudioLines
                : Film
          "
          :size="12"
        />{{ receipt?.phase === 'place' ? '已放入工程' : '生成素材' }}</small
      >
      <strong>{{ file.displayName }}</strong>
      <LinkButton
        v-if="file.kind === 'image' && imageUrl"
        :aria-label="'放大' + file.displayName"
        @click="emit('preview', imageUrl, file.displayName)"
        ><img :src="imageUrl" :alt="file.displayName"
      /></LinkButton>
      <GeneratedFilePlayback
        v-else-if="asset && file.kind !== 'image'"
        :asset="asset"
        :session-id="sessionId"
      />
      <template v-if="node.history.length">
        <LinkButton
          class="locate"
          :aria-expanded="historyOpen"
          @click="historyOpen = !historyOpen"
          >制作记录</LinkButton
        >
        <small v-if="historyOpen">{{ node.history.join(' · ') }}</small>
      </template>
      <LinkButton
        v-if="receipt?.useId"
        class="locate"
        @click="emit('locate', receipt.useId)"
        >定位这处使用 <ArrowRight :size="12"
      /></LinkButton>
      <LinkButton v-else class="locate" @click="emit('file', file.assetId)"
        >查看素材 · 用于 {{ file.useCount }} 处 <ArrowRight :size="12"
      /></LinkButton>
    </article>
  </div>
</template>

<style scoped>
.media-branch {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}
.media-product {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 0.5px solid var(--hairline);
  border-radius: var(--r-md);
  background: rgb(var(--surface-base));
  min-width: 0;
}
.media-owner,
.media-product small,
.locate {
  font: var(--font-xxs);
  color: rgb(var(--text-2));
}
.media-product small,
.locate {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.media-product strong {
  font: var(--weight-semibold) var(--type-body-sm) var(--font-sans);
  overflow-wrap: anywhere;
}
.media-product img {
  display: block;
  width: 100%;
  max-height: 124px;
  object-fit: contain;
}
</style>
