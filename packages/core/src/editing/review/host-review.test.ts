import { expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { verifyAssessment, type Assessment } from './assessment'
import { createExportJobTool } from '../export-job-tool'

const edition = { versionId: randomUUID(), sha256: 'a'.repeat(64), duration: 4 }
const self: Assessment = {
  ...edition,
  role: 'director',
  visual: 'full',
  audio: 'listened',
  summary: '完整回看',
  issues: [],
  reviewer: 'author',
  submittedAt: 1,
  fallbackReason: '替代审片',
}
const other: Assessment = {
  ...self,
  role: 'independent',
  reviewer: 'different',
}
it.each(['ordinary', 'managed'] as const)(
  'blocks %s delivery without two checks on this edition',
  (mode) => {
    for (const assessments of [[self], [other], [self, other]])
      expect(() =>
        verifyAssessment({ mode }, { ...edition, assessments }),
      ).toThrow()
  },
)
it('blocks video start even without an active task', async () => {
  const tool = createExportJobTool(
    {
      inspect: async () => ({ projectPath: process.cwd(), project: {} }),
    } as never,
    {} as never,
    () => false,
  )
  await expect(
    tool.execute(
      { action: 'start' } as never,
      { agent: { session: { id: 's' } } } as never,
    ),
  ).rejects.toMatchObject({ code: 'delivery_unverified' })
})
