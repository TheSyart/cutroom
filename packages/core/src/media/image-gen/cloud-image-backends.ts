/**
 * Cloud image generation backends for the 3 unified Media Suite vendors:
 * 1. Alibaba Cloud DashScope (`wan2.7-image-pro` / `qwen-image-3.0-pro` / `wanx2.1-t2i-plus`)
 * 2. Volcengine Ark (`doubao-seedream-4-0-250828` / `doubao-seedream-3-0-t2i-250415`)
 * 3. MiniMax (`MiniMax-H3-Image` / `image-01`)
 *
 * Each backend reuses the single unified API Key from `MediaSuiteConfigService`
 * and always returns the exact `model` string for Resource Library provenance.
 */
import { setTimeout as delay } from 'node:timers/promises'
import { EmperorError } from '../../errors'
import type { MediaSuiteConfigService } from '../../media-gen/media-suite-config'
import type {
  ImageBackendRequest,
  ImageBackendResult,
  ImageGenerationBackend,
  ImageProviderStatus,
} from './types'

const MAX_IMAGE_BYTES = 32 * 1024 * 1024

async function downloadHttpsImage(
  fetchImpl: typeof fetch,
  rawUrl: unknown,
  signal?: AbortSignal,
): Promise<Buffer> {
  if (typeof rawUrl !== 'string' || !URL.canParse(rawUrl)) {
    throw new EmperorError(
      '生图接口未返回有效图片地址。',
      'invalid_generated_image',
    )
  }
  const url = new URL(rawUrl)
  if (url.protocol !== 'https:') {
    throw new EmperorError(
      '生图接口返回了非 HTTPS 图片地址。',
      'invalid_generated_image',
    )
  }
  const res = await fetchImpl(url, {
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(60_000)])
      : AbortSignal.timeout(60_000),
  })
  if (!res.ok) {
    throw new EmperorError(
      `下载生成图片失败（HTTP ${res.status}）。`,
      'cloud_image_download_failed',
    )
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (!buf.length || buf.length > MAX_IMAGE_BYTES) {
    throw new EmperorError(
      '下载的图片为空或超过 32 MiB 上限。',
      'invalid_generated_image',
    )
  }
  return buf
}

function sizeToAspectRatio(size: string): string {
  const [wStr, hStr] = size.split('x')
  const w = Number(wStr) || 1024
  const h = Number(hStr) || 1024
  if (w > h * 1.25) return '16:9'
  if (h > w * 1.25) return '9:16'
  return '1:1'
}

function normalizeAliyunSize(size: string): string {
  const [wStr, hStr] = size.split('x')
  const w = Number(wStr) || 1024
  const h = Number(hStr) || 1024
  if (w > h * 1.25) return '1280*720'
  if (h > w * 1.25) return '720*1280'
  return '1024*1024'
}

export class AliyunImageBackend implements ImageGenerationBackend {
  readonly provider = 'aliyun_image' as const

  constructor(
    private readonly suite: MediaSuiteConfigService,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async getStatus(): Promise<ImageProviderStatus> {
    const cfg = this.suite.loadRaw().aliyun
    const ready = Boolean(cfg.apiKey)
    return {
      ready,
      source: ready ? 'aliyun_dashscope' : 'none',
      label: '阿里云万相 / Qwen-Image',
      model: cfg.imageModel,
      error: ready ? null : '请先在「设置 › 媒体引擎」填写阿里云百炼 API Key。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    input.signal?.throwIfAborted()
    const cfg = this.suite.loadRaw().aliyun
    if (!cfg.apiKey) {
      throw new EmperorError(
        '请先在「设置 › 媒体引擎」填写阿里云百炼 API Key。',
        'cloud_image_auth_required',
      )
    }
    const base = cfg.workspaceId
      ? `https://${cfg.workspaceId}.cn-beijing.maas.aliyuncs.com`
      : 'https://dashscope.aliyuncs.com'
    const submitRes = await this.fetchImpl(
      `${base}/api/v1/services/aigc/text2image/image-synthesis`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
          'X-DashScope-Async': 'enable',
        },
        signal: input.signal
          ? AbortSignal.any([input.signal, AbortSignal.timeout(60_000)])
          : AbortSignal.timeout(60_000),
        body: JSON.stringify({
          model: cfg.imageModel,
          input: { prompt: input.prompt },
          parameters: {
            size: normalizeAliyunSize(input.size),
            n: 1,
          },
        }),
      },
    )
    const submitData = (await submitRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >
    const output = submitData.output as Record<string, unknown> | undefined
    const results = Array.isArray(output?.results) ? output.results : []
    const immediateUrl =
      results[0] && typeof results[0] === 'object'
        ? (results[0] as Record<string, unknown>).url
        : undefined
    if (submitRes.ok && typeof immediateUrl === 'string') {
      return {
        bytes: await downloadHttpsImage(
          this.fetchImpl,
          immediateUrl,
          input.signal,
        ),
        source: 'aliyun_dashscope',
        model: cfg.imageModel,
      }
    }
    const taskId = typeof output?.task_id === 'string' ? output.task_id : ''
    if (!submitRes.ok || !taskId) {
      throw new EmperorError(
        String(submitData.message ?? '') ||
          `阿里云万相生图失败（HTTP ${submitRes.status}）。`,
        'cloud_image_provider_error',
      )
    }
    const deadline = Date.now() + 180_000
    while (Date.now() < deadline) {
      input.signal?.throwIfAborted()
      await delay(2000, undefined, { signal: input.signal })
      const pollRes = await this.fetchImpl(
        `${base}/api/v1/tasks/${encodeURIComponent(taskId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${cfg.apiKey}` },
          signal: input.signal,
        },
      )
      const pollData = (await pollRes.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      const out = pollData.output as Record<string, unknown> | undefined
      const status = String(out?.task_status ?? '')
      if (/^SUCCEEDED$/i.test(status)) {
        const list = Array.isArray(out?.results) ? out.results : []
        const url =
          list[0] && typeof list[0] === 'object'
            ? (list[0] as Record<string, unknown>).url
            : undefined
        return {
          bytes: await downloadHttpsImage(this.fetchImpl, url, input.signal),
          source: 'aliyun_dashscope',
          model: cfg.imageModel,
        }
      }
      if (/^(FAILED|CANCELED)$/i.test(status)) {
        throw new EmperorError(
          String(
            out?.message ?? pollData.message ?? '阿里云万相生图任务失败。',
          ),
          'cloud_image_provider_error',
        )
      }
    }
    throw new EmperorError('阿里云万相生图超时。', 'cloud_image_timeout')
  }
}

export class VolcengineImageBackend implements ImageGenerationBackend {
  readonly provider = 'volcengine_image' as const

  constructor(
    private readonly suite: MediaSuiteConfigService,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async getStatus(): Promise<ImageProviderStatus> {
    const cfg = this.suite.loadRaw().volcengine
    const ready = Boolean(cfg.arkApiKey)
    return {
      ready,
      source: ready ? 'volcengine_ark' : 'none',
      label: '火山方舟 Seedream',
      model: cfg.imageModel,
      error: ready
        ? null
        : '请先在「设置 › 媒体引擎」填写火山方舟 Ark API Key。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    input.signal?.throwIfAborted()
    const cfg = this.suite.loadRaw().volcengine
    if (!cfg.arkApiKey) {
      throw new EmperorError(
        '请先在「设置 › 媒体引擎」填写火山方舟 Ark API Key。',
        'cloud_image_auth_required',
      )
    }
    const res = await this.fetchImpl(
      'https://ark.cn-beijing.volces.com/api/v3/images/generations',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.arkApiKey}`,
        },
        signal: input.signal
          ? AbortSignal.any([input.signal, AbortSignal.timeout(120_000)])
          : AbortSignal.timeout(120_000),
        body: JSON.stringify({
          model: cfg.imageModel,
          prompt: input.prompt,
          size: input.size,
          response_format: 'b64_json',
          watermark: false,
        }),
      },
    )
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    const list = Array.isArray(body.data) ? body.data : []
    const first =
      list[0] && typeof list[0] === 'object'
        ? (list[0] as Record<string, unknown>)
        : undefined
    if (!res.ok || !first) {
      const errObj = body.error as Record<string, unknown> | undefined
      throw new EmperorError(
        String(
          errObj?.message ?? `火山 Seedream 生图失败（HTTP ${res.status}）。`,
        ),
        'cloud_image_provider_error',
      )
    }
    const model =
      typeof body.model === 'string' && body.model.trim()
        ? body.model.trim()
        : cfg.imageModel
    if (typeof first.b64_json === 'string' && first.b64_json) {
      return {
        bytes: Buffer.from(first.b64_json, 'base64'),
        source: 'volcengine_ark',
        model,
        ...(typeof first.revised_prompt === 'string'
          ? { revisedPrompt: first.revised_prompt }
          : {}),
      }
    }
    return {
      bytes: await downloadHttpsImage(this.fetchImpl, first.url, input.signal),
      source: 'volcengine_ark',
      model,
    }
  }
}

export class MinimaxImageBackend implements ImageGenerationBackend {
  readonly provider = 'minimax_image' as const

  constructor(
    private readonly suite: MediaSuiteConfigService,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async getStatus(): Promise<ImageProviderStatus> {
    const cfg = this.suite.loadRaw().minimax
    const ready = Boolean(cfg.apiKey)
    return {
      ready,
      source: ready ? 'minimax_api' : 'none',
      label: 'MiniMax Image',
      model: cfg.imageModel,
      error: ready ? null : '请先在「设置 › 媒体引擎」填写 MiniMax API Key。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    input.signal?.throwIfAborted()
    const cfg = this.suite.loadRaw().minimax
    if (!cfg.apiKey) {
      throw new EmperorError(
        '请先在「设置 › 媒体引擎」填写 MiniMax API Key。',
        'cloud_image_auth_required',
      )
    }
    const host =
      cfg.region === 'global'
        ? 'https://api.minimax.io'
        : 'https://api.minimaxi.com'
    const res = await this.fetchImpl(`${host}/v1/image_generation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      signal: input.signal
        ? AbortSignal.any([input.signal, AbortSignal.timeout(120_000)])
        : AbortSignal.timeout(120_000),
      body: JSON.stringify({
        model: cfg.imageModel,
        prompt: input.prompt,
        aspect_ratio: sizeToAspectRatio(input.size),
        response_format: 'base64',
        n: 1,
      }),
    })
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    const baseResp = body.base_resp as Record<string, unknown> | undefined
    const data = body.data as Record<string, unknown> | undefined
    const b64List = Array.isArray(data?.image_base64) ? data.image_base64 : []
    const urlList = Array.isArray(data?.image_urls) ? data.image_urls : []
    if (
      !res.ok ||
      Number(baseResp?.status_code ?? 0) !== 0 ||
      (!b64List.length && !urlList.length)
    ) {
      throw new EmperorError(
        String(
          baseResp?.status_msg ?? `MiniMax 生图失败（HTTP ${res.status}）。`,
        ),
        'cloud_image_provider_error',
      )
    }
    if (typeof b64List[0] === 'string' && b64List[0]) {
      return {
        bytes: Buffer.from(b64List[0], 'base64'),
        source: 'minimax_api',
        model: cfg.imageModel,
      }
    }
    return {
      bytes: await downloadHttpsImage(this.fetchImpl, urlList[0], input.signal),
      source: 'minimax_api',
      model: cfg.imageModel,
    }
  }
}
