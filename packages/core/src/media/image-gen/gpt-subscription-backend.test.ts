import { describe, expect, it, vi } from 'vitest'
import type { CodexSubscriptionStatus } from '../../auth/codex-subscription-auth'
import { GptSubscriptionImageBackend } from './gpt-subscription-backend'
import type { ImageBackendRequest } from './types'

const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlGX8MAAAAASUVORK5CYII='
const request: ImageBackendRequest = {
  prompt: 'original brief',
  size: '1024x1024',
  quality: 'high',
  transparentBackground: true,
  referenceImages: [
    { bytes: Buffer.from(png, 'base64'), mediaType: 'image/png' },
  ],
  stagingDir: '/unused',
}
function setup() {
  const getStatus = vi.fn(
    () =>
      ({
        state: 'signed_in',
        source: 'cutroom_oauth',
        accountId: 'account',
      }) as CodexSubscriptionStatus,
  )
  const getAccessToken = vi.fn(async ({ forceRefresh = false } = {}) =>
    forceRefresh ? 'fresh' : 'old',
  )
  const fetcher = vi.fn<typeof fetch>()
  return {
    backend: new GptSubscriptionImageBackend(
      { getStatus, getAccessToken },
      fetcher,
    ),
    getStatus,
    getAccessToken,
    fetcher,
  }
}
function sse(...events: unknown[]) {
  return new Response(
    events.map((e) => 'data: ' + JSON.stringify(e) + '\n\n').join(''),
  )
}
const item = {
  type: 'image_generation_call',
  result: png,
  revised_prompt: 'revised brief',
}

describe('GPT subscription images', () => {
  it('uses only local account metadata when checking readiness', async () => {
    const { backend, getStatus, getAccessToken, fetcher } = setup()
    expect(await backend.getStatus()).toMatchObject({
      ready: true,
      source: 'cutroom_oauth',
    })
    getStatus.mockReturnValue({
      state: 'signed_out',
      source: null,
    } as CodexSubscriptionStatus)
    expect(await backend.getStatus()).toMatchObject({
      ready: false,
      source: 'none',
    })
    expect(fetcher).not.toHaveBeenCalled()
    expect(getAccessToken).not.toHaveBeenCalled()
  })

  it('forces one OAuth refresh and builds a single-turn image-only request with references', async () => {
    const { backend, fetcher, getAccessToken } = setup()
    fetcher
      .mockResolvedValueOnce(new Response('', { status: 401 }))
      .mockResolvedValueOnce(
        sse(
          { type: 'response.output_item.done', item },
          { type: 'response.completed', response: { output: [] } },
        ),
      )
    const output = await backend.generate(request)
    expect(output).toEqual({
      bytes: Buffer.from(png, 'base64'),
      source: 'cutroom_oauth',
      revisedPrompt: 'revised brief',
    })
    expect(getAccessToken.mock.calls).toEqual([
      [{ forceRefresh: false }],
      [{ forceRefresh: true }],
    ])
    const [url, options] = fetcher.mock.calls[1]!
    expect(url).toBe('https://chatgpt.com/backend-api/codex/responses')
    expect(options).toMatchObject({
      redirect: 'error',
      headers: {
        Authorization: 'Bearer fresh',
        'ChatGPT-Account-Id': 'account',
      },
    })
    expect(JSON.parse(String(options!.body))).toMatchObject({
      store: false,
      stream: true,
      tools: [
        {
          type: 'image_generation',
          size: '1024x1024',
          quality: 'high',
          background: 'transparent',
          output_format: 'png',
        },
      ],
      tool_choice: { type: 'image_generation' },
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: 'original brief' },
            { type: 'input_image', image_url: 'data:image/png;base64,' + png },
          ],
        },
      ],
    })
  })

  it('decodes final-only and handles malformed or incomplete responses', async () => {
    const { backend, fetcher } = setup()
    fetcher.mockResolvedValueOnce(
      sse({ type: 'response.completed', response: { output: [item] } }),
    )
    expect((await backend.generate(request)).bytes.length).toBeGreaterThan(24)
    for (const response of [
      sse({ type: 'response.output_item.done', item }),
      sse({
        type: 'response.completed',
        response: { output: [{ ...item, result: 'YWFh' }] },
      }),
      new Response('data: {\n\n'),
    ]) {
      fetcher.mockResolvedValueOnce(response)
      await expect(backend.generate(request)).rejects.toMatchObject({
        code: 'invalid_generated_image',
      })
    }
  })

  it('classifies plan/limit failures without publishing provider payloads or retrying quota', async () => {
    const { backend, fetcher } = setup()
    for (const status of [403, 429]) {
      fetcher.mockResolvedValueOnce(
        new Response('sensitive provider response', { status }),
      )
      await expect(backend.generate(request)).rejects.toMatchObject({
        code: 'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT',
      })
    }
    fetcher.mockResolvedValueOnce(
      sse({
        type: 'response.failed',
        response: { error: { code: 'rate_limit_exceeded' } },
      }),
    )
    await expect(backend.generate(request)).rejects.toMatchObject({
      code: 'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT',
    })
    expect(fetcher).toHaveBeenCalledTimes(3)
  })

  it('terminates a streaming request on cancellation and never retries a second 401', async () => {
    const { backend, fetcher } = setup()
    fetcher
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
    await expect(backend.generate(request)).rejects.toMatchObject({
      code: 'subscription_image_auth_required',
    })
    const controller = new AbortController()
    fetcher.mockResolvedValueOnce(
      new Response(
        new ReadableStream({
          pull() {
            controller.abort()
          },
        }),
      ),
    )
    await expect(
      backend.generate({ ...request, signal: controller.signal }),
    ).rejects.toMatchObject({ name: 'AbortError' })
  })
})
