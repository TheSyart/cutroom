import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { resolveCodexExecutable } from '../../bridge/cli-executable'
import type { ReviewWindow } from './review-acp'
import { reviewSheets } from './review-sheets'

// A dedicated ephemeral app-server thread receives actual image and WAV inputs.
// No editor messages, project path, MCP approval or fallback to text-only models.
export async function withCodexReview<T>(
  input: { model: string; signal: AbortSignal; audio?: boolean },
  use: (
    id: string,
    send: (w: ReviewWindow) => Promise<string>,
    selected: string,
  ) => Promise<T>,
) {
  const exe = await resolveCodexExecutable()
  if (!exe) throw Error('Codex unavailable')
  const signal = AbortSignal.any([input.signal, AbortSignal.timeout(7200000)])
  signal.throwIfAborted()
  const cwd = await mkdtemp(join(tmpdir(), 'cutroom-codex-av-'))
  const proc = spawn(
    exe,
    [
      'app-server',
      '-c',
      'mcp_servers={}',
      '-c',
      'features.memories=false',
      '-c',
      'features.apps=false',
      '-c',
      'features.multi_agent=false',
    ],
    { cwd, stdio: ['pipe', 'pipe', 'ignore'] },
  )
  const stop = () => {
    proc.kill('SIGKILL')
  }
  signal.addEventListener('abort', stop, { once: true })
  proc.on('error', () => proc.stdout.destroy())
  proc.stdin.on('error', stop)
  const lines = createInterface({ input: proc.stdout, crlfDelay: Infinity })
  const iter = lines[Symbol.asyncIterator]()
  let seq = 0,
    thread = '',
    turn = '',
    answer = '',
    finished = false
  async function read() {
    signal.throwIfAborted()
    const line = await iter.next()
    if (line.done) throw Error('Codex closed')
    const msg = JSON.parse(line.value)
    if (msg.method && msg.id !== undefined)
      throw Error('Unexpected Codex operation')
    const p = msg.params
    if (msg.method === 'error' || msg.error) throw Error('Codex review failed')
    if (msg.method === 'turn/started') {
      if (!thread || p.threadId !== thread || turn)
        throw Error('Unexpected Codex turn')
      turn = p.turn.id
    }
    if (msg.method === 'item/started' || msg.method === 'item/completed') {
      if (
        !turn ||
        p.threadId !== thread ||
        p.turnId !== turn ||
        !['userMessage', 'reasoning', 'agentMessage'].includes(p.item.type)
      )
        throw Error('Unexpected Codex review activity')
      if (
        msg.method === 'item/completed' &&
        p.item.type === 'agentMessage' &&
        p.item.phase !== 'commentary'
      )
        answer += p.item.text
    }
    if (msg.method === 'turn/completed') {
      if (
        p.threadId !== thread ||
        !turn ||
        p.turn.id !== turn ||
        p.turn.status !== 'completed'
      )
        throw Error('Incomplete Codex review')
      finished = true
    }
    return msg
  }
  async function rpc(method: string, params: object) {
    const id = ++seq
    proc.stdin.write(JSON.stringify({ method, params, id }) + '\n')
    for (;;) {
      const msg = await read()
      if (msg.id === id) return msg.result
    }
  }
  try {
    await rpc('initialize', {
      clientInfo: { name: 'cutroom_review', version: '1' },
      capabilities: { experimentalApi: true },
    })
    proc.stdin.write('{"method":"initialized","params":{}}\n')
    const models = await rpc('model/list', { includeHidden: true })
    const modalities = models.data.find(
      (m: { model: string }) => m.model === input.model,
    )?.inputModalities
    if (
      !modalities?.includes('image') ||
      (input.audio && !modalities.includes('audio'))
    )
      throw Error('Unsupported review media')
    const started = await rpc('thread/start', {
      model: input.model,
      cwd,
      ephemeral: true,
      sandbox: 'read-only',
      approvalPolicy: 'never',
      baseInstructions:
        '你是独立媒体审查员，只按请求核对所给媒体并返回 JSON。禁止使用工具或访问其他资料。',
    })
    thread = started.thread.id
    if (!thread || started.model !== input.model)
      throw Error('Unconfirmed Codex model')
    return await use(
      thread,
      async (w) => {
        signal.throwIfAborted()
        const images = w.ffmpegPath
          ? await reviewSheets(w.frames, w.ffmpegPath, signal)
          : w.frames
        const layout =
          images === w.frames
            ? ''
            : 'PNG 每张五列三行，从左到右逐行连续；末尾 JPEG 各为一帧。逐格看，visibleFrames 为实见帧数，缺失报 unreadable。'
        const items: object[] = [{ type: 'text', text: layout + w.text }]
        for (const [i, b] of [
          ...images,
          ...(w.sound ? [w.sound] : []),
        ].entries()) {
          const audio = i === images.length
          const path = join(
            cwd,
            seq + '-' + i + (audio ? '.wav' : b[0] === 137 ? '.png' : '.jpg'),
          )
          await writeFile(path, b, { signal, mode: 0o600 })
          items.push({ type: audio ? 'localAudio' : 'localImage', path })
        }
        answer = ''
        turn = ''
        finished = false
        const result = await rpc('turn/start', {
          threadId: thread,
          input: items,
          effort: 'low',
        })
        while (!finished) await read()
        if (result.turn.id !== turn || !answer.trim() || answer.length > 128000)
          throw Error('Invalid Codex response')
        return answer.trim()
      },
      input.model,
    )
  } finally {
    signal.removeEventListener('abort', stop)
    lines.close()
    stop()
    await rm(cwd, { recursive: true, force: true })
  }
}
