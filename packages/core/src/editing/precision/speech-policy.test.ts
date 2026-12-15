import { it, expect } from 'vitest'
import type { VideoProject } from '../types'
import { needsSpeechAudit } from './speech-policy'
it('keeps speech auditing conservative except for silent media or an explicit speech-free opt out', () => {
  const project = {
    assets: [{ kind: 'video', hasAudio: true }],
  } as VideoProject
  expect(needsSpeechAudit(project)).toBe(true)
  expect(needsSpeechAudit(project, '无口播，请保留旁白转写')).toBe(true)
  expect(needsSpeechAudit(project, '演示，无口播，不用转写。保留声音。')).toBe(
    false,
  )
  expect(needsSpeechAudit(project, '无口播，不要跳过转写')).toBe(true)
  expect(
    needsSpeechAudit(project, '保留原音（没有对白，不转写），配字幕'),
  ).toBe(false)
  expect(needsSpeechAudit(project, '没有对白，不转写是否会出错？')).toBe(true)
  project.assets[0]!.hasAudio = false
  expect(needsSpeechAudit(project)).toBe(false)
  delete project.assets[0]!.hasAudio
  expect(needsSpeechAudit(project)).toBe(true)
})
