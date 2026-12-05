<script setup lang="ts">
import { ref } from 'vue'
import { ShieldCheck } from 'lucide-vue-next'
import Chip from '../ui/Chip.vue'
import Menu from '../ui/Menu.vue'
import MenuItem from '../ui/MenuItem.vue'
defineProps<{ mode: 'managed' | 'full'; disabled: boolean }>()
const emit = defineEmits<{ change: [mode: 'managed' | 'full'] }>()
const open = ref(false)
const anchor = ref<HTMLElement | null>(null)
function choose(mode: 'managed' | 'full') {
  open.value = false
  emit('change', mode)
}
</script>
<template>
  <span ref="anchor"
    ><Chip
      chevron
      :active="open"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="menu"
      title="剪辑执行权限"
      @click="open = !open"
      ><template #icon><ShieldCheck :size="14" /></template
      >{{ mode === 'managed' ? '完全托管' : '完全权限' }}</Chip
    ></span
  >
  <Menu v-model:open="open" :anchor="anchor" :width="262" label="剪辑执行权限">
    <MenuItem
      :selected="mode === 'full'"
      description="需要你决定时，在工程中提问"
      @select="choose('full')"
      >完全权限</MenuItem
    >
    <MenuItem
      :selected="mode === 'managed'"
      description="Agent 自主剪辑、审片并交付新成片"
      @select="choose('managed')"
      >完全托管</MenuItem
    >
  </Menu>
</template>
