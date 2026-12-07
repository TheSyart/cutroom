/**
 * Grok Build (`grok`) native image generation backend.
 *
 * Uses the unmodified official `grok` CLI status (`grok models`) for auth
 * detection — never reads `~/.grok` credential files directly — and delegates
 * generation to the official `grok` CLI when signed in.
 */
import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { open, readdir, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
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
const MAX_IMAGE_BYTES = 32 * 1024 * 1024

export class GrokSubscriptionImageBackend implements ImageGenerationBackend {
  readonly provider = 'grok_subscription' as const

  constructor(
    private readonly options: {
      adapter?: CliBridgeAdapter
      resolveBinary?: () => string | null
    } = {},
  ) {}

  async getStatus(): Promise<ImageProviderStatus> {
    if (this.options.adapter) {
      const bridge = await this.options.adapter.detectStatus({ mode: 'fast' })
      if (!bridge.installed) {
        return {
          ready: false,
          source: 'none',
          label: 'Grok 订阅',
          error: '未检测到 Grok Build CLI（grok）。',
        }
      }
      if (bridge.accountState === 'signed_in') {
        return {
          ready: true,
          source: 'grok_cli',
          label: 'Grok 订阅（Grok Build CLI）',
          model: 'grok-2-image',
          error: null,
        }
      }
      return {
        ready: false,
        source: 'none',
        label: 'Grok 订阅',
        error: 'Grok Build 尚未登录，请先前往「设置 › ACP」完成授权。',
      }
    }

    const bin = this.options.resolveBinary
      ? this.options.resolveBinary()
      : resolveCliExecutable('grok')
    if (!bin) {
      return {
        ready: false,
        source: 'none',
        label: 'Grok 订阅',
        error: '未检测到 Grok Build CLI（grok）。',
      }
    }
    return {
      ready: false,
      source: 'none',
      label: 'Grok 订阅',
      error: '请前往「设置 › ACP」检测并授权 Grok Build。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    const status = await this.getStatus()
    if (!status.ready) {
      throw new EmperorError(
        status.error ?? 'Grok Build 尚未登录，请先在「设置 › ACP」完成登录。',
        'subscription_image_auth_required',
      )
    }

    const bin = this.options.resolveBinary
      ? this.options.resolveBinary()
      : resolveCliExecutable('grok')
    if (!bin) {
      throw new EmperorError(
        '未检测到 Grok Build CLI（grok）。',
        'subscription_image_provider_error',
      )
    }

    const outputFile = join(input.stagingDir, 'grok-generated.png')
    const prompt = [
      `Generate an image matching the brief and save the final PNG file to "${outputFile}".`,
      `Target dimensions: ${input.size}. Quality: ${input.quality}.`,
      input.transparentBackground
        ? 'Use a transparent RGBA background.'
        : 'Use a clean full-bleed opaque background.',
      `Brief: ${input.prompt}`,
    ].join('\n')

    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: cliSearchPath(),
      HOME: homedir(),
    }

    try {
      await exec(bin, ['-p', prompt], {
        cwd: input.stagingDir,
        env,
        timeout: 120_000,
        maxBuffer: 2 * 1024 * 1024,
        signal: input.signal,
        killSignal: 'SIGKILL',
      })
    } catch (error) {
      input.signal?.throwIfAborted()
      const msg = error instanceof Error ? error.message : String(error)
      if (/401|unauthenticated|not authenticated|login/i.test(msg)) {
        throw new EmperorError(
          'Grok Build 登录状态已失效，请先在终端或「设置 › ACP」重新登录。',
          'subscription_image_auth_required',
        )
      }
      throw new EmperorError(
        `Grok 生图调用失败：${msg.slice(0, 200)}`,
        'subscription_image_provider_error',
      )
    }

    // Check outputFile or any generated image inside stagingDir
    const candidateFiles: string[] = [outputFile]
    try {
      const entries = await readdir(input.stagingDir)
      for (const name of entries) {
        if (/\.(png|jpe?g|webp)$/i.test(name)) {
          const full = join(input.stagingDir, name)
          if (!candidateFiles.includes(full)) candidateFiles.push(full)
        }
      }
    } catch {
      // ignore readdir error
    }

    const resolvedStaging = await realpath(input.stagingDir)
    for (const candidate of candidateFiles) {
      try {
        const resolved = await realpath(candidate)
        if (
          !resolved.startsWith(resolvedStaging + '/') &&
          resolved !== resolvedStaging
        ) {
          continue
        }
        const fh = await open(
          resolve(resolved),
          constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
        )
        try {
          const st = await fh.stat()
          if (!st.isFile() || st.size <= 0 || st.size > MAX_IMAGE_BYTES)
            continue
          const bytes = await fh.readFile()
          if (imageDimensions(bytes)) {
            return { bytes, source: 'grok_cli', model: 'grok-2-image' }
          }
        } finally {
          await fh.close()
        }
      } catch {
        continue
      }
    }

    throw new EmperorError(
      'Grok Build 未输出有效的图片文件。',
      'invalid_generated_image',
    )
  }
}
