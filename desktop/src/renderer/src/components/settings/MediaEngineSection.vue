<script setup lang="ts">
/**
 * Settings › 媒体引擎 — Dual-Cloud Media Hub (Alibaba Cloud Bailian + Volcengine)
 * with 3 clean tabs: 云凭据 | 图像与视频 | 音频与转写.
 * Zero MiniMax, zero local offline speech engines.
 */
import { computed, onMounted, ref } from 'vue'
import type {
  CoreOperationArgs,
  CoreOperationResult,
  GeneratedResource,
} from '@emperor/core/api'
import { core } from '../../api/http'
import { useEditingWorkspace } from '../editing/editingStore'
import Avatar from '../ui/Avatar.vue'
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
import { providePlainFields } from '../ui/fieldContext'
import Field from '../ui/Field.vue'
import Notice from '../ui/Notice.vue'
import Segmented from '../ui/Segmented.vue'
import Select from '../ui/Select.vue'
import Switch from '../ui/Switch.vue'
import TextArea from '../ui/TextArea.vue'
import TextField from '../ui/TextField.vue'
import type { SelectOption } from '../ui/inputTypes'
import { SettingsCard, SettingsGroup, SettingsRow, SettingsSection } from './ui'
import { refreshAction, useSettingsHeader } from './settingsHeader'

type SuiteConfig = CoreOperationResult<'mediaSuite.getConfig'>
type SuitePatch = CoreOperationArgs<'mediaSuite.saveConfig'>[0]
type ImageConfig = CoreOperationResult<'imageGeneration.getConfig'>
type AnalysisConfig = CoreOperationResult<'videoProject.getAnalysisConfig'>
type MediaTab = 'creds' | 'visual' | 'audio'

providePlainFields()

const workspace = useEditingWorkspace()
const activeTab = ref<MediaTab>('creds')

const TAB_OPTIONS = [
  { value: 'creds' as const, label: '云凭据' },
  { value: 'visual' as const, label: '图像与视频' },
  { value: 'audio' as const, label: '音频与转写' },
]

const ALIYUN_REGION_OPTIONS: SelectOption<SuiteConfig['aliyun']['region']>[] = [
  { value: 'cn-beijing', label: '华北2（北京 · cn-beijing）' },
  { value: 'ap-southeast-1', label: '新加坡（ap-southeast-1）' },
]

const ALIYUN_IMAGE_MODELS: SelectOption<SuiteConfig['aliyun']['imageModel']>[] =
  [
    {
      value: 'qwen-image-3.0-pro',
      label: 'Qwen-Image-3.0-Pro（强文字与海报）',
    },
    { value: 'qwen-image-3.0', label: 'Qwen-Image-3.0（标准版）' },
    { value: 'wan2.7-image-pro', label: '万相 Wan 2.7 Image Pro' },
    { value: 'wanx2.1-t2i-plus', label: '万相 Wanx 2.1 Plus' },
  ]

const VOLC_IMAGE_MODELS: SelectOption<
  SuiteConfig['volcengine']['imageModel']
>[] = [
  {
    value: 'doubao-seedream-5-5',
    label: 'Doubao-Seedream-5.5（261028 · 支持 RGBA 透明底）',
  },
  {
    value: 'doubao-seedream-5-0-pro',
    label: 'Doubao-Seedream-5.0-pro（交互精编）',
  },
  {
    value: 'doubao-seedream-5-0-flash',
    label: 'Doubao-Seedream-5.0-flash（极速）',
  },
  {
    value: 'doubao-seedream-4-0-250828',
    label: 'Doubao-Seedream-4.0（兼容版）',
  },
]

const ALIYUN_VIDEO_MODELS: SelectOption<SuiteConfig['aliyun']['videoModel']>[] =
  [
    { value: 'wan3.0-video', label: 'wan3.0-video（万相 3.0 标准版 · 30s）' },
    {
      value: 'wan3.0-video-prime',
      label: 'wan3.0-video-prime（万相 3.0 优速版）',
    },
    { value: 'happywan', label: 'happywan（HappyWan 全能参考 · 45s）' },
    { value: 'happywan-prime', label: 'happywan-prime（HappyWan 优速版）' },
    { value: 'wan2.7-t2v', label: '万相 Wan 2.7 文生视频' },
    { value: 'wan2.7-i2v', label: '万相 Wan 2.7 图生视频' },
  ]

const VOLC_VIDEO_MODELS: SelectOption<
  SuiteConfig['volcengine']['videoModel']
>[] = [
  {
    value: 'doubao-seedance-2-5',
    label: 'Doubao-Seedance-2.5（260628 · 30s 长叙事旗舰）',
  },
  {
    value: 'doubao-seedance-2-5-flash',
    label: 'Doubao-Seedance-2.5-flash（261115 · 极速低成本）',
  },
  {
    value: 'doubao-seedance-2-0',
    label: 'Doubao-Seedance-2.0（经典稳态）',
  },
  {
    value: 'doubao-seedance-2-5-260628',
    label: 'Doubao-Seedance-2.5-260628（指定版本）',
  },
]

const IMAGE_STRATEGY_OPTIONS: SelectOption<
  NonNullable<ImageConfig['preferredProvider']>
>[] = [
  { value: 'auto', label: '自动：ACP 原生优先 · 失败顺延云端' },
  { value: 'gpt_subscription', label: '手动指定 · Codex（ACP 原生）' },
  { value: 'gemini_subscription', label: '手动指定 · Antigravity（ACP 原生）' },
  { value: 'grok_subscription', label: '手动指定 · Grok（ACP 原生）' },
  { value: 'volcengine_image', label: '手动指定 · 火山引擎（Seedream）' },
  { value: 'aliyun_image', label: '手动指定 · 阿里云百炼（千问图像）' },
]

const IMAGE_QUALITY_OPTIONS = [
  { value: 'standard' as const, label: '标准（速度优先）' },
  { value: 'high' as const, label: '高清（封面与排版）' },
]

const VOLC_SPEECH_AUTH_OPTIONS = [
  { value: 'api_key' as const, label: '豆包语音 API Key' },
  { value: 'app_token' as const, label: '旧版 AppID 与 Token' },
]

const ASR_LANGUAGE_OPTIONS: SelectOption<'zh' | 'auto' | 'en'>[] = [
  { value: 'zh', label: '中文优先（支持中英混读）' },
  { value: 'auto', label: '自动识别语种' },
  { value: 'en', label: '英文优先' },
]

const config = ref<SuiteConfig | null>(null)
const imageConfig = ref<ImageConfig | null>(null)
const analysisConfig = ref<AnalysisConfig | null>(null)
const voices = ref<GeneratedResource[]>([])

const loading = ref(false)
const saving = ref(false)
const notice = ref('')
const error = ref('')

const aliyunKeyInput = ref('')
const volcArkKeyInput = ref('')
const volcTokenInput = ref('')
const volcSpeechKeyInput = ref('')
const seedStandaloneKeyInput = ref('')
const hotwordsInput = ref('')

const testingTarget = ref<
  '' | 'aliyun' | 'volcengine_ark' | 'volcengine_speech' | 'seed' | 'image'
>('')
const connResult = ref<Record<string, { ok: boolean; message: string }>>({})
const imageTestThumb = ref('')

const aliyunReady = computed(() => Boolean(config.value?.aliyun.hasApiKey))
const volcArkReady = computed(() =>
  Boolean(config.value?.volcengine.hasArkApiKey),
)
const volcSpeechReady = computed(() => {
  const v = config.value?.volcengine
  if (!v) return false
  return v.speechAuthMode === 'api_key'
    ? v.hasSpeechApiKey
    : Boolean(v.appId && v.hasAccessToken)
})

const voiceSelectOptions = computed<SelectOption<string>[]>(() => [
  { value: '', label: '未指定（由 Agent 按需选择）' },
  ...voices.value.map((v) => ({
    value: v.id,
    label: v.name,
  })),
])

const selectedVoice = computed(() =>
  voices.value.find((v) => v.id === config.value?.defaultVoiceResourceId),
)

const routingCells = computed(() => {
  const cfg = config.value
  const img = imageConfig.value
  if (!cfg) return []
  const pref = img?.preferredProvider ?? 'auto'
  const imgVendor =
    pref === 'auto'
      ? 'ACP 原生优先'
      : pref === 'volcengine_image'
        ? '火山引擎'
        : pref === 'aliyun_image'
          ? '阿里云百炼'
          : 'ACP 指定'
  const imgModel =
    pref === 'volcengine_image'
      ? cfg.volcengine.imageModel
      : pref === 'aliyun_image'
        ? cfg.aliyun.imageModel
        : pref === 'auto'
          ? 'ACP → 云端'
          : pref
  const vidAli = cfg.routing.videoProvider === 'aliyun'
  const ttsAli = cfg.routing.ttsProvider === 'aliyun'
  const asrAli = cfg.routing.asrProvider === 'aliyun'
  return [
    { key: '生图路由', vendor: imgVendor, model: imgModel },
    {
      key: '视频生成',
      vendor: vidAli ? '阿里云百炼' : '火山引擎',
      model: vidAli ? cfg.aliyun.videoModel : cfg.volcengine.videoModel,
    },
    {
      key: '口播配音',
      vendor: ttsAli ? '阿里云百炼' : '火山复刻 2.0',
      model: ttsAli ? cfg.aliyun.ttsModel : 'seed-icl-2.0',
    },
    {
      key: '音效与音乐',
      vendor: cfg.seedAudio15.enabled ? 'Seed Audio 1.5' : '已关闭',
      model: cfg.seedAudio15.enabled ? cfg.seedAudio15.model : '不调用',
    },
    {
      key: '视频转写',
      vendor: asrAli ? '阿里云百炼' : '火山引擎',
      model: asrAli ? cfg.aliyun.asrModel : cfg.volcengine.asrResourceId,
    },
  ]
})

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const [suiteRes, imgRes, analysisRes, voiceRes] = await Promise.all([
      core('mediaSuite.getConfig'),
      core('imageGeneration.getConfig').catch(() => null),
      core('videoProject.getAnalysisConfig').catch(() => null),
      core('resourceLibrary.search', {
        kind: 'voice',
        availability: 'listed',
      }).catch(() => [] as GeneratedResource[]),
    ])
    config.value = suiteRes
    imageConfig.value = imgRes
    analysisConfig.value = analysisRes
    hotwordsInput.value = (analysisRes?.funAsrHotwords ?? []).join('\n')
    voices.value = voiceRes
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
}

async function saveSuite(
  patch: SuitePatch,
  successText?: string,
): Promise<void> {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    config.value = await core('mediaSuite.saveConfig', patch)
    imageConfig.value = await core('imageGeneration.getConfig').catch(
      () => imageConfig.value,
    )
    if (successText) notice.value = successText
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = false
  }
}

async function saveAliyunCreds(): Promise<void> {
  if (!config.value) return
  await saveSuite(
    {
      aliyun: {
        ...(aliyunKeyInput.value.trim()
          ? { apiKey: aliyunKeyInput.value.trim() }
          : {}),
        workspaceId: config.value.aliyun.workspaceId,
        region: config.value.aliyun.region,
      },
    },
    '已加密保存阿里云百炼凭据与地域配置。',
  )
  aliyunKeyInput.value = ''
}

async function saveVolcCreds(): Promise<void> {
  if (!config.value) return
  await saveSuite(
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
      },
    },
    '已加密保存火山方舟与豆包语音双凭据。',
  )
  volcArkKeyInput.value = ''
  volcTokenInput.value = ''
  volcSpeechKeyInput.value = ''
}

async function runConnectionTest(
  target: 'aliyun' | 'volcengine_ark' | 'volcengine_speech',
): Promise<void> {
  testingTarget.value = target
  error.value = ''
  try {
    const res = await core('mediaSuite.testConnection', { target })
    connResult.value = {
      ...connResult.value,
      [target]: { ok: res.ok, message: res.message },
    }
  } catch (cause) {
    connResult.value = {
      ...connResult.value,
      [target]: {
        ok: false,
        message: cause instanceof Error ? cause.message : String(cause),
      },
    }
  } finally {
    testingTarget.value = ''
  }
}

async function updateImagePref(
  patch: CoreOperationArgs<'imageGeneration.setConfig'>[0],
): Promise<void> {
  saving.value = true
  error.value = ''
  try {
    imageConfig.value = await core('imageGeneration.setConfig', patch)
    notice.value = '已更新生图路由偏好。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = false
  }
}

async function testImageGen(): Promise<void> {
  testingTarget.value = 'image'
  error.value = ''
  imageTestThumb.value = ''
  try {
    const sessionId = workspace.state.project
      ? workspace.state.sessionId
      : undefined
    const res = sessionId
      ? await core('imageGeneration.test', { sessionId })
      : await core('imageGeneration.test')
    imageTestThumb.value = `data:${res.thumbnail.mimeType};base64,${res.thumbnail.data}`
    notice.value = `测试生图完成（${res.provider} · ${res.width}×${res.height}）。`
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    testingTarget.value = ''
  }
}

async function saveSeedAudio(): Promise<void> {
  if (!config.value) return
  await saveSuite(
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
    '已保存 Seed Audio 1.5 配置。',
  )
  seedStandaloneKeyInput.value = ''
}

async function testSeedAudio(): Promise<void> {
  testingTarget.value = 'seed'
  error.value = ''
  try {
    const res = await core('mediaSuite.testSeedAudio')
    connResult.value = {
      ...connResult.value,
      seed: { ok: res.ok, message: res.message },
    }
  } catch (cause) {
    connResult.value = {
      ...connResult.value,
      seed: {
        ok: false,
        message: cause instanceof Error ? cause.message : String(cause),
      },
    }
  } finally {
    testingTarget.value = ''
  }
}

async function saveAsrPreferences(): Promise<void> {
  saving.value = true
  error.value = ''
  try {
    const hotwords = [
      ...new Set(
        hotwordsInput.value
          .split(/[,，\n]/)
          .map((w) => w.trim())
          .filter(Boolean),
      ),
    ]
    analysisConfig.value = await core('videoProject.setAnalysisConfig', {
      language: analysisConfig.value?.language ?? 'zh',
      funAsrHotwords: hotwords,
    })
    notice.value = '已保存转写语言与专业热词表（双云 ASR 共用）。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = false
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
    intro="双云媒体中枢（仅保留 ACP + 阿里云百炼 + 火山引擎；已移除 MiniMax 与本机离线语音包）。凭据填一次即可赋能各条能力管线，支持跨云自由混搭。"
  >
    <div class="tab-bar">
      <Segmented v-model="activeTab" :options="TAB_OPTIONS" />
    </div>

    <Notice v-if="error" tone="error" :title="error" />
    <p v-if="notice" class="status-ok" role="status">{{ notice }}</p>

    <template v-if="config">
      <!-- ==================== TAB 1: 云凭据 ==================== -->
      <template v-if="activeTab === 'creds'">
        <div class="routing-strip">
          <div v-for="cell in routingCells" :key="cell.key" class="route-cell">
            <span class="route-key">{{ cell.key }}</span>
            <span class="route-vendor">{{ cell.vendor }}</span>
            <span class="route-model" :title="cell.model">{{
              cell.model
            }}</span>
          </div>
        </div>

        <SettingsGroup label="阿里云百炼（DashScope / MaaS）">
          <SettingsCard expandable compact title="阿里云百炼统一凭据">
            <template #leading>
              <Avatar kind="initials" name="阿" :size="24" />
            </template>
            <template #meta
              ><Badge>{{ aliyunReady ? '已配置' : '未配置' }}</Badge></template
            >
            <p class="engine-description">
              1 把 API Key + Workspace ID 通管北京地域千问图像 3.0、万相 3.0
              视频、Qwen-Audio 3.1 配音与录音转写。
            </p>
            <div class="meta-group">
              <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                {{
                  aliyunReady
                    ? `已加密 · ${config.aliyun.apiKeyMask}`
                    : '未配置'
                }}
              </Badge>
              <Button
                size="sm"
                variant="secondary"
                :disabled="!aliyunReady"
                :loading="testingTarget === 'aliyun'"
                @click="runConnectionTest('aliyun')"
              >
                测活
              </Button>
              <Button
                size="sm"
                variant="primary"
                :loading="saving"
                @click="saveAliyunCreds"
              >
                保存
              </Button>
            </div>
            <div class="card-drawer">
              <div class="form-grid-3">
                <Field label="API Key（按量）">
                  <TextField
                    v-model="aliyunKeyInput"
                    type="password"
                    :placeholder="
                      aliyunReady ? '已保存（留空保持不变）' : '输入 sk-...'
                    "
                  />
                </Field>
                <Field label="Workspace ID（新版 maas 必填）">
                  <TextField
                    :model-value="config.aliyun.workspaceId"
                    placeholder="例如 llm-xxxx"
                    @update:model-value="
                      (v) => (config!.aliyun.workspaceId = v)
                    "
                  />
                </Field>
                <Field label="地域">
                  <Select
                    :model-value="config.aliyun.region"
                    :options="ALIYUN_REGION_OPTIONS"
                    @update:model-value="
                      (v) =>
                        (config!.aliyun.region =
                          v as SuiteConfig['aliyun']['region'])
                    "
                  />
                </Field>
              </div>
              <div class="cap-row">
                <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                  千问图像 3.0 Pro
                </Badge>
                <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                  万相 3.0 / HappyWan
                </Badge>
                <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                  千问语音 Qwen-Audio 3.1 TTS Plus
                </Badge>
                <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                  千问转写 Qwen-Audio 3.1 ASR Filetrans
                </Badge>
              </div>
              <p
                v-if="connResult.aliyun"
                class="outcome-line"
                :class="{ 'is-error': !connResult.aliyun.ok }"
              >
                {{ connResult.aliyun.message }}
              </p>
            </div>
          </SettingsCard>
        </SettingsGroup>

        <SettingsGroup label="火山引擎（方舟 + 豆包语音双凭据分区）">
          <SettingsCard expandable compact title="火山引擎双凭据">
            <template #leading>
              <Avatar kind="initials" name="火" :size="24" />
            </template>
            <template #meta
              ><Badge>{{
                volcArkReady ? '方舟已配置' : '方舟未配置'
              }}</Badge></template
            >
            <p class="engine-description">
              方舟 Ark Key 与豆包语音 OpenSpeech Key
              属于两套独立鉴权体系，分区录入避免混淆。
            </p>
            <Button
              size="sm"
              variant="primary"
              :loading="saving"
              @click="saveVolcCreds"
            >
              保存全部
            </Button>
            <div class="card-drawer">
              <div class="form-grid">
                <div class="sub-box">
                  <div class="sub-box-head">
                    <div>
                      <strong class="sub-title">① 火山方舟 Ark Key</strong>
                      <p class="sub-hint">
                        方舟接口 ark.cn-beijing.volces.com/api/v3
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      :disabled="!volcArkReady"
                      :loading="testingTarget === 'volcengine_ark'"
                      @click="runConnectionTest('volcengine_ark')"
                    >
                      测活
                    </Button>
                  </div>
                  <Field
                    :label="
                      volcArkReady
                        ? `Ark API Key（${config.volcengine.arkApiKeyMask}）`
                        : 'Ark API Key'
                    "
                  >
                    <TextField
                      v-model="volcArkKeyInput"
                      type="password"
                      :placeholder="
                        volcArkReady
                          ? '已保存（留空保持不变）'
                          : '输入火山方舟 Ark Key'
                      "
                    />
                  </Field>
                  <div class="cap-row">
                    <Badge :tone="volcArkReady ? 'ok' : 'neutral'">
                      豆包图像 Seedream 5.5
                    </Badge>
                    <Badge :tone="volcArkReady ? 'ok' : 'neutral'">
                      Seedance 2.5
                    </Badge>
                    <Badge :tone="volcArkReady ? 'ok' : 'neutral'">
                      Seed Audio 1.5
                    </Badge>
                  </div>
                  <p
                    v-if="connResult.volcengine_ark"
                    class="outcome-line"
                    :class="{ 'is-error': !connResult.volcengine_ark.ok }"
                  >
                    {{ connResult.volcengine_ark.message }}
                  </p>
                </div>

                <div class="sub-box">
                  <div class="sub-box-head">
                    <div>
                      <strong class="sub-title"
                        >② 豆包语音 OpenSpeech Key</strong
                      >
                      <p class="sub-hint">
                        语音接口 openspeech.bytedance.com/api/v3
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      :disabled="!volcSpeechReady"
                      :loading="testingTarget === 'volcengine_speech'"
                      @click="runConnectionTest('volcengine_speech')"
                    >
                      测活
                    </Button>
                  </div>
                  <Segmented
                    :model-value="config.volcengine.speechAuthMode"
                    :options="VOLC_SPEECH_AUTH_OPTIONS"
                    @update:model-value="
                      (v) =>
                        (config!.volcengine.speechAuthMode = v as
                          'api_key' | 'app_token')
                    "
                  />
                  <Field
                    v-if="config.volcengine.speechAuthMode === 'api_key'"
                    :label="
                      config.volcengine.hasSpeechApiKey
                        ? `豆包语音 API Key（${config.volcengine.speechApiKeyMask}）`
                        : '豆包语音 API Key（X-Api-Key）'
                    "
                  >
                    <TextField
                      v-model="volcSpeechKeyInput"
                      type="password"
                      :placeholder="
                        config.volcengine.hasSpeechApiKey
                          ? '已保存（留空保持不变）'
                          : '输入豆包语音 X-Api-Key'
                      "
                    />
                  </Field>
                  <div v-else class="form-grid">
                    <Field label="应用 AppID">
                      <TextField
                        :model-value="config.volcengine.appId"
                        placeholder="控制台 AppID"
                        @update:model-value="
                          (v) => (config!.volcengine.appId = v)
                        "
                      />
                    </Field>
                    <Field label="Access Token">
                      <TextField
                        v-model="volcTokenInput"
                        type="password"
                        :placeholder="
                          config.volcengine.hasAccessToken
                            ? '留空保持不变'
                            : '输入 Access Token'
                        "
                      />
                    </Field>
                  </div>
                  <div class="cap-row">
                    <Badge :tone="volcSpeechReady ? 'ok' : 'neutral'">
                      豆包声音复刻 2.0
                    </Badge>
                    <Badge :tone="volcSpeechReady ? 'ok' : 'neutral'">
                      豆包录音识别 2.0
                    </Badge>
                  </div>
                  <p
                    v-if="connResult.volcengine_speech"
                    class="outcome-line"
                    :class="{ 'is-error': !connResult.volcengine_speech.ok }"
                  >
                    {{ connResult.volcengine_speech.message }}
                  </p>
                </div>
              </div>
            </div>
          </SettingsCard>
        </SettingsGroup>
      </template>

      <!-- ==================== TAB 2: 图像与视频 ==================== -->
      <template v-else-if="activeTab === 'visual'">
        <SettingsGroup label="图像生成（封面与画面配图）">
          <SettingsCard expandable compact title="生图引擎与画质">
            <template #meta
              ><Badge>{{
                imageConfig?.enabled ? '已启用' : '未启用'
              }}</Badge></template
            >
            <p class="engine-description">
              默认优先走已登录的 ACP 原生生图（Codex / Antigravity /
              Grok），配额受限时自动顺延云端模型。
            </p>
            <div class="meta-group">
              <Switch
                v-if="imageConfig"
                :model-value="imageConfig.enabled"
                @update:model-value="(v) => updateImagePref({ enabled: v })"
              />
              <Button
                size="sm"
                variant="secondary"
                :disabled="!imageConfig?.enabled"
                :loading="testingTarget === 'image'"
                @click="testImageGen"
              >
                试跑一张
              </Button>
            </div>
            <div v-if="imageConfig" class="card-drawer">
              <div class="form-grid">
                <Field label="首选生图路由">
                  <Select
                    :model-value="imageConfig.preferredProvider"
                    :options="IMAGE_STRATEGY_OPTIONS"
                    @update:model-value="
                      (v) =>
                        updateImagePref({
                          preferredProvider:
                            v as ImageConfig['preferredProvider'],
                        })
                    "
                  />
                </Field>
                <Field label="默认画质档位">
                  <Segmented
                    :model-value="imageConfig.defaultQuality"
                    :options="IMAGE_QUALITY_OPTIONS"
                    @update:model-value="
                      (v) =>
                        updateImagePref({
                          defaultQuality: v as 'standard' | 'high',
                        })
                    "
                  />
                </Field>
                <Field label="火山默认生图模型（Seedream）">
                  <Select
                    :model-value="config.volcengine.imageModel"
                    :options="VOLC_IMAGE_MODELS"
                    @update:model-value="
                      (v) =>
                        saveSuite(
                          {
                            volcengine: {
                              imageModel:
                                v as SuiteConfig['volcengine']['imageModel'],
                            },
                          },
                          '已更新火山默认生图模型。',
                        )
                    "
                  />
                </Field>
                <Field label="阿里云默认生图模型（千问图像 / 万相）">
                  <Select
                    :model-value="config.aliyun.imageModel"
                    :options="ALIYUN_IMAGE_MODELS"
                    @update:model-value="
                      (v) =>
                        saveSuite(
                          {
                            aliyun: {
                              imageModel:
                                v as SuiteConfig['aliyun']['imageModel'],
                            },
                          },
                          '已更新阿里云默认生图模型。',
                        )
                    "
                  />
                </Field>
              </div>
              <img
                v-if="imageTestThumb"
                :src="imageTestThumb"
                alt="生图测试预览"
                class="test-thumb"
              />
            </div>
          </SettingsCard>
        </SettingsGroup>

        <SettingsGroup label="视频生成（AI 镜头与 B-roll）">
          <SettingsCard expandable compact title="主力视频生成厂商">
            <template #meta
              ><Badge>{{
                config.routing.videoProvider === 'volcengine'
                  ? '火山引擎'
                  : '阿里云'
              }}</Badge></template
            >
            <p class="engine-description">
              按能力独立选择火山 Seedance 2.5 或阿里云万相 3.0 /
              HappyWan，互不影响音频与转写选择。
            </p>

            <div class="card-drawer">
              <div class="choice-grid">
                <Button
                  type="button"
                  variant="ghost"
                  class="choice-card"
                  :class="{
                    selected: config.routing.videoProvider === 'volcengine',
                  }"
                  @click="
                    saveSuite(
                      { routing: { videoProvider: 'volcengine' } },
                      '视频生成已切换为火山引擎（Seedance）。',
                    )
                  "
                >
                  <div class="choice-top">
                    <strong class="choice-name">火山引擎 · Seedance 2.5</strong>
                    <Badge :tone="volcArkReady ? 'ok' : 'neutral'">
                      {{ volcArkReady ? '方舟就绪' : '未配 Key' }}
                    </Badge>
                  </div>
                  <span class="choice-model">{{
                    config.volcengine.videoModel
                  }}</span>
                  <span class="choice-meta">
                    30s 长叙事 · 全模态参考扩容 · 支持有声直出
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  class="choice-card"
                  :class="{
                    selected: config.routing.videoProvider === 'aliyun',
                  }"
                  @click="
                    saveSuite(
                      { routing: { videoProvider: 'aliyun' } },
                      '视频生成已切换为阿里云百炼（万相 3.0 / HappyWan）。',
                    )
                  "
                >
                  <div class="choice-top">
                    <strong class="choice-name"
                      >阿里云百炼 · 万相 3.0 / HappyWan</strong
                    >
                    <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                      {{ aliyunReady ? '已就绪' : '未配 Key' }}
                    </Badge>
                  </div>
                  <span class="choice-model">{{
                    config.aliyun.videoModel
                  }}</span>
                  <span class="choice-meta">
                    All-in-One 全能参考 · 30–45s 1080P · 原生台词/BGM/音效
                  </span>
                </Button>
              </div>

              <Field
                v-if="config.routing.videoProvider === 'volcengine'"
                label="火山视频模型版本"
              >
                <Select
                  :model-value="config.volcengine.videoModel"
                  :options="VOLC_VIDEO_MODELS"
                  @update:model-value="
                    (v) =>
                      saveSuite(
                        {
                          volcengine: {
                            videoModel:
                              v as SuiteConfig['volcengine']['videoModel'],
                          },
                        },
                        '已更新火山视频生成模型。',
                      )
                  "
                />
              </Field>
              <Field v-else label="阿里云视频模型版本">
                <Select
                  :model-value="config.aliyun.videoModel"
                  :options="ALIYUN_VIDEO_MODELS"
                  @update:model-value="
                    (v) =>
                      saveSuite(
                        {
                          aliyun: {
                            videoModel:
                              v as SuiteConfig['aliyun']['videoModel'],
                          },
                        },
                        '已更新阿里云视频生成模型。',
                      )
                  "
                />
              </Field>
            </div>
          </SettingsCard>
        </SettingsGroup>
      </template>

      <!-- ==================== TAB 3: 音频与转写 ==================== -->
      <template v-else>
        <SettingsGroup label="① 口播配音与声音复刻（TTS）">
          <SettingsCard expandable compact title="口播配音主力引擎">
            <template #meta
              ><Badge>{{
                config.routing.ttsProvider === 'volcengine'
                  ? '火山引擎'
                  : '阿里云'
              }}</Badge></template
            >
            <p class="engine-description">
              统一输出 48kHz WAV 并自动切片字幕；语速、情绪、停顿等 16
              项声学参数由 Agent 按句动态调控。
            </p>

            <div class="card-drawer">
              <div class="choice-grid">
                <Button
                  type="button"
                  variant="ghost"
                  class="choice-card"
                  :class="{
                    selected: config.routing.ttsProvider === 'volcengine',
                  }"
                  @click="
                    saveSuite(
                      { routing: { ttsProvider: 'volcengine' } },
                      '口播配音已切换为火山豆包声音复刻 2.0。',
                    )
                  "
                >
                  <div class="choice-top">
                    <strong class="choice-name">火山 · 豆包声音复刻 2.0</strong>
                    <Badge :tone="volcSpeechReady ? 'ok' : 'neutral'">
                      {{ volcSpeechReady ? '已就绪' : '未配 Key' }}
                    </Badge>
                  </div>
                  <span class="choice-model">复刻模型 seed-icl-2.0</span>
                  <span class="choice-meta">
                    自然度与语调表现最佳 · ~3s 极速合成 · 支持控制台 S_xxxx 音色
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  class="choice-card"
                  :class="{
                    selected: config.routing.ttsProvider === 'aliyun',
                  }"
                  @click="
                    saveSuite(
                      {
                        routing: { ttsProvider: 'aliyun' },
                        aliyun: { ttsModel: 'qwen-audio-3.1-tts-plus' },
                      },
                      '口播配音已切换为阿里云 Qwen-Audio 3.1 TTS Plus。',
                    )
                  "
                >
                  <div class="choice-top">
                    <strong class="choice-name"
                      >阿里云 · Qwen-Audio 3.1 TTS Plus</strong
                    >
                    <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                      {{ aliyunReady ? '已就绪' : '未配 Key' }}
                    </Badge>
                  </div>
                  <span class="choice-model"
                    >千问模型 qwen-audio-3.1-tts-plus</span
                  >
                  <span class="choice-meta">
                    支持上传干声自动复刻 · 原生毫秒级字词时间戳 · 支持风格指令
                  </span>
                </Button>
              </div>

              <div class="sub-box">
                <div class="sub-box-head">
                  <div>
                    <strong class="sub-title"
                      >默认角色口播音色（与全局资源库双向同步）</strong
                    >
                    <p class="sub-hint">
                      {{
                        selectedVoice
                          ? `当前选中：${selectedVoice.name}`
                          : '请在下方选择或在「全局资源库 › 角色音色」中新增与绑定双云音色。'
                      }}
                    </p>
                  </div>
                  <Badge v-if="selectedVoice" tone="ok">已同步</Badge>
                </div>
                <Select
                  :model-value="config.defaultVoiceResourceId"
                  :options="voiceSelectOptions"
                  @update:model-value="
                    (v) =>
                      saveSuite(
                        { defaultVoiceResourceId: String(v ?? '') },
                        '已更新默认角色口播音色。',
                      )
                  "
                />
              </div>
            </div>
          </SettingsCard>
        </SettingsGroup>

        <SettingsGroup label="② 音效与背景音乐（SFX / BGM）">
          <SettingsCard
            expandable
            compact
            title="Doubao-Seed-Audio-1.5（261128）"
          >
            <template #meta
              ><Badge>{{
                config.seedAudio15.enabled ? '已启用' : '未启用'
              }}</Badge></template
            >
            <p class="engine-description">
              全能音效、纯音乐、环境声与多轨分轨生成。默认自动复用火山方舟 Ark
              Key，调用前执行估价守卫。
            </p>
            <Switch
              :model-value="config.seedAudio15.enabled"
              @update:model-value="
                (v) => {
                  config!.seedAudio15.enabled = v
                  void saveSeedAudio()
                }
              "
            />
            <div v-if="config.seedAudio15.enabled" class="card-drawer">
              <SettingsRow
                title="复用火山方舟 Ark Key"
                :description="
                  config.seedAudio15.hasEffectiveKey
                    ? `当前生效 Key：${config.seedAudio15.effectiveKeyMask}`
                    : '尚未配置可用 Ark Key'
                "
              >
                <Switch
                  :model-value="config.seedAudio15.useVolcArkKey"
                  @update:model-value="
                    (v) => {
                      config!.seedAudio15.useVolcArkKey = v
                      void saveSeedAudio()
                    }
                  "
                />
              </SettingsRow>
              <Field
                v-if="!config.seedAudio15.useVolcArkKey"
                label="独立 Ark API Key"
              >
                <TextField
                  v-model="seedStandaloneKeyInput"
                  type="password"
                  placeholder="输入独立方舟 Ark Key"
                />
              </Field>
              <div class="action-row">
                <Button
                  v-if="!config.seedAudio15.useVolcArkKey"
                  size="sm"
                  variant="primary"
                  :loading="saving"
                  @click="saveSeedAudio"
                >
                  保存独立 Key
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  :disabled="!config.seedAudio15.hasEffectiveKey"
                  :loading="testingTarget === 'seed'"
                  @click="testSeedAudio"
                >
                  生成测试确认音
                </Button>
              </div>
              <p
                v-if="connResult.seed"
                class="outcome-line"
                :class="{ 'is-error': !connResult.seed.ok }"
              >
                {{ connResult.seed.message }}
              </p>
            </div>
          </SettingsCard>
        </SettingsGroup>

        <SettingsGroup label="③ 视频录音转写（ASR）">
          <SettingsCard expandable compact title="录音文件转写引擎">
            <template #meta
              ><Badge>{{
                config.routing.asrProvider === 'volcengine'
                  ? '火山引擎'
                  : '阿里云'
              }}</Badge></template
            >
            <p class="engine-description">
              用于原片口播字词级转写、删停顿去口癖与卡点字幕。
            </p>

            <div class="card-drawer">
              <div class="choice-grid">
                <Button
                  type="button"
                  variant="ghost"
                  class="choice-card"
                  :class="{
                    selected: config.routing.asrProvider === 'aliyun',
                  }"
                  @click="
                    saveSuite(
                      {
                        routing: { asrProvider: 'aliyun' },
                        aliyun: {
                          asrModel: 'qwen-audio-3.1-asr-flash-filetrans',
                        },
                      },
                      '视频转写已切换为阿里云 Qwen-Audio 3.1 ASR。',
                    )
                  "
                >
                  <div class="choice-top">
                    <strong class="choice-name"
                      >阿里云 · Qwen-Audio 3.1 ASR</strong
                    >
                    <Badge :tone="aliyunReady ? 'ok' : 'neutral'">
                      {{ aliyunReady ? '已就绪' : '未配 Key' }}
                    </Badge>
                  </div>
                  <span class="choice-model"
                    >千问转写 qwen-audio-3.1-asr-flash-filetrans</span
                  >
                  <span class="choice-meta">
                    词级时间戳 · 说话人分离 · 热词与上下文增强 · 最长 12 小时
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  class="choice-card"
                  :class="{
                    selected: config.routing.asrProvider === 'volcengine',
                  }"
                  @click="
                    saveSuite(
                      {
                        routing: { asrProvider: 'volcengine' },
                        volcengine: { asrResourceId: 'volc.seedasr.auc' },
                      },
                      '视频转写已切换为火山豆包录音识别 2.0。',
                    )
                  "
                >
                  <div class="choice-top">
                    <strong class="choice-name"
                      >火山 · 豆包录音文件识别 2.0</strong
                    >
                    <Badge :tone="volcSpeechReady ? 'ok' : 'neutral'">
                      {{ volcSpeechReady ? '已就绪' : '未配 Key' }}
                    </Badge>
                  </div>
                  <span class="choice-model">豆包转写 volc.seedasr.auc</span>
                  <span class="choice-meta">
                    Seed MoE 架构 · 专有名词召回强 · 词级时间戳与说话人分离
                  </span>
                </Button>
              </div>

              <div class="form-grid">
                <Field label="默认识别语言">
                  <Select
                    :model-value="analysisConfig?.language ?? 'zh'"
                    :options="ASR_LANGUAGE_OPTIONS"
                    @update:model-value="
                      (v) => {
                        if (analysisConfig) {
                          analysisConfig.language = v as 'zh' | 'auto' | 'en'
                        }
                      }
                    "
                  />
                </Field>
                <Field label="专业热词表（每行一词，双云 ASR 共用）">
                  <TextArea
                    v-model="hotwordsInput"
                    :rows="3"
                    placeholder="Cutroom&#10;MCP&#10;Antigravity&#10;Seedance"
                  />
                </Field>
              </div>
              <div class="action-row">
                <Button
                  size="sm"
                  variant="primary"
                  :loading="saving"
                  @click="saveAsrPreferences"
                >
                  保存转写偏好与热词
                </Button>
              </div>
            </div>
          </SettingsCard>
        </SettingsGroup>
      </template>
    </template>
  </SettingsSection>
</template>

<style scoped>
.tab-bar {
  display: flex;
  justify-content: flex-start;
}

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
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-2);
  padding: var(--space-2-5);
  border-radius: var(--radius-card);
  border: 0.5px solid var(--stroke-1);
  background: rgb(var(--surface-raised));
}

.route-cell {
  display: flex;
  flex-direction: column;
  gap: var(--space-0-5);
  padding-inline: var(--space-1);
  min-width: 0;
}
.route-cell + .route-cell {
  border-left: 0.5px solid var(--stroke-2);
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
  font: var(--font-code-small);
  color: rgb(var(--text-2));
  overflow-wrap: anywhere;
}

.engine-description {
  margin: 0;
  color: rgb(var(--text-2));
  font-size: var(--fs-xs);
  overflow-wrap: anywhere;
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

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2-5);
}

.sub-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-2-5);
  padding-block: var(--space-2);
}

.sub-box-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.sub-title {
  font-size: var(--fs-s);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.sub-hint {
  margin: var(--space-0-5) 0 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
}

.cap-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1-5);
}

.choice-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2-5);
}

.choice-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  height: auto;
  gap: var(--space-1);
  padding: var(--space-3);
  text-align: left;
  border-radius: var(--radius-row);
  background: rgb(var(--surface-raised));
  border: 0.5px solid var(--stroke-2);
  white-space: normal;
}

.choice-card:hover {
  background: var(--surface-hover);
}

.choice-card.selected {
  border-color: var(--stroke-3);
  background: rgb(var(--surface-selected));
}

.choice-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.choice-name {
  font-size: var(--fs-s);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.choice-model {
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
}

.choice-meta {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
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

.test-thumb {
  max-width: 240px;
  border-radius: var(--radius-row);
  border: 0.5px solid var(--stroke-2);
}
</style>
