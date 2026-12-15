import { reviewSheets } from './review-sheets'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { z } from 'zod'
import { acpModelState, selectAcpModel } from '../../bridge/antigravity-models'
import {
  cliSearchPath,
  resolveCliExecutable,
} from '../../bridge/cli-executable'

export interface ReviewWindow {
  model: string
  text: string
  frames: Buffer[]
  sound?: Buffer
  ffmpegPath?: string
  signal: AbortSignal
}

const message = z.object({
  id: z.union([z.number(), z.string()]).optional(),
  method: z.string().optional(),
  params: z
    .object({
      sessionId: z.string().optional(),
      update: z
        .object({
          sessionUpdate: z.string(),
          content: z
            .object({ type: z.string(), text: z.string().optional() })
            .passthrough()
            .optional(),
        })
        .passthrough()
        .optional(),
    })
    .passthrough()
    .optional(),
  result: z.record(z.string(), z.unknown()).optional(),
  error: z.unknown().optional(),
})
// A separate workspace and process for each inference. No editor bridge,
// tool approvals, previous conversations or project paths in the prompt.
export async function reviewAcp(input: ReviewWindow): Promise<string> {
  return withReviewChild(input, (_id, send) => send(input))
}

// One fresh ACP session per assignment. All its windows and the final
// critique run in that same context, without restoring another session.
export async function withReviewChild<T>(
  input: Pick<ReviewWindow, 'model' | 'signal'> & {
    audio?: boolean
    sound?: Buffer
  },
  use: (
    session: string,
    send: (window: ReviewWindow) => Promise<string>,
    selected: string,
  ) => Promise<T>,
): Promise<T> {
  const executable = resolveCliExecutable('agy')
  if (!executable) throw Error('Antigravity CLI unavailable')
  input.signal.throwIfAborted()
  const cwd = await mkdtemp(join(tmpdir(), 'cutroom-review-'))
  try {
    const proc = spawn(
      executable,
      ['acp', '--sandbox', '--disable-telemetry'],
      {
        cwd,
        env: { ...process.env, PATH: cliSearchPath() },
        stdio: ['pipe', 'pipe', 'ignore'],
      },
    )
    const signal = AbortSignal.any([
      input.signal,
      AbortSignal.timeout(input.audio === undefined ? 270000 : 7200000),
    ])
    const stop = () => {
      proc.kill('SIGKILL')
    }
    const done = once(proc, 'close').catch(() => {})
    const lines = createInterface({ input: proc.stdout, crlfDelay: Infinity })
    proc.stdin.on('error', stop)
    proc.stdout.on('error', stop)
    signal.addEventListener('abort', stop, { once: true })
    const iter = lines[Symbol.asyncIterator]()
    let next = 0,
      answer = '',
      session = ''
    function send(data: object) {
      signal.throwIfAborted()
      proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...data }) + '\n')
    }
    async function rpc(method: string, params: object) {
      const id = ++next
      send({ id, method, params })
      for (;;) {
        const item = await iter.next()
        signal.throwIfAborted()
        if (item.done) throw Error('Review session closed')
        const m = message.parse(JSON.parse(item.value))
        if (m.method) {
          if (m.id !== undefined)
            throw Error('Reviewer requested a client operation')
          const u = m.params?.update
          if (m.method !== 'session/update' || !u) continue
          if (
            m.params?.sessionId !== session ||
            u.sessionUpdate.startsWith('tool_call')
          )
            throw Error('Untrusted reviewer activity')
          if (u.sessionUpdate === 'agent_message_chunk') {
            if (method !== 'session/prompt' || u.content?.type !== 'text')
              throw Error('Unexpected review output')
            answer += u.content.text ?? ''
            if (answer.length > 128000) throw Error('Review too large')
          }
          continue
        }
        if (m.id !== id || m.error || !m.result)
          throw Error('Invalid review response')
        return m.result
      }
    }
    try {
      const init = await rpc('initialize', {
        protocolVersion: 1,
        clientCapabilities: {},
      })
      const caps = z
        .object({
          promptCapabilities: z.object({
            image: z.literal(true),
            audio: z.boolean().optional(),
          }),
        })
        .parse(init.agentCapabilities)
      if ((input.sound || input.audio) && !caps.promptCapabilities.audio)
        throw Error('No audio support')
      send({ method: 'notifications/initialized', params: {} })
      const created = await rpc('session/new', { cwd, mcpServers: [] })
      session = z.string().min(1).parse(created.sessionId)
      const state = acpModelState(created)
      const selectedModel =
        input.model || state.legacyCurrent || state.model?.currentValue
      if (!selectedModel) throw Error('No active review model')
      if (input.model && state.legacyCurrent !== input.model) {
        const selection = {
          selected: input.model,
          sent: null,
          confirmed: null,
          source: null,
        }
        await selectAcpModel(state, selection, null, (method, args) =>
          rpc(method, { sessionId: session, ...args }),
        )
        if (!selection.confirmed) throw Error('Unconfirmed review model')
      }
      return await use(
        session,
        async (window) => {
          signal.throwIfAborted()
          if (
            window.model !== input.model ||
            (window.sound && !caps.promptCapabilities.audio)
          )
            throw Error('Review capabilities changed')
          const images = window.ffmpegPath
            ? await reviewSheets(window.frames, window.ffmpegPath, signal)
            : window.frames
          const layout =
            images === window.frames
              ? ''
              : '画面按附件顺序连续播放。前面的 PNG 每张为五列三行的连续帧，从左到右逐行看，每格为一帧。末尾如有 JPEG 则每张是一帧。按实际收到的格数和单帧总数报告 visibleFrames，缺图、空白占位或看不清时如实报告 unreadable。时间数组逐格对应，原声按同一时间轴连续。'
          answer = ''
          const response = await rpc('session/prompt', {
            sessionId: session,
            prompt: [
              { type: 'text', text: layout + window.text },
              ...images.map((f) => ({
                type: 'image',
                mimeType: f[0] === 0x89 ? 'image/png' : 'image/jpeg',
                data: f.toString('base64'),
              })),
              ...(window.sound
                ? [
                    {
                      type: 'audio',
                      mimeType: 'audio/wav',
                      data: window.sound.toString('base64'),
                    },
                  ]
                : []),
            ],
          })
          if (
            response.stopReason !== 'end_turn' ||
            !answer.trim() ||
            answer.trimStart().startsWith('⚠')
          )
            throw Error('Review did not complete')
          return answer.trim()
        },
        selectedModel,
      )
    } finally {
      signal.removeEventListener('abort', stop)
      lines.close()
      stop()
      await done
    }
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

export async function currentAcpModel(signal: AbortSignal) {
  return withReviewChild(
    { model: '', signal },
    async (_session, _send, model) => model,
  )
}
