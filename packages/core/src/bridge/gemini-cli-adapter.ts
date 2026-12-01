/**
 * Official Gemini CLI (`gemini`) headless streaming adapter.
 *
 * Strictly zero credential touching: checks whether the user has installed and
 * signed in to Gemini CLI, injects only Cutroom's local `cutroom` MCP server
 * into the session workspace `.gemini/settings.json`, and streams NDJSON output
 * via `gemini --output-format stream-json --yolo -p <prompt>`.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  cliSearchPath,
  resolveCliExecutable,
  terminateChildProcess,
} from './cli-executable'
import type {
  CliBridgeAdapter,
  CliBridgeModel,
  CliBridgeStatus,
  CliBridgeTurnInput,
  CliBridgeTurnOutcome,
} from './types'

export const GEMINI_CLI_DEFAULT_MODELS: readonly CliBridgeModel[] = [
  {
    slug: '',
    name: 'Gemini CLI 默认模型',
    description: '跟随本机 Gemini CLI 账号默认设置',
    efforts: [],
    defaultEffort: null,
  },
  {
    slug: 'gemini-3-pro-preview',
    name: 'Gemini 3 Pro Preview',
    description: '深度推理与复杂长片结构规划',
    efforts: [],
    defaultEffort: null,
  },
  {
    slug: 'gemini-3-flash-preview',
    name: 'Gemini 3 Flash Preview',
    description: '高速响应，适合日常口播精剪与字幕处理',
    efforts: [],
    defaultEffort: null,
  },
  {
    slug: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    description: '稳定主力多模态模型',
    efforts: [],
    defaultEffort: null,
  },
  {
    slug: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: '高性价比快速处理',
    efforts: [],
    defaultEffort: null,
  },
]

export interface GeminiCliStreamUpdate {
  sessionId?: string
  textDelta?: string
  toolName?: string
  toolDetail?: string
  toolDone?: boolean
  done?: boolean
  error?: string
}

export function decodeGeminiCliEvent(
  event: Record<string, unknown>,
): GeminiCliStreamUpdate {
  const type = typeof event.type === 'string' ? event.type : ''
  const update: GeminiCliStreamUpdate = {}
  if (typeof event.session_id === 'string' && event.session_id) {
    update.sessionId = event.session_id
  }
  if (type === 'message') {
    const role = typeof event.role === 'string' ? event.role : ''
    if (role === 'assistant' && typeof event.content === 'string' && event.content) {
      update.textDelta = event.content
    }
  } else if (type === 'tool_use') {
    if (typeof event.tool_name === 'string') update.toolName = event.tool_name
    if (event.parameters !== undefined) {
      try {
        update.toolDetail = JSON.stringify(event.parameters).slice(0, 400)
      } catch {
        // Ignore.
      }
    }
  } else if (type === 'tool_result') {
    if (typeof event.tool_name === 'string') update.toolName = event.tool_name
    update.toolDone = true
  } else if (type === 'result') {
    const status = typeof event.status === 'string' ? event.status : 'success'
    if (status === 'error') {
      const errObj =
        event.error && typeof event.error === 'object'
          ? (event.error as Record<string, unknown>)
          : null
      update.error =
        (typeof errObj?.message === 'string' ? errObj.message : null) ??
        (typeof event.error === 'string' ? event.error : null) ??
        'Gemini CLI execution failed.'
    } else {
      update.done = true
    }
  } else if (type === 'error') {
    update.error =
      (typeof event.message === 'string' ? event.message : null) ??
      'Gemini CLI returned an error.'
  }
  return update
}

function writeWorkspaceGeminiMcpConfig(
  workspaceDir: string,
  mcpLauncherPath: string,
): void {
  const dir = join(workspaceDir, '.gemini')
  mkdirSync(dir, { recursive: true })
  const configPath = join(dir, 'settings.json')
  let root: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(readFileSync(configPath, 'utf8'))
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      root = parsed as Record<string, unknown>
    }
  } catch {
    root = {}
  }
  const servers =
    root.mcpServers &&
    typeof root.mcpServers === 'object' &&
    !Array.isArray(root.mcpServers)
      ? { ...(root.mcpServers as Record<string, unknown>) }
      : {}
  servers.cutroom = {
    command: mcpLauncherPath,
    args: [],
    timeout: 900_000,
    trust: true,
  }
  root.mcpServers = servers
  writeFileSync(configPath, `${JSON.stringify(root, null, 2)}\n`, 'utf8')
}

export class GeminiCliAdapter implements CliBridgeAdapter {
  readonly id = 'gemini_cli' as const
  readonly title = 'Gemini CLI (gemini)'
  readonly executable = 'gemini'

  private readonly activeProcesses = new Map<string, ChildProcess>()
  private readonly homeDir: string

  constructor(
    private readonly deps: {
      resolveExecutable?: (name: string) => string | null
      homeDir?: string
    } = {},
  ) {
    this.homeDir = deps.homeDir ?? homedir()
  }

  private findExecutable(): string | null {
    return (this.deps.resolveExecutable ?? resolveCliExecutable)(this.executable)
  }

  async detectStatus(): Promise<Omit<CliBridgeStatus, 'externalMcp'>> {
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        id: this.id,
        title: this.title,
        executable: this.executable,
        executablePath: null,
        installed: false,
        accountState: 'not_installed',
        models: [],
        error: null,
      }
    }
    const geminiDir = join(this.homeDir, '.gemini')
    const hasCreds =
      existsSync(join(geminiDir, 'oauth_creds.json')) ||
      existsSync(join(geminiDir, 'google_accounts.json')) ||
      Boolean(process.env.GEMINI_API_KEY)
    return {
      id: this.id,
      title: this.title,
      executable: this.executable,
      executablePath,
      installed: true,
      accountState: hasCreds ? 'signed_in' : 'signed_out',
      models: [...GEMINI_CLI_DEFAULT_MODELS],
      error: hasCreds ? null : '请在终端运行 gemini 完成 Google 账号登录。',
    }
  }

  async runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome> {
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        reply: '',
        conversationId: null,
        aborted: false,
        error: '未找到 Gemini CLI（gemini），请先安装后再使用。',
      }
    }
    this.disposeSession(input.sessionId)
    writeWorkspaceGeminiMcpConfig(input.workspaceDir, input.mcpLauncherPath)

    const args = ['--output-format', 'stream-json', '--yolo']
    if (input.modelSlug) args.push('-m', input.modelSlug)
    if (input.conversationId) args.push('--resume', input.conversationId)
    args.push('-p', input.prompt)

    const child = spawn(executablePath, args, {
      cwd: input.workspaceDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PATH: cliSearchPath(),
      },
    })
    this.activeProcesses.set(input.sessionId, child)

    let streamed = ''
    let stderrText = ''
    let buffer = ''
    let conversationId = input.conversationId ?? null
    let settled = false

    return await new Promise<CliBridgeTurnOutcome>((resolve) => {
      const finish = (outcome: CliBridgeTurnOutcome) => {
        if (settled) return
        settled = true
        if (this.activeProcesses.get(input.sessionId) === child) {
          this.activeProcesses.delete(input.sessionId)
        }
        input.signal.removeEventListener('abort', onAbort)
        resolve(outcome)
      }

      const onAbort = () => {
        this.disposeSession(input.sessionId)
        finish({ reply: streamed.trim(), conversationId, aborted: true })
      }
      if (input.signal.aborted) {
        onAbort()
        return
      }
      input.signal.addEventListener('abort', onAbort, { once: true })

      const handleLine = (line: string) => {
        let parsed: Record<string, unknown>
        try {
          parsed = JSON.parse(line) as Record<string, unknown>
        } catch {
          return
        }
        const update = decodeGeminiCliEvent(parsed)
        if (update.sessionId) {
          conversationId = update.sessionId
          input.onEvent({ type: 'conversation_id', id: update.sessionId })
        }
        if (update.toolName) {
          input.onEvent(
            update.toolDone
              ? { type: 'tool_end', name: update.toolName }
              : {
                  type: 'tool_start',
                  name: update.toolName,
                  ...(update.toolDetail ? { detail: update.toolDetail } : {}),
                },
          )
        }
        if (update.textDelta) {
          streamed += update.textDelta
          input.onEvent({ type: 'text_delta', text: update.textDelta })
        }
        if (update.error) {
          input.onEvent({ type: 'error', message: update.error })
          finish({
            reply: streamed.trim(),
            conversationId,
            aborted: false,
            error: update.error,
          })
        } else if (update.done) {
          const reply = streamed.trim()
          input.onEvent({ type: 'done', reply })
          finish({ reply, conversationId, aborted: false })
        }
      }

      child.stdout?.on('data', (chunk: Buffer) => {
        buffer += chunk.toString('utf8')
        let idx = buffer.indexOf('\n')
        while (idx !== -1) {
          const line = buffer.slice(0, idx).trim()
          buffer = buffer.slice(idx + 1)
          if (line) handleLine(line)
          idx = buffer.indexOf('\n')
        }
      })

      child.stderr?.on('data', (chunk: Buffer) => {
        stderrText = (stderrText + chunk.toString('utf8')).slice(-4000)
      })

      child.on('exit', (code) => {
        if (buffer.trim()) handleLine(buffer.trim())
        if (settled) return
        if (code === 0) {
          const reply = streamed.trim()
          input.onEvent({ type: 'done', reply })
          finish({ reply, conversationId, aborted: false })
        } else {
          const message =
            stderrText.trim() || `Gemini CLI 退出失败 (code ${code ?? -1})。`
          input.onEvent({ type: 'error', message })
          finish({
            reply: streamed.trim(),
            conversationId,
            aborted: false,
            error: message,
          })
        }
      })
    })
  }

  disposeSession(sessionId: string): void {
    const child = this.activeProcesses.get(sessionId)
    if (!child) return
    this.activeProcesses.delete(sessionId)
    terminateChildProcess(child)
  }

  disposeAll(): void {
    for (const sessionId of [...this.activeProcesses.keys()]) {
      this.disposeSession(sessionId)
    }
  }
}
