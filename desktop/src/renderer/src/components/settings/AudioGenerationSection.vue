<script setup lang="ts">
/**
 * Settings › 音频 — Standalone capability plumbing for Alibaba DashScope
 * Qwen-TTS / CosyVoice and ByteDance VolcEngine Doubao TTS v3 / Seed Audio 1.5.
 * Intentionally NOT integrated into Cutroom Agent.
 */
import { onMounted, ref } from 'vue'
import {
  getAudioGenConfig,
  saveAudioGenConfig,
  testAudioGen,
} from '../../api/model'
import type {
  AudioGenConfigPublic,
  AudioGenProviderId,
  AudioGenTestOutcome,
} from '../../types'
import Avatar from '../ui/Avatar.vue'
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
import Field from '../ui/Field.vue'
import Notice from '../ui/Notice.vue'
import Segmented from '../ui/Segmented.vue'
import Select from '../ui/Select.vue'
import TextField from '../ui/TextField.vue'
import type { SelectOption } from '../ui/inputTypes'
import { SettingsCard, SettingsGroup, SettingsSection } from './ui'

const ALIYUN_MODELS: SelectOption<AudioGenConfigPublic['aliyun']['model']>[] = [
  { value: 'qwen-tts', label: 'Qwen TTS 标准版' },
  { value: 'qwen3-tts-flash', label: 'Qwen3 TTS 极速版' },
  { value: 'cosyvoice-v3', label: 'CosyVoice v3' },
]

const VOLC_MODES = [
  { value: 'doubao_tts_v3', label: '豆包语音 v3' },
  { value: 'seed_audio_1_5', label: 'Seed Audio 1.5' },
] as const

const config = ref<AudioGenConfigPublic | null>(null)
const aliyunKeyInput = ref('')
const volcTokenInput = ref('')
const volcArkKeyInput = ref('')
const sampleText = ref('你好，这是 Cutroom 音频合成通道试听测试。')
const saving = ref<Record<string, boolean>>({})
const testing = ref<Record<string, boolean>>({})
const outcomes = ref<Partial<Record<AudioGenProviderId, AudioGenTestOutcome>>>(
  {},
)
const notice = ref('')
const errorText = ref('')

async function load() {
  errorText.value = ''
  try {
    config.value = await getAudioGenConfig()
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  }
}

async function saveAliyun() {
  if (!config.value) return
  saving.value = { ...saving.value, aliyun: true }
  notice.value = ''
  errorText.value = ''
  try {
    config.value = await saveAudioGenConfig({
      aliyun: {
        ...(aliyunKeyInput.value.trim()
          ? { apiKey: aliyunKeyInput.value.trim() }
          : {}),
        model: config.value.aliyun.model,
        voice: config.value.aliyun.voice,
      },
    })
    aliyunKeyInput.value = ''
    notice.value = '已保存阿里云百炼 TTS 通道配置。'
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = { ...saving.value, aliyun: false }
  }
}

async function saveVolc() {
  if (!config.value) return
  saving.value = { ...saving.value, volc: true }
  notice.value = ''
  errorText.value = ''
  try {
    config.value = await saveAudioGenConfig({
      volcengine: {
        mode: config.value.volcengine.mode,
        appId: config.value.volcengine.appId,
        ...(volcTokenInput.value.trim()
          ? { accessToken: volcTokenInput.value.trim() }
          : {}),
        voiceType: config.value.volcengine.voiceType,
        ...(volcArkKeyInput.value.trim()
          ? { arkApiKey: volcArkKeyInput.value.trim() }
          : {}),
        seedAudioModel: config.value.volcengine.seedAudioModel,
      },
    })
    volcTokenInput.value = ''
    volcArkKeyInput.value = ''
    notice.value = '已保存火山引擎音频通道配置。'
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = { ...saving.value, volc: false }
  }
}

async function runTest(provider: AudioGenProviderId) {
  testing.value = { ...testing.value, [provider]: true }
  errorText.value = ''
  try {
    const res = await testAudioGen({ provider, text: sampleText.value })
    outcomes.value = { ...outcomes.value, [provider]: res }
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    testing.value = { ...testing.value, [provider]: false }
  }
}

onMounted(load)
</script>

<template>
  <SettingsSection
    intro="独立打通语音合成调用验证（阿里云百炼 Qwen-TTS / CosyVoice 与火山引擎豆包语音 v3 / Seed Audio 1.5）。此通道当前不接入 Cutroom Agent。"
  >
    <Notice tone="info" title="独立能力通道 · 暂不融入 Agent">
      支持单 Key 快捷接入（阿里云百炼推荐首选）与火山引擎豆包语音 v3 / Seed Audio 1.5 合成验证。
    </Notice>
    <p v-if="notice" class="status-ok" role="status">{{ notice }}</p>
    <Notice v-if="errorText" tone="error" :title="errorText" />

    <SettingsGroup v-if="config" variant="stack" title="音频合成接口">
      <SettingsCard
        variant="default"
        title="阿里云百炼 TTS（推荐首选）"
        description="单 DashScope API Key 即可调用 qwen-tts / qwen3-tts-flash / cosyvoice-v3。"
      >
        <template #leading>
          <Avatar kind="logo" icon-id="dashscope" label="DashScope" :size="28" />
        </template>
        <template #meta>
          <Badge
            :tone="config.aliyun.hasApiKey ? 'ok' : 'neutral'"
            variant="dot-label"
          >
            {{
              config.aliyun.hasApiKey
                ? `已配置 (${config.aliyun.apiKeyMask})`
                : '未配置 Key'
            }}
          </Badge>
        </template>

        <div class="card-drawer">
          <div class="form-grid">
            <Field label="DashScope API Key">
              <TextField
                v-model="aliyunKeyInput"
                type="password"
                :placeholder="
                  config.aliyun.hasApiKey
                    ? '留空保持当前 Key'
                    : '输入百炼 API Key'
                "
              />
            </Field>
            <Field label="模型">
              <Select
                :options="ALIYUN_MODELS"
                :model-value="config.aliyun.model"
                @update:model-value="
                  (v) =>
                    (config!.aliyun.model = v as typeof config.aliyun.model)
                "
              />
            </Field>
            <Field label="音色">
              <TextField v-model="config.aliyun.voice" placeholder="Cherry" />
            </Field>
          </div>
          <div class="action-row">
            <Button
              size="sm"
              variant="primary"
              :loading="Boolean(saving.aliyun)"
              @click="saveAliyun"
            >
              保存配置
            </Button>
            <Button
              size="sm"
              variant="secondary"
              :disabled="!config.aliyun.hasApiKey"
              :loading="Boolean(testing.aliyun_dashscope_tts)"
              @click="runTest('aliyun_dashscope_tts')"
            >
              试听合成测试
            </Button>
          </div>
          <p
            v-if="outcomes.aliyun_dashscope_tts"
            class="outcome-line"
            :class="{ 'is-error': !outcomes.aliyun_dashscope_tts.ok }"
          >
            {{ outcomes.aliyun_dashscope_tts.message }}
          </p>
        </div>
      </SettingsCard>

      <SettingsCard
        variant="default"
        title="火山引擎 · 豆包语音 / Seed Audio 1.5"
        description="支持豆包语音 v3 流式 HTTP 合成与火山方舟 Seed Audio 1.5 接口。"
      >
        <template #leading>
          <Avatar
            kind="logo"
            icon-id="volcengine"
            label="VolcEngine"
            :size="28"
          />
        </template>
        <template #meta>
          <Badge
            :tone="
              config.volcengine.mode === 'doubao_tts_v3'
                ? config.volcengine.hasAccessToken
                  ? 'ok'
                  : 'neutral'
                : config.volcengine.hasArkApiKey
                  ? 'ok'
                  : 'neutral'
            "
            variant="dot-label"
          >
            {{
              config.volcengine.mode === 'doubao_tts_v3'
                ? config.volcengine.hasAccessToken
                  ? '豆包 v3 已配置'
                  : '未配置凭据'
                : config.volcengine.hasArkApiKey
                  ? 'Seed Audio 已配置'
                  : '未配置 Ark Key'
            }}
          </Badge>
        </template>

        <div class="card-drawer">
          <Field label="调用模式">
            <Segmented
              aria-label="火山音频调用模式"
              :options="VOLC_MODES"
              :model-value="config.volcengine.mode"
              @change="
                (v) =>
                  (config!.volcengine.mode = v as
                    | 'doubao_tts_v3'
                    | 'seed_audio_1_5')
              "
            />
          </Field>

          <div
            v-if="config.volcengine.mode === 'doubao_tts_v3'"
            class="form-grid"
          >
            <Field label="App ID">
              <TextField
                v-model="config.volcengine.appId"
                placeholder="火山语音 App ID"
              />
            </Field>
            <Field label="Access Token">
              <TextField
                v-model="volcTokenInput"
                type="password"
                :placeholder="
                  config.volcengine.hasAccessToken
                    ? '留空保持当前 Token'
                    : '输入 Access Token'
                "
              />
            </Field>
            <Field label="音色标识">
              <TextField
                v-model="config.volcengine.voiceType"
                monospace
                placeholder="zh_female_tianmeixiaoyuan_moon_bigtts"
              />
            </Field>
          </div>

          <div v-else class="form-grid">
            <Field label="Ark API Key">
              <TextField
                v-model="volcArkKeyInput"
                type="password"
                :placeholder="
                  config.volcengine.hasArkApiKey
                    ? '留空保持当前 Key'
                    : '输入火山方舟 Ark API Key'
                "
              />
            </Field>
            <Field label="Seed Audio 模型 / 接入点">
              <TextField
                v-model="config.volcengine.seedAudioModel"
                monospace
                placeholder="doubao-seed-audio-1-5"
              />
            </Field>
          </div>

          <div class="action-row">
            <Button
              size="sm"
              variant="primary"
              :loading="Boolean(saving.volc)"
              @click="saveVolc"
            >
              保存配置
            </Button>
            <Button
              size="sm"
              variant="secondary"
              :disabled="
                config.volcengine.mode === 'doubao_tts_v3'
                  ? !config.volcengine.hasAccessToken || !config.volcengine.appId
                  : !config.volcengine.hasArkApiKey
              "
              :loading="
                Boolean(
                  testing[
                    config.volcengine.mode === 'doubao_tts_v3'
                      ? 'volcengine_doubao_tts'
                      : 'volcengine_seed_audio'
                  ],
                )
              "
              @click="
                runTest(
                  config.volcengine.mode === 'doubao_tts_v3'
                    ? 'volcengine_doubao_tts'
                    : 'volcengine_seed_audio',
                )
              "
            >
              试听合成测试
            </Button>
          </div>
          <p
            v-if="
              outcomes[
                config.volcengine.mode === 'doubao_tts_v3'
                  ? 'volcengine_doubao_tts'
                  : 'volcengine_seed_audio'
              ]
            "
            class="outcome-line"
            :class="{
              'is-error':
                !outcomes[
                  config.volcengine.mode === 'doubao_tts_v3'
                    ? 'volcengine_doubao_tts'
                    : 'volcengine_seed_audio'
                ]!.ok,
            }"
          >
            {{
              outcomes[
                config.volcengine.mode === 'doubao_tts_v3'
                  ? 'volcengine_doubao_tts'
                  : 'volcengine_seed_audio'
              ]!.message
            }}
          </p>
        </div>
      </SettingsCard>
    </SettingsGroup>
  </SettingsSection>
</template>

<style scoped>
.status-ok {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--ok));
}

.card-drawer {
  display: grid;
  gap: var(--space-3);
  padding-top: var(--space-3);
  border-top: 0.5px solid var(--stroke-1);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2-5);
}

.action-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.outcome-line {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--ok));
}

.outcome-line.is-error {
  color: rgb(var(--error));
}
</style>
