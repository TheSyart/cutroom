<script setup lang="ts">
import { computed, ref } from 'vue'
import Modal from '../../ui/Modal.vue'
import Button from '../../ui/Button.vue'
import SearchField from '../../ui/SearchField.vue'
import type { Subject } from './directorModel'
const props = defineProps<{ items: Subject[] }>()
const emit = defineEmits<{ pick: [item: Subject]; close: [] }>()
const query = ref('')
const hits = computed(() =>
  props.items.filter((item) =>
    [item.title, item.info, item.description]
      .join(' ')
      .toLowerCase()
      .includes(query.value.trim().toLowerCase()),
  ),
)
</script>
<template>
  <Modal
    :open="true"
    title="引用镜头对象"
    :width="460"
    @update:open="!$event && emit('close')"
  >
    <SearchField
      v-model="query"
      placeholder="查找对象、场景或制作源"
      aria-label="查找镜头对象"
    />
    <div class="object-list">
      <Button
        v-for="item in hits"
        :key="item.key"
        variant="ghost"
        :title="item.description"
        @click="emit('pick', item)"
        >{{ item.title }} · {{ item.info }} · {{ item.description }}</Button
      >
      <p v-if="!hits.length">未找到匹配的对象，可返回后引用整个片段。</p>
    </div>
  </Modal>
</template>
<style scoped>
.object-list {
  display: grid;
  gap: var(--space-1);
  max-height: 50vh;
  overflow: auto;
  margin-top: var(--space-3);
}
.object-list :deep(button) {
  justify-content: flex-start;
  white-space: normal;
  overflow-wrap: anywhere;
  height: auto;
  text-align: left;
}
</style>
