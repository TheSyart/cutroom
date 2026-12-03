<script setup lang="ts">
/**
 * Settings › 生视频 — Standalone capability plumbing for MiniMax H3 and
 * VolcEngine Ark Seedance. Intentionally NOT integrated into Cutroom Agent.
 */
import { onMounted, ref } from 'vue'
import {
  getVideoGenConfig,
  saveVideoGenConfig,
  testVideoGen,
} from '../../api/model'
import type {
  VideoGenConfigPublic,
  VideoGenProviderId,
  VideoGenTestOutcome,
} from '../../types'
import Avatar from '../ui/Avatar.vue'
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
import Field from '../ui/Field.vue'
import Notice from '../ui/Notice.vue'
import Select from '../ui/Select.vue'
import Switch from '../ui/Switch.vue'
import TextField from '../ui/TextField.vue'
import type { SelectOption } from '../ui/inputTypes'
import { SettingsCard, SettingsGroup, SettingsSection } from './ui'

const MINIMAX_MODELS: SelectOption<VideoGenConfigPublic['minimax']['model']>[] =
  [
    { value: 'MiniMax-H3', label: 'MiniMax H3 标准版' },
    { value: 'MiniMax-H3-Highspeed', label: 'MiniMax H3 极速版' },
    { value: 'MiniMax-H3-Lite', label: 'MiniMax H3 轻量版' },
  ]
const MINIMAX_RESOLUTIONS: SelectOption<'768P' | '2K'>[] = [
  { value: '768P', label: '768P' },
  { value: '2K', label: '2K' },
]
const SEEDANCE_MODELS: SelectOption<
  VideoGenConfigPublic['seedance']['model']
>[] = [
  { value: 'doubao-seedance-2-5-260628', label: 'Seedance 2.5' },
  { value: 'doubao-seedance-2-0-260128', label: 'Seedance 2.0' },
  { value: 'doubao-seedance-2-0-fast-260128', label: 'Seedance 2.0 Fast' },
]
const SEEDANCE_RATIOS: SelectOption<'16:9' | '9:16' | '1:1'>[] = [
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: '1:1', label: '1:1' },
]

const config = ref<VideoGenConfigPublic | null>(null)
const minimaxKeyInput = ref('')
const seedanceKeyInput = ref('')
const testPrompt = ref('暖金色夕阳洒在海面，缓慢推镜，电影质感。')
const saving = ref<Record<string, boolean>>({})
const testing = ref<Record<string, boolean>>({})
const outcomes = ref<Partial<Record<VideoGenProviderId, VideoGenTestOutcome>>>(
  {},
)
const notice = ref('')
const errorText = ref('')

async function load() {
  errorText.value = ''
  try {
    config.value = await getVideoGenConfig()
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  }
}

async function saveMinimax() {
  if (!config.value) return
  saving.value = { ...saving.value, minimax: true }
  notice.value = ''
  errorText.value = ''
  try {
    config.value = await saveVideoGenConfig({
      minimax: {
        ...(minimaxKeyInput.value.trim()
          ? { apiKey: minimaxKeyInput.value.trim() }
          : {}),
        model: config.value.minimax.model,
        resolution: config.value.minimax.resolution,
        duration: config.value.minimax.duration,
        generateAudio: config.value.minimax.generateAudio,
      },
    })
    minimaxKeyInput.value = ''
    notice.value = '已保存 MiniMax H3 生视频通道配置。'
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = { ...saving.value, minimax: false }
  }
}

async function saveSeedance() {
  if (!config.value) return
  saving.value = { ...saving.value, seedance: true }
  notice.value = ''
  errorText.value = ''
  try {
    config.value = await saveVideoGenConfig({
      seedance: {
        ...(seedanceKeyInput.value.trim()
          ? { apiKey: seedanceKeyInput.value.trim() }
          : {}),
        model: config.value.seedance.model,
        ratio: config.value.seedance.ratio,
        duration: config.value.seedance.duration,
      },
    })
    seedanceKeyInput.value = ''
    notice.value = '已保存火山方舟 Seedance 生视频通道配置。'
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = { ...saving.value, seedance: false }
  }
}

async function runTest(provider: VideoGenProviderId) {
  testing.value = { ...testing.value, [provider]: true }
  errorText.value = ''
  try {
    const res = await testVideoGen({
      provider,
      prompt: testPrompt.value,
      pollOnce: true,
    })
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
    intro="独立打通生视频接口调用验证（MiniMax H3 与火山方舟 Seedance）。此通道当前不接入 Cutroom Agent。"
  >
    <Notice tone="info" title="独立能力通道 · 暂不融入 Agent">
      用于提前配置凭据并验证生视频异步提交与状态轮询链路，后续版本再按需接入剪辑 Agent。
    </Notice>
    <p v-if="notice" class="status-ok" role="status">{{ notice }}</p>
    <Notice v-if="errorText" tone="error" :title="errorText" />

    <SettingsGroup v-if="config" variant="stack" title="生视频接口">
      <SettingsCard
        variant="default"
        title="MiniMax H3"
        description="异步提交与查询接口：api.minimaxi.com/v1/video_generation"
      >
        <template #leading>
          <Avatar kind="logo" icon-id="minimax" label="MiniMax" :size="28" />
        </template>
        <template #meta>
          <Badge
            :tone="config.minimax.hasApiKey ? 'ok' : 'neutral'"
            variant="dot-label"
          >
            {{
              config.minimax.hasApiKey
                ? `已配置 (${config.minimax.apiKeyMask})`
                : '未配置 Key'
            }}
          </Badge>
        </template>

        <div class="card-drawer">
          <div class="form-grid">
            <Field label="API Key">
              <TextField
                v-model="minimaxKeyInput"
                type="password"
                :placeholder="
                  config.minimax.hasApiKey
                    ? '留空保持当前 Key'
                    : '输入 MiniMax API Key'
                "
              />
            </Field>
            <Field label="模型">
              <Select
                :options="MINIMAX_MODELS"
                :model-value="config.minimax.model"
                @update:model-value="
                  (v) => (config!.minimax.model = v as typeof config.minimax.model)
                "
              />
            </Field>
            <Field label="分辨率">
              <Select
                :options="MINIMAX_RESOLUTIONS"
                :model-value="config.minimax.resolution"
                @update:model-value="
                  (v) => (config!.minimax.resolution = v as '768P' | '2K')
                "
              />
            </Field>
            <Field label="同步生成音频">
              <Switch
                :model-value="config.minimax.generateAudio"
                @update:model-value="(v) => (config!.minimax.generateAudio = v)"
              />
            </Field>
          </div>
          <div class="action-row">
            <Button
              size="sm"
              variant="primary"
              :loading="Boolean(saving.minimax)"
              @click="saveMinimax"
            >
              保存配置
            </Button>
            <Button
              size="sm"
              variant="secondary"
              :disabled="!config.minimax.hasApiKey"
              :loading="Boolean(testing.minimax_h3)"
              @click="runTest('minimax_h3')"
            >
              测试提交任务
            </Button>
          </div>
          <p
            v-if="outcomes.minimax_h3"
            class="outcome-line"
            :class="{ 'is-error': !outcomes.minimax_h3.ok }"
          >
            {{ outcomes.minimax_h3.message }}
          </p>
        </div>
      </SettingsCard>

      <SettingsCard
        variant="default"
        title="火山方舟 Seedance"
        description="异步提交与查询接口：ark.cn-beijing.volces.com/api/v3/contents/generations/tasks"
      >
        <template #leading>
          <Avatar
            kind="logo"
            icon-id="volcengine"
            label="Seedance"
            :size="28"
          />
        </template>
        <template #meta>
          <Badge
            :tone="config.seedance.hasApiKey ? 'ok' : 'neutral'"
            variant="dot-label"
          >
            {{
              config.seedance.hasApiKey
                ? `已配置 (${config.seedance.apiKeyMask})`
                : '未配置 Ark Key'
            }}
          </Badge>
        </template>

        <div class="card-drawer">
          <div class="form-grid">
            <Field label="Ark API Key">
              <TextField
                v-model="seedanceKeyInput"
                type="password"
                :placeholder="
                  config.seedance.hasApiKey
                    ? '留空保持当前 Key'
                    : '输入火山方舟 Ark API Key'
                "
              />
            </Field>
            <Field label="模型">
              <Select
                :options="SEEDANCE_MODELS"
                :model-value="config.seedance.model"
                @update:model-value="
                  (v) =>
                    (config!.seedance.model = v as typeof config.seedance.model)
                "
              />
            </Field>
            <Field label="画幅比例">
              <Select
                :options="SEEDANCE_RATIOS"
                :model-value="config.seedance.ratio"
                @update:model-value="
                  (v) => (config!.seedance.ratio = v as '16:9' | '9:16' | '1:1')
                "
              />
            </Field>
          </div>
          <div class="action-row">
            <Button
              size="sm"
              variant="primary"
              :loading="Boolean(saving.seedance)"
              @click="saveSeedance"
            >
              保存配置
            </Button>
            <Button
              size="sm"
              variant="secondary"
              :disabled="!config.seedance.hasApiKey"
              :loading="Boolean(testing.volcengine_seedance)"
              @click="runTest('volcengine_seedance')"
            >
              测试提交任务
            </Button>
          </div>
          <p
            v-if="outcomes.volcengine_seedance"
            class="outcome-line"
            :class="{ 'is-error': !outcomes.volcengine_seedance.ok }"
          >
            {{ outcomes.volcengine_seedance.message }}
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
