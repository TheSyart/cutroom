<script setup lang="ts">
import {
  Activity,
  BookOpen,
  ChartNoAxesCombined,
  Clapperboard,
  FolderOpen,
  Globe,
  KeyRound,
  Layers,
  Plug,
  Terminal,
} from 'lucide-vue-next'
import LiquidGlassLayer from '../ui/LiquidGlassLayer.vue'
import {
  EDITOR_SETTINGS_SECTIONS as labels,
  SETTINGS_NAV_GROUPS,
  type SettingsModalSection,
} from './settingsSections'

defineProps<{ active: SettingsModalSection; titleId: string }>()
const emit = defineEmits<{ select: [section: SettingsModalSection] }>()

const icons = {
  acp: Terminal,
  api_key: KeyRound,
  tokens: ChartNoAxesCombined,
  media_engine: Clapperboard,
  search: Globe,
  skills: BookOpen,
  external_agents: Layers,
  workspace: FolderOpen,
  voice: Activity,
  platforms: Plug,
} as const
</script>

<template>
  <nav class="settings-nav editor-nav" aria-label="设置分区">
    <div :id="titleId" class="nav-title">设置</div>
    <div class="nav-list">
      <div
        v-for="group in SETTINGS_NAV_GROUPS"
        :key="group.id"
        class="nav-group"
        :data-nav-group="group.id"
      >
        <div class="nav-group-label">{{ group.label }}</div>
        <button
          v-for="key in group.sections"
          :key="key"
          type="button"
          class="nav-cell"
          :class="{ active: key === active }"
          :data-glass-host="key === active ? '' : undefined"
          :data-section="key"
          :title="labels[key]"
          :aria-current="key === active ? 'page' : undefined"
          @click="emit('select', key)"
        >
          <LiquidGlassLayer
            v-if="key === active"
            preset="chip"
            :swell="false"
          />
          <component :is="icons[key]" :size="16" aria-hidden="true" />
          <span class="nav-label">{{ labels[key] }}</span>
        </button>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.settings-nav {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 192px;
  min-height: 0;
  padding: var(--space-5) var(--space-2) 0;
  box-sizing: border-box;
  overflow-y: auto;
  border-right: 0.5px solid var(--stroke-2);
  background: rgb(var(--surface-canvas));
}

.nav-title {
  padding: 0 var(--space-2-5);
  font-size: var(--fs-base);
  line-height: var(--lh-base);
  font-weight: var(--weight-semibold);
  color: rgb(var(--text-1));
}

.nav-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding-bottom: var(--space-3);
}

.nav-group {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.nav-group-label {
  padding: var(--space-3) var(--space-2-5) var(--space-1);
  font-size: var(--fs-xxs);
  line-height: var(--lh-xxs);
  font-weight: var(--weight-semibold);
  letter-spacing: 0.03em;
  color: rgb(var(--editor-accent));
}

.nav-group:first-child .nav-group-label {
  padding-top: var(--space-1-5);
}

.nav-cell {
  position: relative;
  display: flex;
  align-items: center;
  height: 32px;
  gap: var(--space-2);
  padding: 0 var(--space-2-5);
  box-sizing: border-box;
  border: none;
  border-radius: var(--r-full);
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  font-size: var(--fs-s);
  line-height: var(--lh-s);
  font-weight: var(--weight-regular);
  color: rgb(var(--text-2));
  text-align: left;
  transition:
    background-color var(--motion-fast) var(--ease-standard),
    color var(--motion-fast) var(--ease-standard);
}

.nav-cell:hover:not(.active) {
  background: var(--surface-hover);
  color: rgb(var(--text-1));
}

.nav-cell.active {
  background: var(--surface-active);
  color: rgb(var(--text-1));
  font-weight: var(--weight-medium);
}

.nav-cell:focus-visible {
  outline: 2px solid rgb(var(--focus-ring));
  outline-offset: -2px;
}

.nav-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
