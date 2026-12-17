import {
  mkdtempSync,
  mkdirSync,
  symlinkSync,
  writeFileSync,
  rmSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { expect, it } from 'vitest'
import { CliBridgeCoordinator } from './cli-bridge-coordinator'
import { buildProviderInstanceKey } from './session-bindings'
import type { CliBridgeAdapter, CliBridgeId, CliBridgeTurnInput } from './types'
import { SessionLogStore } from '../session-log/store'
import { userText } from '../types/messages'
import { finishBridgeTool } from './tool-history'
import { createHandoffTool } from '../editing/handoff-tool'
import type { ToolRunContext } from '../harness/tools/definition'

it('fills cold, cached and reopened provider sessions from the bound durable chat without replaying operations', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-handoff-'))
  const store = new SessionLogStore({ root: dir })
  let session = store.create({ id: 'galaxy' })
  const prompts: CliBridgeTurnInput[] = []
  const fake = (
    id: CliBridgeId,
    verifiedDurable = false,
  ): CliBridgeAdapter => ({
    id,
    title: id,
    executable: '',
    protocol: 'acp',
    detectStatus: () => {
      throw Error('unused')
    },
    ...(verifiedDurable
      ? {
          resolveInstanceIdentity: async () => ({
            instanceKey: buildProviderInstanceKey({
              driver: id,
              executablePath: `/usr/local/bin/${id}`,
              profileScope: dir,
              accountIdentity: 'director@cutroom.dev',
            }),
            verified: true,
          }),
        }
      : {}),
    disposeSession() {},
    disposeAll() {},
    runTurn: async (input) => {
      prompts.push(input)
      return {
        reply: '记录已更新',
        conversationId: 'native-' + id,
        aborted: false,
      }
    },
  })
  const coordinator = () =>
    new CliBridgeCoordinator({
      stateRoot: join(dir, 'bridge'),
      host: {
        openSessionForBridge: () => ({ session }),
        createSubmittedUserMessage: (
          _agent: unknown,
          input: { content: string },
        ) => userText(input.content),
        bridgeProjectVersion: () => ({
          projectId: 'galaxy-project',
          revision: 15,
        }),
      } as never,
      adapters: {
        codex_cli: fake('codex_cli', true),
        claude_code: fake('claude_code', false),
      },
    })
  let bridge = coordinator()
  const send = (provider: CliBridgeId, content: string) =>
    bridge.submitTurn({ sessionId: session.id, content }, {
      provider,
      modelId: 'test',
      cliBridge: { cli: provider, slug: 'test' },
    } as never)
  try {
    await send('codex_cli', '保留太阳标注的出场时间')
    for (let i = 0; i < 12; i++) await send('claude_code', '制作记录 ' + i)
    session.append('question/answered', {
      id: 'q',
      answers: { first: { selected: ['顺时针'] } },
    })
    session.append('todo/write', {
      todos: [{ content: '检查星盘', status: 'pending' }],
    })
    const call = session.append('tool/call', {
      callId: 'edit',
      name: 'video_motion_part_set',
      arguments: '{}',
      turn: 13,
      step: 1,
    })
    finishBridgeTool(session, call.seq, 'claude_code', {
      content: [],
      isError: false,
      meta: {
        operation: {
          source: 'claude_code',
          toolName: 'video_motion_part_set',
          mutated: true,
          status: 'succeeded',
          revisionBefore: 14,
          revisionAfter: 15,
          commits: [{ summary: '将旋臂持续时间加倍' }],
        },
      },
    })
    await send('codex_cli', '核对刚才的修改')
    expect(prompts.at(-1)?.conversationId).toBe('native-codex_cli')
    await bridge.close()
    store.close(session.id)
    session = store.open('galaxy')
    bridge = coordinator()
    await send('codex_cli', '继续第三幕')
    expect(prompts.at(-1)?.conversationId).toBe('native-codex_cli')
    const dispatches = session.events.filter(
      (e) => e.type === 'bridge/dispatch',
    )
    expect(dispatches.at(-1)?.data).toMatchObject({
      driver: 'codex_cli',
      nativeSessionId: 'native-codex_cli',
      outcome: 'native_resumed',
      providerAcceptance: 'accepted',
    })
    // Unmigrated claude_code remains on in-memory mapping (null after restart).
    await send('claude_code', '核对状态')
    expect(prompts.at(-1)?.conversationId).toBeNull()
    expect(
      session.events.some(
        (e) =>
          e.type === 'bridge/session-binding' &&
          e.data.driver === 'claude_code',
      ),
    ).toBe(false)
    for (const { prompt } of prompts.slice(-2))
      for (const required of [
        '保留太阳标注的出场时间',
        '顺时针',
        '检查星盘',
        '将旋臂持续时间加倍',
        'r15',
        '制作记录 11',
      ])
        expect(prompt).toContain(required)
    expect(session.events.filter((e) => e.type === 'tool/result')).toHaveLength(
      1,
    )
  } finally {
    await bridge.close()
    store.close(session.id)
    rmSync(dir, { recursive: true, force: true })
  }
})

it('pages original history and project documents, excluding internal files, linked files and other projects', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-document-'))
  const root = join(dir, 'project')
  mkdirSync(root)
  const store = new SessionLogStore({ root: dir })
  const session = store.create({ id: 'project-chat' })
  const message = '前言'.repeat(7500) + '真正的原始约束'
  session.append('user/message', userText(message), { surfaceOp: 'append' })
  const tool = createHandoffTool({
    service: {
      inspect: async (id: string) => {
        expect(id).toBe(session.id)
        return { projectPath: root, project: { projectId: 'p', revision: 7 } }
      },
    } as never,
  })
  const call = async (args: unknown) =>
    JSON.parse(
      String(
        await tool.execute(tool.parse(args), {
          agent: { session },
        } as ToolRunContext),
      ),
    )
  try {
    mkdirSync(join(root, '.cutroom'))
    mkdirSync(join(root, '验收记录'))
    const document = 'A' + '一'.repeat(5000)
    writeFileSync(join(root, '验收记录/验收.md'), document)
    writeFileSync(join(root, 'timeline.json'), '{"revision":7}')
    writeFileSync(join(root, '.cutroom/private.json'), 'private')
    writeFileSync(join(dir, 'foreign.md'), 'foreign')
    symlinkSync(join(dir, 'foreign.md'), join(root, 'link.md'))
    const result = await call({ view: 'history', query: '原始约束' })
    expect(result.rows[0].text).toContain('原始约束')
    const first = await call({ view: 'history', seq: result.rows[0].seq })
    const next = await call({
      view: 'history',
      seq: result.rows[0].seq,
      offset: first.rows[0].nextOffset,
    })
    expect(first.rows[0].text + next.rows[0].text).toBe(message)
    expect((await call({ view: 'documents' })).paths.sort()).toEqual([
      'timeline.json',
      '验收记录/验收.md',
    ])
    const start = await call({ view: 'document', path: '验收记录/验收.md' })
    const end = await call({
      view: 'document',
      path: '验收记录/验收.md',
      offset: start.nextOffset,
    })
    expect(start.text + end.text).toBe(document)
    for (const path of [
      'link.md',
      '../foreign.md',
      '.cutroom/private.json',
      join(dir, 'foreign.md'),
    ])
      await expect(call({ view: 'document', path })).rejects.toThrow()
    expect(() =>
      tool.parse({ view: 'history', sessionId: 'foreign-chat' }),
    ).toThrow()
  } finally {
    store.close(session.id)
    rmSync(dir, { recursive: true, force: true })
  }
})
