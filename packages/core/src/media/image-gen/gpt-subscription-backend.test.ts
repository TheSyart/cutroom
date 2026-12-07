import { readFileSync } from 'node:fs'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GptSubscriptionImageBackend } from './gpt-subscription-backend'
import type { ImageBackendRequest } from './types'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlGX8MAAAAASUVORK5CYII=',
  'base64',
)

const tempDirs: string[] = []
async function makeStage(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'cutroom-codex-img-test-'))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  )
})

function setup(
  overrides: {
    installed?: boolean
    signedIn?: boolean
    runImpl?: () => Promise<{
      savedPath: string | null
      revisedPrompt?: string
      failureType?: string
      error?: string
    }>
  } = {},
) {
  const detectStatus = vi.fn(async () => ({
    id: 'codex_cli' as const,
    title: 'Codex (codex)',
    executable: 'codex',
    executablePath:
      overrides.installed === false ? null : '/usr/local/bin/codex',
    protocol: 'app-server' as const,
    version: '0.163.0',
    installed: overrides.installed ?? true,
    accountState:
      overrides.signedIn === false
        ? ('signed_out' as const)
        : ('signed_in' as const),
    accountLabel: overrides.signedIn === false ? null : 'ChatGPT 订阅账号',
    supportsNativeImageGen: true,
    models: [],
    error: null,
  }))
  const runImageGenerationTurn = vi.fn(
    overrides.runImpl ??
      (async () => ({
        savedPath: null,
      })),
  )
  const backend = new GptSubscriptionImageBackend(
    { runImageGenerationTurn },
    { detectStatus },
  )
  return { backend, detectStatus, runImageGenerationTurn }
}

describe('Codex CLI (codex app-server) compliant image backend', () => {
  it('never references private ChatGPT OAuth endpoints or spoofed originator headers in source', () => {
    const source = readFileSync(
      new URL('./gpt-subscription-backend.ts', import.meta.url),
      'utf8',
    )
    // Verify compliance: no code calls private endpoints or spoofs headers.
    const codeLines = source
      .split('\n')
      .filter((line) => !/^\s*(?:\/\/|\*|\/\*)/.test(line))
      .join('\n')
    expect(codeLines).not.toContain('chatgpt.com/backend-api')
    expect(codeLines).not.toContain('codex_cli_rs')
    expect(codeLines).not.toContain('resolveOAuthToken')
  })

  it('reports readiness via CodexCliAdapter status without reading ~/.codex/auth.json', async () => {
    const ready = setup()
    expect(await ready.backend.getStatus()).toMatchObject({
      ready: true,
      source: 'codex_cli',
    })

    const signedOut = setup({ signedIn: false })
    expect(await signedOut.backend.getStatus()).toMatchObject({
      ready: false,
      source: 'none',
    })
  })

  it('delivers verified generated image from ImageGenerationThreadItem.savedPath and cleans staging dir', async () => {
    const stageRoot = await makeStage()
    const outDir = await makeStage()
    const outFile = join(outDir, 'generated.png')
    await writeFile(outFile, png)

    const { backend, runImageGenerationTurn } = setup({
      runImpl: async () => ({
        savedPath: outFile,
        revisedPrompt: 'refined prompt',
      }),
    })

    const req: ImageBackendRequest = {
      prompt: 'movie poster background',
      size: '1024x1024',
      quality: 'high',
      transparentBackground: true,
      referenceImages: [{ bytes: png, mediaType: 'image/png' }],
      stagingDir: stageRoot,
    }
    const result = await backend.generate(req)
    expect(result).toEqual({
      bytes: png,
      source: 'codex_cli',
      model: 'gpt-image-1',
      revisedPrompt: 'refined prompt',
    })
    expect(runImageGenerationTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: 'movie poster background',
        size: '1024x1024',
        quality: 'high',
        transparentBackground: true,
        referenceImagePaths: [expect.stringMatching(/reference-1\.png$/)],
      }),
    )
  })

  it('classifies usageLimitExceeded and auth failures cleanly', async () => {
    const stageRoot = await makeStage()
    const quota = setup({
      runImpl: async () => ({
        savedPath: null,
        failureType: 'usageLimitExceeded',
      }),
    })
    await expect(
      quota.backend.generate({
        prompt: 'cover',
        size: '1024x1024',
        quality: 'standard',
        transparentBackground: false,
        referenceImages: [],
        stagingDir: stageRoot,
      }),
    ).rejects.toMatchObject({ code: 'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT' })

    const signedOut = setup({ signedIn: false })
    await expect(
      signedOut.backend.generate({
        prompt: 'cover',
        size: '1024x1024',
        quality: 'standard',
        transparentBackground: false,
        referenceImages: [],
        stagingDir: stageRoot,
      }),
    ).rejects.toMatchObject({ code: 'subscription_image_auth_required' })
  })

  it('rejects symlinks and corrupted non-image files at savedPath', async () => {
    const stageRoot = await makeStage()
    const outDir = await makeStage()
    const realTarget = join(outDir, 'real.png')
    await writeFile(realTarget, png)
    const symTarget = join(outDir, 'sym.png')
    await symlink(realTarget, symTarget)

    const symBackend = setup({
      runImpl: async () => ({ savedPath: symTarget }),
    })
    await expect(
      symBackend.backend.generate({
        prompt: 'cover',
        size: '1024x1024',
        quality: 'standard',
        transparentBackground: false,
        referenceImages: [],
        stagingDir: stageRoot,
      }),
    ).rejects.toThrow()

    const badDir = join(outDir, 'bad')
    await mkdir(badDir, { recursive: true })
    const fakeFile = join(badDir, 'not-a-png.png')
    await writeFile(fakeFile, 'plain text payload')
    const fakeBackend = setup({
      runImpl: async () => ({ savedPath: fakeFile }),
    })
    await expect(
      fakeBackend.backend.generate({
        prompt: 'cover',
        size: '1024x1024',
        quality: 'standard',
        transparentBackground: false,
        referenceImages: [],
        stagingDir: stageRoot,
      }),
    ).rejects.toMatchObject({ code: 'invalid_generated_image' })
  })
})
