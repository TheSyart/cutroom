import { createParser } from 'eventsource-parser'
import { imageDimensions } from '../../attachments/image-dimensions'
import type { CodexSubscriptionAuth } from '../../auth/codex-subscription-auth'
import { EmperorError } from '../../errors'
import type {
  ImageBackendRequest,
  ImageBackendResult,
  ImageGenerationBackend,
  ImageProviderStatus,
} from './types'

const endpoint = 'https://chatgpt.com/backend-api/codex/responses'
const maxImageBytes = 32 * 1024 * 1024
const maxResponseBytes = 3 * maxImageBytes
type Auth = Pick<CodexSubscriptionAuth, 'getStatus' | 'getAccessToken'>
type ImageOutput = Pick<ImageBackendResult, 'bytes' | 'revisedPrompt'>

function invalid(): never {
  throw new EmperorError(
    'GPT 订阅没有返回完整有效的图片。',
    'invalid_generated_image',
  )
}

function providerFailure(status: number, code = ''): never {
  if (
    status === 403 ||
    status === 429 ||
    /quota|usage_limit|rate_limit|plan_limit|insufficient_credits/i.test(code)
  )
    throw new EmperorError(
      'GPT 订阅的生图额度或套餐受限。',
      'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT',
    )
  if (status === 401)
    throw new EmperorError(
      'GPT 订阅登录已失效。',
      'subscription_image_auth_required',
    )
  if (/content_policy|safety|moderation/i.test(code))
    throw new EmperorError(
      'GPT 订阅未接受此生图请求。',
      'subscription_image_content_policy',
    )
  throw new EmperorError(
    'GPT 订阅生图请求失败。',
    'subscription_image_provider_error',
  )
}

function decodeItem(
  item: Record<string, unknown> | undefined,
): ImageOutput | undefined {
  if (item?.type !== 'image_generation_call' || typeof item.result !== 'string')
    return
  const data = item.result
  if (
    !data.length ||
    data.length > Math.ceil(maxImageBytes / 3) * 4 ||
    data.length % 4 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(data)
  )
    invalid()
  const bytes = Buffer.from(data, 'base64')
  const dimensions = imageDimensions(bytes)
  if (
    !bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ||
    !dimensions ||
    dimensions.width * dimensions.height > 24_000_000
  )
    invalid()
  return {
    bytes,
    ...(typeof item.revised_prompt === 'string'
      ? { revisedPrompt: item.revised_prompt.slice(0, 16000) }
      : {}),
  }
}

async function readResult(
  response: Response,
  signal: AbortSignal,
): Promise<ImageOutput> {
  if (!response.body) invalid()
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let total = 0
  let output: ImageOutput | undefined
  let completed = false
  const parser = createParser({
    onEvent: ({ data }) => {
      if (!data || data === '[DONE]') return
      let event
      try {
        event = JSON.parse(data)
      } catch {
        invalid()
      }
      if (event.type === 'error' || event.type === 'response.failed')
        providerFailure(
          0,
          String(
            event.response?.error?.code ??
              event.error?.code ??
              event.code ??
              '',
          ),
        )
      if (event.type === 'response.output_item.done')
        output ??= decodeItem(event.item)
      if (event.type === 'response.completed') {
        completed = true
        for (const item of event.response?.output ?? [])
          output ??= decodeItem(item)
      }
    },
  })
  const cancel = () => {
    void reader.cancel().catch(() => {})
  }
  signal.addEventListener('abort', cancel, { once: true })
  try {
    signal.throwIfAborted()
    while (!completed) {
      const { done, value } = await reader.read()
      signal.throwIfAborted()
      if (done) break
      total += value.byteLength
      if (total > maxResponseBytes) invalid()
      parser.feed(decoder.decode(value, { stream: true }))
    }
    parser.feed(decoder.decode() + '\n\n')
    if (!completed || !output) invalid()
    return output
  } finally {
    signal.removeEventListener('abort', cancel)
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export class GptSubscriptionImageBackend implements ImageGenerationBackend {
  readonly provider = 'gpt_subscription' as const
  constructor(
    private readonly auth: Auth,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async getStatus(): Promise<ImageProviderStatus> {
    const { state, source } = this.auth.getStatus()
    const ready = state === 'signed_in' && !!source
    return {
      ready,
      source: ready ? source! : 'none',
      label: 'GPT 订阅',
      error: ready ? null : '请连接 ChatGPT 订阅。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    const timeout = AbortSignal.timeout(300_000)
    const signal = input.signal
      ? AbortSignal.any([input.signal, timeout])
      : timeout
    signal.throwIfAborted()
    if (
      input.referenceImages.length > 8 ||
      input.referenceImages.reduce((n, ref) => n + ref.bytes.length, 0) >
        maxImageBytes
    )
      throw new EmperorError(
        '参考图片超过订阅生图输入上限。',
        'invalid_image_reference',
      )
    const body = JSON.stringify({
      model: 'gpt-6.2-sol',
      stream: true,
      store: false,
      instructions: `Use the image generation tool exactly once. Compose for a ${input.size} canvas with ${input.transparentBackground ? 'a transparent' : 'an opaque'} background.`,
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: input.prompt },
            ...input.referenceImages.map((ref) => ({
              type: 'input_image',
              image_url: `data:${ref.mediaType};base64,${Buffer.from(ref.bytes).toString('base64')}`,
            })),
          ],
        },
      ],
      tools: [
        {
          type: 'image_generation',
          size: input.size,
          quality: input.quality === 'standard' ? 'medium' : 'high',
          background: input.transparentBackground ? 'transparent' : 'opaque',
          output_format: 'png',
        },
      ],
      tool_choice: { type: 'image_generation' },
    })
    for (const forceRefresh of [false, true]) {
      const status = await this.getStatus()
      if (!status.ready) providerFailure(401)
      let token: string
      try {
        token = await this.auth.getAccessToken({ forceRefresh })
      } catch {
        providerFailure(401)
      }
      signal.throwIfAborted()
      const { accountId } = this.auth.getStatus()
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${token}`,
        originator: 'codex_cli_rs',
        ...(accountId ? { 'ChatGPT-Account-Id': accountId } : {}),
      }
      let response: Response
      try {
        response = await this.fetcher(endpoint, {
          method: 'POST',
          headers,
          body,
          signal,
          redirect: 'error',
        })
      } catch {
        signal.throwIfAborted()
        providerFailure(0)
      }
      if (response.ok)
        return {
          ...(await readResult(response, signal)),
          source: status.source,
        }
      await response.body?.cancel().catch(() => {})
      if (response.status !== 401 || forceRefresh)
        providerFailure(response.status)
    }
    return providerFailure(401)
  }
}
