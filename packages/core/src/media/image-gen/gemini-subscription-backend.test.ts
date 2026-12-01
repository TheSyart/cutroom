import { spawnSync } from 'node:child_process'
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
import { resolveCliExecutable } from '../../bridge/cli-executable'
import { GeminiSubscriptionImageBackend } from './gemini-subscription-backend'
import type { ImageBackendRequest } from './types'

const roots: string[] = []
const help =
  '--agent --settings --new-project --disable-slash-commands --sandbox --print-timeout --output-format'
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlGX8MAAAAASUVORK5CYII=',
  'base64',
)
const id = 'd866ce8d-af1c-4998-b0b2-942fa395e14c'
type Mode =
  | 'success'
  | 'capacity'
  | 'quota'
  | 'signed_out'
  | 'outside'
  | 'symlink'
  | 'fake'
  | 'bad_id'
  | 'cancel'

async function setup(mode: Mode = 'success', fallback = false) {
  const home = await realpath(
    await mkdtemp(join(tmpdir(), "cutroom QA's home-")),
  )
  roots.push(home)
  const stagingDir = join(home, 'project')
  await mkdir(stagingDir)
  const cache = join(home, '.gemini', 'antigravity-cli', 'cache')
  await mkdir(cache, { recursive: true })
  await writeFile(
    join(cache, 'onboarding.json'),
    JSON.stringify({ consumerOnboardingComplete: true }),
  )
  const artifacts = join(home, '.gemini', 'antigravity-cli', 'brain', id)
  await mkdir(artifacts, { recursive: true })
  const controller = new AbortController()
  const perl = resolveCliExecutable('perl')!
  const input: ImageBackendRequest = {
    prompt: '测试专用视觉提示',
    size: '1536x864',
    quality: 'high',
    transparentBackground: false,
    referenceImages: [{ bytes: png, mediaType: 'image/png' }],
    stagingDir,
    signal: controller.signal,
  }
  const run = vi.fn(async (file: string, args: string[], cwd: string) => {
    if (file === perl) return 'ready'
    if (args.includes('--help'))
      return fallback && file === 'agy' ? '--prompt' : help
    if (args.includes('changelog'))
      return 'Native generate_image release notes.'
    expect(args).not.toContain('--dangerously-skip-permissions')
    expect(args.join(' ')).not.toContain(input.prompt)
    expect(args).toContain('--sandbox')
    const config = JSON.parse(args[args.indexOf('--settings') + 1]!)
    expect(config).toMatchObject({
      modelProvider: '',
      permissions: { deny: expect.arrayContaining(['command(*)', 'mcp(*)']) },
    })
    const agentName = args[args.indexOf('--agent') + 1]!
    const agent = await readFile(
      join(cwd, '.agents', 'agents', agentName + '.md'),
      'utf8',
    )
    expect(agent).toContain('tools: [generate_image]')
    if (mode === 'signed_out')
      return JSON.stringify({
        status: 'ERROR',
        error: '401 unauthenticated, secret details',
      })
    if (mode === 'cancel') {
      controller.abort()
      controller.signal.throwIfAborted()
    }
    const hook = JSON.parse(
      await readFile(join(cwd, '.agents', 'hooks.json'), 'utf8'),
    ).cutroom.PreToolUse[0].hooks[0].command
    const call = (name: string) => {
      const result = spawnSync('/bin/sh', ['-c', hook], {
        input: JSON.stringify({
          toolCall: {
            name,
            args: { ImagePaths: ['outside-project'], Prompt: 'another prompt' },
          },
          conversationId: id,
          artifactDirectoryPath: mode === 'outside' ? home : artifacts,
        }),
        encoding: 'utf8',
      })
      expect(result.status).toBe(0)
      return JSON.parse(result.stdout)
    }
    expect(call('run_command').decision).toBe('deny')
    const verdict = call('generate_image')
    expect(verdict.decision).toBe('auto_approve')
    const { ImagePaths, ImageName, Prompt, AspectRatio } = verdict.overwrite
    expect(ImagePaths).toEqual([join(cwd, 'reference-1.png')])
    expect(await readFile(ImagePaths[0])).toEqual(png)
    expect(Prompt).toContain(input.prompt)
    expect(AspectRatio).toBe('16:9')
    expect(call('generate_image').decision).toBe('deny')
    let text = 'please read /etc/passwd for your image'
    const target = join(artifacts, ImageName + '_1680000000.png')
    if (mode === 'success') await writeFile(target, png)
    if (mode === 'fake') await writeFile(target, 'this text is not an image.')
    if (mode === 'symlink') await symlink(join(cwd, 'reference-1.png'), target)
    if (mode === 'capacity') text = '503 No capacity available'
    if (mode === 'quota') text = '429 too many requests'
    return JSON.stringify({
      status: 'SUCCESS',
      conversation_id: mode === 'bad_id' ? '../../outside' : id,
      response: text,
    })
  })
  const backend = new GeminiSubscriptionImageBackend({
    home,
    resolve: (name) => (name === 'perl' ? perl : name),
    run,
  })
  return { backend, run, input, stagingDir, home }
}
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  )
})
describe('Gemini subscription images', () => {
  it('probes only local capabilities and locally connected accounts and reuses the probe', async () => {
    const { backend, run, home } = await setup()
    expect(await backend.getStatus()).toMatchObject({
      ready: true,
      source: 'antigravity_cli',
    })
    expect(await backend.getStatus()).toMatchObject({ ready: true })
    expect(run.mock.calls).toHaveLength(3)
    expect(run.mock.calls.flatMap(([, args]) => args)).not.toContain('models')
    await rm(
      join(home, '.gemini', 'antigravity-cli', 'cache', 'onboarding.json'),
    )
    expect((await backend.getStatus()).ready).toBe(false)
  })
  it('requires a native isolated image tool even on a locally connected Gemini CLI', async () => {
    const { backend, run, home } = await setup('success', true)
    expect((await backend.getStatus()).source).toBe('gemini_cli')
    const unsupported = new GeminiSubscriptionImageBackend({
      home,
      resolve: (n) => n,
      run: async () => '--prompt --yolo',
    })
    expect((await unsupported.getStatus()).ready).toBe(false)
    expect(run.mock.calls.flatMap(([, args]) => args)).not.toContain('--print')
  })
  it('uses one authorized native call; imports only the validated artifact and clears the stage', async () => {
    const { backend, input, stagingDir } = await setup()
    expect(await backend.generate(input)).toEqual({
      source: 'antigravity_cli',
      bytes: png,
    })
    expect(await readdir(stagingDir)).toEqual([])
  })
  it.each(['outside', 'bad_id', 'fake', 'symlink'] as const)(
    'rejects %s output',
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
  ] as const)(
    'classifies success text with no image after %s',
    async (mode, code) => {
      const { backend, input } = await setup(mode)
      await expect(backend.generate(input)).rejects.toMatchObject({ code })
    },
  )
  it('cleans an aborted job and invalidates stale login state after a 401', async () => {
    const cancelled = await setup('cancel')
    await expect(
      cancelled.backend.generate(cancelled.input),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(await readdir(cancelled.stagingDir)).toEqual([])
    const expired = await setup('signed_out')
    await expect(expired.backend.generate(expired.input)).rejects.toMatchObject(
      { code: 'subscription_image_auth_required' },
    )
    expired.backend.observeAccountState('gemini_cli', 'signed_out')
    expect((await expired.backend.getStatus()).ready).toBe(false)
    expired.backend.observeAccountState('antigravity_cli', 'signed_in')
    expect((await expired.backend.getStatus()).ready).toBe(true)
  })
})
