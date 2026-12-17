import { describe, expect, it } from 'vitest'
import { skillGuide } from './skillGuide'
import guides from '../../../../../../../skills/display.zh-CN.json'

describe('Chinese Skill summaries', () => {
  it('covers each canonical production role and does not alias custom Skills', () => {
    const files = import.meta.glob('../../../../../../../skills/*/SKILL.md', {
      query: '?raw',
      import: 'default',
    })
    const names = Object.keys(files)
      .map((file) => file.split('/').at(-2)!)
      .sort()
    expect(names).toHaveLength(10)
    expect(Object.keys(guides).sort()).toEqual(names)
    for (const name of names) {
      const guide = skillGuide({ source: 'builtin', name })
      expect(guide).toBeDefined()
      for (const text of Object.values(guide!)) expect(text).toMatch(/[一-龥]/)
      for (const source of ['project', 'user', undefined])
        expect(skillGuide({ source, name })).toBeUndefined()
    }
  })
})
