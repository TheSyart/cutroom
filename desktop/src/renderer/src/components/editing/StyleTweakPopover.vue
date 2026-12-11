<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AtSign,
  Check,
  Image as ImageIcon,
  Sparkles,
  Type,
} from 'lucide-vue-next'
import {
  CAPTION_STYLE_PRESETS,
  matchCaptionPresetId,
  type CaptionPresetId,
  type FilmStructureCoverSummary,
} from '@emperor/core/editing'
import Button from '../ui/Button.vue'
import Popover from '../ui/Popover.vue'
import { elementOf } from '../ui/elementOf'
import { useEditingWorkspace } from './editingStore'
import { core } from '../../api/http'

const props = defineProps<{
  covers?: readonly FilmStructureCoverSummary[]
  coverUrls?: ReadonlyMap<string, string>
  disabled?: boolean
}>()

const emit = defineEmits<{
  'cover-chat': []
  'open-cover': [cover: FilmStructureCoverSummary]
}>()

const workspace = useEditingWorkspace()
const open = ref(false)
const busy = ref(false)
const anchor = ref<HTMLElement | null>(null)

const currentPresetId = computed<CaptionPresetId | null>(() =>
  matchCaptionPresetId(workspace.displayProject.value?.captionStyle),
)

const activePresetLabel = computed(() => {
  const id = currentPresetId.value
  if (!id) return '自定义'
  return CAPTION_STYLE_PRESETS.find((item) => item.id === id)?.name ?? '字幕'
})

const isReadOnly = computed(() => Boolean(workspace.readOnly?.value))

async function selectCaptionPreset(presetId: CaptionPresetId): Promise<void> {
  if (props.disabled || isReadOnly.value || busy.value) return
  busy.value = true
  try {
    await workspace.mutate({
      type: 'setCaptionStyle',
      preset: presetId,
    })
  } finally {
    busy.value = false
  }
}

async function selectMainCover(
  cover: FilmStructureCoverSummary,
): Promise<void> {
  const sessionId = workspace.state.sessionId
  const projectId = workspace.state.project?.projectId
  if (
    !sessionId ||
    !projectId ||
    props.disabled ||
    isReadOnly.value ||
    busy.value
  )
    return
  if (cover.primary) {
    emit('open-cover', cover)
    return
  }
  busy.value = true
  try {
    await core('videoCover.setMain', {
      sessionId,
      projectId,
      setId: cover.setId,
      variantId: cover.variantId,
    })
    await workspace.refreshFromDisk(sessionId)
  } catch {
    emit('open-cover', cover)
  } finally {
    busy.value = false
  }
}

function requestCoverRedraw(): void {
  open.value = false
  emit('cover-chat')
}
</script>

<template>
  <span class="style-tweak-anchor">
    <Button
      :ref="(el) => (anchor = elementOf(el))"
      size="sm"
      variant="ghost"
      class="style-tweak-trigger"
      :class="{ 'is-active': open }"
      :disabled="disabled || isReadOnly"
      aria-haspopup="dialog"
      :aria-expanded="open"
      data-testid="style-tweak-trigger"
      @click="open = !open"
    >
      <Sparkles :size="12" aria-hidden="true" />
      <span>样式微调</span>
      <span class="trigger-pill">{{ activePresetLabel }}</span>
    </Button>
  </span>

  <Popover
    v-model:open="open"
    :anchor="anchor"
    :width="340"
    placement="bottom"
    align="end"
    :padded="false"
    label="字幕排版与封面微调"
  >
    <div class="tweak-shell" data-testid="style-tweak-panel">
      <section class="tweak-section">
        <header class="section-head">
          <span class="section-title">
            <Type :size="14" aria-hidden="true" />
            字幕排版预设
          </span>
          <span class="section-hint">一键生效 · 支持撤销</span>
        </header>
        <div class="preset-grid" role="radiogroup" aria-label="字幕排版预设">
          <Button
            v-for="preset in CAPTION_STYLE_PRESETS"
            :key="preset.id"
            variant="ghost"
            size="sm"
            :glass="false"
            class="preset-card"
            :class="{ 'is-active': currentPresetId === preset.id }"
            :disabled="disabled || isReadOnly || busy"
            role="radio"
            :aria-checked="currentPresetId === preset.id"
            :data-caption-preset="preset.id"
            @click="selectCaptionPreset(preset.id)"
          >
            <span class="preset-preview" :data-preset="preset.id">
              <span class="preset-sample">字幕样例</span>
            </span>
            <span class="preset-meta">
              <span class="preset-name">
                <span>{{ preset.name }}</span>
                <Check
                  v-if="currentPresetId === preset.id"
                  :size="12"
                  class="preset-check"
                  aria-hidden="true"
                />
              </span>
              <span class="preset-desc">{{ preset.description }}</span>
            </span>
          </Button>
        </div>
      </section>

      <section class="tweak-section has-divider">
        <header class="section-head">
          <span class="section-title">
            <ImageIcon :size="14" aria-hidden="true" />
            封面方案
          </span>
          <span v-if="covers?.length" class="section-hint"
            >{{ covers.length }} 张可选</span
          >
        </header>

        <div v-if="covers?.length" class="cover-strip">
          <Button
            v-for="cov in covers.slice(0, 4)"
            :key="cov.variantId"
            variant="ghost"
            size="sm"
            :glass="false"
            class="cover-option"
            :class="{ 'is-primary': cov.primary }"
            :disabled="busy"
            :data-cover-variant="cov.variantId"
            @click="selectMainCover(cov)"
          >
            <img
              v-if="coverUrls?.get(cov.assetId)"
              class="cover-thumb"
              :src="coverUrls.get(cov.assetId)"
              :alt="cov.title || cov.aspectRatio"
            />
            <span v-else class="cover-placeholder">{{ cov.aspectRatio }}</span>
            <span v-if="cov.primary" class="cover-badge">主封面</span>
          </Button>
        </div>
        <p v-else class="empty-cover-hint">
          暂无封面方案，可随时让 Agent 按当前视频画面生成多版封面。
        </p>

        <Button
          size="sm"
          variant="secondary"
          class="redraw-btn"
          data-testid="style-tweak-cover-chat"
          @click="requestCoverRedraw"
        >
          <AtSign :size="12" aria-hidden="true" />
          让 Agent 重绘或微调封面
        </Button>
      </section>
    </div>
  </Popover>
</template>

<style scoped>
.style-tweak-anchor {
  display: inline-flex;
}

.style-tweak-trigger {
  gap: var(--space-1);
}

.trigger-pill {
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-raised));
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
  line-height: 1.5;
}

.tweak-shell {
  display: flex;
  flex-direction: column;
  padding: var(--space-3);
  gap: var(--space-3);
}

.tweak-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.tweak-section.has-divider {
  padding-top: var(--space-2-5);
  border-top: 0.5px solid var(--stroke-1);
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.section-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.section-hint {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}

.ds-button.preset-card {
  height: auto;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  padding: var(--space-2);
  gap: var(--space-1-5);
  border-radius: var(--r-md);
  border: 0.5px solid var(--stroke-1);
  background: rgb(var(--surface-raised));
  white-space: normal;
  text-align: left;
}

.ds-button.preset-card.is-active {
  border-color: rgb(var(--editor-accent));
  background: var(--surface-active);
}

.preset-preview {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 40px;
  padding: var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--editor-canvas));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  overflow: hidden;
}

.preset-sample {
  font-size: var(--fs-xxs);
  line-height: 1.2;
  color: rgb(var(--text-1));
}

.preset-preview[data-preset='minimal_white'] .preset-sample {
  font-weight: var(--weight-medium);
}

.preset-preview[data-preset='dark_card'] .preset-sample {
  padding: 2px var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-overlay));
  box-shadow: inset 0 0 0 0.5px var(--stroke-2);
}

.preset-preview[data-preset='word_highlight'] .preset-sample {
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  text-decoration: underline;
  text-decoration-color: rgb(var(--ai-live));
  text-underline-offset: 2px;
}

.preset-preview[data-preset='cinema_bilingual'] .preset-sample {
  padding: 1px var(--space-1-5);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-raised) / 0.85);
  font-size: var(--fs-xxxs);
  letter-spacing: 0.04em;
}

.preset-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.preset-name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1);
  font-size: var(--fs-xxs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.preset-check {
  color: rgb(var(--editor-accent));
  flex: none;
}

.preset-desc {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
  line-height: 1.35;
  white-space: normal;
}

.cover-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-1-5);
}

.cover-option {
  position: relative;
  height: 74px;
  padding: 0;
  border-radius: var(--r-sm);
  border: 0.5px solid var(--stroke-1);
  overflow: hidden;
  background: rgb(var(--surface-raised));
}

.cover-option.is-primary {
  border-color: rgb(var(--editor-accent));
}

.cover-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  font-size: var(--fs-xxxs);
  color: rgb(var(--text-3));
}

.cover-badge {
  position: absolute;
  right: var(--space-1);
  bottom: var(--space-1);
  padding: 0 var(--space-1-5);
  border-radius: var(--r-full);
  background: rgb(var(--surface-overlay) / 0.9);
  color: rgb(var(--text-1));
  box-shadow: inset 0 0 0 0.5px var(--stroke-1);
  font-size: var(--fs-xxxs);
}

.empty-cover-hint {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
  line-height: 1.45;
}

.redraw-btn {
  width: 100%;
  justify-content: center;
}
</style>
