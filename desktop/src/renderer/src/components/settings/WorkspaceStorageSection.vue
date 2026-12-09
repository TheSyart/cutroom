<script setup lang="ts">
/**
 * Settings › 工作区与缓存 — Local project workspace directory & rebuildable
 * media proxy / waveform / motion cache management. Cloud ASR & TTS live in
 * Settings › 媒体引擎 › 音频与转写.
 */
import { onMounted, ref } from 'vue'
import type { CoreOperationResult } from '@emperor/core/api'
import { core } from '../../api/http'
import { selectDirectory } from '../../api/backend'
import Button from '../ui/Button.vue'
import Notice from '../ui/Notice.vue'
import {
  SettingsCard,
  SettingsGroup,
  SettingsRow,
  SettingsSection,
} from './ui'
import { refreshAction, useSettingsHeader } from './settingsHeader'

type WorkspaceConfig = CoreOperationResult<'videoProject.workspaceConfig'>
type CacheUsage = CoreOperationResult<'videoProject.mediaCacheUsage'>

const workspaceConfig = ref<WorkspaceConfig | null>(null)
const cacheUsage = ref<CacheUsage | null>(null)
const loading = ref(false)
const workspaceBusy = ref(false)
const cacheBusy = ref(false)
const feedback = ref('')
const error = ref('')

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`
  if (size < 1024 ** 2) return `${(size / 1024).toFixed(1)} KiB`
  if (size < 1024 ** 3) return `${(size / 1024 ** 2).toFixed(1)} MiB`
  return `${(size / 1024 ** 3).toFixed(2)} GiB`
}

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const [ws, cache] = await Promise.all([
      core('videoProject.workspaceConfig'),
      core('videoProject.mediaCacheUsage'),
    ])
    workspaceConfig.value = ws
    cacheUsage.value = cache
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
}

async function chooseDirectory(): Promise<void> {
  if (workspaceBusy.value) return
  workspaceBusy.value = true
  error.value = ''
  feedback.value = ''
  try {
    const dir = (
      await selectDirectory({
        title: '选择默认工程工作区目录',
        createDirectory: true,
      })
    )?.trim()
    if (!dir) return
    workspaceConfig.value = await core('videoProject.setWorkspaceConfig', {
      defaultProjectsDir: dir,
    })
    feedback.value = '默认工程目录已更新。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    workspaceBusy.value = false
  }
}

async function resetDirectory(): Promise<void> {
  if (workspaceBusy.value) return
  workspaceBusy.value = true
  error.value = ''
  feedback.value = ''
  try {
    workspaceConfig.value = await core('videoProject.setWorkspaceConfig', {
      defaultProjectsDir: null,
    })
    feedback.value = '已恢复默认工程目录。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    workspaceBusy.value = false
  }
}

async function clearCache(): Promise<void> {
  if (cacheBusy.value) return
  cacheBusy.value = true
  error.value = ''
  feedback.value = ''
  try {
    const res = await core('videoProject.clearMediaCache')
    cacheUsage.value = res
    feedback.value = '可重建媒体代理与波形缓存已清理。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    cacheBusy.value = false
  }
}

useSettingsHeader({
  actions: () => [
    refreshAction(load, { disabled: loading.value || cacheBusy.value }),
  ],
})

onMounted(load)
</script>

<template>
  <SettingsSection
    intro="管理默认剪辑工程存放路径与本地代理缓存。云端语音转写与配音已统一收敛至「媒体引擎 › 音频与转写」。"
  >
    <Notice v-if="error" tone="error" :title="error" />
    <p v-if="feedback" class="ws-feedback" role="status">{{ feedback }}</p>

    <SettingsGroup label="工程工作区">
      <SettingsCard>
        <SettingsRow
          title="默认工程存放目录"
          description="新建工程与外部 MCP 自动创建工程时的默认根目录。"
        >
          <div class="ws-actions">
            <Button
              v-if="workspaceConfig?.configuredDir"
              size="sm"
              variant="ghost"
              :disabled="workspaceBusy"
              @click="resetDirectory"
            >
              恢复默认
            </Button>
            <Button
              size="sm"
              variant="secondary"
              :loading="workspaceBusy"
              @click="chooseDirectory"
            >
              更改目录
            </Button>
          </div>
        </SettingsRow>
        <div class="ws-path-box">
          {{ workspaceConfig?.effectiveDir ?? '读取中…' }}
        </div>
      </SettingsCard>
    </SettingsGroup>

    <SettingsGroup label="媒体代理与渲染缓存">
      <SettingsCard>
        <SettingsRow
          title="可重建缓存占用"
          description="仅清理代理视频、波形与抽帧临时文件，绝不影响工程原片与全局资源库。"
        >
          <Button
            size="sm"
            variant="secondary"
            :loading="cacheBusy"
            :disabled="!cacheUsage || cacheUsage.bytes === 0"
            @click="clearCache"
          >
            清理缓存
          </Button>
        </SettingsRow>
        <div class="ws-stats">
          <div class="ws-stat">
            <span class="ws-stat-label">总占用空间</span>
            <strong class="ws-stat-value">{{
              cacheUsage ? formatBytes(cacheUsage.bytes) : '—'
            }}</strong>
          </div>
          <div class="ws-stat">
            <span class="ws-stat-label">缓存文件数</span>
            <strong class="ws-stat-value">{{
              cacheUsage ? `${cacheUsage.files} 个` : '—'
            }}</strong>
          </div>
        </div>
      </SettingsCard>
    </SettingsGroup>
  </SettingsSection>
</template>

<style scoped>
.ws-feedback {
  margin: 0;
  font-size: var(--fs-xxs);
  color: rgb(var(--ok));
}

.ws-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.ws-path-box {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-row);
  background: rgb(var(--surface-raised));
  border: 0.5px solid var(--stroke-1);
  font-family: var(--font-mono);
  font-size: var(--fs-xs);
  color: rgb(var(--text-2));
  word-break: break-all;
}

.ws-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2-5);
}

.ws-stat {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--radius-row);
  background: rgb(var(--surface-raised));
  border: 0.5px solid var(--stroke-1);
}

.ws-stat-label {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
}

.ws-stat-value {
  font-size: var(--fs-base);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}
</style>
