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
  <SettingsSection intro="管理 GPT 与 Gemini 的订阅连接。">
    <SubscriptionAndBridgeGroup
      compact
      :entries="ctx.boot.value?.modelConfig?.models ?? []"
      @config-updated="update"
    />
    <LinkButton
      v-if="route.query.settingsOrigin === 'images'"
      @click="settings.selectSection('images')"
      >返回生图设置 →</LinkButton
    >
  </SettingsSection>
</template>
