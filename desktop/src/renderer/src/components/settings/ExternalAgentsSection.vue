<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-vue-next'
import type {
  ExternalAgentPluginId,
  ExternalAgentPluginStatus,
  ExternalAgentPluginsOverview,
} from '@emperor/core/api'
import {
  installExternalAgentPlugins,
  listExternalAgentPlugins,
  uninstallExternalAgentPlugin,
} from '../../api/model'
import { useAppContext } from '../../composables/useAppContext'
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
import Notice from '../ui/Notice.vue'
import { refreshAction, useSettingsHeader } from './settingsHeader'
import { SettingsCard, SettingsGroup, SettingsSection } from './ui'

const ctx = useAppContext()

const overview = ref<ExternalAgentPluginsOverview | null>(null)
const loading = ref(false)
const errorText = ref('')
const busyById = ref<Partial<Record<ExternalAgentPluginId, boolean>>>({})
const expandedIds = ref<Set<ExternalAgentPluginId>>(new Set())
const copiedGeneric = ref(false)

const hosts = computed(() => overview.value?.hosts ?? [])

function hostShortCode(id: ExternalAgentPluginId): string {
  switch (id) {
    case 'antigravity':
      return 'AG'
    case 'claude_code':
      return 'CC'
    case 'codex':
      return 'CX'
    case 'cursor':
      return 'CU'
    case 'claude_desktop':
      return 'CD'
  }
}

function hostDescription(host: ExternalAgentPluginStatus): string {
  switch (host.id) {
    case 'antigravity':
      return '原生一体式插件包（自动迁出旧版裸 mcp_config.json，输入框 @ -> Plugins 直接显示 Cutroom）'
    case 'claude_code':
      return '注册 ~/.claude.json 并同步 8 项托管命名空间技能，任意工作目录均可直接剪辑'
    case 'codex':
      return '写入 config.toml 与 cutroom-* 命名空间技能（完全隔离已有自有技能）'
    case 'cursor':
      return '注册 ~/.cursor/mcp.json 并同步 8 项 cutroom-* 命名空间技能'
    case 'claude_desktop':
      return '通过 initialize.instructions 与 cutroom_skill 协议自举动态获取全部 8 项技能'
  }
}

function stateBadge(host: ExternalAgentPluginStatus): {
  tone: 'ok' | 'accent' | 'warn' | 'neutral'
  label: string
  dot: boolean
} {
  if (host.installState === 'installed_local') {
    return {
      tone: 'ok',
      label: `已安装 v${host.version || overview.value?.pluginVersion || '0.2.1'}`,
      dot: true,
    }
  }
  if (host.installState === 'installed_marketplace') {
    return { tone: 'accent', label: '已通过商店安装', dot: true }
  }
  if (host.installState === 'update_available') {
    return { tone: 'warn', label: '有新版 Skill 可同步', dot: true }
  }
  if (host.installState === 'legacy_mcp_only') {
    return { tone: 'warn', label: '仅旧版裸 MCP · 建议升级插件包', dot: true }
  }
  return {
    tone: 'neutral',
    label: host.clientDetected ? '未安装' : '本机未检测到客户端',
    dot: false,
  }
}

function toggleExpand(id: ExternalAgentPluginId): void {
  const next = new Set(expandedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedIds.value = next
}

async function load(notify = false): Promise<void> {
  loading.value = true
  errorText.value = ''
  try {
    overview.value = await listExternalAgentPlugins()
    if (notify) ctx.showToast('已完成 5 大外部宿主环境与商店插件检测')
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    loading.value = false
  }
}

async function handleInstall(host: ExternalAgentPluginStatus): Promise<void> {
  if (busyById.value[host.id]) return
  busyById.value = { ...busyById.value, [host.id]: true }
  errorText.value = ''
  try {
    overview.value = await installExternalAgentPlugins({ ids: [host.id] })
    ctx.showToast(
      `已授权并同步 Cutroom 插件包到 ${host.title}（含 ${host.skillsCount} 项 cutroom-* 技能）`,
    )
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    busyById.value = { ...busyById.value, [host.id]: false }
  }
}

async function handleUninstall(host: ExternalAgentPluginStatus): Promise<void> {
  if (busyById.value[host.id]) return
  busyById.value = { ...busyById.value, [host.id]: true }
  errorText.value = ''
  try {
    overview.value = await uninstallExternalAgentPlugin({ id: host.id })
    ctx.showToast(`已干净卸载 ${host.title} 中的 Cutroom 受管插件包`)
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    busyById.value = { ...busyById.value, [host.id]: false }
  }
}

async function copyGenericJson(): Promise<void> {
  const text = overview.value?.genericMcpConfigJson
  if (!text) return
  try {
    await navigator.clipboard?.writeText(text)
    copiedGeneric.value = true
    ctx.showToast('已复制标准 npx cutroom-mcp 配置 JSON')
    setTimeout(() => {
      copiedGeneric.value = false
    }, 2000)
  } catch {
    ctx.showToast('复制失败，请手动选中下方 JSON 复制')
  }
}

useSettingsHeader({
  actions: () => [
    refreshAction(() => load(true), {
      busy: loading.value,
      label: '重新探测',
    }),
  ],
})

onMounted(() => {
  void load(false)
})
</script>

<template>
  <SettingsSection
    intro="授权并管理本机外部 Agent 的 Cutroom 插件包（含 cutroom-mcp 本地桥接与 8 项 cutroom-* 独立命名空间创作技能，升级后自动同步且支持一键零残留卸载）。"
    data-testid="external-agents-section"
  >
    <Notice v-if="errorText" tone="error" :title="errorText" />

    <div class="host-list">
      <SettingsCard
        v-for="host in hosts"
        :key="host.id"
        :title="host.title"
        :description="hostDescription(host)"
        :data-external-host="host.id"
      >
        <template #leading>
          <span class="host-monogram" aria-hidden="true">{{
            hostShortCode(host.id)
          }}</span>
        </template>

        <template #meta>
          <Badge
            :tone="stateBadge(host).tone"
            :variant="stateBadge(host).dot ? 'dot-label' : 'soft'"
            :data-host-state="host.installState"
          >
            {{ stateBadge(host).label }}
          </Badge>
        </template>

        <template #actions>
          <div class="host-actions">
            <Button
              size="sm"
              variant="ghost"
              :data-testid="`expand-host-${host.id}`"
              @click="toggleExpand(host.id)"
            >
              <span>{{ expandedIds.has(host.id) ? '收起' : '明细' }}</span>
              <ChevronUp v-if="expandedIds.has(host.id)" :size="13" />
              <ChevronDown v-else :size="13" />
            </Button>

            <template v-if="host.installState === 'installed_local'">
              <Button
                size="sm"
                variant="ghost"
                :loading="Boolean(busyById[host.id])"
                :data-testid="`uninstall-host-${host.id}`"
                @click="handleUninstall(host)"
              >
                卸载插件
              </Button>
            </template>

            <template
              v-else-if="
                host.installState === 'update_available' ||
                host.installState === 'legacy_mcp_only'
              "
            >
              <Button
                size="sm"
                variant="primary"
                :loading="Boolean(busyById[host.id])"
                :data-testid="`install-host-${host.id}`"
                @click="handleInstall(host)"
              >
                {{
                  host.installState === 'legacy_mcp_only'
                    ? '升级插件包'
                    : '热更新插件包'
                }}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                :loading="Boolean(busyById[host.id])"
                :data-testid="`uninstall-host-${host.id}`"
                @click="handleUninstall(host)"
              >
                卸载
              </Button>
            </template>

            <template v-else-if="host.installState === 'installed_marketplace'">
              <Button size="sm" variant="secondary" disabled>
                由商店托管
              </Button>
            </template>

            <template v-else>
              <Button
                size="sm"
                :variant="host.clientDetected ? 'primary' : 'secondary'"
                :loading="Boolean(busyById[host.id])"
                :data-testid="`install-host-${host.id}`"
                @click="handleInstall(host)"
              >
                {{ host.clientDetected ? '授权安装' : '仍强制写入' }}
              </Button>
            </template>
          </div>
        </template>

        <div
          v-if="expandedIds.has(host.id)"
          class="host-disclosure"
          :data-testid="`host-detail-${host.id}`"
        >
          <div class="disclosure-label">托管路径</div>
          <div v-for="path in host.targetPaths" :key="path" class="mono-path">
            {{ path }}
          </div>
          <div class="disclosure-label">包含组件</div>
          <div class="component-chips">
            <span
              v-for="item in host.components"
              :key="item"
              class="component-chip"
            >
              {{ item }}
            </span>
          </div>
        </div>
      </SettingsCard>
    </div>

    <SettingsGroup
      title="通用 MCP 客户端配置"
      description="适用于 Windsurf、OpenClaw 等任意支持标准 MCP 的客户端；首次连接自动下发 instructions 并通过 cutroom_skill 按需获取全部 8 套技能。"
    >
      <div class="generic-card">
        <div class="generic-head">
          <span class="generic-caption">标准跨平台 npx 启动配置</span>
          <Button
            size="sm"
            variant="secondary"
            data-testid="copy-generic-mcp-json"
            @click="copyGenericJson"
          >
            <Check v-if="copiedGeneric" :size="13" />
            <Copy v-else :size="13" />
            <span>{{ copiedGeneric ? '已复制' : '复制标准 JSON' }}</span>
          </Button>
        </div>
        <pre class="generic-code" data-testid="generic-mcp-json-code">{{
          overview?.genericMcpConfigJson || ''
        }}</pre>
      </div>
    </SettingsGroup>
  </SettingsSection>
</template>

<style scoped>
.host-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2-5);
}

.host-monogram {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: var(--weight-semibold);
  letter-spacing: -0.02em;
  color: rgb(var(--text-1));
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
}

.host-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1-5);
  flex-wrap: wrap;
}

.host-disclosure {
  margin-top: var(--space-2-5);
  padding-top: var(--space-2-5);
  border-top: 1px dashed var(--stroke-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-1-5);
}

.disclosure-label {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
  font-weight: var(--weight-medium);
}

.mono-path {
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
  border-radius: 7px;
  padding: 5px 8px;
  overflow-wrap: anywhere;
}

.component-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.component-chip {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
  border-radius: 6px;
  padding: 2px 8px;
}

.generic-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: 12px;
  background: rgb(var(--surface-1));
  border: 1px solid var(--stroke-2);
}

.generic-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.generic-caption {
  font-size: var(--fs-xs);
  font-weight: var(--weight-medium);
  color: rgb(var(--text-2));
}

.generic-code {
  margin: 0;
  padding: var(--space-2-5) var(--space-3);
  border-radius: 8px;
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  line-height: 1.5;
  color: rgb(var(--text-2));
  overflow-x: auto;
}
</style>
