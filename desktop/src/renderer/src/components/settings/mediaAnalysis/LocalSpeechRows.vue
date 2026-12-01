<script setup lang="ts">
/** Compact DS-02 settings rows for local open-source Qwen3 speech models (ASR + ForcedAligner + TTS). */
import { computed } from 'vue'
import { Download } from 'lucide-vue-next'
import type { CoreOperationResult } from '@emperor/core/api'
import { Badge, Select, SettingsRow } from '../ui'
import Button from '../../ui/Button.vue'

type HardwareAdvice = CoreOperationResult<'videoProject.speechHardwareAdvice'>
type LocalRuntime =
  CoreOperationResult<'videoProject.analysisStatus'>['localRuntime']

const props = defineProps<{
  hardwareAdvice: HardwareAdvice | null
  localRuntime: LocalRuntime | null
  localModelTier: '0.6b' | '1.7b'
  localHfMirror: 'official' | 'hf-mirror'
  loading: boolean
  installBusy: boolean
  installProgress: {
    stage: string
    percent: number
    message: string
  } | null
  formatBytes: (bytes: number) => string
}>()

const emit = defineEmits<{
  'update:tier': [value: '0.6b' | '1.7b']
  'update:mirror': [value: 'official' | 'hf-mirror']
  install: []
  cancelInstall: []
}>()

const mirrorOptions = [
  { value: 'hf-mirror', label: 'HF-Mirror 国内镜像' },
  { value: 'official', label: 'HuggingFace 官方源' },
]

const tierOptions = computed(() => {
  const tiers = props.hardwareAdvice?.suitability.tiers
  return [
    {
      value: '0.6b',
      label: tiers?.lite06b.label ?? '0.6B 轻量版（极速 · 省内存）',
    },
    {
      value: '1.7b',
      label: tiers?.pro17b.label ?? '1.7B 高精版（建议 16 GB+ 内存）',
    },
  ]
})

const hardwareBadge = computed<{
  tone: 'ok' | 'warn' | 'error' | 'neutral'
  label: string
}>(() => {
  const verdict = props.hardwareAdvice?.suitability.verdict
  switch (verdict) {
    case 'recommended':
      return { tone: 'ok', label: '本机非常流畅' }
    case 'playable_lite':
      return { tone: 'warn', label: '适合 0.6B 轻量版' }
    case 'cpu_slow':
      return { tone: 'warn', label: '纯 CPU 偏慢 · 建议云端' }
    case 'cloud_recommended':
      return { tone: 'error', label: '不建议本地 · 推荐云端' }
    default:
      return { tone: 'neutral', label: '检测硬件中' }
  }
})

const hardwareDescription = computed(() => {
  const advice = props.hardwareAdvice
  if (!advice) return '正在检测芯片、内存、GPU 加速与磁盘空间…'
  const p = advice.profile
  const parts = [
    p.gpuName || p.cpuModel,
    `${Math.round(p.totalMemoryBytes / 1024 ** 3)} GB 内存`,
    p.runtimeBackend === 'mlx'
      ? 'Apple MLX GPU 加速'
      : p.accelerator === 'cuda'
        ? 'NVIDIA CUDA 加速'
        : '纯 CPU',
  ]
  if (p.freeDiskBytes !== null) {
    parts.push(`剩余磁盘 ${props.formatBytes(p.freeDiskBytes)}`)
  }
  return `${parts.join(' · ')} — ${advice.suitability.headline}`
})

const suiteDescription = computed(() => {
  const rt = props.localRuntime
  if (!rt) return '正在检查本地语音环境状态…'
  const parts = [
    `环境：${rt.runtimeInstalled ? '已安装' : '未安装'}`,
    `ASR：${rt.asrModelDownloaded ? '已下载' : '未下载'}`,
    `TTS：${rt.ttsModelDownloaded ? '已下载' : '未下载'}`,
  ]
  if (rt.cacheBytes > 0) parts.push(`已占 ${props.formatBytes(rt.cacheBytes)}`)
  return parts.join(' · ')
})
</script>

<template>
  <SettingsRow
    title="本机运行流畅度"
    :description="hardwareDescription"
    data-testid="hardware-advisor-card"
  >
    <Badge :tone="hardwareBadge.tone" variant="dot-label">
      {{ hardwareBadge.label }}
    </Badge>
    <template v-if="hardwareAdvice?.suitability.warnings.length" #below>
      <ul class="hardware-warnings">
        <li
          v-for="warning in hardwareAdvice.suitability.warnings"
          :key="warning"
        >
          {{ warning }}
        </li>
      </ul>
    </template>
  </SettingsRow>
  <SettingsRow
    title="模型规模"
    label-for="analysis-local-tier"
    description="0.6B 轻量版速度最快、内存占用小；1.7B 高精版适合 16 GB+ 内存设备。"
  >
    <Select
      id="analysis-local-tier"
      :model-value="localModelTier"
      :options="tierOptions"
      :disabled="loading || installBusy"
      @update:model-value="
        (value) => value && emit('update:tier', value as '0.6b' | '1.7b')
      "
    />
  </SettingsRow>
  <SettingsRow
    title="权重下载源"
    label-for="analysis-hf-mirror"
    description="国内网络下载慢时建议切换至 HF-Mirror 国内镜像加速。"
  >
    <Select
      id="analysis-hf-mirror"
      :model-value="localHfMirror"
      :options="mirrorOptions"
      :disabled="loading || installBusy"
      @update:model-value="
        (value) =>
          value && emit('update:mirror', value as 'official' | 'hf-mirror')
      "
    />
  </SettingsRow>
  <SettingsRow
    title="本地模型套件"
    :description="suiteDescription"
    data-testid="local-qwen-speech-group"
  >
    <Button
      v-if="!installBusy"
      type="button"
      size="sm"
      :variant="
        localRuntime?.asrReady && localRuntime?.ttsReady
          ? 'secondary'
          : 'primary'
      "
      data-testid="local-speech-install-btn"
      :disabled="loading"
      @click="emit('install')"
    >
      <Download :size="14" aria-hidden="true" />
      {{
        localRuntime?.asrReady && localRuntime?.ttsReady
          ? '重新校验 / 更新'
          : '一键安装并下载模型'
      }}
    </Button>
    <Button
      v-else
      type="button"
      size="sm"
      variant="ghost"
      data-testid="local-speech-cancel-btn"
      @click="emit('cancelInstall')"
    >
      取消安装
    </Button>
    <template v-if="installProgress" #below>
      <div
        class="install-progress"
        role="status"
        data-testid="local-speech-install-progress"
      >
        <div class="install-progress-head">
          <span>{{ installProgress.message }}</span>
          <span class="mono-num">{{ installProgress.percent }}%</span>
        </div>
        <div class="progress-track" aria-hidden="true">
          <span
            class="progress-fill"
            :style="{
              transform: `scaleX(${Math.max(0.04, installProgress.percent / 100)})`,
            }"
          />
        </div>
      </div>
    </template>
  </SettingsRow>
</template>

<style scoped>
.hardware-warnings {
  margin: 0;
  padding-left: var(--space-4);
  color: rgb(var(--warn));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxs);
}
.install-progress {
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
  width: 100%;
  padding-top: var(--space-1);
}
.install-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: rgb(var(--text-2));
  font-size: var(--fs-xxxs);
}
.mono-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.progress-track {
  height: var(--space-1);
  overflow: hidden;
  border-radius: var(--r-full);
  background: rgb(var(--editor-line));
}
.progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: var(--r-full);
  background: rgb(var(--editor-accent));
  transform-origin: left center;
  transition: transform var(--motion-fast) var(--ease-standard);
}
</style>
