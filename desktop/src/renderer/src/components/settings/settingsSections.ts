export const EDITOR_SETTINGS_SECTIONS = {
  acp: 'ACP',
  api_key: 'API Key',
  tokens: '用量',
  media_engine: '媒体引擎',
  search: '联网搜索',
  skills: 'Skills',
  external_agents: '外部 Agent 插件',
  workspace: '工作区与缓存',
  voice: '语音输入',
  platforms: '开放平台',
} as const

export type SettingsModalSection = keyof typeof EDITOR_SETTINGS_SECTIONS
export type SettingsSectionKey = SettingsModalSection

export interface SettingsNavGroup {
  id: 'models' | 'creative' | 'environment'
  label: string
  sections: readonly SettingsModalSection[]
}

export const SETTINGS_NAV_GROUPS: readonly SettingsNavGroup[] = [
  {
    id: 'models',
    label: '模型',
    sections: ['acp', 'api_key', 'tokens'],
  },
  {
    id: 'creative',
    label: '创作能力',
    sections: ['media_engine', 'search', 'skills'],
  },
  {
    id: 'environment',
    label: '剪辑环境',
    sections: ['external_agents', 'workspace', 'voice', 'platforms'],
  },
]

const LEGACY_SECTION_REDIRECTS: Readonly<Record<string, SettingsModalSection>> =
  {
    plans: 'acp',
    model: 'acp',
    coding_plan: 'api_key',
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
