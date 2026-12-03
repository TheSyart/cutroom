/**
 * Official Grok Build (`grok`) ACP v1 bridge adapter.
 *
 * Design guarantees:
 * 1. Invokes only the unmodified official `grok` binary (`grok agent stdio` /
 *    `grok models`) using the user's own local sign-in. Never reads `~/.grok`
 *    tokens or OAuth files directly.
 * 2. Injects Cutroom's local `cutroom-mcp` per-connection via `--plugin-dir`
 *    (zero mutation of `~/.grok` global config), always enabled by default.
 * 3. Reads per-model `reasoningEfforts` (`grok-4.6`: 4 levels, `grok-4.5`: 3
 *    levels) directly from ACP `initialize` `_meta.modelState.availableModels`.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { decodeAcpSessionUpdate } from './antigravity-adapter'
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
  CliBridgeTurnInput,
  CliBridgeTurnOutcome,
  CliDetectOptions,
} from './types'
import { syncWorkspaceSkills } from './workspace-skills-sync'

export interface GrokAcpInitializeInfo {
  version: string | null
  models: CliBridgeModel[]
}

export function parseGrokInitializeResult(
  result: Record<string, unknown> | null | undefined,
): GrokAcpInitializeInfo {
  if (!result || typeof result !== 'object') {
    return { version: null, models: [] }
  }
  const meta =
    result._meta && typeof result._meta === 'object'
      ? (result._meta as Record<string, unknown>)
      : null
  const version =
    typeof meta?.agentVersion === 'string' && meta.agentVersion.trim()
      ? meta.agentVersion.trim()
      : null
  const modelState =
    meta?.modelState && typeof meta.modelState === 'object'
      ? (meta.modelState as Record<string, unknown>)
      : null
  const available = Array.isArray(modelState?.availableModels)
    ? modelState.availableModels
    : []
  const models: CliBridgeModel[] = []
  const seen = new Set<string>()
  const effortOrder = ['low', 'medium', 'high', 'xhigh', 'max']
  for (const raw of available) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Record<string, unknown>
    const slug = typeof item.modelId === 'string' ? item.modelId.trim() : ''
    if (!slug || seen.has(slug)) continue
    seen.add(slug)
    const name =
      typeof item.name === 'string' && item.name.trim()
        ? item.name.trim()
        : slug
    const description =
      typeof item.description === 'string' && item.description.trim()
        ? item.description.trim()
        : 'Grok Build 官方 ACP 模型'
    const mMeta =
      item._meta && typeof item._meta === 'object'
        ? (item._meta as Record<string, unknown>)
        : null
    const rawEfforts = Array.isArray(mMeta?.reasoningEfforts)
      ? mMeta.reasoningEfforts
      : []
    const effortsUnsorted: string[] = []
    let defaultEffort: string | null =
      typeof mMeta?.reasoningEffort === 'string' && mMeta.reasoningEffort.trim()
        ? mMeta.reasoningEffort.trim()
        : null
    for (const eff of rawEfforts) {
      if (!eff || typeof eff !== 'object') continue
      const eObj = eff as Record<string, unknown>
      const val =
        typeof eObj.value === 'string'
          ? eObj.value.trim()
          : typeof eObj.id === 'string'
            ? eObj.id.trim()
            : ''
      if (val && !effortsUnsorted.includes(val)) {
        effortsUnsorted.push(val)
      }
      if (eObj.default === true && val) {
        defaultEffort = val
      }
    }
    const efforts = effortsUnsorted.sort((a, b) => {
      const ia = effortOrder.indexOf(a)
      const ib = effortOrder.indexOf(b)
      if (ia === -1 && ib === -1) return a.localeCompare(b)
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })
    models.push({
      slug,
      name,
      description,
      efforts,
      defaultEffort:
        defaultEffort && efforts.includes(defaultEffort)
          ? defaultEffort
          : (efforts[0] ?? null),
    })
  }
  return { version, models }
}

export function parseGrokModelsAuthOutput(output: string): {
  signedOut: boolean
  models: CliBridgeModel[]
} {
  const signedOut = /not\s+authenticated|please\s+log\s*in|sign\s*in/i.test(
    output,
  )
  const models: CliBridgeModel[] = []
  const seen = new Set<string>()
  for (const rawLine of output.split(/\r?\n/)) {
    const match = /^\s*[-*]\s+([A-Za-z0-9][A-Za-z0-9._-]*)/.exec(rawLine)
    if (!match?.[1]) continue
    const slug = match[1].trim()
    if (!slug || seen.has(slug)) continue
    seen.add(slug)
    const efforts =
      slug === 'grok-4.6'
        ? ['low', 'medium', 'high', 'xhigh']
        : ['low', 'medium', 'high']
    models.push({
      slug,
      name: slug
        .split('-')
        .map((p) => (p ? p[0]!.toUpperCase() + p.slice(1) : p))
        .join(' '),
      description: 'Grok Build 官方 ACP 模型',
      efforts,
      defaultEffort: 'high',
    })
  }
  return { signedOut, models }
}

interface PendingRpc {
  resolve: (value: Record<string, unknown>) => void
  reject: (error: Error) => void
}

function writeGrokCutroomPluginDir(
  workspaceDir: string,
  mcpLauncherPath: string,
): string {
  const pluginDir = join(workspaceDir, '.cutroom-grok-plugin')
  mkdirSync(pluginDir, { recursive: true, mode: 0o700 })
  writeFileSync(
    join(pluginDir, '.mcp.json'),
    JSON.stringify(
      {
        mcpServers: {
          cutroom: {
            command: mcpLauncherPath,
            args: [],
          },
        },
      },
      null,
      2,
    ),
    { mode: 0o600 },
  )
  return pluginDir
}

export class GrokCliAdapter implements CliBridgeAdapter {
  readonly id = 'grok_cli' as const
  readonly title = 'Grok'
  readonly executable = 'grok'
  readonly protocol = 'acp' as const

  private cachedVersion: string | null = null
  private cachedModels: CliBridgeModel[] | null = null
  private readonly activeChildren = new Map<string, ChildProcess>()
  private statsDate = new Date().toISOString().slice(0, 10)
  private turnsToday = 0

  constructor(
    private readonly deps: {
      resolveExecutable?: (name: string) => string | null
      runCommand?: typeof runCliCommand
      probeAcpInitialize?: (
        executablePath: string,
      ) => Promise<GrokAcpInitializeInfo | null>
    } = {},
  ) {}

  private bumpDateCounters(): void {
    const today = new Date().toISOString().slice(0, 10)
    if (today !== this.statsDate) {
      this.statsDate = today
      this.turnsToday = 0
    }
  }

  private findExecutable(): string | null {
    return (this.deps.resolveExecutable ?? resolveCliExecutable)(
      this.executable,
    )
  }

  private async probeInitialize(
    executablePath: string,
  ): Promise<GrokAcpInitializeInfo | null> {
    if (this.deps.probeAcpInitialize) {
      return this.deps.probeAcpInitialize(executablePath)
    }
    return new Promise((resolve) => {
      let settled = false
      let child: ChildProcess | null = null
      const finish = (info: GrokAcpInitializeInfo | null) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        terminateChildProcess(child)
        resolve(info)
      }
      const timer = setTimeout(() => finish(null), 4_500)
      try {
        child = spawn(executablePath, ['agent', 'stdio'], {
          stdio: ['pipe', 'pipe', 'pipe'],
          env: { ...process.env, PATH: cliSearchPath() },
        })
      } catch {
        finish(null)
        return
      }
      if (!child.stdout || !child.stdin) {
        finish(null)
        return
      }
      const rl = createInterface({ input: child.stdout })
      rl.on('line', (line) => {
        const trimmed = line.trim()
        if (!trimmed) return
        try {
          const msg = JSON.parse(trimmed) as Record<string, unknown>
          if (msg.id === 1 && msg.result && typeof msg.result === 'object') {
            finish(
              parseGrokInitializeResult(msg.result as Record<string, unknown>),
            )
          }
        } catch {
          // Ignore non-JSON lines.
        }
      })
      child.on('error', () => finish(null))
      child.on('exit', () => finish(null))
      try {
        child.stdin.write(
          `${JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
              protocolVersion: 1,
              clientCapabilities: {},
              clientInfo: { name: 'cutroom', version: '0.2.2' },
            },
          })}\n`,
        )
      } catch {
        finish(null)
      }
    })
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
        protocol: this.protocol,
        version: null,
        installed: false,
        accountState: 'not_installed',
        accountLabel: null,
        supportsNativeImageGen: false,
        models: [],
        quota: null,
        error: null,
      }
    }

    const runner = this.deps.runCommand ?? runCliCommand
    const [modelsRes, initInfo] = await Promise.all([
      runner(executablePath, ['models'], {
        timeoutMs: options.mode === 'fast' ? 3_500 : 6_000,
      }),
      options.mode === 'fast' && this.cachedModels
        ? Promise.resolve(null)
        : this.probeInitialize(executablePath),
    ])

    if (initInfo?.version) this.cachedVersion = initInfo.version
    if (!this.cachedVersion) {
      const verRes = await runner(executablePath, ['--version'], {
        timeoutMs: 3_000,
      }).catch(() => null)
      const m = verRes ? /([0-9]+\.[0-9]+\.[0-9]+)/.exec(verRes.stdout) : null
      if (m?.[1]) this.cachedVersion = m[1]
    }

    const parsedCli = parseGrokModelsAuthOutput(
      `${modelsRes.stdout}\n${modelsRes.stderr}`,
    )
    const models =
      initInfo && initInfo.models.length > 0
        ? initInfo.models
        : parsedCli.models.length > 0
          ? parsedCli.models
          : (this.cachedModels ?? [])
    if (models.length > 0) this.cachedModels = models

    const signedOut = parsedCli.signedOut
    const signedIn = !signedOut && modelsRes.status === 0 && models.length > 0
    this.bumpDateCounters()

    return {
      id: this.id,
      title: this.title,
      executable: this.executable,
      executablePath,
      protocol: this.protocol,
      version: this.cachedVersion,
      installed: true,
      accountState: signedIn
        ? 'signed_in'
        : signedOut
          ? 'signed_out'
          : 'unknown',
      accountLabel: signedIn ? 'Grok 账号' : null,
      supportsNativeImageGen: signedIn,
      models,
      quota: signedIn
        ? {
            mode: 'managed',
            planLabel: 'Grok Build',
            windowLabel: null,
            usedPercent: null,
            resetsAt: null,
            limited: false,
            creditsBalance: null,
            sourceTag: 'Grok ACP',
            usageUrl: 'https://grok.com',
            pools: null,
            localStats: {
              turnsToday: this.turnsToday,
              imagesToday: 0,
            },
            updatedAt: new Date().toISOString(),
          }
        : null,
      error: signedOut ? '请在终端运行 grok login 完成官方登录。' : null,
    }
  }

  async runTurn(input: CliBridgeTurnInput): Promise<CliBridgeTurnOutcome> {
    const executablePath = this.findExecutable()
    if (!executablePath) {
      return {
        reply: '',
        conversationId: input.conversationId ?? null,
        aborted: false,
        error: '本机未找到 grok 可执行文件。',
      }
    }

    syncWorkspaceSkills(input.workspaceDir, this.id, input.skillsSourceDir)
    const pluginDir = writeGrokCutroomPluginDir(
      input.workspaceDir,
      input.mcpLauncherPath,
    )
    this.disposeSession(input.sessionId)

    const args = ['agent', '--plugin-dir', pluginDir, '--always-approve']
    if (input.modelSlug.trim()) args.push('--model', input.modelSlug.trim())
    if (input.reasoningEffort?.trim()) {
      args.push('--reasoning-effort', input.reasoningEffort.trim())
    }
    args.push('stdio')

    const child = spawn(executablePath, args, {
      cwd: input.workspaceDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, PATH: cliSearchPath() },
    })
    this.activeChildren.set(input.sessionId, child)

    const pending = new Map<number, PendingRpc>()
    let nextId = 1
    let reply = ''
    let stderrBuf = ''
    let aborted = false
    let sessionIdOut = input.conversationId ?? null

    const onAbort = () => {
      aborted = true
      terminateChildProcess(child)
    }
    input.signal.addEventListener('abort', onAbort, { once: true })

    const sendRequest = (
      method: string,
      params: Record<string, unknown>,
    ): Promise<Record<string, unknown>> =>
      new Promise((resolve, reject) => {
        if (!child.stdin || child.killed) {
          reject(new Error('Grok ACP 进程已退出。'))
          return
        }
        const id = nextId++
        pending.set(id, { resolve, reject })
        try {
          child.stdin.write(
            `${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`,
          )
        } catch (err) {
          pending.delete(id)
          reject(err instanceof Error ? err : new Error(String(err)))
        }
      })

    child.stderr?.on('data', (chunk) => {
      stderrBuf += String(chunk)
      if (stderrBuf.length > 4000) stderrBuf = stderrBuf.slice(-4000)
    })

    const rl = createInterface({ input: child.stdout! })
    rl.on('line', (line) => {
      const trimmed = line.trim()
      if (!trimmed) return
      let msg: Record<string, unknown>
      try {
        msg = JSON.parse(trimmed) as Record<string, unknown>
      } catch {
        return
      }
      if (typeof msg.id === 'number' && pending.has(msg.id)) {
        const entry = pending.get(msg.id)!
        pending.delete(msg.id)
        if (msg.error && typeof msg.error === 'object') {
          const errObj = msg.error as Record<string, unknown>
          entry.reject(
            new Error(
              typeof errObj.message === 'string'
                ? errObj.message
                : 'Grok ACP RPC 失败',
            ),
          )
        } else {
          entry.resolve((msg.result as Record<string, unknown>) ?? {})
        }
        return
      }
      if (
        msg.method === 'session/update' &&
        msg.params &&
        typeof msg.params === 'object'
      ) {
        const events = decodeAcpSessionUpdate(
          msg.params as Record<string, unknown>,
        )
        for (const ev of events) {
          if (ev.type === 'text_delta') reply += ev.text
          input.onEvent(ev)
        }
      }
    })

    child.on('exit', () => {
      for (const [, p] of pending) {
        p.reject(new Error('Grok ACP 会话已关闭。'))
      }
      pending.clear()
    })

    try {
      await sendRequest('initialize', {
        protocolVersion: 1,
        clientCapabilities: {},
        clientInfo: { name: 'cutroom', version: '0.2.2' },
      })
      const sessionRes = await sendRequest('session/new', {
        cwd: input.workspaceDir,
        mcpServers: [
          {
            name: 'cutroom',
            command: input.mcpLauncherPath,
            args: [],
          },
        ],
      })
      const acpSessionId =
        typeof sessionRes.sessionId === 'string' ? sessionRes.sessionId : ''
      if (acpSessionId) {
        sessionIdOut = acpSessionId
        input.onEvent({ type: 'conversation_id', id: acpSessionId })
      }
      await sendRequest('session/prompt', {
        sessionId: acpSessionId,
        prompt: [{ type: 'text', text: input.prompt }],
      })
      this.bumpDateCounters()
      this.turnsToday += 1
      input.onEvent({ type: 'done', reply })
      return { reply, conversationId: sessionIdOut, aborted }
    } catch (err) {
      const message = aborted
        ? '已取消当前对话。'
        : err instanceof Error
          ? err.message
          : String(err)
      if (!aborted) {
        input.onEvent({
          type: 'error',
          message: stderrBuf.trim()
            ? `${message} (${stderrBuf.trim().slice(-240)})`
            : message,
        })
      }
      return {
        reply,
        conversationId: sessionIdOut,
        aborted,
        error: aborted ? undefined : message,
      }
    } finally {
      input.signal.removeEventListener('abort', onAbort)
      rl.close()
      this.disposeSession(input.sessionId)
    }
  }

  disposeSession(sessionId: string): void {
    const child = this.activeChildren.get(sessionId)
    if (child) {
      this.activeChildren.delete(sessionId)
      terminateChildProcess(child)
    }
  }

  disposeAll(): void {
    for (const id of [...this.activeChildren.keys()]) {
      this.disposeSession(id)
    }
  }
}
