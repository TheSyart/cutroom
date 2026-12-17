// SEC-11 (PLAN-V020, finding CORE-40): an approval answer counts as allowed
// only when it carries the allow option id. 「不允许」 matched /允许/ before.
import { describe, expect, it } from 'vitest'
import type { SessionHandle as Agent } from '../session-handle'
import { PendingInteractions } from './interactions'

function pendingApproval(offerProjectGrant = false) {
  const pending = new PendingInteractions()
  const outcome = pending.approvalAnswerer({
    id: 'a1',
    agent: { id: 's1' } as unknown as Agent,
    toolName: 'bash',
    offerProjectGrant,
  } as Parameters<PendingInteractions['approvalAnswerer']>[0])
  return { pending, outcome }
}

async function answerWith(answer: unknown) {
  const { pending, outcome } = pendingApproval()
  pending.answer('approval_a1', { permission: answer })
  return outcome
}

describe('approval answers', () => {
  it('requires an explicit permission decision and keeps the card pending for retry', async () => {
    const { pending, outcome } = pendingApproval()
    for (const answers of [
      {},
      { permission: { choice: '不允许' } },
      { permission: { choice: 'allow' } },
      { bogus: { option_id: 'allow_once' } },
      { permission: { option_id: 'allow_project' } },
    ]) {
      expect(() => pending.answer('approval_a1', answers)).toThrow()
      expect(pending.forSession('s1')).toEqual(['approval_a1'])
    }
    pending.answer('approval_a1', { permission: { option_id: 'deny' } })
    await expect(outcome).resolves.toBe('rejected')
  })

  it('accepts the project option only when offered by the host', async () => {
    const { pending, outcome } = pendingApproval(true)
    pending.answer('approval_a1', {
      permission: { option_id: 'allow_project' },
    })
    await expect(outcome).resolves.toBe('allowed-project')
  })

  it('allows only the allow option id', async () => {
    await expect(
      answerWith({ option_id: 'allow_once', choice: '本次允许' }),
    ).resolves.toBe('allowed-once')
    await expect(
      answerWith({ option_id: 'deny', choice: '拒绝' }),
    ).resolves.toBe('rejected')
  })
})
