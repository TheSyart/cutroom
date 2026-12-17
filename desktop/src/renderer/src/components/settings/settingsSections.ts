export const EDITOR_SETTINGS_SECTIONS = {
  acp: 'ACP',
  external_agents: '外部 Agent 插件',
  tokens: '用量',
  media_engine: '媒体引擎',
  skills: 'Skills',
  workspace: '工作区与缓存',
  voice: '语音输入',
  platforms: '开放平台',
} as const

export type SettingsModalSection = keyof typeof EDITOR_SETTINGS_SECTIONS
export type SettingsSectionKey = SettingsModalSection

export interface SettingsNavGroup {
  id: 'agents' | 'creative' | 'environment'
  label: string
  sections: readonly SettingsModalSection[]
}

export const SETTINGS_NAV_GROUPS: readonly SettingsNavGroup[] = [
  {
    id: 'agents',
    label: '智能体',
    sections: ['acp', 'external_agents', 'tokens'],
  },
  {
    id: 'creative',
    label: '创作能力',
    sections: ['media_engine', 'skills'],
  },
  {
    id: 'environment',
    label: '剪辑环境',
    sections: ['workspace', 'voice', 'platforms'],
  },
]

const LEGACY_SECTION_REDIRECTS: Readonly<Record<string, SettingsModalSection>> =
  {
    plans: 'acp',
    model: 'acp',
    api_key: 'acp',
    coding_plan: 'acp',
    search: 'acp',
    douyin: 'platforms',
    images: 'media_engine',
    video: 'media_engine',
    audio: 'media_engine',
    media: 'workspace',
  }

export function editorSettingsSection(value: unknown): SettingsModalSection {
  const key = Array.isArray(value) ? value[0] : value
  if (typeof key === 'string') {
    if (Object.hasOwn(EDITOR_SETTINGS_SECTIONS, key)) {
      return key as SettingsModalSection
    }
    if (Object.hasOwn(LEGACY_SECTION_REDIRECTS, key)) {
      return LEGACY_SECTION_REDIRECTS[key]!
    }
  }
  return 'acp'
}
