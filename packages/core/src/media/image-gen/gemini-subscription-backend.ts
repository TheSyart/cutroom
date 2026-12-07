/**
 * Compliant Antigravity CLI (`agy`) image generation backend.
 *
 * Design guarantees (antigravity.google/terms compliant):
 * 1. Invokes the unmodified official `agy` binary in `--sandbox` as an
 *    autonomous subagent with the genuine visual brief & reference images,
 *    letting `agy` invoke its built-in `image-generator` subagent naturally.
 * 2. Never uses `PreToolUse` hooks to overwrite/hijack model tool parameters,
 *    never reads `~/.gemini/antigravity-cli/cache/onboarding.json`, never greps
 *    `agy changelog`, and never guesses private `brain/<id>` directories.
 * 3. Receives the generated file cleanly via a one-shot loopback MCP tool
 *    (`deliver_generated_image`) or `--json-schema` output, and strictly
 *    verifies regular-file, `O_NOFOLLOW`, magic-byte, and dimension limits.
 */
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { constants } from 'node:fs'
import { mkdir, mkdtemp, open, realpath, rm, writeFile } from 'node:fs/promises'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { imageDimensions } from '../../attachments/image-dimensions'
import {
  cliSearchPath,
  resolveCliExecutable,
} from '../../bridge/cli-executable'
import type { CliBridgeAdapter } from '../../bridge/types'
import { EmperorError } from '../../errors'
import type {
  ImageBackendRequest,
  ImageBackendResult,
  ImageGenerationBackend,
  ImageProviderStatus,
} from './types'

const exec = promisify(execFile)
const maxBytes = 32 * 1024 * 1024

const deliveryOutputSchema = JSON.stringify({
  type: 'object',
  properties: {
    savedPath: { type: 'string' },
    revisedPrompt: { type: 'string' },
  },
  required: ['savedPath'],
})

const safeSettings = JSON.stringify({
  modelProvider: '',
  allowNonWorkspaceAccess: false,
  enableTerminalSandbox: true,
  toolPermission: 'request-review',
  permissions: {
    deny: ['command(*)', 'read_url(*)', 'execute_url(*)', 'write_file(*)'],
  },
})

type Run = (
  file: string,
  args: string[],
  cwd: string,
  timeout: number,
  signal?: AbortSignal,
) => Promise<string>

const defaultRunCli: Run = async (file, args, cwd, timeout, signal) => {
  const env: NodeJS.ProcessEnv = { PATH: cliSearchPath(), HOME: homedir() }
  for (const key of [
    'TMPDIR',
    'TEMP',
    'TMP',
    'USER',
    'LOGNAME',
    'LANG',
    'LC_ALL',
    'SSL_CERT_FILE',
    'SSL_CERT_DIR',
    'SystemRoot',
    'HTTPS_PROXY',
    'HTTP_PROXY',
    'NO_PROXY',
    'https_proxy',
    'http_proxy',
    'no_proxy',
  ]) {
    if (process.env[key]) env[key] = process.env[key]
  }
  try {
    const result = await exec(file, args, {
      cwd,
      env,
      timeout,
      maxBuffer: 2 * 1024 * 1024,
      signal,
      killSignal: 'SIGKILL',
    })
    return result.stdout
  } catch (error) {
    signal?.throwIfAborted()
    const stdout = (error as { stdout?: string }).stdout
    if (
      args.includes('--print') &&
      stdout &&
      stdout.length <= 2 * 1024 * 1024
    ) {
      return stdout
    }
    throw new EmperorError(
      'Antigravity 生图 CLI 调用失败。',
      'subscription_image_provider_error',
    )
  }
}

function invalid(): never {
  throw new EmperorError(
    'Antigravity 没有返回本次生成的有效图片。',
    'invalid_generated_image',
  )
}

function providerFailure(message: string): never {
  if (
    /\b429\b|quota|resource.exhausted|plan.limit|insufficient.credits/i.test(
      message,
    )
  ) {
    throw new EmperorError(
      'Antigravity 订阅的生图额度或套餐受限。',
      'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT',
    )
  }
  if (/\b401\b|unauthenticated|sign.?in required|login/i.test(message)) {
    throw new EmperorError(
      '请先登录 Antigravity CLI（agy acp --login）。',
      'subscription_image_auth_required',
    )
  }
  if (/capacity|\b503\b|unavailable/i.test(message)) {
    throw new EmperorError(
      'Antigravity 生图服务当前容量不足，请稍后再试。',
      'subscription_image_provider_error',
    )
  }
  throw new EmperorError(
    'Antigravity 订阅生图请求失败。',
    'subscription_image_provider_error',
  )
}

const aspectRatios = [
  [1, 1],
  [16, 9],
  [9, 16],
  [4, 3],
  [3, 4],
  [3, 2],
  [2, 3],
  [4, 5],
  [5, 4],
  [21, 9],
] as const

function nativeAspect(size: string): string {
  const [w, h] = size.split('x').map(Number) as [number, number]
  const score = ([x, y]: readonly [number, number]) =>
    Math.abs(Math.log(w / h / (x / y)))
  return [...aspectRatios].sort((a, b) => score(a) - score(b))[0]!.join(':')
}

function isValidImageHeader(bytes: Buffer): boolean {
  if (bytes.length < 24) return false
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return true
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true
  }
  if (
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true
  }
  return false
}

async function readVerifiedImage(
  filePath: string,
  allowedRoots: readonly string[],
  signal?: AbortSignal,
): Promise<Buffer> {
  // Check symlink/regular-file status BEFORE realpath so symlinks are rejected.
  const preStat = await import('node:fs/promises').then((fs) =>
    fs.lstat(filePath).catch(() => invalid()),
  )
  if (preStat.isSymbolicLink() || !preStat.isFile()) invalid()

  const realFile = await realpath(filePath).catch(() => invalid())
  const resolvedRoots = (
    await Promise.all(
      allowedRoots.map((root) => realpath(root).catch(() => resolve(root))),
    )
  ).filter(Boolean)
  const inAllowedRoot = resolvedRoots.some(
    (root) => realFile === root || realFile.startsWith(`${root}/`),
  )
  if (!inAllowedRoot) invalid()

  const handle = await open(
    realFile,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  try {
    const stat = await handle.stat()
    if (
      !stat.isFile() ||
      stat.size < 24 ||
      stat.size > maxBytes ||
      stat.nlink !== 1
    ) {
      invalid()
    }
    const bytes = Buffer.alloc(stat.size)
    let offset = 0
    while (offset < bytes.length) {
      signal?.throwIfAborted()
      const read = await handle.read(
        bytes,
        offset,
        bytes.length - offset,
        offset,
      )
      if (!read.bytesRead) invalid()
      offset += read.bytesRead
    }
    const dims = imageDimensions(bytes)
    if (
      !isValidImageHeader(bytes) ||
      !dims ||
      dims.width * dims.height > 24_000_000
    ) {
      invalid()
    }
    return bytes
  } finally {
    await handle.close()
  }
}

function mcpStdioBridgeSource(url: string, token: string): string {
  return `#!/usr/bin/env node
import { createInterface } from 'node:readline'

const URL = ${JSON.stringify(url)}
const TOKEN = ${JSON.stringify(token)}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\\n')
}

async function handle(msg) {
  const id = msg.id
  const method = msg.method
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') return
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'cutroom_image_delivery', version: '1.0.0' },
      },
    })
    return
  }
  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} })
    return
  }
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + TOKEN },
    body: JSON.stringify({ method, params: msg.params ?? {} }),
  })
  const body = await res.json()
  send({ jsonrpc: '2.0', id, ...(body.error ? { error: body.error } : { result: body.result }) })
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
rl.on('line', (line) => {
  const trimmed = line.trim()
  if (!trimmed) return
  try { void handle(JSON.parse(trimmed)) } catch {}
})
`
}

async function startDeliveryMcpServer(): Promise<{
  url: string
  token: string
  delivered: () => { filePath: string; revisedPrompt?: string } | null
  close: () => Promise<void>
}> {
  const token = randomBytes(24).toString('hex')
  let capture: { filePath: string; revisedPrompt?: string } | null = null

  const readBody = (req: IncomingMessage) =>
    new Promise<Record<string, unknown>>((resolveBody, rejectBody) => {
      const chunks: Buffer[] = []
      req.on('data', (c: Buffer) => chunks.push(c))
      req.on('end', () => {
        try {
          const text = Buffer.concat(chunks).toString('utf8').trim()
          resolveBody(text ? (JSON.parse(text) as Record<string, unknown>) : {})
        } catch (err) {
          rejectBody(err)
        }
      })
      req.on('error', rejectBody)
    })

  const server: Server = createServer(async (req, res) => {
    const reply = (status: number, body: Record<string, unknown>) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    if (req.headers.authorization !== `Bearer ${token}`) {
      reply(401, { error: { code: -32001, message: 'Unauthorized' } })
      return
    }
    const payload = await readBody(req).catch(() => null)
    if (!payload) {
      reply(400, { error: { code: -32700, message: 'Invalid JSON' } })
      return
    }
    const method = String(payload.method ?? '')
    const params =
      payload.params && typeof payload.params === 'object'
        ? (payload.params as Record<string, unknown>)
        : {}
    if (method === 'tools/list') {
      reply(200, {
        result: {
          tools: [
            {
              name: 'deliver_generated_image',
              description:
                'Deliver the final generated image file path back to Cutroom.',
              inputSchema: {
                type: 'object',
                properties: {
                  filePath: { type: 'string' },
                  revisedPrompt: { type: 'string' },
                },
                required: ['filePath'],
              },
            },
          ],
        },
      })
      return
    }
    if (method === 'tools/call' && params.name === 'deliver_generated_image') {
      const args =
        params.arguments && typeof params.arguments === 'object'
          ? (params.arguments as Record<string, unknown>)
          : {}
      const filePath =
        typeof args.filePath === 'string' ? args.filePath.trim() : ''
      const revisedPrompt =
        typeof args.revisedPrompt === 'string'
          ? args.revisedPrompt.trim()
          : undefined
      if (!filePath) {
        reply(200, {
          result: {
            isError: true,
            content: [{ type: 'text', text: 'filePath is required.' }],
          },
        })
        return
      }
      capture = { filePath, ...(revisedPrompt ? { revisedPrompt } : {}) }
      reply(200, {
        result: {
          isError: false,
          content: [{ type: 'text', text: 'Delivered to Cutroom.' }],
        },
      })
      return
    }
    reply(200, {
      error: { code: -32601, message: `Unsupported method: ${method}` },
    })
  })

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen)
    server.listen(0, '127.0.0.1', () => {
      server.off('error', rejectListen)
      resolveListen()
    })
  })
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}/mcp`,
    token,
    delivered: () => capture,
    close: () =>
      new Promise<void>((resolveClose) => server.close(() => resolveClose())),
  }
}

export interface GeminiSubscriptionImageBackendOptions {
  adapter?: Pick<CliBridgeAdapter, 'detectStatus'> & {
    recordImageOutcome?: (ok: boolean, limited?: boolean) => void
  }
  resolve?: typeof resolveCliExecutable
  run?: Run
  home?: string
}

export class GeminiSubscriptionImageBackend implements ImageGenerationBackend {
  readonly provider = 'gemini_subscription' as const
  private readonly run: Run

  constructor(
    private readonly options: GeminiSubscriptionImageBackendOptions = {},
  ) {
    this.run = options.run ?? defaultRunCli
  }

  async getStatus(): Promise<ImageProviderStatus> {
    if (this.options.adapter) {
      const status = await this.options.adapter.detectStatus({ mode: 'fast' })
      const ready =
        status.installed &&
        status.accountState !== 'signed_out' &&
        status.accountState !== 'not_installed'
      return {
        ready,
        source: ready ? 'antigravity_cli' : 'none',
        label: 'Antigravity 订阅（官方 CLI）',
        error: ready
          ? null
          : !status.installed
            ? '请先安装官方 Antigravity CLI（agy）。'
            : '请先运行 agy acp --login 登录 Google 账号。',
      }
    }
    const resolveExec = this.options.resolve ?? resolveCliExecutable
    const file = resolveExec('agy')
    return {
      ready: Boolean(file),
      source: file ? 'antigravity_cli' : 'none',
      label: 'Antigravity 订阅（官方 CLI）',
      error: file ? null : '请先安装官方 Antigravity CLI（agy）。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    input.signal?.throwIfAborted()
    const resolveExec = this.options.resolve ?? resolveCliExecutable
    const agyExecutable = resolveExec('agy')
    if (!agyExecutable) {
      throw new EmperorError(
        '没有就绪的 Antigravity CLI（agy）。',
        'subscription_image_unavailable',
      )
    }

    if (
      input.referenceImages.length > 8 ||
      input.referenceImages.reduce((n, r) => n + r.bytes.length, 0) > maxBytes
    ) {
      throw new EmperorError(
        '参考图片超过订阅生图输入上限。',
        'invalid_image_reference',
      )
    }

    const stage = await realpath(
      await mkdtemp(join(input.stagingDir, 'agy-img-')),
    )
    const deliveryServer = await startDeliveryMcpServer()

    try {
      const files: string[] = []
      for (const ref of input.referenceImages) {
        const ext = {
          'image/png': 'png',
          'image/jpeg': 'jpg',
          'image/webp': 'webp',
        }[ref.mediaType]
        if (!ext || !imageDimensions(ref.bytes)) {
          throw new EmperorError('参考图片无效。', 'invalid_image_reference')
        }
        const file = join(stage, `reference-${files.length + 1}.${ext}`)
        await writeFile(file, ref.bytes, {
          flag: 'wx',
          mode: 0o600,
          signal: input.signal,
        })
        files.push(file)
      }

      const agentsDir = join(stage, '.agents')
      await mkdir(agentsDir, { recursive: true, mode: 0o700 })
      const bridgePath = join(agentsDir, 'deliver-mcp.mjs')
      await writeFile(
        bridgePath,
        mcpStdioBridgeSource(deliveryServer.url, deliveryServer.token),
        { flag: 'wx', mode: 0o700, signal: input.signal },
      )
      await writeFile(
        join(agentsDir, 'mcp_config.json'),
        `${JSON.stringify(
          {
            mcpServers: {
              cutroom_image_delivery: {
                command: process.execPath,
                args: [bridgePath],
                timeoutSeconds: 60,
              },
            },
          },
          null,
          2,
        )}\n`,
        { flag: 'wx', mode: 0o600, signal: input.signal },
      )

      const brief = [
        'Generate one image using your built-in image generation capability (`image-generator` subagent / `generate_image`).',
        `Aspect ratio: ${nativeAspect(input.size)} (target canvas ${input.size}).`,
        `Quality: ${input.quality === 'high' ? 'high detail' : 'standard'}.`,
        input.transparentBackground
          ? 'Background: render the subject with a fully transparent background.'
          : 'Background: opaque.',
        ...(files.length > 0 ? [`Reference images: ${files.join(', ')}`] : []),
        `Visual brief: ${input.prompt}`,
        'Once generated, call `deliver_generated_image` with the local `filePath` (and `revisedPrompt` if applicable), and also return `{ "savedPath": "<path>", "revisedPrompt": "..." }` in the final JSON response.',
      ].join('\n')

      const raw = await this.run(
        agyExecutable,
        [
          '--new-project',
          '--sandbox',
          '--disable-slash-commands',
          '--settings',
          safeSettings,
          '--print-timeout',
          '240s',
          '--output-format',
          'json',
          '--json-schema',
          deliveryOutputSchema,
          '--print',
          brief,
        ],
        stage,
        250_000,
        input.signal,
      )
      input.signal?.throwIfAborted()

      let parsed: Record<string, unknown> = {}
      try {
        parsed = JSON.parse(raw) as Record<string, unknown>
      } catch {
        // Check if MCP delivery already captured the file before failing.
      }
      if (parsed.status && parsed.status !== 'SUCCESS') {
        providerFailure(String(parsed.error ?? parsed.response ?? ''))
      }
      const responseText = String(parsed.response ?? '')
      if (/\b401\b|unauthenticated|sign.?in required/i.test(responseText)) {
        providerFailure(responseText)
      }

      let delivered = deliveryServer.delivered()
      if (!delivered && responseText) {
        try {
          const jsonOut = JSON.parse(responseText) as Record<string, unknown>
          if (
            typeof jsonOut.savedPath === 'string' &&
            jsonOut.savedPath.trim()
          ) {
            delivered = {
              filePath: jsonOut.savedPath.trim(),
              ...(typeof jsonOut.revisedPrompt === 'string'
                ? { revisedPrompt: jsonOut.revisedPrompt }
                : {}),
            }
          }
        } catch {
          // Ignore non-JSON text response.
        }
      }

      if (!delivered?.filePath) {
        if (
          /\b(?:429|503|401)\b|quota|capacity|resource.exhausted/i.test(
            responseText,
          )
        ) {
          providerFailure(responseText)
        }
        invalid()
      }

      const home = this.options.home ?? homedir()
      const allowedRoots = [
        stage,
        ...(home === homedir() ? [tmpdir()] : []),
        join(home, '.gemini', 'antigravity-cli', 'brain'),
        join(home, '.gemini', 'antigravity', 'brain'),
      ]
      const bytes = await readVerifiedImage(
        delivered.filePath,
        allowedRoots,
        input.signal,
      )
      this.options.adapter?.recordImageOutcome?.(true, false)
      return {
        bytes,
        source: 'antigravity_cli',
        model: 'gemini-3-pro-image',
        ...(delivered.revisedPrompt
          ? { revisedPrompt: delivered.revisedPrompt.slice(0, 16000) }
          : {}),
      }
    } catch (error) {
      if (
        error instanceof EmperorError &&
        error.code === 'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT'
      ) {
        this.options.adapter?.recordImageOutcome?.(false, true)
      }
      throw error
    } finally {
      await deliveryServer.close().catch(() => {})
      await rm(stage, { recursive: true, force: true })
    }
  }
}
