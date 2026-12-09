import { writeFile } from 'node:fs/promises'
import { z } from 'zod'
import { EmperorError } from '../../errors'

export const ALIYUN_TTS_ENDPOINT =
  'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation'
export const DEFAULT_ALIYUN_TTS_MODEL = 'qwen3-tts-flash'

export interface SpeechVoicePreset {
  id: string
  label: string
  description: string
  providers: readonly ('aliyun-qwen-tts' | 'qwen-local-tts')[]
}

export const SPEECH_VOICE_PRESETS: readonly SpeechVoicePreset[] = [
  {
    id: 'Cherry',
    label: 'Cherry（阳光女声）',
    description: '清亮自然，适合 Vlog 与产品讲解',
    providers: ['aliyun-qwen-tts'],
  },
  {
    id: 'Serena',
    label: 'Serena（温柔女声）',
    description: '温和舒缓，适合叙事与生活记录',
    providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
  },
  {
    id: 'Vivian',
    label: 'Vivian（干练女声）',
    description: '清晰利落，适合资讯与知识口播',
    providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
  },
  {
    id: 'Ethan',
    label: 'Ethan（沉稳男声）',
    description: '饱满磁性，适合纪录片与专题解说',
    providers: ['aliyun-qwen-tts'],
  },
  {
    id: 'Ryan',
    label: 'Ryan（活力男声）',
    description: '节奏明快，适合科技与评测视频',
    providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
  },
  {
    id: 'Uncle_Fu',
    label: 'Uncle_Fu（浑厚男声）',
    description: '低沉有故事感，适合情感旁白',
    providers: ['aliyun-qwen-tts', 'qwen-local-tts'],
  },
  {
    id: 'Chelsie',
    label: 'Chelsie（元气女声）',
    description: '活泼亲切，适合短视频开场',
    providers: ['aliyun-qwen-tts'],
  },
  {
    id: 'Dylan',
    label: 'Dylan（北京青年男声）',
    description: '松弛口语感，适合本地自然口播',
    providers: ['qwen-local-tts'],
  },
  {
    id: 'Eric',
    label: 'Eric（川渝男声）',
    description: '自带生活气息，适合趣味旁白',
    providers: ['qwen-local-tts'],
  },
]

const ttsResponseSchema = z.object({
  output: z.object({
    audio: z.object({
      url: z.string().min(1).optional(),
      data: z.string().optional(),
    }),
  }),
})

function validatedAudioUrl(value: string): URL {
  const url = new URL(value)
  if (
    (url.protocol !== 'https:' && url.protocol !== 'http:') ||
    url.username ||
    url.password ||
    url.port ||
    !/^(?:[a-z0-9-]+\.)?(?:oss(?:-[a-z0-9-]+)?|dashscope(?:-[a-z0-9-]+)?)\.aliyuncs\.com$/.test(
      url.hostname,
    )
  ) {
    throw new Error('invalid Alibaba Cloud audio endpoint')
  }
  // DashScope OSS signed audio URLs are commonly returned as http://; upgrade to
  // https:// on the allowlisted aliyuncs.com host (OSS signature excludes scheme).
  if (url.protocol === 'http:') {
    url.protocol = 'https:'
  }
  return url
}

function mapLanguageType(language?: 'auto' | 'zh' | 'en'): string {
  switch (language) {
    case 'zh':
      return 'Chinese'
    case 'en':
      return 'English'
    default:
      return 'Auto'
  }
}

export async function synthesizeAliyunTts(options: {
  text: string
  apiKey: string
  outputPath: string
  voice?: string
  model?: string
  language?: 'auto' | 'zh' | 'en'
  instruct?: string
  signal?: AbortSignal
  fetch?: typeof fetch
  endpoint?: string
}): Promise<{ path: string; bytes: number; model: string; voice: string }> {
  const text = options.text.trim()
  if (!text) {
    throw new EmperorError('配音文案不能为空。', 'tts_invalid_input')
  }
  const send = options.fetch ?? fetch
  const endpoint = options.endpoint ?? ALIYUN_TTS_ENDPOINT
  const model = options.model?.trim() || DEFAULT_ALIYUN_TTS_MODEL
  const voice = options.voice?.trim() || 'Cherry'
  const timeout = AbortSignal.timeout(120_000)
  const signal = options.signal
    ? AbortSignal.any([timeout, options.signal])
    : timeout

  let stage = '请求语音合成'
  try {
    signal.throwIfAborted()
    const input: Record<string, unknown> = {
      text,
      voice,
      language_type: mapLanguageType(options.language),
    }
    if (options.instruct?.trim()) {
      input.instructions = options.instruct.trim()
    }
    const response = await send(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model, input }),
      signal,
    })
    if (!response.ok) {
      const reason = (await response.json().catch(() => null)) as {
        code?: string
        message?: string
      } | null
      if (reason?.code === 'Arrearage') {
        throw new EmperorError(
          '阿里云拒绝语音合成请求（Arrearage）。请检查账户余额与服务状态。',
          'fun_asr_account_unavailable',
        )
      }
      if (response.status === 401 || response.status === 403) {
        throw new EmperorError(
          '阿里云 API Key 无效或没有 Qwen-TTS 权限，请在「媒体与语音」检查密钥。',
          'fun_asr_key_missing',
        )
      }
      const detail = reason?.message ? `：${reason.message.slice(0, 160)}` : ''
      throw new EmperorError(
        `阿里云 Qwen-TTS ${stage}失败（HTTP ${response.status}）${detail}。`,
        'tts_failed',
      )
    }
    const payload = ttsResponseSchema.parse(await response.json())
    let audioBuffer: Buffer
    if (payload.output.audio.data && payload.output.audio.data.length > 0) {
      audioBuffer = Buffer.from(payload.output.audio.data, 'base64')
    } else if (payload.output.audio.url) {
      stage = '下载合成音频'
      const audioUrl = validatedAudioUrl(payload.output.audio.url)
      const audioResponse = await send(audioUrl, {
        redirect: 'error',
        signal,
      })
      if (!audioResponse.ok) {
        throw new EmperorError(
          `阿里云 Qwen-TTS ${stage}失败（HTTP ${audioResponse.status}）。`,
          'tts_failed',
        )
      }
      audioBuffer = Buffer.from(await audioResponse.arrayBuffer())
    } else {
      throw new Error('empty audio response')
    }
    if (audioBuffer.length === 0) {
      throw new Error('empty audio bytes')
    }
    await writeFile(options.outputPath, audioBuffer)
    return {
      path: options.outputPath,
      bytes: audioBuffer.length,
      model,
      voice,
    }
  } catch (cause) {
    if (options.signal?.aborted) {
      throw new EmperorError('语音合成已取消。', 'tts_cancelled')
    }
    if (timeout.aborted) {
      throw new EmperorError('阿里云 Qwen-TTS 合成超时。', 'tts_failed')
    }
    if (cause instanceof EmperorError) throw cause
    throw new EmperorError(`阿里云 Qwen-TTS ${stage}失败。`, 'tts_failed')
  }
}
