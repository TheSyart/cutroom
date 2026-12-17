import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Session } from '../../session-log/session'
import type { SessionHandle as Agent } from '../session-handle'
import { SessionProjector } from '../projection/projector'
import { SandboxPolicyService, type SandboxMode } from '../sandbox/policy'
import { DEFAULT_PRESETS, PermissionPresetService } from './presets'
import { ProjectMediaGrants } from './project-media'
import { ApprovalService, type ApprovalAnswer } from './service'

function agentFor(
  mode: SandboxMode = 'workspace-write',
  delegated = false,
): Agent {
  const session = new Session({ version: 0, id: 'test', createdAt: 1 })
  session.append('sandbox/mode', { mode })
  session.append('approval/policy', {
    policy: DEFAULT_PRESETS[mode]!.approval,
    ...(delegated ? { source: 'delegation' } : {}),
  })
  session.append('turn/start', { turn: 1 })
  return { id: session.id, session } as Agent
}
const scope = {
  projectId: 'p1',
  projectPath: '/work/first',
  recipient: 'model@endpoint',
}
const media = {
  toolName: 'video_inspect_frames',
  projectMedia: scope,
  risk: 'disclosure',
} as const
const roots: string[] = []
afterEach(() => {
  for (const dir of roots.splice(0))
    rmSync(dir, { recursive: true, force: true })
})

describe('approval gates', () => {
  it.each(['read-only', 'workspace-write', 'danger-full-access'] as const)(
    'reads legacy never with its sandbox %s, including delegated children',
    (mode) => {
      const agent = agentFor(mode)
      const service = new ApprovalService()
      const presets = new PermissionPresetService(
        new SandboxPolicyService({ defaultMode: 'workspace-write' }),
        service,
      )
      agent.session.append('approval/policy', { policy: 'never' })
      expect(service.effectivePolicy(agent.session)).toBe(
        mode === 'danger-full-access' ? 'auto-allow' : 'deny',
      )
      expect(presets.current(agent.session.events)).toBe(
        mode === 'danger-full-access' ? mode : 'custom',
      )
      agent.session.append('approval/policy', {
        policy: 'never',
        source: 'delegation',
      })
      expect(service.effectivePolicy(agent.session)).toBe('deny')
    },
  )

  it('allows security and all three media operations in interactive full access without generating permission cards', async () => {
    const agent = agentFor('danger-full-access')
    const service = new ApprovalService()
    const ask = vi.fn()
    service.setAnswerer(ask)
    for (const toolName of [
      'bash',
      'video_inspect_frames',
      'video_synthesize_speech',
      'video_generate_image',
    ]) {
      expect(
        await service.request({
          agent,
          toolName,
          ...(toolName === 'bash' ? {} : { projectMedia: scope }),
        }),
      ).toBe('allowed-once')
    }
    expect(ask).not.toHaveBeenCalled()
    expect(
      SessionProjector.projectAll(agent.session.events, {
        sessionId: agent.id,
      }).filter((e) => e.event === 'ask_request'),
    ).toHaveLength(0)
    const unattended = new ApprovalService('ask', undefined, () => true)
    unattended.setAnswerer(ask)
    expect(await unattended.request({ agent, ...media })).toBe('rejected')
    expect(
      await service.request({
        agent: agentFor('danger-full-access', true),
        ...media,
      }),
    ).toBe('rejected')
    service.setAnswerer(undefined)
    expect(await service.request({ agent, ...media })).toBe('unavailable')
  })

  it('persists only an explicit project grant across sessions and checks deny before remembered grants', async () => {
    const root = mkdtempSync(join(tmpdir(), 'cutroom-media-grants-'))
    roots.push(root)
    function serviceWith(answer: ApprovalAnswer) {
      const service = new ApprovalService('ask', new ProjectMediaGrants(root))
      const ask = vi.fn(async () => answer)
      service.setAnswerer(ask)
      return { service, ask }
    }
    const agent = agentFor()
    const once = serviceWith('allowed-once')
    await once.service.request({ agent, ...media })
    await once.service.request({ agent, ...media })
    expect(once.ask).toHaveBeenCalledTimes(2)
    const grant = serviceWith('allowed-project')
    expect(await grant.service.request({ agent, ...media })).toBe(
      'allowed-once',
    )
    expect(grant.ask).toHaveBeenCalledTimes(1)
    const reopened = serviceWith('rejected')
    const other = agentFor()
    expect(await reopened.service.request({ agent: other, ...media })).toBe(
      'allowed-once',
    )
    expect(reopened.ask).not.toHaveBeenCalled()
    for (const change of [
      { projectId: 'p2' },
      { projectPath: '/work/copy' },
      { recipient: 'model@other-endpoint' },
    ]) {
      expect(
        await reopened.service.request({
          agent: other,
          ...media,
          projectMedia: { ...scope, ...change },
        }),
      ).toBe('rejected')
    }
    expect(
      await reopened.service.request({
        agent: other,
        ...media,
        toolName: 'video_synthesize_speech',
      }),
    ).toBe('rejected')
    reopened.service.record(other.session, 'deny')
    expect(await reopened.service.request({ agent: other, ...media })).toBe(
      'rejected',
    )
    expect(reopened.ask).toHaveBeenCalledTimes(4)
  })
})
