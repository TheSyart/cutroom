/**
 * Loopback-only MCP bridge host (`CutroomMcpHost`) + self-contained stdio
 * launcher (`<stateRoot>/bin/cutroom-mcp`).
 *
 * Bound CLI turns use a separate, turn-authenticated endpoint. Independent
 * clients negotiate a standard MCP session scoped to their selected project.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { chmodSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { dirname, join } from 'node:path'
import type { CutroomMcpHostDelegate, McpTurn } from './cutroom-mcp-contract'
import type { ExternalMcpHttp } from './external-mcp-http'
import { externalStdioSource } from './external-mcp-stdio'
import { resolveCliExecutable } from './cli-executable'
import type { ToolExecutionResult } from '../harness/tools/definition'

export type {
  CutroomMcpHostDelegate,
  McpExecution,
  McpTurn,
} from './cutroom-mcp-contract'

export const CUTROOM_CLI_TURN_TOOLS: ReadonlySet<string> = new Set([
  // Project editing, analysis and the precision workflow within a bound turn.
  'video_project_read',
  'video_tree_read',
  'video_reconnect_assets',
  'douyin_video_list',
  'douyin_video_text',
  'douyin_favorites',
  'platform_list',
  'platform_publish',
  'video_handoff_read',
  'video_handoff_note',
  'video_structure_apply',
  'video_import_assets',
  'video_resource_search',
  'video_resource_read',
  'video_resource_use',
  'video_resource_remove',
  'video_resource_collect',
  'video_resource_generate',
  'video_edit_preview',
  'video_edit_apply',
  'video_edit_history',
  'video_export',
  'video_export_settings',
  'video_start_precision_edit',
  'video_analyze_workspace',
  'video_read_video',
  'video_read_evidence',
  'video_read_source_notes',
  'video_record_source_notes',
  'video_propose_treatment',
  'video_adjust_speech_anchor',
  'video_preview_edit',
  'video_stage_edit',
  'video_review_draft',
  'video_finish_draft',
  'video_transcribe',
  'video_speech_audit',
  'video_inspect_frames',
  'video_project_focus',
  'video_synthesize_speech',
  'video_generate_sound',
  // Image & cover generation (routed through ImageGenerationService + disclosure)
  'video_generate_image',
  'video_cover',
  // Motion director suite (all craft + 390px inspect gates enforced)
  'video_motion_set_intensity',
  'video_motion_read',
  'video_scene3d_read',
  'video_scene3d_edit',
  'video_motion_part_read',
  'video_motion_part_set',
  'video_motion_propose',
  'video_motion_begin',
  'video_motion_object',
  'video_motion_inspect',
  'video_motion_inspect_film',
  'video_motion_finish',
  'video_motion_cancel',
  // UX parity: live top Todo strip & blocking native single-select question card
  'todo_write',
  'ask_user_question',
])

// These read tools require a trusted recipient before exposing frame data or
// addressing a motion draft. Independent clients have no bound model identity.
const MODEL_BOUND_READS: ReadonlySet<string> = new Set([
  'video_inspect_frames',
  'video_motion_read',
  'video_motion_part_read',
])

function unavailable(code: string, message: string) {
  return {
    isError: true,
    content: [{ type: 'text', text: message }],
    _meta: { code },
  }
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let bytes = 0
    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length
      if (bytes > 16 * 1024 * 1024) {
        reject(new Error('MCP request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim()
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {})
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
  })
}

const MAX_MCP_INLINE_IMAGE_BYTES = 4 * 1024 * 1024

export function mcpContentFromResult(
  result: ToolExecutionResult,
  readImageAttachment?: CutroomMcpHostDelegate['readImageAttachment'],
): Array<Record<string, unknown>> {
  const blocks: Array<Record<string, unknown>> = []
  for (const block of result.content) {
    if (block.type === 'text') {
      blocks.push({ type: 'text', text: block.text })
    } else if (block.type === 'image') {
      const loaded = readImageAttachment?.(block.attachment.attachmentId)
      if (loaded && loaded.bytes.length <= MAX_MCP_INLINE_IMAGE_BYTES) {
        blocks.push({
          type: 'image',
          data: loaded.bytes.toString('base64'),
          mimeType: loaded.mime,
        })
      } else {
        blocks.push({
          type: 'text',
          text: `[Image attachment: ${block.attachment.attachmentId} (${block.attachment.mediaType})]`,
        })
      }
    }
  }
  if (blocks.length === 0) {
    blocks.push({
      type: 'text',
      text: result.isError ? 'Tool call failed.' : 'OK',
    })
  }
  return blocks
}

function stdioBridgeScriptSource(runtimeInfoPath: string): string {
  return `#!/usr/bin/env node
// Auto-generated by Cutroom at launch. Bridges MCP stdio to the active Cutroom host.
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { randomUUID } from 'node:crypto'

const clientId = randomUUID()
const scope = process.argv[2] || undefined
const INFO_PATH = ${JSON.stringify(runtimeInfoPath)}

function loadEndpoint() {
  try {
    const raw = JSON.parse(readFileSync(INFO_PATH, 'utf8'))
    if (raw && typeof raw.url === 'string' && typeof raw.token === 'string') return raw
  } catch {}
  return null
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\\n')
}

async function handle(msg) {
  const id = msg.id
  const method = msg.method
  if (method === 'notifications/initialized') return
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'cutroom', version: '1.0.0' },
        instructions: 'You are connected to Cutroom, a video editing studio. Use the Cutroom tools to read the open project, clean speech via cutSourceRanges + video_speech_audit, manage captions, reconnect offline originals with video_reconnect_assets, author 30fps motion scenes (always calling video_motion_inspect before video_motion_finish), read and edit 3D scene parts and cameras with video_scene3d_read/video_scene3d_edit, and export the film with video_export then verify the returned job status, file size and media streams. Use ask_user_question for mutually exclusive editorial choices and todo_write to report progress.',
      },
    })
    return
  }
  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} })
    return
  }
  const ep = loadEndpoint()
  if (!ep) {
    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32000, message: 'Cutroom is not running or has no active bridge.' },
    })
    return
  }
  try {
    const res = await fetch(ep.url + '/internal/turn', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + ep.token,
      },
      body: JSON.stringify({ id, clientId, scope, method, params: msg.params ?? {} }),
    })
    const body = await res.json()
    if (id === undefined) return
    if (!res.ok || body.error) {
      send({
        jsonrpc: '2.0',
        id,
        error: body.error ?? { code: -32000, message: 'Cutroom bridge HTTP ' + res.status },
      })
      return
    }
    send({ jsonrpc: '2.0', id, result: body.result })
  } catch (err) {
    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
    })
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
rl.on('line', (line) => {
  const trimmed = line.trim()
  if (!trimmed) return
  try {
    void handle(JSON.parse(trimmed))
  } catch (err) {
    send({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: err instanceof Error ? err.message : 'Parse error' },
    })
  }
})
`
}

export class CutroomMcpHost {
  readonly binDir: string
  readonly launcherPath: string
  readonly scriptPath: string
  readonly runtimeInfoPath: string

  private external: ExternalMcpHttp | null = null
  private server: Server | null = null
  private token: string | null = null
  private baseUrl: string | null = null
  private starting:
    Promise<{ url: string; token: string; launcherPath: string }> | undefined
  private readonly scopes = new Map<
    string,
    {
      turn: McpTurn
      signal: AbortSignal
      calls: Map<
        string,
        { signature: string; result: Promise<Record<string, unknown>> }
      >
      active: Set<Promise<unknown>>
    }
  >()
  private readonly cancellations = new Map<string, AbortController>()
  private boundSessionId: string | null = null

  constructor(
    stateRoot: string,
    private readonly delegate: CutroomMcpHostDelegate,
  ) {
    this.binDir = join(stateRoot, 'bin')
    this.launcherPath = join(this.binDir, 'cutroom-mcp')
    this.scriptPath = join(this.binDir, 'cutroom-mcp-bridge.mjs')
    this.runtimeInfoPath = join(stateRoot, 'runtime', 'mcp-bridge.json')
  }

  /** Bind the active editing session for the duration of a CLI turn. */
  bindSession(sessionId: string | null): void {
    if (this.boundSessionId === sessionId) return
    this.boundSessionId = sessionId
  }

  openTurn(turn: McpTurn, signal: AbortSignal) {
    const scope = randomUUID()
    const binding = {
      turn,
      signal,
      calls: new Map(),
      active: new Set<Promise<unknown>>(),
    }
    this.scopes.set(scope, binding)
    const launcherPath = join(this.binDir, 'turn-' + scope)
    this.writeLauncher(launcherPath, scope)
    return {
      launcherPath,
      close: async () => {
        this.scopes.delete(scope)
        rmSync(launcherPath, { force: true })
        await Promise.allSettled(binding.active)
      },
    }
  }

  private writeRuntimeInfo() {
    if (this.baseUrl && this.token)
      writeFileSync(
        this.runtimeInfoPath,
        JSON.stringify({
          url: this.baseUrl,
          token: this.token,
          pid: process.pid,
        }),
        { mode: 0o600 },
      )
  }

  get url(): string | null {
    return this.baseUrl
  }

  get bearerToken(): string | null {
    return this.token
  }

  /** Expected launcher path without writing to disk (safe for read-only status checks). */
  get launcher(): string {
    return this.launcherPath
  }

  /** Write stable executable launcher files without changing paths across updates. */
  ensureLauncherFiles(): string {
    mkdirSync(this.binDir, { recursive: true, mode: 0o700 })
    writeFileSync(
      this.scriptPath,
      stdioBridgeScriptSource(this.runtimeInfoPath),
      { mode: 0o700 },
    )
    writeFileSync(
      join(this.binDir, 'cutroom-mcp-stdio.mjs'),
      externalStdioSource(this.runtimeInfoPath),
      { mode: 0o700 },
    )
    this.writeLauncher(this.launcherPath)
    return this.launcherPath
  }

  private writeLauncher(path: string, scope?: string) {
    // Packaged Electron disables RunAsNode. Launch the stdio bridge with Node.
    const runtime = process.versions.electron
      ? resolveCliExecutable('node')
      : process.execPath
    const nodeBin = runtime?.replace(/'/g, `'\\''`)
    const scriptEsc = (
      scope ? this.scriptPath : join(this.binDir, 'cutroom-mcp-stdio.mjs')
    ).replace(/'/g, `'\\''`)
    // HTTP discovery also works on machines where no independent Node exists.
    const command = nodeBin ? `'${nodeBin}'` : '/usr/bin/env node'
    const wrapper = `#!/bin/sh\n# Managed by Cutroom; runs the local MCP stdio bridge.\nexec ${command} '${scriptEsc}' '${scope ?? ''}' "$@"\n`
    writeFileSync(path, wrapper, { mode: 0o755 })
    try {
      chmodSync(path, 0o755)
    } catch {
      // Windows or restricted FS.
    }
  }

  async ensureStarted(): Promise<{
    url: string
    token: string
    launcherPath: string
  }> {
    if (this.server && this.baseUrl && this.token)
      return {
        url: this.baseUrl,
        token: this.token,
        launcherPath: this.launcherPath,
      }
    this.starting ??= this.start().finally(() => {
      this.starting = undefined
    })
    return this.starting
  }

  private async start() {
    const launcherPath = this.ensureLauncherFiles()
    const token = randomBytes(24).toString('hex')
    const { ExternalMcpHttp } = await import('./external-mcp-http')
    this.external = new ExternalMcpHttp({
      ...this.delegate,
      resolveSessionId: () =>
        this.boundSessionId ?? this.delegate.resolveSessionId(),
    })
    const server = createServer((req, res) => {
      void this.handleRequest(req, res, token).catch((error: unknown) => {
        if (res.destroyed || res.writableEnded) return
        const external = req.url === '/mcp'
        res.writeHead(external ? 500 : 200, {
          'content-type': 'application/json',
        })
        res.end(
          JSON.stringify({
            ...(external ? { jsonrpc: '2.0', id: null } : {}),
            error: {
              code: -32002,
              message:
                error instanceof Error
                  ? error.message
                  : 'Cutroom MCP request failed',
            },
          }),
        )
      })
    })
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', () => {
        server.off('error', reject)
        resolve()
      })
    })
    const { port } = server.address() as AddressInfo
    const url = `http://127.0.0.1:${port}`
    this.server = server
    this.token = token
    this.baseUrl = url

    mkdirSync(dirname(this.runtimeInfoPath), { recursive: true, mode: 0o700 })
    this.writeRuntimeInfo()
    return { url, token, launcherPath }
  }

  private async handleRequest(
    req: IncomingMessage,
    res: import('node:http').ServerResponse,
    expectedToken: string,
  ): Promise<void> {
    const sendJson = (status: number, body: Record<string, unknown>) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    const address = this.server?.address()
    const host =
      address && typeof address === 'object'
        ? '127.0.0.1:' + address.port
        : undefined
    if (
      req.headers.host !== host ||
      (req.headers.origin !== undefined &&
        req.headers.origin !== 'http://' + host)
    ) {
      sendJson(403, {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32001, message: 'Invalid local origin' },
      })
      return
    }
    if (
      req.url !== '/mcp' &&
      (req.method !== 'POST' || req.url !== '/internal/turn')
    ) {
      sendJson(404, { error: { code: -32601, message: 'Not found' } })
      return
    }
    if (req.headers.authorization !== `Bearer ${expectedToken}`) {
      sendJson(401, {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32001, message: 'Unauthorized' },
      })
      return
    }

    if (req.url === '/mcp' && req.method !== 'POST') {
      if (req.method === 'DELETE') {
        await this.external!.handle(req, res, expectedToken)
        return
      }
      res.writeHead(405, { Allow: 'POST, DELETE' }).end()
      return
    }
    let payload: Record<string, unknown>
    try {
      payload = await readJsonBody(req)
    } catch (error) {
      sendJson(400, {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: error instanceof Error ? error.message : 'Invalid JSON',
        },
      })
      return
    }

    if (req.url === '/mcp') {
      await this.external!.handle(req, res, expectedToken, payload)
      return
    }
    if (typeof payload.scope !== 'string') {
      sendJson(403, { error: { code: -32001, message: 'Turn token required' } })
      return
    }
    const method = String(payload.method ?? '')
    const params =
      payload.params && typeof payload.params === 'object'
        ? (payload.params as Record<string, unknown>)
        : {}
    const scope = this.scopes.get(payload.scope)
    if (!scope || scope.signal.aborted) {
      sendJson(200, {
        result: {
          isError: true,
          content: [
            {
              type: 'text',
              text: '该轮 MCP 会话已结束，请使用当前轮次的连接。',
            },
          ],
        },
      })
      return
    }
    const sessionId = scope.turn.sessionId
    const requestKey = (id: unknown) =>
      JSON.stringify([payload.scope ?? sessionId, payload.clientId, id])
    if (method === 'notifications/cancelled') {
      this.cancellations.get(requestKey(params.requestId))?.abort()
      sendJson(200, { result: {} })
      return
    }

    const allowed = CUTROOM_CLI_TURN_TOOLS
    if (method === 'tools/list') {
      const tools = this.delegate
        .listToolSchemas(sessionId, allowed)
        .filter((tool) => allowed.has(tool.name))
        .map(({ name, description, parameters }) => ({
          name,
          description,
          inputSchema: parameters,
        }))
      sendJson(200, { result: { tools } })
      return
    }

    if (method === 'tools/call') {
      const name = String(params.name ?? '').trim()
      const args = params.arguments ?? {}
      if (!scope.turn.model.trim() && MODEL_BOUND_READS.has(name)) {
        sendJson(200, {
          result: unavailable(
            'model_required',
            '此工具需要已绑定的模型。请在 Cutroom 中选择模型并发起一轮对话，或用 video_tree_read 读取工程结构。',
          ),
        })
        return
      }
      if (!allowed.has(name)) {
        sendJson(200, {
          result: unavailable(
            'tool_unavailable',
            `工具 "${name}" 未开放给当前 CLI 轮次。`,
          ),
        })
        return
      }
      const request = requestKey(payload.id ?? randomUUID())
      const meta = params._meta as Record<string, unknown> | undefined
      const previous = meta?.['cutroom/retryOf']
      const retry =
        typeof previous === 'string' &&
        previous.length > 0 &&
        previous.length <= 256
          ? { retryOf: previous }
          : {}
      const retryKey = meta?.['cutroom/operationId']
      const key =
        typeof retryKey === 'string' && retryKey ? 'key:' + retryKey : request
      const signature = JSON.stringify([name, args])
      const callId =
        'mcp-' +
        createHash('sha256')
          .update(JSON.stringify([payload.scope ?? sessionId, key]))
          .digest('hex')
          .slice(0, 32)
      const calls = scope.calls
      const prior = calls.get(callId)
      if (prior) {
        const result =
          prior.signature === signature
            ? await prior.result
            : {
                isError: true,
                content: [
                  { type: 'text', text: '此操作 ID 已由另一组参数使用。' },
                ],
              }
        sendJson(200, { result })
        return
      }
      const controller = new AbortController()
      this.cancellations.set(request, controller)
      const disconnected = () => {
        if (!res.writableEnded) controller.abort()
      }
      res.once('close', disconnected)
      const signal = AbortSignal.any([scope.signal, controller.signal])
      const execute = async () => {
        this.delegate.onToolEvent?.({
          sessionId,
          phase: 'start',
          name,
          detail: signature.slice(0, 300),
        })
        try {
          const result = await this.delegate.executeTool(
            sessionId,
            name,
            args,
            signal,
            { ...scope.turn, callId, ...retry },
          )
          return {
            isError: result.isError,
            content: mcpContentFromResult(
              result,
              this.delegate.readImageAttachment,
            ),
            ...(result.meta &&
            typeof result.meta === 'object' &&
            'operation' in result.meta
              ? { _meta: { operation: result.meta.operation } }
              : {}),
          }
        } catch (error) {
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: error instanceof Error ? error.message : String(error),
              },
            ],
          }
        } finally {
          res.off('close', disconnected)
          this.cancellations.delete(request)
          this.delegate.onToolEvent?.({ sessionId, phase: 'end', name })
        }
      }
      const pending = execute()
      calls.set(callId, { signature, result: pending })
      scope.active.add(pending)
      try {
        sendJson(200, { result: await pending })
      } finally {
        scope.active.delete(pending)
      }
      return
    }

    sendJson(200, {
      error: { code: -32601, message: `Unsupported MCP method: ${method}` },
    })
  }

  async close(): Promise<void> {
    await this.starting?.catch(() => undefined)
    for (const controller of this.cancellations.values()) controller.abort()
    await this.external?.close()
    this.external = null
    this.boundSessionId = null
    const server = this.server
    this.server = null
    this.baseUrl = null
    this.token = null
    try {
      rmSync(this.runtimeInfoPath, { force: true })
    } catch {
      // Ignore cleanup errors.
    }
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  }
}
