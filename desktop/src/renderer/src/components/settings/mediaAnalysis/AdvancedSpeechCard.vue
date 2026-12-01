<script setup lang="ts">
/** Expandable DS-02 SettingsCard for optional mix-and-match engines, Fun-ASR hotwords, and binary path overrides. */
import { computed, ref } from 'vue'
import { Select, SettingsCard, SettingsRow, TextArea, TextField } from '../ui'
import Button from '../../ui/Button.vue'

const props = defineProps<{
  asrProvider: string
  ttsProvider: string
  usesAnyQwenLocal: boolean
  hotwords: string
  savedHotwords: string
  ffmpegPath: string
  localPythonPath: string
  loading: boolean
}>()

const emit = defineEmits<{
  selectAsr: [value: 'fun-asr' | 'qwen-local']
  selectTts: [value: 'aliyun-qwen-tts' | 'qwen-local-tts']
  'update:hotwords': [value: string]
  saveHotwords: []
  saveFfmpegPath: [value: string | undefined]
  saveLocalPythonPath: [value: string | undefined]
}>()

const open = ref(false)
const asrOptions = [
  { value: 'fun-asr', label: '阿里云 Fun-ASR' },
  { value: 'qwen-local', label: '本地开源 Qwen3-ASR' },
]
const ttsOptions = [
  { value: 'aliyun-qwen-tts', label: '阿里云 Qwen3-TTS' },
  { value: 'qwen-local-tts', label: '本地开源 Qwen3-TTS' },
]
const cloudAsr = computed(() => props.asrProvider === 'fun-asr')
const effectiveAsrValue = computed(() =>
  props.asrProvider === 'qwen-local' ? 'qwen-local' : 'fun-asr',
)
</script>

<template>
  <SettingsCard
    v-model:open="open"
    expandable
    title="高级选项"
    description="云端/本地引擎混搭、Fun-ASR 专有名词热词与路径覆盖"
    data-testid="speech-advanced-card"
  >
    <SettingsRow
      title="独立指定转写（ASR）引擎"
      label-for="analysis-advanced-asr"
      description="需要「云端转写 + 本地配音」等混搭组合时可单独调整。"
    >
      <Select
        id="analysis-advanced-asr"
        :model-value="effectiveAsrValue"
        :options="asrOptions"
        :disabled="loading"
        @update:model-value="
          (value) =>
            value && emit('selectAsr', value as 'fun-asr' | 'qwen-local')
        "
      />
    </SettingsRow>
    <SettingsRow
      title="独立指定配音（TTS）引擎"
      label-for="analysis-advanced-tts"
    >
      <Select
        id="analysis-advanced-tts"
        :model-value="ttsProvider"
        :options="ttsOptions"
        :disabled="loading"
        @update:model-value="
          (value) =>
            value &&
            emit('selectTts', value as 'aliyun-qwen-tts' | 'qwen-local-tts')
        "
      />
    </SettingsRow>
    <SettingsRow
      v-if="cloudAsr"
      title="Fun-ASR 热词列表"
      label-for="analysis-fun-asr-hotwords"
      description="每行一个词，或用逗号分隔；专有名词可显著提升识别准确率。"
      layout="stacked"
    >
      <TextArea
        id="analysis-fun-asr-hotwords"
        :model-value="hotwords"
        :rows="4"
        :disabled="loading"
        placeholder="Cutroom&#10;人名或品牌词"
        @update:model-value="(value) => emit('update:hotwords', value)"
      />
      <template #below>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          :disabled="loading || hotwords === savedHotwords"
          @click="emit('saveHotwords')"
        >
          保存热词
        </Button>
      </template>
    </SettingsRow>
    <SettingsRow title="ffmpeg 路径" layout="stacked">
      <TextField
        :disabled="loading"
        :model-value="ffmpegPath"
        placeholder="留空则自动查找"
        @change="
          (event: Event) =>
            emit(
              'saveFfmpegPath',
              (event.target as HTMLInputElement).value.trim() || undefined,
            )
        "
      />
    </SettingsRow>
    <SettingsRow
      v-if="usesAnyQwenLocal"
      title="本地语音 Python 路径（可选）"
      layout="stacked"
    >
      <TextField
        :disabled="loading"
        :model-value="localPythonPath"
        placeholder="留空则使用应用托管虚拟环境"
        @change="
          (event: Event) =>
            emit(
              'saveLocalPythonPath',
              (event.target as HTMLInputElement).value.trim() || undefined,
            )
        "
      />
    </SettingsRow>
  </SettingsCard>
</template>
