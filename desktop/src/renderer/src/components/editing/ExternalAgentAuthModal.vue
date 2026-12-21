<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-vue-next'
import type {
  ExternalAgentPluginId,
  ExternalAgentPluginStatus,
  ExternalAgentPluginsOverview,
} from '@emperor/core/api'
import {
  dismissExternalAgentPrompt,
  installExternalAgentPlugins,
} from '../../api/model'
import ExternalAgentMark from '../settings/ExternalAgentMark.vue'
import ExternalAgentDetails from '../settings/ExternalAgentDetails.vue'
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
import IconButton from '../ui/IconButton.vue'
import Modal from '../ui/Modal.vue'
import Notice from '../ui/Notice.vue'
import { pushToast } from '../ui/toasts'

const CUTROOM_SKILL_CHIPS = [
  'cutroom-editorial-director',
  'cutroom-precision-editing',
  'cutroom-subtitle-craft',
  'cutroom-camera-and-transitions',
  'cutroom-motion-director',
  'cutroom-audio-designer',
  'cutroom-video-cover',
  'cutroom-platform-publish',
] as const

const props = defineProps<{
  overview: ExternalAgentPluginsOverview | null
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  installed: [overview: ExternalAgentPluginsOverview]
  dismissed: [overview: ExternalAgentPluginsOverview]
}>()

const selected = ref<Set<ExternalAgentPluginId>>(new Set())
const expanded = ref<Set<ExternalAgentPluginId>>(new Set())
const submitting = ref(false)
const errorText = ref('')

const displayHosts = computed<ExternalAgentPluginStatus[]>(() => {
  const all = props.overview?.hosts ?? []
  const detected = all.filter((h) => h.clientDetected)
  return detected.length > 0 ? detected : all
})

function isSelectable(host: ExternalAgentPluginStatus): boolean {
  return (
    host.installState !== 'installed_marketplace' &&
    host.installState !== 'installed_local'
  )
}

function syncInitialSelection(): void {
  const next = new Set<ExternalAgentPluginId>()
  for (const host of displayHosts.value) {
    if (isSelectable(host) && host.clientDetected) {
      next.add(host.id)
    }
  }
  selected.value = next
  errorText.value = ''
}

watch(
  () => [open.value, props.overview] as const,
  ([isOpen]) => {
    if (isOpen) syncInitialSelection()
  },
  { immediate: true },
)

const selectedIds = computed<ExternalAgentPluginId[]>(() =>
  displayHosts.value
    .filter((h) => isSelectable(h) && selected.value.has(h.id))
    .map((h) => h.id),
)

function toggleSelect(host: ExternalAgentPluginStatus): void {
  if (!isSelectable(host)) return
  const next = new Set(selected.value)
  if (next.has(host.id)) next.delete(host.id)
  else next.add(host.id)
  selected.value = next
}

function checked(host: ExternalAgentPluginStatus) {
  return isSelectable(host)
    ? selected.value.has(host.id)
    : host.installState === 'installed_local'
}

function toggleExpand(id: ExternalAgentPluginId): void {
  const next = new Set(expanded.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expanded.value = next
}

function stateBadge(host: ExternalAgentPluginStatus): {
  tone: 'ok' | 'accent' | 'warn' | 'neutral'
  label: string
} {
  if (host.installState === 'installed_local') {
    const version = host.version || props.overview?.pluginVersion
    return { tone: 'ok', label: version ? `已安装 v${version}` : '已安装' }
  }
  if (host.installState === 'installed_marketplace') {
    return { tone: 'accent', label: '已通过商店安装' }
  }
  if (host.installState === 'legacy_mcp_only') {
    return { tone: 'warn', label: '仅旧版裸 MCP · 建议升级插件包' }
  }
  if (host.installState === 'update_available') {
    return { tone: 'warn', label: '有新版 Skill 可同步' }
  }
  return {
    tone: 'neutral',
    label: host.clientDetected ? '未安装' : '未检测到客户端',
  }
}

async function handleInstall(): Promise<void> {
  if (submitting.value || selectedIds.value.length === 0) return
  submitting.value = true
  errorText.value = ''
  try {
    const ids = [...selectedIds.value]
    const updated = await installExternalAgentPlugins({ ids })
    pushToast(`已授权并装载 Cutroom 插件包到 ${ids.length} 款外部 Agent`)
    open.value = false
    emit('installed', updated)
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    submitting.value = false
  }
}

async function handleDismiss(): Promise<void> {
  if (submitting.value) return
  submitting.value = true
  errorText.value = ''
  try {
    const updated = await dismissExternalAgentPrompt()
    open.value = false
    emit('dismissed', updated)
  } catch (cause) {
    errorText.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Modal
    v-model:open="open"
    :width="640"
    title="将 Cutroom 插件装载到你的外部 Agent"
    description="一次授权即可把 cutroom-mcp 本地桥接（34 个剪辑/动效/封面工具）与 10 项 cutroom-* 创作技能原子装入所选客户端，在外部 IDE 中直接操控当前画布并双向续接。"
  >
    <div class="auth-body" data-testid="external-agent-auth-modal">
      <Notice v-if="errorText" tone="error" :title="errorText" />

      <div class="auth-list">
        <div
          v-for="host in displayHosts"
          :key="host.id"
          class="auth-item"
          :class="{
            'is-selected': isSelectable(host) && selected.has(host.id),
          }"
          :data-auth-host="host.id"
        >
          <div class="auth-row">
            <div class="auth-left">
              <IconButton
                size="xs"
                class="auth-checkbox"
                role="checkbox"
                :tooltip="false"
                :aria-checked="checked(host)"
                :disabled="!isSelectable(host)"
                :label="`选择 ${host.title}`"
                :data-testid="`auth-toggle-${host.id}`"
                @click="toggleSelect(host)"
              >
                <Check v-if="checked(host)" :size="14" />
              </IconButton>
              <ExternalAgentMark :id="host.id" />
              <div class="auth-meta">
                <div class="auth-name-row">
                  <span class="auth-name">{{ host.title }}</span>
                  <Badge :tone="stateBadge(host).tone">
                    {{ stateBadge(host).label }}
                  </Badge>
                </div>
                <div class="auth-sub">
                  {{ host.components.join(' · ') }}
                </div>
              </div>
            </div>

            <Button
              size="sm"
              variant="ghost"
              :data-testid="`auth-expand-${host.id}`"
              @click="toggleExpand(host.id)"
            >
              <span>{{
                expanded.has(host.id) ? '收起明细' : '路径与组件'
              }}</span>
              <ChevronUp v-if="expanded.has(host.id)" :size="14" />
              <ChevronDown v-else :size="14" />
            </Button>
          </div>

          <ExternalAgentDetails
            v-if="expanded.has(host.id)"
            class="auth-detail"
            :data-testid="`auth-detail-${host.id}`"
            path-label="授权写入路径"
            :paths="host.targetPaths"
            items-label="包含技能（独立命名空间，不覆盖自有技能）"
            :items="
              host.supportsBundledSkills ? CUTROOM_SKILL_CHIPS : undefined
            "
          />
        </div>
      </div>

      <div class="trust-note">
        <ShieldCheck :size="16" aria-hidden="true" />
        <span>
          安全边界：仅写入受管插件目录并记录校验清单，绝不触碰宿主账号登录态或覆盖你的自有技能；随时可在「设置
          → 外部 Agent 插件」一键卸载。
        </span>
      </div>
    </div>

    <template #footer>
      <div class="auth-footer">
        <Button
          size="sm"
          variant="ghost"
          :disabled="submitting"
          data-testid="external-auth-dismiss"
          @click="handleDismiss"
        >
          暂不安装（不再提醒）
        </Button>
        <Button
          size="sm"
          variant="primary"
          :loading="submitting"
          :disabled="selectedIds.length === 0"
          data-testid="external-auth-install"
          @click="handleInstall"
        >
          授权并一键装载 ({{ selectedIds.length }})
        </Button>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.auth-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.auth-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  max-height: 360px;
  overflow-y: auto;
}

.auth-item {
  border-radius: var(--r-md);
  border: 0.5px solid var(--stroke-2);
  background: rgb(var(--surface-base));
  transition: border-color 0.15s ease;
}

.auth-item.is-selected {
  border-color: var(--stroke-3);
}

.auth-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2-5) var(--space-3);
}

.auth-left {
  display: flex;
  align-items: center;
  gap: var(--space-2-5);
  min-width: 0;
}

.auth-checkbox {
  border: 0.5px solid var(--stroke-3);
}
.auth-checkbox[aria-checked='true'] {
  background: rgb(var(--accent));
  color: rgb(var(--text-on-accent));
}

.auth-meta {
  min-width: 0;
}

.auth-name-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.auth-name {
  font-size: var(--fs-s);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.auth-sub {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  margin-top: var(--space-0-5);
}

.auth-detail {
  margin: 0 var(--space-3) var(--space-3);
}

.trust-note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-2-5) var(--space-3);
  border-radius: var(--r-sm);
  background: rgb(var(--surface-raised));
  border: 0.5px solid var(--stroke-2);
  font-size: var(--fs-xxs);
  line-height: 1.5;
  color: rgb(var(--text-2));
}

.auth-footer {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
</style>
