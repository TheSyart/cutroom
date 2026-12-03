<script setup lang="ts">
/**
 * Settings › 联网搜索 — Separates ACP native web search readiness from local
 * API Key Agent DeepSeek web search.
 *
 * Lists the 4 ACP agents individually with real vendor logo and simple
 * auth/availability badge (`已授权 · 可用` / `未登录 · 不可用` / `未安装`),
 * followed by DeepSeek web search configuration for local API Key models.
 */
import { computed, onMounted } from 'vue'
import { useModelAccess } from '../../composables/useModelAccess'
import type { CliBridgeId } from '../../types'
import Avatar from '../ui/Avatar.vue'
import Badge from '../ui/Badge.vue'
import LinkButton from '../ui/LinkButton.vue'
import DeepSeekWebSearchGroup from './model/DeepSeekWebSearchGroup.vue'
import { refreshAction, useSettingsHeader } from './settingsHeader'
import { SettingsGroup, SettingsRow, SettingsSection } from './ui'
import { useSettingsRoute } from './useSettingsRoute'

interface AcpSearchItem {
  id: CliBridgeId
  title: string
  iconId: string
}

const ACP_AGENTS: readonly AcpSearchItem[] = [
  { id: 'claude_code', title: 'Claude Code', iconId: 'claude_code' },
  { id: 'codex_cli', title: 'Codex', iconId: 'codex' },
  { id: 'antigravity_cli', title: 'Antigravity', iconId: 'antigravity' },
  { id: 'grok_cli', title: 'Grok', iconId: 'grok_cli' },
]

const access = useModelAccess()
const settings = useSettingsRoute()

const rows = computed(() =>
  ACP_AGENTS.map((agent) => {
    const bridge = access.overview.value?.cliBridges.find(
      (b) => b.id === agent.id,
    )
    if (!bridge || !bridge.installed) {
      return {
        ...agent,
        tone: 'neutral' as const,
        status: '未安装 · 不可用',
      }
    }
    if (bridge.accountState === 'signed_in') {
      return {
        ...agent,
        tone: 'ok' as const,
        status: '已授权 · 可用',
      }
    }
    return {
      ...agent,
      tone: 'warn' as const,
      status: '未登录 · 不可用',
    }
  }),
)

useSettingsHeader({
  actions: () => [
    refreshAction(() => access.load({ forceRefresh: true }), {
      label: '刷新状态',
    }),
  ],
})

onMounted(() => {
  void access.load()
})
</script>

<template>
  <SettingsSection
    intro="ACP 模型默认使用各自原生联网搜索；本地 API Key 模型使用 DeepSeek 联网搜索通道。"
  >
    <SettingsGroup title="ACP 原生联网搜索">
      <SettingsRow
        v-for="row in rows"
        :key="row.id"
        :title="row.title"
        :data-acp-search="row.id"
      >
        <template #leading>
          <Avatar
            kind="logo"
            :icon-id="row.iconId"
            :label="row.title"
            :size="20"
          />
        </template>
        <Badge :tone="row.tone" variant="dot-label">
          {{ row.status }}
        </Badge>
      </SettingsRow>
      <template #footer>
        <LinkButton @click="settings.selectSection('acp')">
          前往 ACP 管理登录授权 →
        </LinkButton>
      </template>
    </SettingsGroup>

    <DeepSeekWebSearchGroup />
  </SettingsSection>
</template>
