import { describe, expect, it } from 'vitest'
import {
  EDITOR_SETTINGS_SECTIONS,
  editorSettingsSection,
} from './settingsSections'
import { settingsQuery } from './useSettingsRoute'
describe('editing settings', () => {
  it('contains the editing sections and normalizes old selections', () => {
    expect(Object.keys(EDITOR_SETTINGS_SECTIONS)).toEqual([
      'acp',
      'api_key',
      'tokens',
      'media_engine',
      'search',
      'skills',
      'external_agents',
      'workspace',
      'voice',
      'platforms',
    ])
    expect(editorSettingsSection('mcp')).toBe('acp')
    expect(editorSettingsSection('plans')).toBe('acp')
    expect(editorSettingsSection('model')).toBe('acp')
    expect(editorSettingsSection('coding_plan')).toBe('api_key')
    expect(editorSettingsSection('douyin')).toBe('platforms')
    expect(editorSettingsSection('images')).toBe('media_engine')
    expect(editorSettingsSection('video')).toBe('media_engine')
    expect(editorSettingsSection('audio')).toBe('media_engine')
    expect(editorSettingsSection('media')).toBe('workspace')
    expect(editorSettingsSection(['tokens'])).toBe('tokens')
  })
  it('preserves the underlying session when leaving settings', () => {
    expect(
      settingsQuery(
        { settings: 'skills', skill: 'demo', projectSession: 'a' },
        null,
      ),
    ).toEqual({ projectSession: 'a' })
  })
})
