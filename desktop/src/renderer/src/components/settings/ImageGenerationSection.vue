<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { CoreOperationArgs, CoreOperationResult } from '@emperor/core/api'
import { core } from '../../api/http'
import { useEditingWorkspace } from '../editing/editingStore'
import { Image as ImageIcon } from 'lucide-vue-next'
import Avatar from '../ui/Avatar.vue'
import Button from '../ui/Button.vue'
import LinkButton from '../ui/LinkButton.vue'
import Segmented from '../ui/Segmented.vue'
import Select from '../ui/Select.vue'
import type { SelectOption } from '../ui/inputTypes'
import {
  Badge,
  Notice,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
  Switch,
} from './ui'
import { refreshAction, useSettingsHeader } from './settingsHeader'
import { useSettingsRoute } from './useSettingsRoute'

type Config = CoreOperationResult<'imageGeneration.getConfig'>
type Update = CoreOperationArgs<'imageGeneration.setConfig'>[0]
type TestResult = CoreOperationResult<'imageGeneration.test'>

const settings = useSettingsRoute()
const workspace = useEditingWorkspace()
const session = computed(() =>
  workspace.state.project ? workspace.state.sessionId : '',
)
const config = ref<Config>()
const busy = ref(false)
const testing = ref(false)
const error = ref('')
const result = ref<TestResult>()
const resultSession = ref('')

const readyCount = computed(() => {
  const p = config.value?.providers
  if (!p) return 0
  return [
    p.gpt_subscription?.ready,
    p.gemini_subscription?.ready,
    p.grok_subscription?.ready,
    p.volcengine_image?.ready,
    p.aliyun_image?.ready,
    p.minimax_image?.ready,
  ].filter(Boolean).length
})

const noEngineReady = computed(
  () => Boolean(config.value) && readyCount.value === 0,
)

const badge = computed(() => {
  const state = config.value
  if (!state) return '读取中'
  if (!state.enabled) return '已关闭'
  if (readyCount.value === 0) return '暂无可用引擎'
  return `${readyCount.value} 路引擎就绪`
})

const testHint = computed(() => {
  const state = config.value
  if (!state?.enabled) return '开启生图后可测试。'
  if (!state.active)
    return '请先前往「设置 › ACP」登录或前往「设置 › 媒体引擎」填写云厂商 Key。'
  if (
    state.preferredProvider !== 'auto' &&
    !state.providers[state.preferredProvider]?.ready
  )
    return '首选引擎未就绪，测试将自动顺延到其他可用引擎。'
  return session.value
    ? '生成结果将保存到当前工程与全局资源库，并标注厂商与模型名。'
    : '用当前设置预览生成结果。'
})

const engineSelectOptions: SelectOption<
  NonNullable<Config['preferredProvider']>
>[] = [
  { value: 'auto', label: '自动选择（本级 ACP 优先 · 报错逐级顺延）' },
  { value: 'gpt_subscription', label: '手动指定 · Codex（gpt-image-1）' },
  {
    value: 'gemini_subscription',
    label: '手动指定 · Antigravity（gemini-3-pro-image）',
  },
  { value: 'grok_subscription', label: '手动指定 · Grok（grok-2-image）' },
  { value: 'volcengine_image', label: '手动指定 · 火山 Seedream' },
  { value: 'aliyun_image', label: '手动指定 · 阿里云万相 / Qwen-Image' },
  { value: 'minimax_image', label: '手动指定 · MiniMax Image' },
]

const qualities = [
  { value: 'standard', label: '标准' },
  { value: 'high', label: '高清' },
] as const

const providerRows = computed(() => {
  const p = config.value?.providers
  return [
    {
      key: 'gpt_subscription',
      title: 'Codex（ACP 原生）',
      model: p?.gpt_subscription?.model ?? 'gpt-image-1',
      iconId: 'codex',
      ready: Boolean(p?.gpt_subscription?.ready),
      kind: 'acp' as const,
    },
    {
      key: 'gemini_subscription',
      title: 'Antigravity（ACP 原生）',
      model: p?.gemini_subscription?.model ?? 'gemini-3-pro-image',
      iconId: 'antigravity',
      ready: Boolean(p?.gemini_subscription?.ready),
      kind: 'acp' as const,
    },
    {
      key: 'grok_subscription',
      title: 'Grok（ACP 原生）',
      model: p?.grok_subscription?.model ?? 'grok-2-image',
      iconId: 'grok_cli',
      ready: Boolean(p?.grok_subscription?.ready),
      kind: 'acp' as const,
    },
    {
      key: 'volcengine_image',
      title: '火山方舟 Seedream',
      model: p?.volcengine_image?.model ?? 'doubao-seedream-4-0-250828',
      iconId: 'volcengine',
      ready: Boolean(p?.volcengine_image?.ready),
      kind: 'cloud' as const,
    },
    {
      key: 'aliyun_image',
      title: '阿里云万相 / Qwen-Image',
      model: p?.aliyun_image?.model ?? 'wan2.7-image-pro',
      iconId: 'dashscope',
      ready: Boolean(p?.aliyun_image?.ready),
      kind: 'cloud' as const,
    },
    {
      key: 'minimax_image',
      title: 'MiniMax 生图',
      model: p?.minimax_image?.model ?? 'MiniMax-H3-Image',
      iconId: 'minimax',
      ready: Boolean(p?.minimax_image?.ready),
      kind: 'cloud' as const,
    },
  ]
})

const locked = computed(() => busy.value || testing.value || !config.value)
const failure = (cause: unknown) =>
  cause instanceof Error ? cause.message : String(cause)

async function load() {
  if (busy.value || testing.value) return
  busy.value = true
  error.value = ''
  try {
    config.value = await core('imageGeneration.getConfig')
  } catch (cause) {
    error.value = failure(cause)
  } finally {
    busy.value = false
  }
}

async function save(update: Update) {
  if (locked.value) return
  busy.value = true
  error.value = ''
  result.value = undefined
  try {
    config.value = await core('imageGeneration.setConfig', update)
  } catch (cause) {
    error.value = failure(cause)
  } finally {
    busy.value = false
  }
}

async function generate() {
  if (locked.value || !config.value?.active) return
  testing.value = true
  error.value = ''
  result.value = undefined
  resultSession.value = session.value
  try {
    result.value = resultSession.value
      ? await core('imageGeneration.test', { sessionId: resultSession.value })
      : await core('imageGeneration.test')
  } catch (cause) {
    error.value = failure(cause)
  } finally {
    testing.value = false
  }
}

async function showLibrary(assetId?: string) {
  const sessionId = session.value
  if (!sessionId || (assetId && resultSession.value !== sessionId)) return
  if (assetId) {
    try {
      await workspace.refreshFromDisk(sessionId)
      if (session.value !== sessionId) return
      if (
        !workspace.state.project?.assets.some((asset) => asset.id === assetId)
      ) {
        error.value = '当前工程素材库中找不到这张测试图。'
        return
      }
      workspace.selectView('live')
      workspace.selectAsset(assetId)
    } catch (cause) {
      error.value = failure(cause)
      return
    }
  }
  await settings.closeSettings()
  if (session.value === sessionId)
    window.dispatchEvent(new Event('cutroom:open-asset-library'))
}

function resultProviderLabel(provider: string): string {
  if (provider === 'gpt_subscription') return 'Codex'
  if (provider === 'grok_subscription') return 'Grok'
  if (provider === 'volcengine_image') return '火山引擎 Seedream'
  if (provider === 'aliyun_image') return '阿里云万相'
  if (provider === 'minimax_image') return 'MiniMax 生图'
  return 'Antigravity'
}

useSettingsHeader({
  actions: () => [
    refreshAction(load, { disabled: busy.value || testing.value }),
  ],
})
onMounted(load)
</script>

<template>
  <SettingsSection
    intro="默认「自动选择」：当前会话 ACP 原生生图优先，本级没有或报错时逐级顺延至其他已就绪引擎；也可手动指定任一 ACP 或三家云厂商生图。"
  >
    <Notice
      v-if="noEngineReady"
      tone="warn"
      title="当前未检测到可用的生图引擎"
      data-testid="image-no-engine-notice"
    >
      可前往「设置 › ACP」完成登录授权，或在「设置 ›
      媒体引擎」填写阿里云、火山引擎或 MiniMax API Key。
      <template #actions>
        <LinkButton @click="settings.selectSection('acp')">
          前往 ACP 登录 →
        </LinkButton>
        <LinkButton @click="settings.selectSection('media_engine')">
          前往媒体引擎 →
        </LinkButton>
      </template>
    </Notice>

    <SettingsGroup title="可用生图通道（3 ACP + 3 云厂商）">
      <SettingsRow
        v-for="item in providerRows"
        :key="item.key"
        :title="item.title"
        :description="`模型：${item.model}`"
        :data-image-provider="item.key"
      >
        <template #leading>
          <Avatar
            kind="logo"
            :icon-id="item.iconId"
            :label="item.title"
            :size="20"
          />
        </template>
        <Badge :tone="item.ready ? 'ok' : 'neutral'" variant="dot-label">
          {{
            item.ready
              ? item.kind === 'acp'
                ? '已授权 · 可用'
                : '已复用 Key · 可用'
              : item.kind === 'acp'
                ? '未登录 · 不可用'
                : '未配置 Key'
          }}
        </Badge>
      </SettingsRow>
    </SettingsGroup>

    <SettingsGroup title="生图配置">
      <SettingsRow
        class="image-summary"
        title="启用生图"
        description="允许在剪辑与封面流程中调用已就绪的 ACP 生图引擎。"
        label-for="enable-subscription-images"
      >
        <template #leading>
          <ImageIcon :size="16" aria-hidden="true" />
        </template>
        <Badge
          :tone="config?.active ? 'ok' : 'neutral'"
          variant="dot-label"
          role="status"
          >{{ badge }}</Badge
        >
        <Switch
          id="enable-subscription-images"
          :model-value="config?.enabled ?? false"
          :disabled="locked"
          @update:model-value="(enabled) => save({ enabled })"
        />
      </SettingsRow>
      <SettingsRow
        title="首选引擎"
        description="自动模式本级 ACP 优先、缺失或报错逐级顺延；手动指定则优先使用所选引擎。"
      >
        <Select
          aria-label="首选引擎"
          :options="engineSelectOptions"
          :model-value="config?.preferredProvider ?? 'auto'"
          :disabled="locked || !config?.enabled"
          @update:model-value="
            (preferredProvider) =>
              preferredProvider &&
              save({
                preferredProvider: preferredProvider as NonNullable<
                  Config['preferredProvider']
                >,
              })
          "
        />
      </SettingsRow>
      <SettingsRow title="默认画质">
        <Segmented
          aria-label="默认画质"
          :options="
            qualities.map((item) => ({
              ...item,
              disabled: locked || !config?.enabled,
            }))
          "
          :model-value="config?.defaultQuality"
          @change="(defaultQuality) => save({ defaultQuality })"
        />
      </SettingsRow>
      <SettingsRow title="测试生图" :description="testHint">
        <Button
          size="sm"
          variant="primary"
          :disabled="locked || !config?.active"
          @click="generate"
          >{{ testing ? '正在生成…' : '测试生图' }}</Button
        >
        <template #below>
          <LinkButton @click="settings.selectSection('acp')">
            前往 ACP 管理授权 →
          </LinkButton>
        </template>
      </SettingsRow>
      <Notice v-if="error" tone="error" :title="error" />
      <div v-if="result" class="test-result" role="status">
        <img
          :src="`data:${result.thumbnail.mimeType};base64,${result.thumbnail.data}`"
          alt="测试生成的图片"
        />
        <span>{{ resultProviderLabel(result.provider) }} 已生成测试图。</span>
        <Button
          v-if="result.assetId && session && resultSession === session"
          size="sm"
          variant="secondary"
          @click="showLibrary(result.assetId)"
          >查看素材</Button
        >
      </div>
    </SettingsGroup>
    <LinkButton v-if="session" @click="showLibrary()"
      >打开工程素材库 →</LinkButton
    >
  </SettingsSection>
</template>

<style scoped>
.image-summary.ds-settings-row {
  grid-template-columns: auto minmax(0, 1fr) auto;
}
.image-summary.ds-settings-row :deep(.control) {
  grid-column: 3;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
.test-result {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--radius-cell);
  background: rgb(var(--surface-raised));
  font-size: var(--fs-xs);
  color: rgb(var(--text-2));
}
.test-result img {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: var(--radius-row);
}
</style>
