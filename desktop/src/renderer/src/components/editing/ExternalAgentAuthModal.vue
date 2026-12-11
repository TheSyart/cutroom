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
import Badge from '../ui/Badge.vue'
import Button from '../ui/Button.vue'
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

function toggleExpand(id: ExternalAgentPluginId): void {
  const next = new Set(expanded.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expanded.value = next
}

function shortCode(id: ExternalAgentPluginId): string {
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

function stateBadge(host: ExternalAgentPluginStatus): {
  tone: 'ok' | 'accent' | 'warn' | 'neutral'
  label: string
} {
  if (host.installState === 'installed_local') {
    return { tone: 'ok', label: `已安装 v${host.version || '0.2.1'}` }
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
    description="一次授权即可把 cutroom-mcp 本地桥接（35 个剪辑/动效/封面工具）与 8 项 cutroom-* 创作技能原子装入所选客户端，在外部 IDE 中直接操控当前画布并双向续接。"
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
              <button
                type="button"
                class="auth-checkbox"
                :class="{
                  checked: isSelectable(host) && selected.has(host.id),
                  done: host.installState === 'installed_local',
                  disabled: !isSelectable(host),
                }"
                :disabled="!isSelectable(host)"
                :aria-label="`选择 ${host.title}`"
                :data-testid="`auth-toggle-${host.id}`"
                @click="toggleSelect(host)"
              >
                <Check
                  v-if="
                    (isSelectable(host) && selected.has(host.id)) ||
                    host.installState === 'installed_local'
                  "
                  :size="12"
                />
              </button>
              <span class="auth-monogram" aria-hidden="true">{{
                shortCode(host.id)
              }}</span>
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
              <ChevronUp v-if="expanded.has(host.id)" :size="13" />
              <ChevronDown v-else :size="13" />
            </Button>
          </div>

          <div
            v-if="expanded.has(host.id)"
            class="auth-detail"
            :data-testid="`auth-detail-${host.id}`"
          >
            <div class="detail-label">授权写入路径</div>
            <div v-for="path in host.targetPaths" :key="path" class="mono-path">
              {{ path }}
            </div>
            <div v-if="host.supportsBundledSkills" class="detail-label">
              包含技能（独立命名空间，不覆盖自有技能）
            </div>
            <div v-if="host.supportsBundledSkills" class="skill-chips">
              <span
                v-for="skill in CUTROOM_SKILL_CHIPS"
                :key="skill"
                class="skill-chip"
              >
                {{ skill }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="trust-note">
        <ShieldCheck :size="15" aria-hidden="true" />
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
  border-radius: 12px;
  border: 1px solid var(--stroke-2);
  background: rgb(var(--surface-1));
  transition: border-color 0.15s ease;
}

.auth-item.is-selected {
  border-color: rgb(var(--ai-live));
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
  width: 18px;
  height: 18px;
  border-radius: 6px;
  border: 1.5px solid var(--stroke-1);
  background: transparent;
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
}

.auth-checkbox.checked {
  background: rgb(var(--ai-live));
  border-color: rgb(var(--ai-live));
}

.auth-checkbox.done {
  background: rgb(var(--ok) / 0.14);
  border-color: rgb(var(--ok));
  color: rgb(var(--ok));
  cursor: default;
}

.auth-checkbox.disabled:not(.done) {
  opacity: 0.38;
  cursor: default;
}

.auth-monogram {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
  flex-shrink: 0;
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
  font-size: var(--fs-sm);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.auth-sub {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  margin-top: 2px;
}

.auth-detail {
  padding: var(--space-2) var(--space-3) var(--space-3) 44px;
  border-top: 1px dashed var(--stroke-2);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.detail-label {
  font-size: var(--fs-xxs);
  color: rgb(var(--text-3));
}

.mono-path {
  font-family: var(--font-mono);
  font-size: var(--fs-xxs);
  color: rgb(var(--text-2));
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
  border-radius: 6px;
  padding: 4px 8px;
  overflow-wrap: anywhere;
}

.skill-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.skill-chip {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: rgb(var(--text-2));
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
  border-radius: 6px;
  padding: 2px 7px;
}

.trust-note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-2-5) var(--space-3);
  border-radius: 10px;
  background: rgb(var(--surface-2));
  border: 1px solid var(--stroke-2);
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
