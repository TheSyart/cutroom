<script setup lang="ts">
/** Settings › 网络搜索（默认使用 DeepSeek 官方搜索，填入或复用 Key 后自动开启）。 */
import { computed, onMounted, ref, watch } from 'vue'
import type { CoreOperationResult } from '@emperor/core/api'
import {
  Badge,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
  Switch,
  TextField,
} from '../ui'
import Button from '../../ui/Button.vue'
import Segmented from '../../ui/Segmented.vue'
import Avatar from '../../ui/Avatar.vue'
import { confirm } from '../../ui/confirm'
import { core } from '../../../api/http'

type WebSearchConfig = CoreOperationResult<'webSearch.getConfig'>

const props = defineProps<{
  /** Triggers a refresh when model connections change (e.g. adding DeepSeek). */
  refreshSignal?: string | number
}>()

const config = ref<WebSearchConfig | null>(null)
const apiKeyInput = ref('')
const keyMode = ref<'reuse' | 'separate'>('reuse')
const modes = [
  { value: 'reuse', label: '复用模型密钥' },
  { value: 'separate', label: '独立搜索密钥' },
] as const
const busy = ref(false)
const testing = ref(false)
const feedback = ref('')
const feedbackError = ref(false)
const canTest = computed(() =>
  Boolean(
    config.value?.enabled &&
    (keyMode.value === 'separate'
      ? apiKeyInput.value.trim() || config.value.hasDedicatedKey
      : config.value.reusableModelKeyTail),
  ),
)

const statusBadge = computed<{
  tone: 'ok' | 'warn' | 'neutral'
  label: string
}>(() => {
  const current = config.value
  if (!current) return { tone: 'neutral', label: '读取中' }
  if (!current.enabled) return { tone: 'neutral', label: '已关闭' }
  if (current.active && current.keySource === 'dedicated') {
    return {
      tone: 'ok',
      label: current.keyTail
        ? `已开启 · 独立密钥 …${current.keyTail}`
        : '已开启 · 独立密钥',
    }
  }
  if (current.active && current.keySource === 'model-route') {
    return {
      tone: 'ok',
      label: current.keyTail
        ? `已开启 · 复用 DeepSeek 模型密钥 …${current.keyTail}`
        : '已开启 · 复用 DeepSeek 模型密钥',
    }
  }
  return { tone: 'warn', label: '填写 API Key 后开启' }
})

const keyDescription = computed(() => {
  const current = config.value
  if (!current)
    return '默认使用 DeepSeek 官方联网搜索服务（api.deepseek.com）。'
  if (current.hasDedicatedKey) {
    return '已保存独立的 DeepSeek 搜索 API Key，可更换或移除（移除后将尝试自动复用 DeepSeek 官方模型密钥）。'
  }
  if (current.reusableModelKeyTail) {
    return `已自动复用「已配置模型」中 DeepSeek 官方连接的密钥（…${current.reusableModelKeyTail}），也可在此填写独立密钥覆盖。`
  }
  return '填写 DeepSeek API Key 后即自动为剪辑 Agent 开启联网搜索能力。'
})

async function load(): Promise<void> {
  try {
    config.value = await core('webSearch.getConfig')
    keyMode.value = config.value.hasDedicatedKey ? 'separate' : 'reuse'
  } catch (cause) {
    feedbackError.value = true
    feedback.value = cause instanceof Error ? cause.message : String(cause)
  }
}

async function toggleEnabled(enabled: boolean): Promise<void> {
  if (busy.value) return
  busy.value = true
  feedback.value = ''
  feedbackError.value = false
  try {
    config.value = await core('webSearch.setConfig', { enabled })
    feedback.value = enabled
      ? config.value.active
        ? '已开启 DeepSeek 联网搜索。'
        : '已开启默认联网搜索，填写 DeepSeek API Key 后立即生效。'
      : '已关闭联网搜索。'
  } catch (cause) {
    feedbackError.value = true
    feedback.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    busy.value = false
  }
}

async function saveKey(): Promise<void> {
  const trimmed = apiKeyInput.value.trim()
  if (busy.value || !trimmed) return
  busy.value = true
  feedback.value = ''
  feedbackError.value = false
  try {
    config.value = await core('webSearch.setConfig', {
      apiKey: trimmed,
      enabled: config.value?.enabled ?? true,
    })
    apiKeyInput.value = ''
    feedback.value = config.value.active
      ? 'DeepSeek API Key 已保存，联网搜索已开启。'
      : 'DeepSeek API Key 已保存（开启上方开关即可使用）。'
  } catch (cause) {
    feedbackError.value = true
    feedback.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    busy.value = false
  }
}

async function clearKey(): Promise<void> {
  if (busy.value) return
  busy.value = true
  feedback.value = ''
  feedbackError.value = false
  try {
    config.value = await core('webSearch.setConfig', { apiKey: null })
    keyMode.value = 'reuse'
    apiKeyInput.value = ''
    feedback.value =
      config.value.keySource === 'model-route'
        ? '已移除独立密钥，当前继续复用 DeepSeek 官方模型密钥。'
        : '已移除独立密钥。'
  } catch (cause) {
    feedbackError.value = true
    feedback.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    busy.value = false
  }
}

async function chooseMode(value: 'reuse' | 'separate') {
  if (busy.value || testing.value || value === keyMode.value) return
  if (value === 'reuse' && config.value?.hasDedicatedKey) {
    if (
      await confirm({
        title: '改用模型密钥？',
        body: '保存的独立搜索密钥将被移除。',
        confirmLabel: '移除并复用',
      })
    )
      await clearKey()
    return
  }
  keyMode.value = value
  feedback.value = ''
  apiKeyInput.value = ''
}

async function testSearch(): Promise<void> {
  if (testing.value || busy.value || !canTest.value) return
  testing.value = true
  feedback.value = ''
  feedbackError.value = false
  try {
    const draft = keyMode.value === 'separate' ? apiKeyInput.value.trim() : ''
    const result = await core('webSearch.test', draft ? { apiKey: draft } : {})
    feedback.value = `连接正常，返回 ${result.resultCount} 条搜索结果（${result.latencyMs} ms）。`
  } catch (cause) {
    feedbackError.value = true
    feedback.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    testing.value = false
  }
}

watch(
  () => props.refreshSignal,
  () => {
    void load()
  },
)

onMounted(() => {
  void load()
})
</script>

<template>
  <SettingsSection intro="配置剪辑助手检索网络资料时使用的服务。">
    <SettingsGroup title="搜索服务" data-testid="deepseek-web-search-group">
      <SettingsRow
        title="DeepSeek 官方搜索"
        description="允许剪辑 Agent 在查证背景资料、配乐风格或热点信息时自动联网搜索。"
      >
        <template #leading
          ><Avatar kind="logo" icon-id="deepseek" label="DeepSeek" :size="28"
        /></template>
        <div class="search-status">
          <Badge
            :tone="statusBadge.tone"
            variant="dot-label"
            data-testid="web-search-status"
          >
            {{ statusBadge.label }}
          </Badge>
          <Switch
            :model-value="config?.enabled ?? true"
            :disabled="busy || !config"
            aria-label="启用 DeepSeek 联网搜索"
            data-testid="web-search-toggle"
            @update:model-value="toggleEnabled"
          />
        </div>
      </SettingsRow>
      <SettingsRow title="搜索密钥" :description="keyDescription">
        <Segmented
          :options="
            modes.map((item) => ({
              ...item,
              disabled: busy || testing || !config,
            }))
          "
          :model-value="keyMode"
          aria-label="搜索密钥来源"
          @change="chooseMode"
        />
      </SettingsRow>
      <SettingsRow
        v-if="keyMode === 'separate'"
        title="DeepSeek API Key"
        label-for="deepseek-web-search-key"
        layout="stacked"
      >
        <TextField
          id="deepseek-web-search-key"
          v-model="apiKeyInput"
          type="password"
          autocomplete="off"
          :disabled="busy"
          :placeholder="
            config?.hasDedicatedKey
              ? '已保存独立密钥，输入新 Key 可覆盖'
              : config?.reusableModelKeyTail
                ? '可选：留空则复用已配置的 DeepSeek 模型密钥'
                : '输入 sk-… 填写 DeepSeek API Key'
          "
          data-testid="web-search-key-input"
          @keydown.enter.prevent="saveKey"
        />
        <template #below>
          <div class="search-actions">
            <Button
              size="sm"
              variant="secondary"
              :disabled="busy || !apiKeyInput.trim()"
              data-testid="web-search-save-key"
              @click="saveKey"
            >
              保存密钥
            </Button>
            <Button
              v-if="config?.hasDedicatedKey"
              size="sm"
              variant="ghost"
              :disabled="busy"
              data-testid="web-search-clear-key"
              @click="clearKey"
            >
              移除密钥
            </Button>
          </div>
        </template>
      </SettingsRow>
      <SettingsRow
        title="测试搜索"
        description="用当前选择的密钥验证搜索服务。"
      >
        <Button
          size="sm"
          variant="primary"
          :disabled="testing || busy || !canTest"
          data-testid="web-search-test"
          @click="testSearch"
          >{{ testing ? '测试中…' : '测试搜索' }}</Button
        >
      </SettingsRow>
      <p
        v-if="feedback"
        :role="feedbackError ? 'alert' : 'status'"
        class="search-feedback"
        :class="{ error: feedbackError }"
        data-testid="web-search-feedback"
      >
        {{ feedback }}
      </p>
    </SettingsGroup>
  </SettingsSection>
</template>

<style scoped>
.search-status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
}
.search-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.search-feedback {
  margin: 0;
  color: rgb(var(--text-3));
  font-size: var(--fs-xxxs);
  line-height: var(--lh-xxs);
}
.search-feedback.error {
  color: rgb(var(--error));
}
</style>
