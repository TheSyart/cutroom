/**
 * Antigravity CLI (`agy`) official headless streaming adapter.
 *
 * Keeps a warm persistent NDJSON process per `(sessionId, model, effort)`
 * using `--input-format stream-json --output-format stream-json`, injects only
 * Cutroom's local `cutroom` MCP server in the session workspace `.agents/`,
 * and never touches or reads Antigravity credentials.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  cliSearchPath,
  resolveCliExecutable,
  runCliCommand,
  terminateChildProcess,
} from './cli-executable'
import type {
  CliBridgeAdapter,
  CliBridgeModel,
  CliBridgeStatus,
  CliBridgeStreamEvent,
  CliBridgeTurnInput,
  CliBridgeTurnOutcome,
  CliDetectOptions,
} from './types'

export interface AntigravityStreamUpdate {
  event: string
  conversationId?: string
  toolName?: string
  toolDetail?: string
  finishedTool?: boolean
  textDelta?: string
  finalResponse?: string
  status?: string
  error?: string
}

export function parseAntigravityModelsOutput(output: string): CliBridgeModel[] {
  const seen = new Set<string>()
  const models: CliBridgeModel[] = []
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    const match = /^([A-Za-z0-9][A-Za-z0-9._/-]*)(?:\t+|\s{2,})(.+)$/.exec(line)
    if (!match) continue
    const slug = match[1]!.trim()
    const name = match[2]!.trim()
    if (!slug || !name || seen.has(slug)) continue
    seen.add(slug)
    models.push({
      slug,
      name,
      description: 'Antigravity CLI 官方账号模型',
      efforts: ['low', 'medium', 'high'],
      defaultEffort: 'medium',
    })
  }
  return models
}

export function decodeAntigravityEvent(
  event: Record<string, unknown>,
): AntigravityStreamUpdate {
  const kind = typeof event.event === 'string' ? event.event : ''
  const update: AntigravityStreamUpdate = { event: kind }
  if (typeof event.conversation_id === 'string' && event.conversation_id) {
    update.conversationId = event.conversation_id
  }
  if (kind === 'step_update') {
    const step =
      event.step_update && typeof event.step_update === 'object'
        ? (event.step_update as Record<string, unknown>)
        : null
    if (!step) return update
    if (typeof step.conversation_id === 'string' && step.conversation_id) {
      update.conversationId = step.conversation_id
    }
    if (step.step_type === 'tool') {
      if (typeof step.tool_name === 'string') update.toolName = step.tool_name
      const info =
        step.tool_info && typeof step.tool_info === 'object'
          ? (step.tool_info as Record<string, unknown>)
          : null
      if (info?.parameters !== undefined) {
        try {
          update.toolDetail = JSON.stringify(info.parameters).slice(0, 400)
        } catch {
          // Ignore non-serializable parameters.
        }
      }
      if (step.state === 'DONE') update.finishedTool = true
    } else if (step.step_type === 'agent_response') {
      if (typeof step.text_delta === 'string' && step.text_delta.length > 0) {
        update.textDelta = step.text_delta
      }
    }
  } else if (kind === 'result') {
    const result =
      event.result && typeof event.result === 'object'
        ? (event.result as Record<string, unknown>)
        : null
    if (!result) return update
    if (typeof result.conversation_id === 'string' && result.conversation_id) {
      update.conversationId = result.conversation_id
    }
    const status =
      typeof result.status === 'string' ? result.status.toUpperCase() : 'ERROR'
    update.status = status
    if (typeof result.response === 'string' && result.response.trim()) {
      update.finalResponse = result.response.trim()
    }
    if (status !== 'SUCCESS') {
      const errObj =
        result.error && typeof result.error === 'object'
          ? (result.error as Record<string, unknown>)
          : null
      update.error =
        (typeof result.error === 'string' ? result.error : null) ??
        (typeof errObj?.message === 'string' ? errObj.message : null) ??
        `Antigravity CLI: ${status}`
    }
  } else if (kind === 'error') {
    update.status = 'ERROR'
    const errObj =
      event.error && typeof event.error === 'object'
        ? (event.error as Record<string, unknown>)
        : null
    update.error =
      (typeof event.message === 'string' ? event.message : null) ??
      (typeof event.error === 'string' ? event.error : null) ??
      (typeof errObj?.message === 'string' ? errObj.message : null) ??
      'Antigravity CLI returned an error.'
  }
  return update
}

interface WarmAgySession {
  key: string
  child: ChildProcess
  conversationId: string | null
  busy: boolean
  pendingBuffer: string
  onLine: ((line: string) => void) | null
  onExit: ((code: number | null) => void) | null
}

function writeWorkspaceAgyMcpConfig(
  workspaceDir: string,
  mcpLauncherPath: string,
): void {
  const dir = join(workspaceDir, '.agents')
  mkdirSync(dir, { recursive: true })
  const configPath = join(dir, 'mcp_config.json')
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
    timeoutSeconds: 900,
  }
  root.mcpServers = servers
  writeFileSync(configPath, `${JSON.stringify(root, null, 2)}\n`, 'utf8')
}

export class AntigravityCliAdapter implements CliBridgeAdapter {
  readonly id = 'antigravity_cli' as const
  readonly title = 'Antigravity CLI (agy)'
  readonly executable = 'agy'

  private readonly warmSessions = new Map<string, WarmAgySession>()
  private cachedModels: CliBridgeModel[] | null = null

  constructor(
    private readonly deps: {
      resolveExecutable?: (name: string) => string | null
      runCommand?: typeof runCliCommand
      homeDir?: string
    } = {},
  ) {}

  private findExecutable(): string | null {
    return (this.deps.resolveExecutable ?? resolveCliExecutable)(this.executable)
  }

  private hasLocalOnboardingMarker(): boolean {
    const home = this.deps.homeDir ?? homedir()
    const onboardingPath = join(
      home,
      '.gemini',
      'antigravity-cli',
      'cache',
      'onboarding.json',
    )
    if (!existsSync(onboardingPath)) return false
    try {
      const parsed = JSON.parse(readFileSync(onboardingPath, 'utf8')) as Record<
        string,
        unknown
      >
      return parsed.consumerOnboardingComplete === true
    } catch {
      return false
    }
  }

  async detectStatus(
    options: CliDetectOptions = {},
  ): Promise<Omit<CliBridgeStatus, 'externalMcp'>> {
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
    const defaultModel: CliBridgeModel = {
      slug: '',
      name: 'CLI 默认模型',
      description: '跟随本机 Antigravity CLI 账号默认设置',
      efforts: ['low', 'medium', 'high'],
      defaultEffort: 'medium',
    }
    if (options.mode === 'fast') {
      const signedIn =
        this.cachedModels !== null || this.hasLocalOnboardingMarker()
      return {
        id: this.id,
        title: this.title,
        executable: this.executable,
        executablePath,
        installed: true,
        accountState: signedIn ? 'signed_in' : 'unknown',
        models: this.cachedModels
          ? [defaultModel, ...this.cachedModels]
          : [defaultModel],
        error: null,
      }
    }
    const runner = this.deps.runCommand ?? runCliCommand
    const res = await runner(executablePath, ['models'], { timeoutMs: 12_000 })
    const combined = `${res.stdout}\n${res.stderr}`.trim()
    const models = parseAntigravityModelsOutput(res.stdout)
    if (res.status === 0 && models.length > 0) {
      this.cachedModels = models
      return {
        id: this.id,
        title: this.title,
        executable: this.executable,
        executablePath,
        installed: true,
        accountState: 'signed_in',
        models: [defaultModel, ...models],
        error: null,
      }
    }
    const needsSignIn = /sign\s*in|login|auth|unauthenticated|credential/i.test(
      combined,
    )
    return {
      id: this.id,
      title: this.title,
      executable: this.executable,
      executablePath,
      installed: true,
      accountState: needsSignIn ? 'signed_out' : 'unknown',
      models: [defaultModel],
      error: needsSignIn ? '请在终端运行 agy 完成登录。' : combined.slice(0, 240) || null,
    }
  }

  private openWarmSession(
    sessionId: string,
    key: string,
    executablePath: string,
    input: CliBridgeTurnInput,
  ): WarmAgySession {
    this.disposeSession(sessionId)
    const args = [
      '--input-format',
      'stream-json',
      '--output-format',
      'stream-json',
      '--dangerously-skip-permissions',
    ]
    if (input.modelSlug) args.push('--model', input.modelSlug)
    if (input.reasoningEffort) args.push('--effort', input.reasoningEffort)
    if (input.conversationId) args.push('--conversation', input.conversationId)

    const child = spawn(executablePath, args, {
      cwd: input.workspaceDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PATH: cliSearchPath(),
      },
    })
    const warm: WarmAgySession = {
      key,
      child,
      conversationId: input.conversationId ?? null,
      busy: false,
      pendingBuffer: '',
      onLine: null,
      onExit: null,
    }
    child.stdout?.on('data', (chunk: Buffer) => {
      warm.pendingBuffer += chunk.toString('utf8')
      let idx = warm.pendingBuffer.indexOf('\n')
      while (idx !== -1) {
        const line = warm.pendingBuffer.slice(0, idx).trim()
        warm.pendingBuffer = warm.pendingBuffer.slice(idx + 1)
        if (line) warm.onLine?.(line)
        idx = warm.pendingBuffer.indexOf('\n')
      }
    })
    child.on('exit', (code) => {
      if (warm.pendingBuffer.trim()) {
        warm.onLine?.(warm.pendingBuffer.trim())
        warm.pendingBuffer = ''
      }
      if (this.warmSessions.get(sessionId) === warm) {
        this.warmSessions.delete(sessionId)
      }
      warm.onExit?.(code)
    })
    this.warmSessions.set(sessionId, warm)
    return warm
  }

  async runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome> {
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        reply: '',
        conversationId: null,
        aborted: false,
        error: '未找到 Antigravity CLI（agy），请先安装后再使用。',
      }
    }
    writeWorkspaceAgyMcpConfig(input.workspaceDir, input.mcpLauncherPath)
    const key = [
      input.workspaceDir,
      input.modelSlug,
      input.reasoningEffort ?? '',
    ].join('\u0000')
    const existing = this.warmSessions.get(input.sessionId)
    const canReuse =
      existing &&
      existing.key === key &&
      !existing.busy &&
      existing.child.exitCode === null &&
      !existing.child.killed
    const warm = canReuse
      ? existing
      : this.openWarmSession(input.sessionId, key, executablePath, input)

    warm.busy = true
    let streamedText = ''
    let finalResponse = ''
    let conversationId = warm.conversationId
    let settled = false

    return await new Promise<CliBridgeTurnOutcome>((resolve) => {
      const finish = (outcome: CliBridgeTurnOutcome) => {
        if (settled) return
        settled = true
        warm.busy = false
        warm.onLine = null
        warm.onExit = null
        input.signal.removeEventListener('abort', onAbort)
        resolve(outcome)
      }

      const onAbort = () => {
        this.disposeSession(input.sessionId)
        finish({
          reply: streamedText.trim(),
          conversationId,
          aborted: true,
        })
      }

      if (input.signal.aborted) {
        onAbort()
        return
      }
      input.signal.addEventListener('abort', onAbort, { once: true })

      warm.onLine = (line) => {
        let parsed: Record<string, unknown>
        try {
          parsed = JSON.parse(line) as Record<string, unknown>
        } catch {
          return
        }
        const update = decodeAntigravityEvent(parsed)
        if (update.conversationId) {
          conversationId = update.conversationId
          warm.conversationId = update.conversationId
          input.onEvent({ type: 'conversation_id', id: update.conversationId })
        }
        if (update.toolName) {
          const ev: CliBridgeStreamEvent = update.finishedTool
            ? { type: 'tool_end', name: update.toolName }
            : {
                type: 'tool_start',
                name: update.toolName,
                ...(update.toolDetail ? { detail: update.toolDetail } : {}),
              }
          input.onEvent(ev)
        }
        if (update.textDelta) {
          streamedText += update.textDelta
          input.onEvent({ type: 'text_delta', text: update.textDelta })
        }
        if (update.finalResponse) finalResponse = update.finalResponse
        if (update.status) {
          if (update.status === 'SUCCESS') {
            const reply = (finalResponse || streamedText).trim()
            if (reply && !streamedText) {
              input.onEvent({ type: 'text_delta', text: reply })
            }
            input.onEvent({ type: 'done', reply })
            finish({ reply, conversationId, aborted: false })
          } else {
            const message =
              update.error ?? `Antigravity CLI 执行失败 (${update.status})`
            this.disposeSession(input.sessionId)
            input.onEvent({ type: 'error', message })
            finish({
              reply: streamedText.trim(),
              conversationId,
              aborted: false,
              error: message,
            })
          }
        }
      }

      warm.onExit = (code) => {
        const message = `Antigravity CLI 提前退出 (code ${code ?? -1})。`
        input.onEvent({ type: 'error', message })
        finish({
          reply: streamedText.trim(),
          conversationId,
          aborted: false,
          error: message,
        })
      }

      const payload =
        JSON.stringify({
          event: 'user',
          message: { content: input.prompt },
        }) + '\n'
      try {
        warm.child.stdin?.write(payload)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        this.disposeSession(input.sessionId)
        input.onEvent({ type: 'error', message })
        finish({ reply: '', conversationId, aborted: false, error: message })
      }
    })
  }

  disposeSession(sessionId: string): void {
    const warm = this.warmSessions.get(sessionId)
    if (!warm) return
    this.warmSessions.delete(sessionId)
    terminateChildProcess(warm.child)
  }

  disposeAll(): void {
    for (const sessionId of [...this.warmSessions.keys()]) {
      this.disposeSession(sessionId)
    }
  }
}
