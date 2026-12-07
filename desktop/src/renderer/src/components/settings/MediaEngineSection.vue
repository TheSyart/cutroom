<script setup lang="ts">
/**
 * Settings › 媒体引擎 — Unified 3-Provider Media Hub (Alibaba DashScope /
 * Volcengine / MiniMax) with strict single-vendor isolation + independent
 * Seed Audio 1.5 All-in-One Audio Studio + local offline Qwen3 toggle.
 */
import { computed, onMounted, ref } from 'vue'
import type { CoreOperationArgs, CoreOperationResult } from '@emperor/core/api'
import { core } from '../../api/http'
import Avatar from '../ui/Avatar.vue'
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
import Field from '../ui/Field.vue'
import Notice from '../ui/Notice.vue'
import Segmented from '../ui/Segmented.vue'
import Select from '../ui/Select.vue'
import Switch from '../ui/Switch.vue'
import TextField from '../ui/TextField.vue'
import type { SelectOption } from '../ui/inputTypes'
import { SettingsCard, SettingsGroup, SettingsRow, SettingsSection } from './ui'
import { refreshAction, useSettingsHeader } from './settingsHeader'

type SuiteConfig = CoreOperationResult<'mediaSuite.getConfig'>
type SuitePatch = CoreOperationArgs<'mediaSuite.saveConfig'>[0]
type VendorId = SuiteConfig['activeProvider']

const VENDOR_OPTIONS = [
  { value: 'aliyun' as const, label: '阿里云百炼' },
  { value: 'volcengine' as const, label: '火山引擎' },
  { value: 'minimax' as const, label: 'MiniMax' },
] as const

const ALIYUN_VIDEO_MODELS: SelectOption<SuiteConfig['aliyun']['videoModel']>[] =
  [
    { value: 'wan2.7-t2v', label: '万相 Wan 2.7 文生视频' },
    { value: 'wan2.7-i2v', label: '万相 Wan 2.7 图生视频' },
    { value: 'wan2.6-t2v', label: '万相 Wan 2.6' },
  ]
const ALIYUN_IMAGE_MODELS: SelectOption<SuiteConfig['aliyun']['imageModel']>[] =
  [
    { value: 'wan2.7-image-pro', label: '万相 Wan 2.7 Image Pro' },
    { value: 'qwen-image-3.0-pro', label: '通义 Qwen-Image 3.0 Pro' },
    { value: 'wanx2.1-t2i-plus', label: '万相 Wanx 2.1 Plus' },
  ]
const ALIYUN_TTS_MODELS: SelectOption<SuiteConfig['aliyun']['ttsModel']>[] = [
  { value: 'cosyvoice-v3.5-plus', label: 'CosyVoice v3.5 Plus（支持复刻）' },
  { value: 'cosyvoice-v3.5-flash', label: 'CosyVoice v3.5 极速版' },
  { value: 'qwen3-tts-flash', label: 'Qwen3-TTS 极速版' },
  { value: 'cosyvoice-v3', label: 'CosyVoice v3 标准版' },
  { value: 'qwen-tts', label: 'Qwen TTS 标准版' },
]

const VOLC_VIDEO_MODELS: SelectOption<
  SuiteConfig['volcengine']['videoModel']
>[] = [
  { value: 'doubao-seedance-2-5-260628', label: 'Seedance 2.5 视频' },
  { value: 'doubao-seedance-2-0-260128', label: 'Seedance 2.0 视频' },
  { value: 'doubao-seedance-2-0-fast-260128', label: 'Seedance 2.0 极速版' },
]
const VOLC_IMAGE_MODELS: SelectOption<
  SuiteConfig['volcengine']['imageModel']
>[] = [
  { value: 'doubao-seedream-4-0-250828', label: 'Seedream 4.0 生图' },
  { value: 'doubao-seedream-3-0-t2i-250415', label: 'Seedream 3.0 生图' },
]
const VOLC_SPEECH_AUTH_OPTIONS = [
  { value: 'app_token' as const, label: 'AppID 与 Token' },
  { value: 'api_key' as const, label: '豆包语音 API Key' },
] as const

const MINIMAX_VIDEO_MODELS: SelectOption<
  SuiteConfig['minimax']['videoModel']
>[] = [
  { value: 'MiniMax-H3', label: 'MiniMax H3 标准版' },
  { value: 'MiniMax-H3-Highspeed', label: 'MiniMax H3 极速版' },
  { value: 'MiniMax-H3-Lite', label: 'MiniMax H3 轻量版' },
]
const MINIMAX_IMAGE_MODELS: SelectOption<
  SuiteConfig['minimax']['imageModel']
>[] = [
  { value: 'MiniMax-H3-Image', label: 'MiniMax H3 生图' },
  { value: 'image-01', label: 'image-01 经典生图' },
]
const MINIMAX_TTS_MODELS: SelectOption<SuiteConfig['minimax']['ttsModel']>[] = [
  { value: 'speech-2.8-hd', label: 'Speech 2.8 高清版' },
  { value: 'speech-2.8-turbo', label: 'Speech 2.8 极速版' },
  { value: 'speech-2.6-hd', label: 'Speech 2.6 高清版' },
  { value: 'speech-2.6-turbo', label: 'Speech 2.6 极速版' },
]

const config = ref<SuiteConfig | null>(null)
const loading = ref(false)
const saving = ref(false)
const notice = ref('')
const error = ref('')
const expanded = ref<VendorId | ''>('volcengine')

const aliyunKeyInput = ref('')
const volcArkKeyInput = ref('')
const volcTokenInput = ref('')
const volcSpeechKeyInput = ref('')
const minimaxKeyInput = ref('')
const seedStandaloneKeyInput = ref('')

const testingSeed = ref(false)
const seedOutcome = ref('')
const seedOutcomeErr = ref(false)

const activeVendorLabel = computed(() => {
  const id = config.value?.activeProvider
  if (id === 'aliyun') return '阿里云百炼'
  if (id === 'minimax') return 'MiniMax'
  return '火山引擎'
})

const routingCells = computed(() => {
  const cfg = config.value
  if (!cfg) return []
  const off = cfg.offlineSpeech
  const v = cfg.activeProvider
  const vName = activeVendorLabel.value
  const videoModel =
    v === 'aliyun'
      ? cfg.aliyun.videoModel
      : v === 'minimax'
        ? cfg.minimax.videoModel
        : cfg.volcengine.videoModel
  const ttsModel = off
    ? 'qwen3-tts-local'
    : v === 'aliyun'
      ? cfg.aliyun.ttsModel
      : v === 'minimax'
        ? cfg.minimax.ttsModel
        : 'doubao-tts-v3'
  const asrModel = off
    ? 'qwen3-asr-local'
    : v === 'aliyun'
      ? cfg.aliyun.asrModel
      : v === 'minimax'
        ? cfg.minimax.asrModel
        : cfg.volcengine.asrResourceId
  return [
    { key: '视频生成', vendor: vName, model: videoModel },
    {
      key: '标准 TTS / 克隆',
      vendor: off ? '本机离线 Qwen3' : vName,
      model: ttsModel,
    },
    {
      key: '语音转写 ASR',
      vendor: off ? '本机离线 Qwen3' : vName,
      model: asrModel,
    },
    {
      key: '独立全能音频',
      vendor: cfg.seedAudio15.enabled ? 'Seed Audio 1.5' : '未启用',
      model: cfg.seedAudio15.enabled ? cfg.seedAudio15.model : '关闭后绝不调用',
    },
  ]
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const next = await core('mediaSuite.getConfig')
    config.value = next
    if (!expanded.value) expanded.value = next.activeProvider
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
}

async function save(patch: SuitePatch, successText?: string) {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    config.value = await core('mediaSuite.saveConfig', patch)
    if (successText) notice.value = successText
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = false
  }
}

function selectActiveVendor(vendor: VendorId) {
  expanded.value = vendor
  const label =
    vendor === 'aliyun'
      ? '阿里云百炼'
      : vendor === 'minimax'
        ? 'MiniMax'
        : '火山引擎'
  void save(
    { activeProvider: vendor },
    `主力媒体厂商已切换为「${label}」，视频、配音、音色复刻与转写均严格归口该家。`,
  )
}

async function saveAliyun() {
  if (!config.value) return
  await save(
    {
      aliyun: {
        ...(aliyunKeyInput.value.trim()
          ? { apiKey: aliyunKeyInput.value.trim() }
          : {}),
        workspaceId: config.value.aliyun.workspaceId,
        videoModel: config.value.aliyun.videoModel,
        imageModel: config.value.aliyun.imageModel,
        ttsModel: config.value.aliyun.ttsModel,
        ttsVoice: config.value.aliyun.ttsVoice,
      },
    },
    '已加密保存阿里云百炼统一凭据与模型配置。',
  )
  aliyunKeyInput.value = ''
}

async function saveVolcengine() {
  if (!config.value) return
  await save(
    {
      volcengine: {
        ...(volcArkKeyInput.value.trim()
          ? { arkApiKey: volcArkKeyInput.value.trim() }
          : {}),
        speechAuthMode: config.value.volcengine.speechAuthMode,
        appId: config.value.volcengine.appId,
        ...(volcTokenInput.value.trim()
          ? { accessToken: volcTokenInput.value.trim() }
          : {}),
        ...(volcSpeechKeyInput.value.trim()
          ? { speechApiKey: volcSpeechKeyInput.value.trim() }
          : {}),
        videoModel: config.value.volcengine.videoModel,
        imageModel: config.value.volcengine.imageModel,
        ttsVoiceType: config.value.volcengine.ttsVoiceType,
        asrResourceId: config.value.volcengine.asrResourceId,
      },
    },
    '已加密保存火山引擎方舟与豆包语音配置。',
  )
  volcArkKeyInput.value = ''
  volcTokenInput.value = ''
  volcSpeechKeyInput.value = ''
}

async function saveMinimax() {
  if (!config.value) return
  await save(
    {
      minimax: {
        ...(minimaxKeyInput.value.trim()
          ? { apiKey: minimaxKeyInput.value.trim() }
          : {}),
        videoModel: config.value.minimax.videoModel,
        imageModel: config.value.minimax.imageModel,
        ttsModel: config.value.minimax.ttsModel,
        ttsVoice: config.value.minimax.ttsVoice,
      },
    },
    '已加密保存 MiniMax 统一凭据与模型配置。',
  )
  minimaxKeyInput.value = ''
}

async function saveSeedAudio() {
  if (!config.value) return
  await save(
    {
      seedAudio15: {
        enabled: config.value.seedAudio15.enabled,
        useVolcArkKey: config.value.seedAudio15.useVolcArkKey,
        ...(seedStandaloneKeyInput.value.trim()
          ? { standaloneArkApiKey: seedStandaloneKeyInput.value.trim() }
          : {}),
        model: config.value.seedAudio15.model,
      },
    },
    '已保存 Seed Audio 1.5 全能音频工作室配置。',
  )
  seedStandaloneKeyInput.value = ''
}

async function testSeedAudio() {
  testingSeed.value = true
  seedOutcome.value = ''
  seedOutcomeErr.value = false
  try {
    const res = await core('mediaSuite.testSeedAudio')
    seedOutcome.value = res.message
    seedOutcomeErr.value = !res.ok
  } catch (cause) {
    seedOutcome.value = cause instanceof Error ? cause.message : String(cause)
    seedOutcomeErr.value = true
  } finally {
    testingSeed.value = false
  }
}

useSettingsHeader({
  actions: () => [
    refreshAction(load, { disabled: loading.value || saving.value }),
  ],
})
onMounted(load)
</script>

<template>
  <SettingsSection
    intro="在一处集中配置阿里云、火山引擎、MiniMax 三家凭据。单选一家为主力后，视频、配音、音色复刻与转写严格归口该家，不跨云串用。"
  >
    <Notice v-if="error" tone="error" :title="error" />
    <p v-if="notice" class="status-ok" role="status">{{ notice }}</p>

    <template v-if="config">
      <SettingsGroup title="当前主力媒体厂商">
        <SettingsRow
          title="主力云厂商（单选隔离）"
          :description="`常规视频、TTS 配音、音色复刻与 ASR 转写严格归口「${activeVendorLabel}」。`"
        >
          <Segmented
            aria-label="主力云厂商"
            :options="VENDOR_OPTIONS"
            :model-value="config.activeProvider"
            @change="(v) => selectActiveVendor(v as VendorId)"
          />
        </SettingsRow>
        <SettingsRow
          title="本机离线语音优先（开源 Qwen3）"
          description="开启后，语音转写（ASR）与基础口播（TTS）在本机离线运行，不消耗云端语音额度。"
        >
          <Switch
            aria-label="本机离线语音优先"
            :model-value="config.offlineSpeech"
            :disabled="saving"
            @update:model-value="
              (offlineSpeech) =>
                save(
                  { offlineSpeech },
                  offlineSpeech
                    ? '已开启本机离线语音优先。'
                    : '已切回云端主力厂商语音。',
                )
            "
          />
        </SettingsRow>
        <div class="routing-strip" data-testid="media-routing-strip">
          <div v-for="cell in routingCells" :key="cell.key" class="route-cell">
            <span class="route-key">{{ cell.key }}</span>
            <strong class="route-vendor">{{ cell.vendor }}</strong>
            <span class="route-model">{{ cell.model }}</span>
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup variant="stack" title="三家媒体厂商统一凭据">
        <!-- Alibaba DashScope -->
        <SettingsCard
          variant="default"
          title="阿里云百炼（DashScope）"
          description="单把 API Key 全覆盖：万相视频 · 万相/Qwen-Image 生图 · CosyVoice 复刻 · Fun-ASR 转写。"
          data-media-vendor="aliyun"
        >
          <template #leading>
            <Avatar
              kind="logo"
              icon-id="dashscope"
              label="阿里云百炼"
              :size="28"
            />
          </template>
          <template #meta>
            <div class="meta-group">
              <Badge
                v-if="config.activeProvider === 'aliyun'"
                tone="ok"
                variant="dot-label"
              >
                当前主力
              </Badge>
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
              <Button
                v-if="config.activeProvider !== 'aliyun'"
                size="sm"
                variant="secondary"
                @click="selectActiveVendor('aliyun')"
              >
                设为主力
              </Button>
              <Button
                size="sm"
                variant="ghost"
                @click="expanded = expanded === 'aliyun' ? '' : 'aliyun'"
              >
                {{ expanded === 'aliyun' ? '收起' : '配置' }}
              </Button>
            </div>
          </template>
          <div v-if="expanded === 'aliyun'" class="card-drawer">
            <div class="form-grid">
              <Field label="DashScope API Key">
                <TextField
                  v-model="aliyunKeyInput"
                  type="password"
                  :placeholder="
                    config.aliyun.hasApiKey
                      ? '留空保持当前 Key'
                      : '输入阿里云百炼 API Key'
                  "
                />
              </Field>
              <Field label="业务空间 ID（可选）">
                <TextField
                  v-model="config.aliyun.workspaceId"
                  monospace
                  placeholder="默认公共地域端点"
                />
              </Field>
              <Field label="视频生成模型">
                <Select
                  :options="ALIYUN_VIDEO_MODELS"
                  :model-value="config.aliyun.videoModel"
                  @update:model-value="
                    (v) =>
                      (config!.aliyun.videoModel =
                        v as SuiteConfig['aliyun']['videoModel'])
                  "
                />
              </Field>
              <Field label="图像生成模型">
                <Select
                  :options="ALIYUN_IMAGE_MODELS"
                  :model-value="config.aliyun.imageModel"
                  @update:model-value="
                    (v) =>
                      (config!.aliyun.imageModel =
                        v as SuiteConfig['aliyun']['imageModel'])
                  "
                />
              </Field>
              <Field label="TTS & 克隆模型">
                <Select
                  :options="ALIYUN_TTS_MODELS"
                  :model-value="config.aliyun.ttsModel"
                  @update:model-value="
                    (v) =>
                      (config!.aliyun.ttsModel =
                        v as SuiteConfig['aliyun']['ttsModel'])
                  "
                />
              </Field>
              <Field label="默认预设音色">
                <TextField
                  v-model="config.aliyun.ttsVoice"
                  placeholder="Cherry"
                />
              </Field>
            </div>
            <div class="action-row">
              <Button
                size="sm"
                variant="primary"
                :loading="saving"
                @click="saveAliyun"
              >
                保存阿里云配置
              </Button>
            </div>
          </div>
        </SettingsCard>

        <!-- Volcengine -->
        <SettingsCard
          variant="default"
          title="火山引擎（方舟 + 豆包语音）"
          description="方舟 Ark Key 管 Seedance 视频、Seedream 生图并自动复用给 Seed Audio 1.5；豆包语音凭据管 ASR 2.0 与低价口播 TTS。"
          data-media-vendor="volcengine"
        >
          <template #leading>
            <Avatar
              kind="logo"
              icon-id="volcengine"
              label="火山引擎"
              :size="28"
            />
          </template>
          <template #meta>
            <div class="meta-group">
              <Badge
                v-if="config.activeProvider === 'volcengine'"
                tone="ok"
                variant="dot-label"
              >
                当前主力
              </Badge>
              <Badge
                :tone="config.volcengine.hasArkApiKey ? 'ok' : 'neutral'"
                variant="dot-label"
              >
                {{
                  config.volcengine.hasArkApiKey
                    ? `Ark (${config.volcengine.arkApiKeyMask})`
                    : '未配置 Ark Key'
                }}
              </Badge>
              <Button
                v-if="config.activeProvider !== 'volcengine'"
                size="sm"
                variant="secondary"
                @click="selectActiveVendor('volcengine')"
              >
                设为主力
              </Button>
              <Button
                size="sm"
                variant="ghost"
                @click="
                  expanded = expanded === 'volcengine' ? '' : 'volcengine'
                "
              >
                {{ expanded === 'volcengine' ? '收起' : '配置' }}
              </Button>
            </div>
          </template>
          <div v-if="expanded === 'volcengine'" class="card-drawer">
            <div class="form-grid">
              <Field label="火山方舟 Ark API Key">
                <TextField
                  v-model="volcArkKeyInput"
                  type="password"
                  :placeholder="
                    config.volcengine.hasArkApiKey
                      ? '留空保持当前 Ark Key'
                      : '输入方舟 Ark API Key'
                  "
                />
              </Field>
              <Field label="视频生成模型（Seedance）">
                <Select
                  :options="VOLC_VIDEO_MODELS"
                  :model-value="config.volcengine.videoModel"
                  @update:model-value="
                    (v) =>
                      (config!.volcengine.videoModel =
                        v as SuiteConfig['volcengine']['videoModel'])
                  "
                />
              </Field>
              <Field label="图像生成模型（Seedream）">
                <Select
                  :options="VOLC_IMAGE_MODELS"
                  :model-value="config.volcengine.imageModel"
                  @update:model-value="
                    (v) =>
                      (config!.volcengine.imageModel =
                        v as SuiteConfig['volcengine']['imageModel'])
                  "
                />
              </Field>
              <Field label="豆包语音鉴权方式（ASR / TTS）">
                <Segmented
                  aria-label="豆包语音鉴权方式"
                  :options="VOLC_SPEECH_AUTH_OPTIONS"
                  :model-value="config.volcengine.speechAuthMode"
                  @change="
                    (v) =>
                      (config!.volcengine.speechAuthMode = v as
                        'app_token' | 'api_key')
                  "
                />
              </Field>
              <template v-if="config.volcengine.speechAuthMode === 'app_token'">
                <Field label="豆包语音 App ID">
                  <TextField
                    v-model="config.volcengine.appId"
                    monospace
                    placeholder="火山语音 App ID"
                  />
                </Field>
                <Field label="豆包语音 Access Token">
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
              </template>
              <template v-else>
                <Field label="豆包语音 API Key（X-Api-Key）">
                  <TextField
                    v-model="volcSpeechKeyInput"
                    type="password"
                    :placeholder="
                      config.volcengine.hasSpeechApiKey
                        ? '留空保持当前语音 Key'
                        : '输入新版豆包语音 API Key'
                    "
                  />
                </Field>
                <Field label="ASR 资源 ID">
                  <TextField
                    v-model="config.volcengine.asrResourceId"
                    monospace
                    placeholder="volc.seedasr.auc"
                  />
                </Field>
              </template>
            </div>
            <div class="action-row">
              <Button
                size="sm"
                variant="primary"
                :loading="saving"
                @click="saveVolcengine"
              >
                保存火山配置
              </Button>
            </div>
          </div>
        </SettingsCard>

        <!-- MiniMax -->
        <SettingsCard
          variant="default"
          title="MiniMax 开放平台"
          description="单把 API Key 全覆盖：H3 视频 · H3 Image 生图 · Speech 2.8 & 即时克隆 · ASR 1.0 转写。"
          data-media-vendor="minimax"
        >
          <template #leading>
            <Avatar kind="logo" icon-id="minimax" label="MiniMax" :size="28" />
          </template>
          <template #meta>
            <div class="meta-group">
              <Badge
                v-if="config.activeProvider === 'minimax'"
                tone="ok"
                variant="dot-label"
              >
                当前主力
              </Badge>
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
              <Button
                v-if="config.activeProvider !== 'minimax'"
                size="sm"
                variant="secondary"
                @click="selectActiveVendor('minimax')"
              >
                设为主力
              </Button>
              <Button
                size="sm"
                variant="ghost"
                @click="expanded = expanded === 'minimax' ? '' : 'minimax'"
              >
                {{ expanded === 'minimax' ? '收起' : '配置' }}
              </Button>
            </div>
          </template>
          <div v-if="expanded === 'minimax'" class="card-drawer">
            <div class="form-grid">
              <Field label="MiniMax API Key">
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
              <Field label="视频生成模型">
                <Select
                  :options="MINIMAX_VIDEO_MODELS"
                  :model-value="config.minimax.videoModel"
                  @update:model-value="
                    (v) =>
                      (config!.minimax.videoModel =
                        v as SuiteConfig['minimax']['videoModel'])
                  "
                />
              </Field>
              <Field label="图像生成模型">
                <Select
                  :options="MINIMAX_IMAGE_MODELS"
                  :model-value="config.minimax.imageModel"
                  @update:model-value="
                    (v) =>
                      (config!.minimax.imageModel =
                        v as SuiteConfig['minimax']['imageModel'])
                  "
                />
              </Field>
              <Field label="TTS & 音色克隆模型">
                <Select
                  :options="MINIMAX_TTS_MODELS"
                  :model-value="config.minimax.ttsModel"
                  @update:model-value="
                    (v) =>
                      (config!.minimax.ttsModel =
                        v as SuiteConfig['minimax']['ttsModel'])
                  "
                />
              </Field>
            </div>
            <div class="action-row">
              <Button
                size="sm"
                variant="primary"
                :loading="saving"
                @click="saveMinimax"
              >
                保存 MiniMax 配置
              </Button>
            </div>
          </div>
        </SettingsCard>
      </SettingsGroup>

      <!-- Independent Seed Audio 1.5 Studio -->
      <SettingsGroup
        variant="stack"
        title="独立全能音频工作室 · Seed Audio 1.5"
      >
        <SettingsCard
          variant="default"
          title="火山方舟 Seed Audio 1.5（100% 全能力独立开关）"
          description="与当前主力云厂商解耦：覆盖文生音效/表演台词（¥1/分）、多参考零样本克隆与贴画拟音（¥6/分）、30 语种视频翻配（¥4/分）、6 轨语义分轨（¥0.35/分/轨）及字幕回传。"
          data-testid="seed-audio-studio-card"
        >
          <template #leading>
            <Avatar
              kind="logo"
              icon-id="volcengine"
              label="Seed Audio 1.5"
              :size="28"
            />
          </template>
          <template #meta>
            <div class="meta-group">
              <Badge
                :tone="
                  config.seedAudio15.enabled &&
                  config.seedAudio15.hasEffectiveKey
                    ? 'ok'
                    : 'neutral'
                "
                variant="dot-label"
              >
                {{
                  config.seedAudio15.enabled
                    ? config.seedAudio15.hasEffectiveKey
                      ? `已启用 (${config.seedAudio15.effectiveKeyMask})`
                      : '缺少 Ark Key'
                    : '已关闭'
                }}
              </Badge>
              <Switch
                aria-label="启用 Seed Audio 1.5 全能音频工作室"
                :model-value="config.seedAudio15.enabled"
                :disabled="saving"
                @update:model-value="
                  (enabled) =>
                    save(
                      { seedAudio15: { enabled } },
                      enabled
                        ? '已启用 Seed Audio 1.5 全能音频工作室。'
                        : '已关闭 Seed Audio 1.5，Agent 不会调用。',
                    )
                "
              />
            </div>
          </template>

          <div class="card-drawer">
            <div class="form-grid">
              <Field label="复用火山引擎 Ark API Key">
                <Switch
                  aria-label="复用火山引擎 Ark API Key"
                  :model-value="config.seedAudio15.useVolcArkKey"
                  :disabled="saving"
                  @update:model-value="
                    (useVolcArkKey) => save({ seedAudio15: { useVolcArkKey } })
                  "
                />
              </Field>
              <Field label="Seed Audio 模型 ID">
                <TextField
                  v-model="config.seedAudio15.model"
                  monospace
                  placeholder="doubao-seed-audio-1-5-261128"
                />
              </Field>
              <Field
                v-if="!config.seedAudio15.useVolcArkKey"
                label="独立方舟 Ark API Key"
              >
                <TextField
                  v-model="seedStandaloneKeyInput"
                  type="password"
                  :placeholder="
                    config.seedAudio15.hasStandaloneKey
                      ? '留空保持当前独立 Key'
                      : '输入独立 Ark API Key'
                  "
                />
              </Field>
            </div>
            <div class="action-row">
              <Button
                size="sm"
                variant="primary"
                :loading="saving"
                @click="saveSeedAudio"
              >
                保存设置
              </Button>
              <Button
                size="sm"
                variant="secondary"
                :disabled="
                  !config.seedAudio15.enabled ||
                  !config.seedAudio15.hasEffectiveKey
                "
                :loading="testingSeed"
                @click="testSeedAudio"
              >
                生成测试确认音
              </Button>
            </div>
            <p
              v-if="seedOutcome"
              class="outcome-line"
              :class="{ 'is-error': seedOutcomeErr }"
              role="status"
            >
              {{ seedOutcome }}
            </p>
          </div>
        </SettingsCard>
      </SettingsGroup>
    </template>
  </SettingsSection>
</template>

<style scoped>
.status-ok {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--ok));
}

.meta-group {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.routing-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-2);
  padding: var(--space-3);
  border-top: 0.5px solid var(--stroke-1);
  background: rgb(var(--surface-raised));
}

.route-cell {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  padding: var(--space-2) var(--space-2-5);
  border-radius: var(--radius-row);
  background: rgb(var(--surface-base));
  border: 0.5px solid var(--stroke-1);
  min-width: 0;
}

.route-key {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
}

.route-vendor {
  font-size: var(--fs-xs);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.route-model {
  font-size: var(--fs-xxs);
  font-family: var(--font-mono);
  color: rgb(var(--text-3));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
