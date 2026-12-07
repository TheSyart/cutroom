/**
 * MiniMax Speech-to-Text (`POST /v1/speech_to_text`, `model=asr-1.0`).
 *
 * Uses the unified MiniMax API Key, requests `response_format=verbose_json` and
 * `timestamp_level=word`, and returns normalized segment + word timestamps.
 */
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { EmperorError } from '../../errors'

export interface MinimaxAsrOptions {
  wav: string
  apiKey: string
  region?: 'cn' | 'global'
  model?: string
  language: 'auto' | 'zh' | 'en'
  signal?: AbortSignal
  fetchImpl?: typeof fetch
}

export interface MinimaxAsrResult {
  segments: Array<{ start: number; end: number; text: string }>
  tokens: Array<{ start: number; end: number; text: string }>
  model: string
}

export async function transcribeMinimaxAsr(
  options: MinimaxAsrOptions,
): Promise<MinimaxAsrResult> {
  const apiKey = options.apiKey.trim()
  if (!apiKey) {
    throw new EmperorError(
      '请在「设置 › 媒体引擎 › MiniMax」填写 MiniMax API Key。',
      'minimax_asr_key_missing',
    )
  }
  const fetchImpl = options.fetchImpl ?? fetch
  const model = options.model?.trim() || 'asr-1.0'
  const host =
    options.region === 'global'
      ? 'https://api.minimax.io'
      : 'https://api.minimaxi.com'
  const bytes = await readFile(options.wav)
  const form = new FormData()
  form.append('model', model)
  form.append('response_format', 'verbose_json')
  form.append('timestamp_level', 'word')
  form.append(
    'file',
    new Blob([bytes], { type: 'audio/wav' }),
    basename(options.wav) || 'audio.wav',
  )

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    ...(options.language !== 'auto' ? { language: options.language } : {}),
  }

  const res = await fetchImpl(`${host}/v1/speech_to_text`, {
    method: 'POST',
    headers,
    signal: options.signal
      ? AbortSignal.any([options.signal, AbortSignal.timeout(10 * 60 * 1000)])
      : AbortSignal.timeout(10 * 60 * 1000),
    body: form,
  })
  const data = (await res.json().catch(() => ({}))) as {
    text?: string
    segments?: Array<{
      start?: number
      end?: number
      text?: string
      words?: Array<{
        start?: number
        end?: number
        word?: string
        text?: string
      }>
    }>
    words?: Array<{
      start?: number
      end?: number
      word?: string
      text?: string
    }>
    base_resp?: { status_code?: number; status_msg?: string }
  }
  if (!res.ok || Number(data.base_resp?.status_code ?? 0) !== 0) {
    throw new EmperorError(
      String(
        data.base_resp?.status_msg ||
          `MiniMax ASR 转写失败（HTTP ${res.status}）。`,
      ),
      'minimax_asr_failed',
    )
  }

  const segments: Array<{ start: number; end: number; text: string }> = []
  const tokens: Array<{ start: number; end: number; text: string }> = []
  for (const seg of data.segments ?? []) {
    const text = String(seg.text ?? '').trim()
    if (!text) continue
    const start = Math.max(0, Number(seg.start ?? 0))
    const end = Math.max(start, Number(seg.end ?? start))
    segments.push({ start, end, text })
    for (const w of seg.words ?? []) {
      const wText = String(w.word ?? w.text ?? '')
      if (!wText) continue
      const ws = Math.max(0, Number(w.start ?? start))
      const we = Math.max(ws, Number(w.end ?? ws))
      tokens.push({ start: ws, end: we, text: wText })
    }
  }
  if (!tokens.length && Array.isArray(data.words)) {
    for (const w of data.words) {
      const wText = String(w.word ?? w.text ?? '')
      if (!wText) continue
      const ws = Math.max(0, Number(w.start ?? 0))
      const we = Math.max(ws, Number(w.end ?? ws))
      tokens.push({ start: ws, end: we, text: wText })
    }
  }
  if (!segments.length && data.text?.trim()) {
    segments.push({ start: 0, end: 1, text: data.text.trim() })
  }

  return { segments, tokens, model }
}
