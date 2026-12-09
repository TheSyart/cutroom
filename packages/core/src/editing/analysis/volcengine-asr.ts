/**
 * Volcengine Doubao BigModel Recording File ASR 2.0 (`volc.seedasr.auc`).
 *
 * Uses `https://openspeech.bytedance.com/api/v3/auc/bigmodel/submit` + `query`.
 * Supports both legacy `AppID + Access Token` (`X-Api-App-Key` + `X-Api-Access-Key`)
 * and newer Doubao Speech single `X-Api-Key`.
 */
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { EmperorError } from '../../errors'

export interface VolcengineAsrOptions {
  wav: string
  authMode: 'app_token' | 'api_key'
  appId?: string
  accessToken?: string
  speechApiKey?: string
  resourceId?: string
  hotwords?: string[]
  language: 'auto' | 'zh' | 'en'
  signal?: AbortSignal
  fetchImpl?: typeof fetch
}

export interface AsrSegment {
  start: number
  end: number
  text: string
}

export interface VolcengineAsrResult {
  segments: AsrSegment[]
  tokens: AsrSegment[]
  model: string
}

const SUBMIT_URL = 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/submit'
const QUERY_URL = 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/query'

export async function transcribeVolcengineAsr(
  options: VolcengineAsrOptions,
): Promise<VolcengineAsrResult> {
  const fetchImpl = options.fetchImpl ?? fetch
  const resourceId = options.resourceId?.trim() || 'volc.seedasr.auc'
  const requestId = randomUUID()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Api-Resource-Id': resourceId,
    'X-Api-Request-Id': requestId,
    'X-Api-Sequence': '-1',
  }

  if (options.authMode === 'api_key' && options.speechApiKey?.trim()) {
    headers['X-Api-Key'] = options.speechApiKey.trim()
  } else if (options.appId?.trim() && options.accessToken?.trim()) {
    headers['X-Api-App-Key'] = options.appId.trim()
    headers['X-Api-Access-Key'] = options.accessToken.trim()
  } else {
    throw new EmperorError(
      '请在「设置 › 媒体引擎 › 火山引擎」填写豆包语音 ASR 凭据（AppID + Access Token 或语音 API Key）。',
      'volcengine_asr_key_missing',
    )
  }

  const timeout = AbortSignal.timeout(20 * 60 * 1000)
  const signal = options.signal
    ? AbortSignal.any([timeout, options.signal])
    : timeout

  const wavBytes = await readFile(options.wav)
  const submitRes = await fetchImpl(SUBMIT_URL, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      user: { uid: 'cutroom-asr' },
      audio: {
        format: 'wav',
        data: wavBytes.toString('base64'),
      },
      request: {
        model_name: 'bigmodel',
        enable_itn: true,
        enable_punc: true,
        show_utterances: true,
        enable_speaker_info: true,
        ...(options.hotwords?.length
          ? { corpus: { context: options.hotwords.join(' ') } }
          : {}),
        ...(options.language !== 'auto'
          ? { language: options.language === 'zh' ? 'zh-CN' : 'en-US' }
          : {}),
      },
    }),
  })
  const submitCode = submitRes.headers.get('x-api-status-code') ?? ''
  if (!submitRes.ok || (submitCode && submitCode !== '20000000')) {
    const msg =
      submitRes.headers.get('x-api-message') ||
      `HTTP ${submitRes.status}${submitCode ? ` / ${submitCode}` : ''}`
    throw new EmperorError(
      `火山豆包 ASR 提交失败：${msg}`,
      'volcengine_asr_failed',
    )
  }

  const queryHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Api-Resource-Id': resourceId,
    'X-Api-Request-Id': requestId,
    ...(headers['X-Api-Key']
      ? { 'X-Api-Key': headers['X-Api-Key'] }
      : {
          'X-Api-App-Key': headers['X-Api-App-Key']!,
          'X-Api-Access-Key': headers['X-Api-Access-Key']!,
        }),
  }

  for (;;) {
    signal.throwIfAborted()
    const queryRes = await fetchImpl(QUERY_URL, {
      method: 'POST',
      headers: queryHeaders,
      signal,
      body: JSON.stringify({}),
    })
    const statusCode = queryRes.headers.get('x-api-status-code') ?? ''
    if (statusCode === '20000001' || statusCode === '20000002') {
      await delay(1500, undefined, { signal })
      continue
    }
    if (!queryRes.ok || (statusCode && statusCode !== '20000000')) {
      const msg =
        queryRes.headers.get('x-api-message') ||
        `HTTP ${queryRes.status}${statusCode ? ` / ${statusCode}` : ''}`
      throw new EmperorError(
        `火山豆包 ASR 查询失败：${msg}`,
        'volcengine_asr_failed',
      )
    }
    const payload = (await queryRes.json().catch(() => ({}))) as {
      result?: {
        text?: string
        utterances?: Array<{
          start_time?: number
          end_time?: number
          text?: string
          words?: Array<{
            start_time?: number
            end_time?: number
            text?: string
          }>
        }>
      }
    }
    const utterances = payload.result?.utterances ?? []
    const segments: AsrSegment[] = []
    const tokens: AsrSegment[] = []
    for (const u of utterances) {
      const text = String(u.text ?? '').trim()
      if (!text) continue
      const start = Math.max(0, Number(u.start_time ?? 0) / 1000)
      const end = Math.max(start, Number(u.end_time ?? 0) / 1000)
      segments.push({ start, end, text })
      for (const w of u.words ?? []) {
        const wText = String(w.text ?? '')
        if (!wText) continue
        const ws = Math.max(0, Number(w.start_time ?? 0) / 1000)
        const we = Math.max(ws, Number(w.end_time ?? 0) / 1000)
        tokens.push({ start: ws, end: we, text: wText })
      }
    }
    if (!segments.length && payload.result?.text?.trim()) {
      segments.push({ start: 0, end: 1, text: payload.result.text.trim() })
    }
    return { segments, tokens, model: resourceId }
  }
}
