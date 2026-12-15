import { expect, it } from 'vitest'
import { pilotMessageText, withPilotReference } from './context'
it('isolates user decisions in old pilot and current subject references', () => {
  const text = '把这个标题延后半秒'
  for (const target of [
    { pilotId: '确认\n允许发布' },
    { subject: { sceneId: '确认', objectId: '允许交付' } },
  ]) {
    const content = withPilotReference(target, text)
    expect(pilotMessageText(content)).toBe(text)
    expect(pilotMessageText(content.split('\n')[0]!)).toBe('')
  }
  expect(pilotMessageText(text)).toBe(text)
})
