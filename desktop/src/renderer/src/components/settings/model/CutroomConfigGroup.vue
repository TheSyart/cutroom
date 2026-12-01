<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { openPath } from '../../../api/backend'
import { getCutroomConfig, updateCutroomConfig } from '../../../api/model'
import { useAppContext } from '../../../composables/useAppContext'
import type { CutroomConfigSummary } from '../../../types'
import Button from '../../ui/Button.vue'
import Segmented from '../../ui/Segmented.vue'
import Switch from '../../ui/Switch.vue'
import { SettingsCard, SettingsGroup, SettingsRow } from '../ui'

const ctx = useAppContext()
const config = ref<CutroomConfigSummary | null>(null)
const saving = ref(false)
const error = ref('')

const CONTEXT_OPTIONS = [
  { value: 512_000, label: '512K' },
  { value: 1_000_000, label: '1M' },
  { value: 2_000_000, label: '2M' },
]

const THRESHOLD_OPTIONS = [
  { value: 0.8, label: '80%' },
  { value: 0.85, label: '85%' },
  { value: 0.9, label: '90%' },
]

const shortPath = computed(() => {
  const full = config.value?.path ?? ''
  if (!full) return 'cutroom.config.json'
  const parts = full.split('/').filter(Boolean)
  if (parts.length <= 2) return full
  return `…/${parts.slice(-2).join('/')}`
})

const autoCompactSummary = computed(() => {
  const current = config.value
  if (!current) return '控制上下文接近上限时是否自动压缩较早对话'
  if (!current.compaction.auto) {
    return '已关闭自动压缩；可随时点击对话框上下文圆环手动触发 /compact'
  }
  const win = current.models.defaults.contextWindowTokens
  const pct = Math.round(current.compaction.thresholdRatio * 100)
  const trigger = Math.round(win * current.compaction.thresholdRatio)
  const winText =
    win >= 1_000_000
      ? `${Number((win / 1_000_000).toFixed(1))}M`
      : `${Math.round(win / 1000)}K`
  const triggerText =
    trigger >= 1_000_000
      ? `${Number((trigger / 1_000_000).toFixed(2))}M`
      : `${Math.round(trigger / 1000)}K`
  return `${winText} 上下文达到 ${pct}%（约 ${triggerText} tokens）时自动压缩`
})

async function load(): Promise<void> {
  if (typeof getCutroomConfig !== 'function') return
  try {
    config.value = await getCutroomConfig()
  } catch {
    // Non-fatal in minimal test harnesses that don't register cutroomConfig.get.
  }
}

async function savePatch(
  patch: Parameters<typeof updateCutroomConfig>[0],
  notice: string,
): Promise<void> {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    config.value = await updateCutroomConfig(patch)
    ctx.showToast(notice)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = false
  }
}

async function revealConfigFile(): Promise<void> {
  try {
    await openPath({ kind: 'diagnostic', rowId: 'cutroom-config' })
  } catch (cause) {
    ctx.showError(cause, '打开配置文件失败')
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <SettingsGroup
    v-if="config"
    variant="stack"
    title="项目配置文件与上下文策略"
    data-testid="cutroom-config-group"
  >
    <p v-if="error" class="cfg-error" role="alert">{{ error }}</p>
    <SettingsCard variant="default">
      <SettingsRow
        title="专属配置文件"
        description="模型、压缩策略、搜索、生图与转写设置统一保存在此文件（密钥密文存储）"
      >
        <div class="path-actions">
          <code class="path-code" :title="config.path">{{ shortPath }}</code>
          <Button size="sm" variant="secondary" @click="revealConfigFile">
            在访达中显示
          </Button>
        </div>
      </SettingsRow>
      <SettingsRow
        title="新建模型默认上下文"
        description="新增、同步或未匹配目录的云端模型默认采用此上下文上限"
      >
        <Segmented
          :model-value="config.models.defaults.contextWindowTokens"
          :options="CONTEXT_OPTIONS"
          :disabled="saving"
          label="新建模型默认上下文"
          @update:model-value="
            (val) =>
              savePatch(
                { models: { defaults: { contextWindowTokens: Number(val) } } },
                `已将默认上下文更新为 ${Number(val) >= 1_000_000 ? `${Number(val) / 1_000_000}M` : `${Math.round(Number(val) / 1000)}K`}`,
              )
          "
        />
      </SettingsRow>
      <SettingsRow
        title="自动压缩上下文"
        :description="autoCompactSummary"
      >
        <div class="compact-controls">
          <Segmented
            v-if="config.compaction.auto"
            :model-value="config.compaction.thresholdRatio"
            :options="THRESHOLD_OPTIONS"
            :disabled="saving"
            label="自动压缩触发比例"
            @update:model-value="
              (val) =>
                savePatch(
                  { compaction: { thresholdRatio: Number(val) } },
                  `已将自动压缩阈值调整为 ${Math.round(Number(val) * 100)}%`,
                )
            "
          />
          <Switch
            :model-value="config.compaction.auto"
            :disabled="saving"
            label="自动压缩上下文"
            @update:model-value="
              (checked) =>
                savePatch(
                  { compaction: { auto: checked } },
                  checked ? '已开启自动上下文压缩' : '已关闭自动上下文压缩',
                )
            "
          />
        </div>
      </SettingsRow>
    </SettingsCard>
  </SettingsGroup>
</template>

<style scoped>
.cfg-error {
  margin: 0 0 var(--space-2);
  font-size: var(--fs-xxs);
  color: rgb(var(--error));
}

.path-actions,
.compact-controls {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.path-code {
  max-width: 240px;
  padding: var(--space-0-5) var(--space-2);
  border-radius: var(--r-xs);
  background: rgb(var(--surface-raised));
  box-shadow: 0 0 0 0.5px var(--stroke-2);
  font: var(--font-code-small);
  color: rgb(var(--text-2));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
