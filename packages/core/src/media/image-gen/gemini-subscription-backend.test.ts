import { readFileSync } from 'node:fs'
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GeminiSubscriptionImageBackend } from './gemini-subscription-backend'
import type { ImageBackendRequest } from './types'

const roots: string[] = []
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlGX8MAAAAASUVORK5CYII=',
  'base64',
)

type Mode =
  | 'success_json'
  | 'success_mcp'
  | 'capacity'
  | 'quota'
  | 'signed_out'
  | 'outside'
  | 'symlink'
  | 'fake'
  | 'cancel'

async function setup(mode: Mode = 'success_json') {
  const home = await realpath(
    await mkdtemp(join(tmpdir(), 'cutroom-agy-img-test-')),
  )
  roots.push(home)
  const stagingDir = join(home, 'project')
  await mkdir(stagingDir)
  const controller = new AbortController()
  const input: ImageBackendRequest = {
    prompt: '测试专用视觉提示',
    size: '1536x864',
    quality: 'high',
    transparentBackground: false,
    referenceImages: [{ bytes: png, mediaType: 'image/png' }],
    stagingDir,
    signal: controller.signal,
  }

  const run = vi.fn(async (_file: string, args: string[], cwd: string) => {
    expect(args).toContain('--sandbox')
    expect(args).toContain('--json-schema')
    expect(args).not.toContain('--dangerously-skip-permissions')
    expect(args).not.toContain('changelog')

    if (mode === 'cancel') {
      controller.abort()
      controller.signal.throwIfAborted()
    }
    if (mode === 'signed_out') {
      return JSON.stringify({
        status: 'ERROR',
        error: '401 unauthenticated',
      })
    }
    if (mode === 'quota') {
      return JSON.stringify({
        status: 'SUCCESS',
        response: '429 quota exhausted',
      })
    }
    if (mode === 'capacity') {
      return JSON.stringify({
        status: 'SUCCESS',
        response: '503 capacity unavailable',
      })
    }

    const outPath =
      mode === 'outside'
        ? join(home, 'outside.png')
        : mode === 'symlink'
          ? join(cwd, 'sym.png')
          : join(cwd, 'generated.png')

    if (
      mode === 'outside' ||
      mode === 'success_json' ||
      mode === 'success_mcp'
    ) {
      await writeFile(outPath, png)
    } else if (mode === 'fake') {
      await writeFile(outPath, 'not-an-image')
    } else if (mode === 'symlink') {
      await symlink(join(cwd, 'reference-1.png'), outPath)
    }

    if (mode === 'success_mcp') {
      // Simulate agy calling the loopback deliver_generated_image MCP server via mcp_config.json.
      const cfg = JSON.parse(
        await readFile(join(cwd, '.agents', 'mcp_config.json'), 'utf8'),
      ) as { mcpServers: { cutroom_image_delivery: { args: string[] } } }
      const bridgeScript = await readFile(
        cfg.mcpServers.cutroom_image_delivery.args[0]!,
        'utf8',
      )
      const urlMatch = /const URL = ("[^"]+")/.exec(bridgeScript)
      const tokenMatch = /const TOKEN = ("[^"]+")/.exec(bridgeScript)
      expect(urlMatch).toBeTruthy()
      expect(tokenMatch).toBeTruthy()
      const url = JSON.parse(urlMatch![1]!) as string
      const token = JSON.parse(tokenMatch![1]!) as string
      await fetch(`${url}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'deliver_generated_image',
            arguments: { filePath: outPath, revisedPrompt: 'mcp revised' },
          },
        }),
      })
      return JSON.stringify({
        status: 'SUCCESS',
        response: 'done via mcp',
      })
    }

    return JSON.stringify({
      status: 'SUCCESS',
      response: JSON.stringify({
        savedPath: outPath,
        revisedPrompt: 'json revised',
      }),
    })
  })

  const adapter = {
    detectStatus: vi.fn(async () => ({
      id: 'antigravity_cli' as const,
      title: 'Antigravity (agy)',
      executable: 'agy',
      executablePath: '/opt/homebrew/bin/agy',
      protocol: 'acp' as const,
      version: '1.5.20',
      installed: true,
      accountState: 'signed_in' as 'signed_in' | 'signed_out',
      accountLabel: 'Antigravity 已连接' as string | null,
      supportsNativeImageGen: true,
      models: [],
      error: null,
    })),
  }

  const backend = new GeminiSubscriptionImageBackend({
    home,
    resolve: (name) => (name === 'agy' ? '/opt/homebrew/bin/agy' : null),
    run,
    adapter,
  })
  return { backend, run, input, stagingDir, adapter }
}

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  )
})

describe('Compliant Antigravity CLI (agy) image backend', () => {
  it('never contains PreToolUse hook hijacking, onboarding.json reads, or changelog hacks', () => {
    const source = readFileSync(
      new URL('./gemini-subscription-backend.ts', import.meta.url),
      'utf8',
    )
    const codeLines = source
      .split('\n')
      .filter((line) => !/^\s*(?:\/\/|\*|\/\*)/.test(line))
      .join('\n')
    expect(codeLines).not.toContain('gate.pl')
    expect(codeLines).not.toContain('PreToolUse')
    expect(codeLines).not.toContain('onboarding.json')
    expect(codeLines).not.toContain('changelog')
    expect(codeLines).not.toContain('tools: [generate_image]')
  })

  it('reports readiness cleanly via AntigravityAdapter status', async () => {
    const { backend, adapter } = await setup('success_json')
    expect(await backend.getStatus()).toMatchObject({
      ready: true,
      source: 'antigravity_cli',
    })
    adapter.detectStatus.mockResolvedValueOnce({
      id: 'antigravity_cli',
      title: 'Antigravity (agy)',
      executable: 'agy',
      executablePath: '/opt/homebrew/bin/agy',
      protocol: 'acp',
      version: '1.5.20',
      installed: true,
      accountState: 'signed_out',
      accountLabel: null,
      supportsNativeImageGen: true,
      models: [],
      error: null,
    })
    expect(await backend.getStatus()).toMatchObject({
      ready: false,
      source: 'none',
    })
  })

  it('imports verified output from --json-schema or loopback deliver_generated_image MCP and cleans staging', async () => {
    const jsonRun = await setup('success_json')
    expect(await jsonRun.backend.generate(jsonRun.input)).toEqual({
      source: 'antigravity_cli',
      model: 'gemini-3-pro-image',
      bytes: png,
      revisedPrompt: 'json revised',
    })
    expect(await readdir(jsonRun.stagingDir)).toEqual([])

    const mcpRun = await setup('success_mcp')
    expect(await mcpRun.backend.generate(mcpRun.input)).toEqual({
      source: 'antigravity_cli',
      model: 'gemini-3-pro-image',
      bytes: png,
      revisedPrompt: 'mcp revised',
    })
    expect(await readdir(mcpRun.stagingDir)).toEqual([])
  })

  it.each(['outside', 'fake', 'symlink'] as const)(
    'rejects %s output and cleans staging',
    async (mode) => {
      const { backend, input, stagingDir } = await setup(mode)
      await expect(backend.generate(input)).rejects.toMatchObject({
        code: 'invalid_generated_image',
      })
      expect(await readdir(stagingDir)).toEqual([])
    },
  )

  it.each([
    ['quota', 'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT'],
    ['capacity', 'subscription_image_provider_error'],
    ['signed_out', 'subscription_image_auth_required'],
  ] as const)('classifies %s response cleanly', async (mode, code) => {
    const { backend, input } = await setup(mode)
    await expect(backend.generate(input)).rejects.toMatchObject({ code })
  })

  it('cleans up aborted runs without leaking staging directories', async () => {
    const cancelled = await setup('cancel')
    await expect(
      cancelled.backend.generate(cancelled.input),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(await readdir(cancelled.stagingDir)).toEqual([])
  })
})
