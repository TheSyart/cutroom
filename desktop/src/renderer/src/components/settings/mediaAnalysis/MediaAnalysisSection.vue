<script setup lang="ts">
/** Settings › 媒体与转写：DS-02 四区块结构（语音与转写、转写与配音偏好、存储与工作区、高级选项）。 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Cloud, Loader2, Sparkles, Volume2 } from 'lucide-vue-next'
import type { CoreOperationArgs, CoreOperationResult } from '@emperor/core/api'
import {
  Badge,
  Notice,
  Segmented,
  Select,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
  Switch,
  TextField,
  refreshAction,
  useSettingsHeader,
} from '../ui'
import Button from '../../ui/Button.vue'
import LinkButton from '../../ui/LinkButton.vue'
import { core } from '../../../api/http'
import { onCoreEvent, selectDirectory } from '../../../api/backend'
import LocalSpeechRows from './LocalSpeechRows.vue'
import AdvancedSpeechCard from './AdvancedSpeechCard.vue'

type AnalysisStatus = CoreOperationResult<'videoProject.analysisStatus'>
type AnalysisConfig = CoreOperationResult<'videoProject.getAnalysisConfig'>
type AnalysisPatch = CoreOperationArgs<'videoProject.setAnalysisConfig'>[0]
type WorkspaceConfig = CoreOperationResult<'videoProject.workspaceConfig'>
type HardwareAdvice = CoreOperationResult<'videoProject.speechHardwareAdvice'>

const workspaceConfig = ref<WorkspaceConfig | null>(null)
const workspaceBusy = ref(false)
const workspaceFeedback = ref('')

const hardwareAdvice = ref<HardwareAdvice | null>(null)
const installBusy = ref(false)
const installProgress = ref<{
  stage: string
  percent: number
  message: string
} | null>(null)

const previewBusy = ref(false)
const previewUrl = ref('')
const previewError = ref('')

const cacheUsage =
  ref<CoreOperationResult<'videoProject.mediaCacheUsage'> | null>(null)
const cacheFeedback = ref('')
const cacheBusy = ref(false)

const status = ref<AnalysisStatus | null>(null)
const config = ref<AnalysisConfig | null>(null)
const loading = ref(false)
const error = ref('')
const apiKey = ref('')
const hotwords = ref('')

const formatBytes = (size: number) =>
  size < 1024
    ? size + ' B'
    : size < 1024 ** 2
      ? (size / 1024).toFixed(1) + ' KiB'
      : size < 1024 ** 3
        ? (size / 1024 ** 2).toFixed(1) + ' MiB'
        : (size / 1024 ** 3).toFixed(1) + ' GiB'

const asrProvider = computed(
  () => config.value?.transcriptionProvider ?? 'fun-asr',
)
const ttsProvider = computed(
  () => config.value?.ttsProvider ?? 'aliyun-qwen-tts',
)
const legacyWhisper = computed(() => asrProvider.value === 'whisper')
const cloudAsr = computed(() => asrProvider.value === 'fun-asr')
const qwenLocalAsr = computed(() => asrProvider.value === 'qwen-local')
const usesAnyCloud = computed(
  () => cloudAsr.value || ttsProvider.value === 'aliyun-qwen-tts',
)
const usesAnyQwenLocal = computed(
  () => qwenLocalAsr.value || ttsProvider.value === 'qwen-local-tts',
)
const activePreset = computed<'cloud' | 'local' | 'custom'>(() => {
  if (cloudAsr.value && ttsProvider.value === 'aliyun-qwen-tts') return 'cloud'
  if (qwenLocalAsr.value && ttsProvider.value === 'qwen-local-tts')
    return 'local'
  return 'custom'
})
const modeValue = computed<'cloud' | 'local' | ''>(() =>
  activePreset.value === 'custom' ? '' : activePreset.value,
)
const modeOptions = [
  {
    value: 'cloud' as const,
    label: '阿里云云端（Fun-ASR + Qwen3-TTS）',
    icon: Cloud,
  },
  {
    value: 'local' as const,
    label: '本地开源 Qwen3（离线免费）',
    icon: Sparkles,
  },
]
const languageOptions = [
  { value: 'zh', label: '中文' },
  { value: 'auto', label: '自动识别' },
  { value: 'en', label: '英文' },
]

const cloudConfigured = computed(() => status.value?.funAsrConfigured === true)
const localRuntime = computed(() => status.value?.localRuntime ?? null)
const parsedHotwords = computed(() => [
  ...new Set(
    hotwords.value
      .split(/[,，\n]/)
      .map((word) => word.trim())
      .filter(Boolean),
  ),
])
const savedHotwords = computed(
  () => config.value?.funAsrHotwords?.join('\n') ?? '',
)

const statusDescription = computed(() => {
  if (activePreset.value === 'cloud')
    return '阿里云北京地域 · Fun-ASR 转写与 Qwen3-TTS 配音共用同一把 API Key。'
  if (activePreset.value === 'local')
    return '全本地开源 Qwen3 套件（HuggingFace）· 转写与配音均在本机离线运行。'
  if (legacyWhisper.value)
    return '当前仍指向旧版 Whisper，请在上方切换至阿里云云端或本地开源 Qwen3。'
  return `自定义混搭：${cloudAsr.value ? '阿里云 Fun-ASR' : '本地 Qwen3-ASR'}（转写） + ${ttsProvider.value === 'aliyun-qwen-tts' ? '阿里云 Qwen3-TTS' : '本地 Qwen3-TTS'}（配音）。`
})

const quietHardwareTip = computed(() => {
  if (activePreset.value !== 'cloud') return ''
  const advice = hardwareAdvice.value
  if (!advice || advice.suitability.verdict !== 'recommended') return ''
  const p = advice.profile
  const chip = p.gpuName || p.cpuModel
  const ram = Math.round(p.totalMemoryBytes / 1024 ** 3)
  return `本机 ${chip}（${ram} GB）评估可流畅离线运行开源 Qwen3 全套模型。`
})

const voiceOptions = computed(() => {
  const presets = status.value?.voices ?? [
    {
      id: 'Cherry',
      label: 'Cherry（阳光女声）',
      description: '',
      providers: ['aliyun-qwen-tts'],
    },
    {
      id: 'Vivian',
      label: 'Vivian（干练女声）',
      description: '',
      providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
    },
    {
      id: 'Serena',
      label: 'Serena（温柔女声）',
      description: '',
      providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
    },
    {
      id: 'Ryan',
      label: 'Ryan（活力男声）',
      description: '',
      providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
    },
    {
      id: 'Uncle_Fu',
      label: 'Uncle_Fu（浑厚男声）',
      description: '',
      providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
    },
  ]
  return presets
    .filter((item) => item.providers.includes(ttsProvider.value))
    .map((item) => ({ value: item.id, label: item.label }))
})
const effectiveVoice = computed(() => {
  const configured = config.value?.ttsVoice
  if (
    configured &&
    voiceOptions.value.some((option) => option.value === configured)
  ) {
    return configured
  }
  return voiceOptions.value[0]?.value ?? 'Cherry'
})

async function refreshWorkspaceConfig(): Promise<void> {
  workspaceBusy.value = true
  try {
    workspaceConfig.value = await core('videoProject.workspaceConfig')
  } catch {
    // Keep section usable even when workspace config is unavailable.
  } finally {
    workspaceBusy.value = false
  }
}

async function refreshHardwareAdvice(force = false): Promise<void> {
  try {
    hardwareAdvice.value = await core(
      'videoProject.speechHardwareAdvice',
      force ? { force: true } : {},
    )
  } catch {
    // Hardware probe is progressive enhancement.
  }
}

async function chooseWorkspaceDir(): Promise<void> {
  if (workspaceBusy.value) return
  workspaceBusy.value = true
  workspaceFeedback.value = ''
  try {
    const chosen = (
      await selectDirectory({
        title: '选择默认项目工作区',
        createDirectory: true,
      })
    )?.trim()
    if (!chosen) return
    workspaceConfig.value = await core('videoProject.setWorkspaceConfig', {
      defaultProjectsDir: chosen,
    })
    workspaceFeedback.value = '已更新默认项目工作区，新建项目将保存在这里。'
  } catch (cause) {
    workspaceFeedback.value =
      cause instanceof Error ? cause.message : String(cause)
  } finally {
    workspaceBusy.value = false
  }
}

async function resetWorkspaceDir(): Promise<void> {
  if (workspaceBusy.value) return
  workspaceBusy.value = true
  workspaceFeedback.value = ''
  try {
    workspaceConfig.value = await core('videoProject.setWorkspaceConfig', {
      defaultProjectsDir: null,
    })
    workspaceFeedback.value = '已恢复默认工作区路径。'
  } catch (cause) {
    workspaceFeedback.value =
      cause instanceof Error ? cause.message : String(cause)
  } finally {
    workspaceBusy.value = false
  }
}

async function refreshCache(clear = false): Promise<void> {
  cacheBusy.value = true
  try {
    const usage = clear
      ? await core('videoProject.clearMediaCache')
      : await core('videoProject.mediaCacheUsage')
    cacheUsage.value = usage
    cacheFeedback.value = clear
      ? `已清理 ${formatBytes(usage.removedBytes)}，跳过 ${usage.skipped} 项。`
      : ''
  } catch (cause) {
    cacheFeedback.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    cacheBusy.value = false
  }
}

async function load(): Promise<void> {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    const [nextStatus, nextConfig] = await Promise.all([
      core('videoProject.analysisStatus'),
      core('videoProject.getAnalysisConfig'),
    ])
    status.value = nextStatus
    config.value = nextConfig
    hotwords.value = nextConfig.funAsrHotwords?.join('\n') ?? ''
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
}

async function save(patch: AnalysisPatch): Promise<void> {
  if (loading.value || !config.value) return
  loading.value = true
  error.value = ''
  try {
    config.value = await core('videoProject.setAnalysisConfig', {
      ...config.value,
      ...patch,
    })
    if (patch.funAsrApiKey !== undefined) apiKey.value = ''
    if (patch.funAsrHotwords)
      hotwords.value = config.value.funAsrHotwords?.join('\n') ?? ''
    status.value = null
    status.value = await core('videoProject.analysisStatus')
  } catch (cause) {
    error.value =
      patch.funAsrApiKey === undefined
        ? cause instanceof Error
          ? cause.message
          : String(cause)
        : '密钥设置未能更新。请刷新后查看状态，并确认系统密钥存储可用。'
  } finally {
    loading.value = false
  }
}

function applyPreset(preset: 'cloud' | 'local'): void {
  apiKey.value = ''
  if (preset === 'cloud') {
    void save({
      speechPreset: 'cloud',
      transcriptionProvider: 'fun-asr',
      ttsProvider: 'aliyun-qwen-tts',
      ttsVoice: 'Cherry',
    })
    return
  }
  const recommendedTier =
    hardwareAdvice.value?.suitability.recommendedTier === '1.7b'
      ? '1.7b'
      : '0.6b'
  void save({
    speechPreset: 'local',
    transcriptionProvider: 'qwen-local',
    ttsProvider: 'qwen-local-tts',
    ttsVoice: 'Vivian',
    localModelTier: config.value?.localModelTier ?? recommendedTier,
  })
}

function selectAsr(next: 'fun-asr' | 'qwen-local'): void {
  apiKey.value = ''
  void save({
    speechPreset:
      next === 'fun-asr' && ttsProvider.value === 'aliyun-qwen-tts'
        ? 'cloud'
        : next === 'qwen-local' && ttsProvider.value === 'qwen-local-tts'
          ? 'local'
          : 'custom',
    transcriptionProvider: next,
  })
}

function selectTts(next: 'aliyun-qwen-tts' | 'qwen-local-tts'): void {
  const fallbackVoice = next === 'qwen-local-tts' ? 'Vivian' : 'Cherry'
  void save({
    speechPreset:
      cloudAsr.value && next === 'aliyun-qwen-tts'
        ? 'cloud'
        : qwenLocalAsr.value && next === 'qwen-local-tts'
          ? 'local'
          : 'custom',
    ttsProvider: next,
    ttsVoice: fallbackVoice,
  })
}

async function installLocalSuite(): Promise<void> {
  if (installBusy.value) return
  installBusy.value = true
  installProgress.value = {
    stage: 'venv',
    percent: 4,
    message: '正在准备本地 Qwen3 语音环境…',
  }
  error.value = ''
  try {
    await core('videoProject.installLocalSpeech', {
      tier: config.value?.localModelTier ?? '0.6b',
      mirror: config.value?.localHfMirror ?? 'hf-mirror',
      components: ['runtime', 'asr', 'tts'],
    })
    status.value = await core('videoProject.analysisStatus')
    await refreshHardwareAdvice(true)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    installBusy.value = false
  }
}

async function cancelInstall(): Promise<void> {
  await core('videoProject.cancelLocalSpeechInstall').catch(() => undefined)
}

async function previewVoice(): Promise<void> {
  if (previewBusy.value) return
  previewBusy.value = true
  previewError.value = ''
  try {
    const sample = await core('videoProject.previewTts', {
      text: '你好，欢迎使用 Cutroom 智能剪辑配音服务。',
      voice: effectiveVoice.value,
      language: config.value?.language ?? 'zh',
    })
    previewUrl.value = sample.url
  } catch (cause) {
    previewError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    previewBusy.value = false
  }
}

let unsubscribeSetup: (() => void) | undefined
function handleCoreEvent(event: unknown): void {
  if (!event || typeof event !== 'object') return
  const data = event as Record<string, unknown>
  if (data.event !== 'video_speech_setup_progress') return
  installProgress.value = {
    stage: typeof data.stage === 'string' ? data.stage : 'download',
    percent: typeof data.percent === 'number' ? data.percent : 0,
    message: typeof data.message === 'string' ? data.message : '',
  }
}

useSettingsHeader({
  actions: () => [
    refreshAction(
      () => {
        void load()
        void refreshHardwareAdvice(true)
      },
      { disabled: loading.value },
    ),
  ],
})
onMounted(load)
onMounted(() => refreshCache())
onMounted(() => refreshWorkspaceConfig())
onMounted(() => refreshHardwareAdvice())
onMounted(() => {
  unsubscribeSetup = onCoreEvent(handleCoreEvent)
})
onBeforeUnmount(() => {
  unsubscribeSetup?.()
})
</script>

<template>
  <SettingsSection>
    <Notice
      v-if="error"
      tone="error"
      title="媒体设置未能更新"
      :description="error"
    >
      <template #actions>
        <Button size="sm" variant="secondary" :disabled="loading" @click="load">
          重新读取
        </Button>
      </template>
    </Notice>
    <Notice
      v-if="status && !status.ffmpegPath"
      tone="warn"
      title="缺少 ffmpeg"
      description="请安装 ffmpeg-full（或在下方的「高级选项」中指定路径），以支持语音提取与字幕导出。"
    />
    <Notice
      v-if="config && legacyWhisper"
      tone="warn"
      title="检测到旧版 Whisper 配置"
      description="本地 Whisper 中文识别效果有限，已停止推荐。可一键切换至阿里云云端或本地开源 Qwen3 套件。"
      data-testid="legacy-whisper-notice"
    >
      <template #actions>
        <Button
          size="sm"
          variant="primary"
          data-testid="migrate-whisper-cloud"
          :disabled="loading"
          @click="applyPreset('cloud')"
        >
          切至阿里云云端
        </Button>
        <Button
          size="sm"
          variant="secondary"
          data-testid="migrate-whisper-local"
          :disabled="loading"
          @click="applyPreset('local')"
        >
          切至本地 Qwen3
        </Button>
      </template>
    </Notice>

    <p v-if="loading && !config" role="status" class="hint">
      正在读取媒体与转写设置…
    </p>

    <template v-if="config">
      <SettingsGroup
        title="语音与转写"
        description="统一管理视频字幕识别（ASR）与旁白配音（TTS）运行方式。"
        data-testid="speech-service-group"
      >
        <SettingsRow layout="stacked">
          <div class="mode-switcher" data-testid="speech-mode-presets">
            <Segmented
              :model-value="modeValue"
              :options="modeOptions"
              size="md"
              block
              aria-label="语音运行方式"
              @change="(val) => val && applyPreset(val)"
            />
          </div>
          <template v-if="activePreset === 'custom' && !legacyWhisper" #below>
            <p class="custom-hint">
              当前在「高级选项」中启用了自定义混搭模式，点击上方任意一项可恢复统一配置。
            </p>
          </template>
        </SettingsRow>

        <SettingsRow title="服务状态" :description="statusDescription">
          <div class="status-badges" role="status">
            <Badge
              :tone="status ? (status.ready ? 'ok' : 'warn') : 'neutral'"
              variant="dot-label"
              data-testid="asr-ready-badge"
            >
              {{
                status ? (status.ready ? '转写已就绪' : '转写待配置') : '检测中'
              }}
            </Badge>
            <Badge
              :tone="status ? (status.ttsReady ? 'ok' : 'warn') : 'neutral'"
              variant="dot-label"
              data-testid="tts-ready-badge"
            >
              {{
                status
                  ? status.ttsReady
                    ? '配音已就绪'
                    : '配音待配置'
                  : '检测中'
              }}
            </Badge>
          </div>
        </SettingsRow>

        <SettingsRow
          v-if="usesAnyCloud"
          title="DashScope API Key（北京地域）"
          label-for="analysis-fun-asr-key"
          :description="
            cloudConfigured
              ? '密钥已加密保存；视频原片始终留在本地，仅提取音频用于识别与合成。'
              : '填写一把阿里云北京地域 API Key，同时驱动 Fun-ASR 转写与 Qwen3-TTS 配音。'
          "
          layout="stacked"
        >
          <TextField
            id="analysis-fun-asr-key"
            v-model="apiKey"
            type="password"
            autocomplete="off"
            spellcheck="false"
            maxlength="4096"
            :placeholder="
              cloudConfigured
                ? '已保存密钥，输入新 sk-… 可覆盖'
                : '输入阿里云北京地域 API Key'
            "
            :disabled="loading"
            @keydown.enter.prevent="
              apiKey.trim() && save({ funAsrApiKey: apiKey.trim() })
            "
          />
          <template #below>
            <div class="action-bar">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                data-testid="save-aliyun-key-btn"
                :disabled="loading || !apiKey.trim()"
                @click="save({ funAsrApiKey: apiKey.trim() })"
              >
                保存密钥
              </Button>
              <Button
                v-if="cloudConfigured"
                type="button"
                size="sm"
                variant="ghost"
                data-testid="clear-aliyun-key-btn"
                :disabled="loading"
                @click="save({ funAsrApiKey: null })"
              >
                移除密钥
              </Button>
            </div>
            <div v-if="quietHardwareTip" class="quiet-tip">
              <span>{{ quietHardwareTip }}</span>
              <LinkButton
                data-testid="quick-switch-local"
                @click="applyPreset('local')"
              >
                切到本地离线
              </LinkButton>
            </div>
          </template>
        </SettingsRow>

        <LocalSpeechRows
          v-if="usesAnyQwenLocal"
          :hardware-advice="hardwareAdvice"
          :local-runtime="localRuntime"
          :local-model-tier="config.localModelTier ?? '0.6b'"
          :local-hf-mirror="config.localHfMirror ?? 'hf-mirror'"
          :loading="loading"
          :install-busy="installBusy"
          :install-progress="installProgress"
          :format-bytes="formatBytes"
          @update:tier="(tier) => save({ localModelTier: tier })"
          @update:mirror="(mirror) => save({ localHfMirror: mirror })"
          @install="installLocalSuite"
          @cancel-install="cancelInstall"
        />
      </SettingsGroup>

      <SettingsGroup title="转写与配音偏好">
        <SettingsRow title="默认识别语言" label-for="analysis-language">
          <Select
            id="analysis-language"
            :model-value="config.language"
            :options="languageOptions"
            :disabled="loading"
            @update:model-value="
              (value) =>
                value && save({ language: value as 'auto' | 'zh' | 'en' })
            "
          />
        </SettingsRow>
        <SettingsRow
          title="导入后自动转写"
          :description="
            cloudAsr
              ? '视频导入后自动交给阿里云 Fun-ASR 转写并缓存。'
              : '视频导入后在本机自动转写并缓存。'
          "
        >
          <Switch
            aria-label="导入后自动转写"
            :model-value="config.autoTranscribe === true"
            :disabled="loading"
            @update:model-value="(value) => save({ autoTranscribe: value })"
          />
        </SettingsRow>
        <SettingsRow
          title="默认配音音色"
          label-for="analysis-tts-voice"
          description="时间线「配音」弹窗与 Agent 旁白默认使用此音色。"
        >
          <div class="inline-row">
            <Select
              id="analysis-tts-voice"
              :model-value="effectiveVoice"
              :options="voiceOptions"
              :disabled="loading"
              @update:model-value="
                (value) => value && save({ ttsVoice: value })
              "
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              data-testid="tts-preview-btn"
              :disabled="previewBusy || !status?.ttsReady"
              @click="previewVoice"
            >
              <Loader2
                v-if="previewBusy"
                :size="14"
                class="spin"
                aria-hidden="true"
              />
              <Volume2 v-else :size="14" aria-hidden="true" />
              {{ previewBusy ? '合成中…' : '试听' }}
            </Button>
          </div>
          <template v-if="previewUrl || previewError" #below>
            <div v-if="previewUrl" class="preview-player">
              <audio :src="previewUrl" controls autoplay />
            </div>
            <p v-if="previewError" role="alert" class="hint error-text">
              {{ previewError }}
            </p>
          </template>
        </SettingsRow>
      </SettingsGroup>

      <SettingsGroup title="存储与工作区" data-testid="workspace-dir-group">
        <SettingsRow
          title="新建项目默认位置"
          :description="
            workspaceConfig
              ? workspaceConfig.effectiveDir
              : '新建剪辑项目将自动保存在默认工作区中。'
          "
        >
          <div class="inline-row">
            <Button
              size="sm"
              variant="secondary"
              data-testid="workspace-dir-choose"
              :disabled="workspaceBusy"
              @click="chooseWorkspaceDir"
            >
              更改位置
            </Button>
            <Button
              v-if="workspaceConfig?.configuredDir"
              size="sm"
              variant="ghost"
              data-testid="workspace-dir-reset"
              :disabled="workspaceBusy"
              @click="resetWorkspaceDir"
            >
              恢复默认
            </Button>
          </div>
          <template v-if="workspaceFeedback" #below>
            <p role="status" class="hint">{{ workspaceFeedback }}</p>
          </template>
        </SettingsRow>
        <SettingsRow
          title="媒体缓存"
          :description="
            cacheUsage
              ? `预览代理、缩略图、波形与抽帧 · 当前占用 ${formatBytes(cacheUsage.bytes)}，共 ${cacheUsage.files} 个文件。`
              : '预览代理、缩略图、波形与抽帧。'
          "
        >
          <div class="inline-row">
            <Button
              size="sm"
              variant="ghost"
              :disabled="cacheBusy"
              @click="refreshCache()"
            >
              刷新
            </Button>
            <Button
              size="sm"
              variant="secondary"
              :disabled="cacheBusy || !cacheUsage?.files"
              @click="refreshCache(true)"
            >
              清理缓存
            </Button>
          </div>
          <template v-if="cacheFeedback" #below>
            <p role="status" class="hint">{{ cacheFeedback }}</p>
          </template>
        </SettingsRow>
      </SettingsGroup>

      <AdvancedSpeechCard
        :asr-provider="asrProvider"
        :tts-provider="ttsProvider"
        :uses-any-qwen-local="usesAnyQwenLocal"
        :hotwords="hotwords"
        :saved-hotwords="savedHotwords"
        :ffmpeg-path="config.ffmpegPath ?? ''"
        :local-python-path="config.localPythonPath ?? ''"
        :loading="loading"
        @select-asr="selectAsr"
        @select-tts="selectTts"
        @update:hotwords="(value) => (hotwords = value)"
        @save-hotwords="save({ funAsrHotwords: parsedHotwords })"
        @save-ffmpeg-path="(value) => save({ ffmpegPath: value })"
        @save-local-python-path="(value) => save({ localPythonPath: value })"
      />
    </template>
  </SettingsSection>
</template>

<style scoped>
.mode-switcher {
  width: 100%;
}
.status-badges,
.inline-row,
.action-bar {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.quiet-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
  width: 100%;
  margin-top: var(--space-1);
  padding-top: var(--space-2);
  border-top: 0.5px solid var(--stroke-1);
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxs);
}
.custom-hint {
  margin: 0;
  color: rgb(var(--warn));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxs);
}
.preview-player {
  width: 100%;
  padding-top: var(--space-1);
}
.preview-player audio {
  width: 100%;
  height: var(--control-md);
}
.hint {
  margin: 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxs);
}
.error-text {
  color: rgb(var(--error));
}
.spin {
  animation: settings-spin 1s linear infinite;
}
@keyframes settings-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
