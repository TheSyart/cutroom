import { describe, expect, it, vi } from 'vitest'
import {
  channelForCoreOperation,
  coreCallEnvelope,
} from '../shared/ipc-contract'
import { registerCoreIpc, type CoreApiLike } from './ipc'

describe('core IPC bridge (MIG-IPC-002)', () => {
  it('derives stable namespaced channels from CoreApi operation keys', () => {
    expect(channelForCoreOperation('bootstrap')).toBe('emperor:core:bootstrap')
    expect(channelForCoreOperation('sessions.create')).toBe(
      'emperor:core:sessions:create',
    )
    expect(channelForCoreOperation('chat.submit')).toBe(
      'emperor:core:chat:submit',
    )
  })

  it('registers handlers that invoke the matching CoreApi method', async () => {
    const ipc = new FakeIpcMain()
    const api = {
      sessions: {
        create: (opts: Record<string, unknown>) => ({ id: 's1', ...opts }),
      },
      bootstrap: () => ({ app: 'Cutroom' }),
    }

    registerCoreIpc(ipc, asCoreApi(api), ['sessions.create', 'bootstrap'])

    expect(ipc.channels()).toEqual([
      'emperor:core:bootstrap',
      'emperor:core:sessions:create',
    ])
    await expect(
      ipc.invoke('emperor:core:sessions:create', { title: '新会话' }),
    ).resolves.toEqual({ id: 's1', title: '新会话' })
    await expect(ipc.invoke('emperor:core:bootstrap')).resolves.toEqual({
      app: 'Cutroom',
    })
  })

  it('scopes older editor cards to the last opened project in each renderer window', async () => {
    const ipc = new FakeIpcMain()
    const left = {}
    const right = {}
    const envelope = coreCallEnvelope('global-chat')
    const answer = vi.fn(() => ({}))
    let finishSlowOpen!: (result: { sessionId: string }) => void
    const slowOpen = () =>
      new Promise((resolve) => {
        finishSlowOpen = resolve
      })
    const failedOpen = {
      toSafe: () => ({ message: '打开失败', code: 'open_failed' }),
    }
    registerCoreIpc(
      ipc,
      asCoreApi({
        control: { answerInteraction: answer },
        videoProject: {
          open: ({ sessionId }: { sessionId: string }) => {
            if (sessionId === 'fail') throw failedOpen
            return sessionId === 'slow' ? slowOpen() : { sessionId }
          },
          editRunStatus: () => null,
          leaveMotionWorkspace: () => ({}),
        },
      }),
      [
        'control.answerInteraction',
        'videoProject.open',
        'videoProject.leaveMotionWorkspace',
      ],
    )
    const open = (sender: object, sessionId: string) =>
      ipc.invokeFrom(
        sender,
        channelForCoreOperation('videoProject.open'),
        envelope,
        { sessionId },
      )
    const submit = (sender: object) =>
      ipc.invokeFrom(
        sender,
        channelForCoreOperation('control.answerInteraction'),
        envelope,
        'ask_one',
        { q: { choice: 'A, B' } },
        {},
      )
    await open(left, 'a')
    await open(right, 'b')
    await submit(left)
    expect(answer.mock.lastCall).toMatchObject([
      'ask_one',
      { q: { choice: 'A, B' } },
      {},
      { sessionId: 'a' },
    ])
    const pending = open(left, 'slow')
    await open(left, 'c')
    finishSlowOpen({ sessionId: 'slow' })
    await pending
    await ipc.invokeFrom(
      left,
      channelForCoreOperation('videoProject.leaveMotionWorkspace'),
      envelope,
      { sessionId: 'a' },
    )
    await submit(left)
    expect(answer.mock.lastCall?.at(-1)).toEqual({ sessionId: 'c' })
    const abandoned = open(left, 'slow')
    await submit(left)
    expect(answer.mock.lastCall?.at(-1)).toEqual({ sessionId: null })
    await expect(open(left, 'fail')).resolves.toMatchObject({ ok: false })
    finishSlowOpen({ sessionId: 'slow' })
    await abandoned
    await submit(left)
    expect(answer.mock.lastCall?.at(-1)).toEqual({ sessionId: 'c' })
    await submit(right)
    expect(answer.mock.lastCall?.at(-1)).toEqual({ sessionId: 'b' })
    await ipc.invokeFrom(
      left,
      channelForCoreOperation('videoProject.leaveMotionWorkspace'),
      envelope,
      { sessionId: 'c' },
    )
    await submit(left)
    expect(answer.mock.lastCall?.at(-1)).toEqual({ sessionId: null })
  })

  it('rejects malformed arguments before the CoreApi adapter runs', async () => {
    const ipc = new FakeIpcMain()
    const create = vi.fn(() => ({ id: 's1' }))
    registerCoreIpc(ipc, asCoreApi({ sessions: { create } }), [
      'sessions.create',
    ])

    await expect(
      ipc.invoke('emperor:core:sessions:create', { title: 42 }),
    ).resolves.toEqual({
      ok: false,
      error: {
        code: 'invalid_core_arguments',
        message: 'Invalid arguments for sessions.create',
      },
    })
    expect(create).not.toHaveBeenCalled()
  })

  it('takes the call context off the arguments and refuses a malformed one', async () => {
    const ipc = new FakeIpcMain()
    const list = vi.fn(() => [])
    registerCoreIpc(ipc, asCoreApi({ skills: { list } }), ['skills.list'])
    await expect(
      ipc.invoke('emperor:core:skills:list', coreCallEnvelope('s1')),
    ).resolves.toEqual([])
    expect(list).toHaveBeenCalledWith({ sessionId: 's1' })
    await expect(
      ipc.invoke('emperor:core:skills:list', {
        emperorCoreCall: 1,
        view: { sessionId: 7 },
      }),
    ).resolves.toMatchObject({ ok: false })
    expect(list).toHaveBeenCalledTimes(1)
  })

  it('authorizes the IPC caller before invoking the CoreApi adapter', async () => {
    const ipc = new FakeIpcMain()
    const create = vi.fn(() => ({ id: 's1' }))
    const authorize = vi.fn(() => {
      throw Object.assign(new Error('untrusted renderer'), {
        toSafe: () => ({
          code: 'forbidden_ipc_caller',
          message: 'IPC caller is not trusted',
        }),
      })
    })
    registerCoreIpc(
      ipc,
      asCoreApi({ sessions: { create } }),
      ['sessions.create'],
      { authorize },
    )

    await expect(
      ipc.invoke('emperor:core:sessions:create', { title: '新会话' }),
    ).resolves.toEqual({
      ok: false,
      error: {
        code: 'forbidden_ipc_caller',
        message: 'IPC caller is not trusted',
      },
    })
    expect(authorize).toHaveBeenCalledOnce()
    expect(create).not.toHaveBeenCalled()
  })

  it('invokes prototype operations with their owning receiver', async () => {
    const ipc = new FakeIpcMain()
    class Api {
      readonly app = 'Cutroom'

      bootstrap() {
        return { app: this.app }
      }
    }
    registerCoreIpc(ipc, asCoreApi(new Api()), ['bootstrap'])

    await expect(ipc.invoke('emperor:core:bootstrap')).resolves.toEqual({
      app: 'Cutroom',
    })
  })

  it('maps thrown implementation errors to safe renderer payloads', async () => {
    const ipc = new FakeIpcMain()
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    registerCoreIpc(
      ipc,
      asCoreApi({
        model: {
          test: () => {
            throw new Error('secret stack details')
          },
        },
      }),
      ['model.test'],
    )

    const payload = await ipc.invoke('emperor:core:model:test', {
      entryId: 'main',
    })

    expect(payload).toMatchObject({
      ok: false,
      error: { message: 'Internal error' },
    })
    expect(String(payload.error.errorId)).toMatch(/^ipc_/)
    expect(JSON.stringify(payload)).not.toContain('secret stack details')
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(
        /^\[core-ipc\] model\.test failed \(ipc_[a-z0-9]+\)$/,
      ),
      expect.any(Error),
    )
    errorSpy.mockRestore()
  })

  it('passes a domain error safe envelope through for renderer recovery', async () => {
    class QueueFullError extends Error {
      toSafe() {
        return {
          code: 'prompt_queue_full',
          message: '已有一条消息排队，请先处理后再发送。',
          action: 'manage_prompt_queue',
        }
      }
    }
    const ipc = new FakeIpcMain()
    registerCoreIpc(
      ipc,
      asCoreApi({
        chat: {
          submit: () => {
            throw new QueueFullError('private-session-id')
          },
        },
      }),
      ['chat.submit'],
    )

    const payload = await ipc.invoke('emperor:core:chat:submit', {
      content: 'second queued prompt',
    })

    expect(payload).toEqual({
      ok: false,
      error: {
        code: 'prompt_queue_full',
        message: '已有一条消息排队，请先处理后再发送。',
        action: 'manage_prompt_queue',
      },
    })
    expect(JSON.stringify(payload)).not.toContain('private-session-id')
  })

  it('contains failures thrown by a domain error serializer', async () => {
    const ipc = new FakeIpcMain()
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    const unsafeError = Object.assign(new Error('secret domain detail'), {
      toSafe: () => {
        throw new Error('serializer secret')
      },
    })
    registerCoreIpc(
      ipc,
      asCoreApi({
        model: {
          test: () => {
            throw unsafeError
          },
        },
      }),
      ['model.test'],
    )

    const payload = await ipc.invoke('emperor:core:model:test', {
      entryId: 'main',
    })

    expect(payload).toMatchObject({
      ok: false,
      error: { message: 'Internal error' },
    })
    expect(String(payload.error.errorId)).toMatch(/^ipc_/)
    expect(JSON.stringify(payload)).not.toContain('secret')
    errorSpy.mockRestore()
  })

  it('contains hostile throwable property traps in the safe error envelope', async () => {
    const ipc = new FakeIpcMain()
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    const hostileError = Object.defineProperty(
      new Error('secret throwable'),
      'name',
      {
        get() {
          throw new Error('secret name getter')
        },
      },
    )
    Object.defineProperty(hostileError, 'toSafe', {
      get() {
        throw new Error('secret serializer getter')
      },
    })
    registerCoreIpc(
      ipc,
      asCoreApi({
        model: {
          test: () => {
            throw hostileError
          },
        },
      }),
      ['model.test'],
    )

    const payload = await ipc.invoke('emperor:core:model:test', {
      entryId: 'main',
    })

    expect(payload).toMatchObject({
      ok: false,
      error: { message: 'Internal error' },
    })
    expect(JSON.stringify(payload)).not.toContain('secret')
    errorSpy.mockRestore()
  })

  it('contains unknown well-formed keys inside the fixed Core namespace', () => {
    expect(channelForCoreOperation('missing.operation' as never)).toBe(
      'emperor:core:missing:operation',
    )
  })

  it('rejects malformed keys before they can escape the Core namespace', () => {
    for (const key of [
      '',
      '.bootstrap',
      'bootstrap.',
      'chat..submit',
      'chat:submit',
      '../bootstrap',
      'chat/submit',
      'chat submit',
    ]) {
      expect(() => channelForCoreOperation(key as never)).toThrow(
        'invalid core IPC operation',
      )
    }
  })

  it('passes safe domain errors through the IPC boundary', async () => {
    const ipc = new FakeIpcMain()
    const error = Object.assign(new Error('还没有可用模型，请先配置模型。'), {
      code: 'model_configuration_required',
      action: 'open_model_settings',
      toSafe: () => ({
        code: 'model_configuration_required',
        message: '还没有可用模型，请先配置模型。',
        action: 'open_model_settings',
      }),
    })
    registerCoreIpc(
      ipc,
      asCoreApi({
        chat: {
          submit: () => {
            throw error
          },
        },
      }),
      ['chat.submit'],
    )

    await expect(
      ipc.invoke('emperor:core:chat:submit', { content: 'hello' }),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'model_configuration_required',
        message: '还没有可用模型，请先配置模型。',
        action: 'open_model_settings',
      },
    })
  })

  it('preserves benign turn interruption codes for renderer control flow', async () => {
    const ipc = new FakeIpcMain()
    const turnPaused = new Error('turn paused for ask: ask_1')
    turnPaused.name = 'TurnPaused'
    const cancelled = new Error('active task cancelled: turn_1')
    cancelled.name = 'CancelledTaskError'
    const busy = new Error('Another agent turn is already running')
    busy.name = 'TurnBusyError'
    registerCoreIpc(
      ipc,
      asCoreApi({
        chat: {
          submit: () => {
            throw turnPaused
          },
          stopRuntime: (opts: { kind?: string }) => {
            if (opts.kind === 'turn') throw cancelled
            throw busy
          },
        },
      }),
      ['chat.submit', 'chat.stopRuntime'],
    )

    await expect(
      ipc.invoke('emperor:core:chat:submit', { content: 'hello' }),
    ).resolves.toMatchObject({
      ok: false,
      error: { code: 'turn_paused', message: 'Turn paused' },
    })
    await expect(
      ipc.invoke('emperor:core:chat:stopRuntime', { kind: 'turn' }),
    ).resolves.toMatchObject({
      ok: false,
      error: { code: 'cancelled', message: 'Task cancelled' },
    })
    await expect(
      ipc.invoke('emperor:core:chat:stopRuntime', {}),
    ).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'turn_busy',
        message: 'Another agent turn is already running',
      },
    })
  })
})

function asCoreApi(value: unknown): CoreApiLike {
  return value as CoreApiLike
}

type Handler = (_event: unknown, ...args: unknown[]) => unknown

class FakeIpcMain {
  private readonly handlers = new Map<string, Handler>()

  handle(channel: string, handler: Handler): void {
    this.handlers.set(channel, handler)
  }

  channels(): string[] {
    return [...this.handlers.keys()].sort()
  }

  async invoke(channel: string, ...args: unknown[]): Promise<any> {
    return this.invokeFrom({}, channel, ...args)
  }

  async invokeFrom(
    sender: object,
    channel: string,
    ...args: unknown[]
  ): Promise<any> {
    const handler = this.handlers.get(channel)
    if (!handler) throw new Error(`missing handler: ${channel}`)
    return handler({ sender }, ...args)
  }
}
