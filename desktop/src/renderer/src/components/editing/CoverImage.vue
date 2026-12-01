<script setup lang="ts">
import {
  editingMediaTarget,
  useMediaAddress,
} from '../workspace/useFileAddress'

const props = defineProps<{ sessionId: string; path: string; alt: string }>()
const media = useMediaAddress(() =>
  editingMediaTarget(props.sessionId, props.path),
)
</script>

<template>
  <img
    v-if="media.state.value === 'ready' && media.url.value"
    :src="media.url.value"
    :alt="alt"
    @load="media.loaded"
    @error="media.failed"
  />
  <span v-else role="status">{{
    media.state.value === 'loading' ? '正在加载…' : '原图暂时无法显示'
  }}</span>
</template>
