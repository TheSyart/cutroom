<script setup lang="ts">
import { computed, ref } from 'vue'
import Button from '../ui/Button.vue'
import ColorInput from '../ui/ColorInput.vue'
import Select from '../ui/Select.vue'
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-vue-next'
import {
  resolveCaptionStyle,
  type CaptionStyle,
  type SubtitleCue,
} from '@emperor/core/editing'
import InspectorNumber from './InspectorNumber.vue'
import { useEditingWorkspace } from './editingStore'
const props = defineProps<{ cue?: SubtitleCue | null }>()
const workspace = useEditingWorkspace()
const appearanceOpen = ref(true)
const scope = ref<'global' | 'cue'>('global')
const single = computed(() => scope.value === 'cue' && !!props.cue)
const style = computed(() =>
  resolveCaptionStyle(
    workspace.displayProject.value?.captionStyle,
    single.value ? props.cue?.style : undefined,
  ),
)
const colors = [
  { id: 'color', label: '文字颜色' },
  { id: 'outlineColor', label: '描边颜色' },
  { id: 'backgroundColor', label: '背景颜色' },
] as const
function update(patch: Partial<CaptionStyle>) {
  if (workspace.readOnly.value) return
  const command =
    single.value && props.cue
      ? {
          type: 'updateSubtitle' as const,
          subtitleId: props.cue.id,
          style: patch,
        }
      : {
          type: 'setCaptionStyle' as const,
          style: { ...style.value, ...patch },
        }
  void workspace.mutate(command).catch(() => undefined)
}
function reset() {
  if (workspace.readOnly.value) return
  void workspace
    .mutate(
      single.value && props.cue
        ? { type: 'updateSubtitle', subtitleId: props.cue.id, style: null }
        : { type: 'setCaptionStyle', style: resolveCaptionStyle() },
    )
    .catch(() => undefined)
}
</script>
<template>
  <section class="style-controls">
    <div class="style-row">
      <span>应用范围</span>
      <div class="segments">
        <Button
          size="sm"
          variant="ghost"
          data-scope="global"
          :aria-pressed="!single"
          @click="scope = 'global'"
        >
          全片
        </Button>
        <Button
          size="sm"
          variant="ghost"
          data-scope="cue"
          :disabled="!cue"
          :aria-pressed="single"
          @click="scope = 'cue'"
        >
          当前句
        </Button>
      </div>
    </div>
    <div v-if="single" class="style-row inherit">
      <span>{{ cue?.style ? '本句已自定义' : '继承全片样式' }}</span
      ><Button
        size="sm"
        variant="ghost"
        data-restore-inheritance
        :disabled="!cue?.style || workspace.readOnly.value"
        @click="reset"
      >
        恢复继承
      </Button>
    </div>
    <fieldset :disabled="workspace.readOnly.value">
      <div class="style-row">
        <Button
          size="sm"
          variant="ghost"
          :aria-expanded="appearanceOpen"
          @click="appearanceOpen = !appearanceOpen"
          ><component
            :is="appearanceOpen ? ChevronDown : ChevronRight"
            :size="14"
          />文字外观</Button
        ><Button
          size="sm"
          variant="ghost"
          aria-label="重置文字外观"
          @click="reset"
        >
          <RotateCcw :size="14" />
        </Button>
      </div>
      <template v-if="appearanceOpen"
        ><label class="style-row"
          >字体<Select
            aria-label="字体"
            :model-value="style.fontFamily"
            :options="[
              { value: 'Hiragino Sans GB' as const, label: '冬青黑体' },
              { value: 'PingFang SC' as const, label: '苹方' },
              { value: 'Songti SC' as const, label: '宋体' },
            ]"
            @change="(fontFamily) => update({ fontFamily })"
        /></label>
        <InspectorNumber
          label="字号"
          field="fontSize"
          :value="style.fontSize"
          :min="12"
          :max="120"
          unit="px"
          @change="(fontSize) => update({ fontSize })"
        />
        <div class="style-row">
          字重<Button
            size="sm"
            variant="ghost"
            data-cue-bold
            :aria-pressed="style.bold"
            @click="update({ bold: !style.bold })"
          >
            <b>粗体</b>
          </Button>
        </div>
        <div class="style-row">
          对齐
          <div class="segments">
            <Button
              v-for="(name, align) in {
                left: '左对齐',
                center: '居中',
                right: '右对齐',
              }"
              :key="align"
              size="sm"
              variant="ghost"
              :aria-pressed="style.align === align"
              @click="update({ align })"
            >
              {{ name }}
            </Button>
          </div>
        </div>
        <label class="style-row"
          >位置<Select
            aria-label="字幕位置"
            :model-value="style.position"
            :options="[
              { value: 'top' as const, label: '顶部' },
              { value: 'bottom' as const, label: '底部' },
            ]"
            @change="(position) => update({ position })"
        /></label>
        <label v-for="c in colors" :key="c.id" class="style-row"
          >{{ c.label
          }}<ColorInput
            type="color"
            :value="style[c.id]"
            @change="
              update({ [c.id]: ($event.target as HTMLInputElement).value })
            "
        /></label>
        <InspectorNumber
          label="描边宽度"
          field="outlineWidth"
          :value="style.outlineWidth"
          :min="0"
          :max="12"
          unit="px"
          @change="(outlineWidth) => update({ outlineWidth })"
        />
        <InspectorNumber
          label="背景透明度"
          field="backgroundTransparency"
          :value="Math.round(100 * (1 - style.backgroundOpacity))"
          :min="0"
          :max="100"
          unit="%"
          @change="(n) => update({ backgroundOpacity: 1 - n / 100 })"
        />
      </template>
    </fieldset>
  </section>
</template>
<style scoped>
.style-controls,
fieldset {
  display: grid;
  gap: var(--space-3);
  min-width: 0;
}
fieldset {
  margin: 0;
  border: 0;
  border-top: 0.5px solid rgb(var(--editor-line));
  padding: var(--space-3) 0;
}
.style-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--fs-xs);
}
.segments {
  display: flex;
  gap: 2px;
  background: rgb(var(--editor-panel-raised));
  border-radius: var(--r-sm);
  padding: 2px;
}
button,
select {
  font: inherit;
  color: inherit;
  padding: var(--space-1) var(--space-2);
  background: rgb(var(--editor-panel-raised));
  border: 0.5px solid transparent;
  border-radius: var(--r-sm);
  cursor: pointer;
}
select {
  border-color: rgb(var(--editor-line));
}
button[aria-pressed='true'] {
  background: rgb(var(--editor-accent-soft));
  color: rgb(var(--editor-accent));
}
.inherit {
  color: rgb(var(--editor-muted));
}
.inherit button {
  color: rgb(var(--editor-accent));
}
button:disabled {
  opacity: 0.45;
}
.style-row input[type='color'] {
  width: 42px;
  height: 26px;
  border: 0.5px solid rgb(var(--editor-line));
  background: none;
}
</style>
