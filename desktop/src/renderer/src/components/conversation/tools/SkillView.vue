<script setup lang="ts">
/** SkillView — loaded skill (name, source) with its instructions preview. */
import { computed, ref } from 'vue'
import { useUiPreferences } from '../../../composables/useUiPreferences'
import type { ToolChatData } from '../../../conversation/types'
import Badge from '../../ui/Badge.vue'
import Button from '../../ui/Button.vue'
import InspectorMarkdown from '../../trajectory/inspector/InspectorMarkdown.vue'
import { skillGuide } from '../../settings/skills/skillGuide'
import IoBlock from '../../ui/IoBlock.vue'
import { metaOf, resultText } from './toolModel'

const props = defineProps<{ data: ToolChatData }>()
const { preferences } = useUiPreferences()
const meta = computed(() => metaOf(props.data))
const expanded = ref(false)
const guide = computed(() =>
  skillGuide({
    name: String(meta.value?.name ?? ''),
    source: String(meta.value?.source ?? ''),
  }),
)
</script>

<template>
  <div class="skill-view">
    <div v-if="meta" class="facts">
      <Badge>{{ guide?.title ?? meta.name }}</Badge>
      <span v-if="meta.source" class="source">{{ meta.source }}</span>
      <span v-if="meta.root && preferences.showTrajectory" class="root">{{
        meta.root
      }}</span>
    </div>
    <p v-if="guide">{{ guide.summary }}</p>
    <Button
      v-if="data.result && !data.result.isError"
      variant="ghost"
      size="sm"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
      >{{ expanded ? '收起说明' : '查看技能说明' }}</Button
    >
    <InspectorMarkdown
      v-if="expanded && data.result && !data.result.isError"
      :text="resultText(data)"
    />
    <IoBlock
      v-if="data.result?.isError"
      :output="resultText(data)"
      :error="data.result.isError"
    />
  </div>
</template>

<style scoped>
.skill-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.facts {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  font-size: var(--fs-xs);
  line-height: var(--lh-xs);
  color: rgb(var(--text-3));
}

.root {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font: var(--font-code-small);
}
</style>
