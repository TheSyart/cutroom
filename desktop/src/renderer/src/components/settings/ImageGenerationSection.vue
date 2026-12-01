<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue'
import type { CoreOperationArgs, CoreOperationResult } from '@emperor/core/api'
import { core } from '../../api/http'
import { useEditingWorkspace } from '../editing/editingStore'
import { Image as ImageIcon } from 'lucide-vue-next'
import Avatar from '../ui/Avatar.vue'
import Button from '../ui/Button.vue'
import LinkButton from '../ui/LinkButton.vue'
import Segmented from '../ui/Segmented.vue'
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
const badge = computed(() => {
  const state = config.value
  if (!state) return '读取中'
  if (!state.enabled) return '已关闭'
  const gpt = state.providers.gpt_subscription.ready
  const gemini = state.providers.gemini_subscription.ready
  return gpt && gemini
    ? '双订阅就绪'
    : gpt
      ? '仅 GPT 就绪'
      : gemini
        ? '仅 Gemini 就绪'
        : '未连接'
})
const testHint = computed(() => {
  const state = config.value
  if (!state?.enabled) return '开启订阅生图后可测试。'
  if (!state.active) return '登录 GPT 订阅或本机 Gemini 生图 CLI 后再试。'
  if (
    state.preferredProvider !== 'auto' &&
    !state.providers[state.preferredProvider].ready
  )
    return '首选引擎未连接，测试将使用可用订阅。'
  return session.value
    ? '生成结果将保存到当前工程素材库。'
    : '用当前设置预览生成结果。'
})
const engines = [
  { value: 'auto', label: '自动' },
  {
    value: 'gemini_subscription',
    label: 'Gemini 订阅',
    icon: () =>
      h(Avatar, { kind: 'logo', iconId: 'gemini', label: 'Gemini', size: 16 }),
  },
  {
    value: 'gpt_subscription',
    label: 'GPT 订阅',
    icon: () =>
      h(Avatar, { kind: 'logo', iconId: 'openai', label: 'OpenAI', size: 16 }),
  },
] as const
const qualities = [
  { value: 'standard', label: '标准' },
  { value: 'high', label: '高清' },
] as const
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
useSettingsHeader({
  actions: () => [
    refreshAction(load, { disabled: busy.value || testing.value }),
  ],
})
onMounted(load)
</script>

<template>
  <SettingsSection intro="设置用于生成图片的引擎与画质。">
    <SettingsGroup>
      <SettingsRow
        class="image-summary"
        title="订阅生图"
        description="生成封面、插画和补充镜头。"
      >
        <template #leading
          ><ImageIcon :size="16" aria-hidden="true"
        /></template>
        <Badge
          :tone="config?.active ? 'ok' : 'neutral'"
          variant="dot-label"
          role="status"
          >{{ badge }}</Badge
        >
      </SettingsRow>
      <SettingsRow
        title="启用生图"
        description="使用「套餐」中已连接的订阅。"
        label-for="enable-subscription-images"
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
        description="自动模式会按任务和可用订阅选择。"
      >
        <Segmented
          aria-label="首选引擎"
          :options="
            engines.map((item) => ({
              ...item,
              disabled: locked || !config?.enabled,
            }))
          "
          :model-value="config?.preferredProvider"
          @change="(preferredProvider) => save({ preferredProvider })"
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
        <template #below
          ><LinkButton @click="settings.selectSection('plans')"
            >管理套餐连接 →</LinkButton
          ></template
        >
      </SettingsRow>
      <Notice v-if="error" tone="error" :title="error" />
      <div v-if="result" class="test-result" role="status">
        <img
          :src="`data:${result.thumbnail.mimeType};base64,${result.thumbnail.data}`"
          alt="测试生成的图片"
        />
        <span
          >{{
            result.provider === 'gpt_subscription' ? 'GPT 订阅' : 'Gemini 订阅'
          }}已生成测试图。</span
        >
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
  grid-row: 1;
}
.test-result {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
}
.test-result img {
  width: 76px;
  height: 60px;
  object-fit: contain;
  border-radius: var(--radius-row);
  background: rgb(var(--surface-canvas));
}
</style>
