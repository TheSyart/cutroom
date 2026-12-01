<script setup lang="ts">
import {
  editingMediaTarget,
  useMediaAddress,
} from '../../workspace/useFileAddress'
import type { ReplyImage } from '../generatedImages'
import Button from '../../ui/Button.vue'

const props = defineProps<{ image: ReplyImage; sessionId: string }>()
defineEmits<{ enlarge: [trigger: HTMLElement] }>()
const media = useMediaAddress(() =>
  editingMediaTarget(props.sessionId, props.image.path),
)
</script>

<template>
  <Button
    v-if="media.state.value === 'ready' || media.state.value === 'loading'"
    type="button"
    class="inline-image"
    :data-call-id="image.callId"
    :data-generated-asset-id="image.id"
    :aria-label="'放大' + image.name"
    :style="{ '--image-ratio': image.width / image.height }"
    @click="$emit('enlarge', $event.currentTarget as HTMLElement)"
  >
    <img
      v-if="media.url.value"
      :src="media.url.value"
      :alt="image.name"
      :width="image.width"
      :height="image.height"
      decoding="async"
      @load="media.loaded"
      @error="media.failed"
    />
  </Button>
  <span v-else class="unavailable">原图暂时无法显示</span>
</template>

<style scoped>
.ds-button.inline-image {
  display: block;
  width: min(100%, calc(var(--portrait-height) * var(--image-ratio)));
  aspect-ratio: var(--image-ratio);
  height: auto;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--radius-card);
  background: transparent;
  cursor: zoom-in;
}
.inline-image img {
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
  animation: image-arrives 0.45s ease-out both;
}
.unavailable {
  color: rgb(var(--editor-muted));
  font: var(--font-xs);
}
@keyframes image-arrives {
  from {
    opacity: 0.35;
    filter: blur(3px);
  }
}
</style>
