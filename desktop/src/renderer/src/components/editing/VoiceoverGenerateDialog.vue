<script setup lang="ts">
/** Generate TTS narration/voiceover via Alibaba Cloud Qwen3-TTS or local Qwen3-TTS and insert onto the timeline. */
import { computed, ref, watch } from 'vue'
import { Loader2, Volume2 } from 'lucide-vue-next'
import type { CoreOperationResult } from '@emperor/core/api'
import Button from '../ui/Button.vue'
import Modal from '../ui/Modal.vue'
import Select from '../ui/Select.vue'
import Switch from '../ui/Switch.vue'
import TextArea from '../ui/TextArea.vue'
import TextField from '../ui/TextField.vue'
import Badge from '../ui/Badge.vue'
import { core } from '../../api/http'
import { useSettingsRoute } from '../settings/useSettingsRoute'
import { useEditingWorkspace } from './editingStore'

type AnalysisStatus = CoreOperationResult<'videoProject.analysisStatus'>

const open = defineModel<boolean>('open', { default: false })
const workspace = useEditingWorkspace()
const settings = useSettingsRoute()

const status = ref<AnalysisStatus | null>(null)
const checking = ref(false)
const text = ref('')
const voice = ref('')
const instruct = ref('')
const insertAtPlayhead = ref(true)
const addSubtitle = ref(true)
const busy = ref(false)
const previewing = ref(false)
const previewUrl = ref('')
const error = ref('')

const ttsProviderLabel = computed(() =>
  status.value?.ttsProvider === 'qwen-local-tts'
    ? '本地开源 Qwen3-TTS'
    : '阿里云 Qwen3-TTS',
)
const voiceOptions = computed(() => {
  const provider = status.value?.ttsProvider ?? 'aliyun-qwen-tts'
  const list = (status.value?.voices ?? []).filter((item) =>
    item.providers.includes(provider),
  )
  return list.map((item) => ({ value: item.id, label: item.label }))
})
const selectedVoice = computed({
  get: () => {
    const options = voiceOptions.value
    if (voice.value && options.some((o) => o.value === voice.value))
      return voice.value
    if (
      status.value?.ttsVoice &&
      options.some((o) => o.value === status.value?.ttsVoice)
    )
      return status.value.ttsVoice
    return options[0]?.value ?? ''
  },
  set: (value: string) => {
    voice.value = value
  },
})

async function loadStatus(): Promise<void> {
  checking.value = true
  error.value = ''
  try {
    status.value = await core('videoProject.analysisStatus')
    const options = voiceOptions.value
    if (
      !voice.value ||
      !options.some((option) => option.value === voice.value)
    ) {
      const configuredValid =
        status.value.ttsVoice &&
        options.some((option) => option.value === status.value?.ttsVoice)
          ? status.value.ttsVoice
          : ''
      voice.value = configuredValid || options[0]?.value || ''
    }
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '无法读取语音设置。'
  } finally {
    checking.value = false
  }
}

watch(
  open,
  (visible) => {
    if (visible) {
      previewUrl.value = ''
      error.value = ''
      void loadStatus()
    }
  },
  { immediate: true },
)

async function preview(): Promise<void> {
  const content = text.value.trim()
  if (!content || previewing.value || busy.value || !status.value?.ttsReady)
    return
  previewing.value = true
  error.value = ''
  try {
    const sample = await core('videoProject.previewTts', {
      text: content.slice(0, 120),
      voice: selectedVoice.value,
      language: status.value.language,
      ...(instruct.value.trim() ? { instruct: instruct.value.trim() } : {}),
    })
    previewUrl.value = sample.url
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    previewing.value = false
  }
}

async function generate(): Promise<void> {
  const content = text.value.trim()
  if (
    !content ||
    busy.value ||
    !workspace.state.sessionId ||
    !status.value?.ttsReady
  )
    return
  const origin =
    typeof workspace.captureProject === 'function'
      ? workspace.captureProject()
      : null
  const targetSessionId = origin?.sessionId ?? workspace.state.sessionId
  if (!targetSessionId) return
  const isStillCurrent = () =>
    origin && typeof workspace.isCurrent === 'function'
      ? workspace.isCurrent(origin)
      : workspace.state.sessionId === targetSessionId
  busy.value = true
  error.value = ''
  try {
    await core('videoProject.generateVoiceover', {
      sessionId: targetSessionId,
      expectedRevision: origin?.revision ?? workspace.state.project?.revision,
      text: content,
      ...(selectedVoice.value ? { voice: selectedVoice.value } : {}),
      language: status.value.language,
      ...(instruct.value.trim() ? { instruct: instruct.value.trim() } : {}),
      ...(insertAtPlayhead.value
        ? { insertAtTime: Math.max(0, workspace.state.playhead) }
        : {}),
      addSubtitle: insertAtPlayhead.value && addSubtitle.value,
    })
    if (!isStillCurrent()) return
    await workspace.refreshFromDisk(targetSessionId)
    text.value = ''
    previewUrl.value = ''
    open.value = false
  } catch (cause) {
    if (isStillCurrent())
      error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    busy.value = false
  }
}

function openSpeechSettings(): void {
  open.value = false
  settings.openSettings('media')
}
</script>

<template>
  <Modal v-model:open="open" title="生成 AI 配音" :width="480">
    <div class="voiceover-form">
      <div class="engine-bar">
        <span class="engine-label">{{ ttsProviderLabel }}</span>
        <Badge
          :tone="status?.ttsReady ? 'ok' : 'warn'"
          variant="dot-label"
          data-testid="voiceover-engine-status"
        >
          {{ checking ? '检查中…' : status?.ttsReady ? '已就绪' : '未就绪' }}
        </Badge>
      </div>

      <div v-if="status && !status.ttsReady" class="setup-banner" role="status">
        <span>
          {{
            status.ttsProvider === 'qwen-local-tts'
              ? '尚未安装本地开源 Qwen3-TTS 模型，请前往「媒体与语音」一键安装。'
              : '尚未配置阿里云北京地域 API Key，请前往「媒体与语音」完成配置。'
          }}
        </span>
        <Button size="sm" variant="secondary" @click="openSpeechSettings">
          打开语音设置
        </Button>
      </div>

      <label class="field-block">
        <span>配音文案</span>
        <TextArea
          v-model="text"
          :rows="4"
          placeholder="输入旁白或口播台词，例如：欢迎来到今天的城市漫步 Vlog…"
          data-testid="voiceover-text-input"
          :disabled="busy"
        />
      </label>

      <div class="field-grid">
        <label class="field-block">
          <span>音色</span>
          <Select
            v-model="selectedVoice"
            :options="voiceOptions"
            :disabled="busy || !voiceOptions.length"
            data-testid="voiceover-voice-select"
          />
        </label>
        <label class="field-block">
          <span>语气指令（可选）</span>
          <TextField
            v-model="instruct"
            placeholder="如：轻松自然、略带兴奋"
            :disabled="busy"
            data-testid="voiceover-instruct-input"
          />
        </label>
      </div>

      <div class="switch-row">
        <span>生成后自动插入到当前播放头音轨</span>
        <Switch
          v-model="insertAtPlayhead"
          aria-label="生成后自动插入到当前播放头音轨"
          :disabled="busy"
        />
      </div>
      <div v-if="insertAtPlayhead" class="switch-row">
        <span>同步生成对应字幕条</span>
        <Switch
          v-model="addSubtitle"
          aria-label="同步生成对应字幕条"
          :disabled="busy"
        />
      </div>

      <div v-if="previewUrl" class="preview-box">
        <audio :src="previewUrl" controls autoplay />
      </div>

      <p v-if="error" role="alert" class="form-error">{{ error }}</p>
    </div>

    <template #footer>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-testid="voiceover-preview-btn"
        :disabled="busy || previewing || !text.trim() || !status?.ttsReady"
        @click="preview"
      >
        <Loader2 v-if="previewing" :size="14" class="spin" aria-hidden="true" />
        <Volume2 v-else :size="14" aria-hidden="true" />
        {{ previewing ? '试听合成中…' : '试听' }}
      </Button>
      <Button
        type="button"
        variant="secondary"
        :disabled="busy"
        @click="open = false"
      >
        取消
      </Button>
      <Button
        type="button"
        data-testid="voiceover-generate-btn"
        :disabled="busy || !text.trim() || !status?.ttsReady"
        @click="generate"
      >
        {{ busy ? '正在生成配音…' : '生成并加入工程' }}
      </Button>
    </template>
  </Modal>
</template>

<style scoped>
.voiceover-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.engine-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--r-sm);
  background: rgb(var(--editor-panel-raised));
  font-size: var(--fs-xxs);
}
.engine-label {
  color: rgb(var(--editor-text));
  font-weight: var(--weight-medium);
}
.setup-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2-5) var(--space-3);
  border: 0.5px solid rgb(var(--warn) / 0.35);
  border-radius: var(--r-sm);
  background: rgb(var(--warn-soft));
  color: rgb(var(--text-1));
  font-size: var(--fs-xxs);
}
.field-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxs);
}
.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2-5);
}
.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: rgb(var(--text-1));
  font-size: var(--fs-xxs);
}
.preview-box audio {
  width: 100%;
  height: 32px;
}
.form-error {
  margin: 0;
  color: rgb(var(--error));
  font-size: var(--fs-xxs);
}
.spin {
  animation: voiceover-spin 1s linear infinite;
}
@keyframes voiceover-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
