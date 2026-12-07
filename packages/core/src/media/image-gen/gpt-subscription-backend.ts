/**
 * Compliant Codex CLI (`codex app-server --enable image_generation`) image
 * generation backend.
 *
 * Design guarantees:
 * 1. Never touches `~/.codex/auth.json`, never calls `chatgpt.com/backend-api`,
 *    and never spoofs client headers like `originator: 'codex_cli_rs'`.
 * 2. Runs inside an isolated ephemeral Thread on the shared resident
 *    `CodexAppServerHost`, avoiding auth lock contention with live Codex chat.
 * 3. Reads the generated image strictly from `ImageGenerationThreadItem.savedPath`
 *    with `O_NOFOLLOW`, regular-file, magic-byte, and dimension validation.
 */
import { constants } from 'node:fs'
import { mkdtemp, open, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { imageDimensions } from '../../attachments/image-dimensions'
import type { CodexAppServerHost } from '../../bridge/codex-app-server-host'
import type { CliBridgeAdapter } from '../../bridge/types'
import { EmperorError } from '../../errors'
import type {
  ImageBackendRequest,
  ImageBackendResult,
  ImageGenerationBackend,
  ImageProviderStatus,
} from './types'

const maxImageBytes = 32 * 1024 * 1024

function invalid(): never {
  throw new EmperorError(
    'Codex CLI 没有返回完整有效的图片。',
    'invalid_generated_image',
  )
}

function isValidImageHeader(bytes: Buffer): boolean {
  if (bytes.length < 24) return false
  // PNG
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return true
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true
  }
  // WebP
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
  signal?: AbortSignal,
): Promise<Buffer> {
  const handle = await open(
    filePath,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  try {
    const stat = await handle.stat()
    if (
      !stat.isFile() ||
      stat.size < 24 ||
      stat.size > maxImageBytes ||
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

export class GptSubscriptionImageBackend implements ImageGenerationBackend {
  readonly provider = 'gpt_subscription' as const

  constructor(
    private readonly host: Pick<CodexAppServerHost, 'runImageGenerationTurn'>,
    private readonly adapter: Pick<CliBridgeAdapter, 'detectStatus'> & {
      recordImageOutcome?: (ok: boolean) => void
    },
  ) {}

  async getStatus(): Promise<ImageProviderStatus> {
    const status = await this.adapter.detectStatus({ mode: 'fast' })
    const ready = status.installed && status.accountState === 'signed_in'
    return {
      ready,
      source: ready ? 'codex_cli' : 'none',
      label: 'Codex 订阅（官方 CLI）',
      model: 'gpt-image-1',
      error: ready
        ? null
        : !status.installed
          ? '请先安装官方 Codex CLI（codex）。'
          : '请先在终端运行 codex login 完成登录。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    input.signal?.throwIfAborted()
    if (
      input.referenceImages.length > 8 ||
      input.referenceImages.reduce((n, ref) => n + ref.bytes.length, 0) >
        maxImageBytes
    ) {
      throw new EmperorError(
        '参考图片超过订阅生图输入上限。',
        'invalid_image_reference',
      )
    }

    const status = await this.getStatus()
    if (!status.ready) {
      throw new EmperorError(
        status.error ?? '请先连接官方 Codex CLI。',
        'subscription_image_auth_required',
      )
    }

    const stage = await realpath(
      await mkdtemp(join(input.stagingDir, 'codex-img-')),
    )
    try {
      const refPaths: string[] = []
      for (const ref of input.referenceImages) {
        const ext = {
          'image/png': 'png',
          'image/jpeg': 'jpg',
          'image/webp': 'webp',
        }[ref.mediaType]
        if (!ext || !imageDimensions(ref.bytes)) {
          throw new EmperorError('参考图片无效。', 'invalid_image_reference')
        }
        const file = join(stage, `reference-${refPaths.length + 1}.${ext}`)
        await writeFile(file, ref.bytes, {
          flag: 'wx',
          mode: 0o600,
          signal: input.signal,
        })
        refPaths.push(file)
      }

      const outcome = await this.host.runImageGenerationTurn({
        stagingDir: stage,
        prompt: input.prompt,
        referenceImagePaths: refPaths,
        size: input.size,
        quality: input.quality,
        transparentBackground: input.transparentBackground,
        signal: input.signal,
      })

      if (outcome.failureType === 'usageLimitExceeded') {
        throw new EmperorError(
          'Codex 订阅的生图额度或套餐受限。',
          'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT',
        )
      }
      if (outcome.error && !outcome.savedPath) {
        if (/401|unauthenticated|login|not logged in/i.test(outcome.error)) {
          throw new EmperorError(
            '请先运行 codex login 重新登录。',
            'subscription_image_auth_required',
          )
        }
        if (/429|quota|limit/i.test(outcome.error)) {
          throw new EmperorError(
            'Codex 订阅的生图额度或套餐受限。',
            'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT',
          )
        }
        throw new EmperorError(
          'Codex 订阅生图请求失败。',
          'subscription_image_provider_error',
        )
      }
      if (!outcome.savedPath) invalid()

      const bytes = await readVerifiedImage(outcome.savedPath, input.signal)
      this.adapter.recordImageOutcome?.(true)
      return {
        bytes,
        source: 'codex_cli',
        model: 'gpt-image-1',
        ...(outcome.revisedPrompt
          ? { revisedPrompt: outcome.revisedPrompt.slice(0, 16000) }
          : {}),
      }
    } finally {
      await rm(stage, { recursive: true, force: true })
    }
  }
}
