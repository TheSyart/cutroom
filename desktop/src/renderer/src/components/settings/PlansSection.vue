<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAppContext } from '../../composables/useAppContext'
import { useModelAccess } from '../../composables/useModelAccess'
import { applyModelConfig } from '../../model/applyModelConfig'
import type { ModelConfigPayload } from '../../types'
import LinkButton from '../ui/LinkButton.vue'
import { refreshAction, useSettingsHeader } from './settingsHeader'
import { SettingsSection } from './ui'
import SubscriptionAndBridgeGroup from './model/SubscriptionAndBridgeGroup.vue'
import { useSettingsRoute } from './useSettingsRoute'

const ctx = useAppContext()
const route = useRoute()
const settings = useSettingsRoute()
const access = useModelAccess()

const refreshing = computed(
  () => access.phase.value === 'loading' || access.phase.value === 'refreshing',
)

useSettingsHeader({
  actions: () => [
    refreshAction(() => access.load({ forceRefresh: true }), {
      busy: refreshing.value,
      label: '刷新状态',
    }),
  ],
})

function update(payload: ModelConfigPayload) {
  applyModelConfig(ctx.boot.value, payload)
}
</script>
<template>
  <SettingsSection
    intro="管理本机 Claude Code、Codex、Antigravity 与 Grok 官方 ACP 连接与实时套餐额度（默认通过 cutroom-mcp 操控工程，零凭证碰触）。"
  >
    <SubscriptionAndBridgeGroup
      compact
      :entries="ctx.boot.value?.modelConfig?.models ?? []"
      @config-updated="update"
    />
    <LinkButton
      v-if="route.query.settingsOrigin === 'images'"
      @click="settings.selectSection('media_engine')"
      >返回媒体引擎设置 →</LinkButton
    >
  </SettingsSection>
</template>
