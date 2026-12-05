import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { dirname, join } from 'node:path'
import { persistGeneratedVideo } from './video-receipts'
import { isSealedSecret, type SecretSealer } from '../security/secret-sealer'
import { durableReplaceSync } from '../store/persistence'

export type VideoGenProviderId = 'minimax_h3' | 'volcengine_seedance'

export interface VideoGenConfigPublic {
  minimax: {
    hasApiKey: boolean
    apiKeyMask: string
    model: 'MiniMax-H3' | 'MiniMax-H3-Highspeed' | 'MiniMax-H3-Lite'
    resolution: '768P' | '2K'
    duration: number
    generateAudio: boolean
  }
  seedance: {
    hasApiKey: boolean
    apiKeyMask: string
    model:
      | 'doubao-seedance-2-5-260628'
      | 'doubao-seedance-2-0-260128'
      | 'doubao-seedance-2-0-fast-260128'
    ratio: '16:9' | '9:16' | '1:1'
    duration: number
  }
}

export interface VideoGenConfigPatch {
  minimax?: {
    apiKey?: string
    model?: VideoGenConfigPublic['minimax']['model']
    resolution?: VideoGenConfigPublic['minimax']['resolution']
    duration?: number
    generateAudio?: boolean
  }
  seedance?: {
    apiKey?: string
    model?: VideoGenConfigPublic['seedance']['model']
    ratio?: VideoGenConfigPublic['seedance']['ratio']
    duration?: number
  }
}

export interface VideoGenTestRequest {
  provider: VideoGenProviderId
  prompt?: string
  /** If true, submits a real task and polls briefly; default submits and checks status. */
  pollOnce?: boolean
}

export interface VideoGenTestOutcome {
  ok: boolean
  provider: VideoGenProviderId
  taskId: string | null
  status: string | null
  videoUrl: string | null
  savedPath: string | null
  receiptId?: string
  message: string
}

interface StoredVideoGenConfig {
  schemaVersion: 1
  minimax: {
    apiKey: string
    model: VideoGenConfigPublic['minimax']['model']
    resolution: VideoGenConfigPublic['minimax']['resolution']
    duration: number
    generateAudio: boolean
  }
  seedance: {
    apiKey: string
    model: VideoGenConfigPublic['seedance']['model']
    ratio: VideoGenConfigPublic['seedance']['ratio']
    duration: number
  }
}

const VIDEO_GEN_CONFIG_FILE = 'video_gen_config.json'

function maskKey(raw: string): string {
  const s = raw.trim()
  if (!s) return ''
  if (s.length <= 8) return '••••••••'
  return `${s.slice(0, 4)}••••••••${s.slice(-4)}`
}

function defaultStored(): StoredVideoGenConfig {
  return {
    schemaVersion: 1,
    minimax: {
      apiKey: '',
      model: 'MiniMax-H3',
      resolution: '768P',
      duration: 6,
      generateAudio: true,
    },
    seedance: {
      apiKey: '',
      model: 'doubao-seedance-2-5-260628',
      ratio: '16:9',
      duration: 5,
    },
  }
}

export class VideoGenService {
  private readonly configPath: string

  constructor(
    private readonly stateRoot: string,
    private readonly sealer: SecretSealer | null = null,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.configPath = join(stateRoot, VIDEO_GEN_CONFIG_FILE)
  }

  private openSecret(value: string, ctx: string): string {
    if (!value) return ''
    if (!this.sealer || !isSealedSecret(value)) return value
    try {
      return this.sealer.open(value, ctx)
    } catch {
      return ''
    }
  }

  private sealSecret(value: string, ctx: string): string {
    const trimmed = value.trim()
    if (!trimmed) return ''
    if (!this.sealer) return trimmed
    return this.sealer.seal(trimmed, ctx)
  }

  private loadRaw(): StoredVideoGenConfig {
    const base = defaultStored()
    if (!existsSync(this.configPath)) return base
    try {
      const parsed = JSON.parse(
        readFileSync(this.configPath, 'utf8'),
      ) as Partial<StoredVideoGenConfig>
      return {
        schemaVersion: 1,
        minimax: {
          ...base.minimax,
          ...(parsed.minimax ?? {}),
          apiKey: this.openSecret(
            String(parsed.minimax?.apiKey ?? ''),
            `${VIDEO_GEN_CONFIG_FILE}#minimax/apiKey`,
          ),
        },
        seedance: {
          ...base.seedance,
          ...(parsed.seedance ?? {}),
          apiKey: this.openSecret(
            String(parsed.seedance?.apiKey ?? ''),
            `${VIDEO_GEN_CONFIG_FILE}#seedance/apiKey`,
          ),
        },
      }
    } catch {
      return base
    }
  }

  getPublicConfig(): VideoGenConfigPublic {
    const cfg = this.loadRaw()
    return {
      minimax: {
        hasApiKey: Boolean(cfg.minimax.apiKey),
        apiKeyMask: maskKey(cfg.minimax.apiKey),
        model: cfg.minimax.model,
        resolution: cfg.minimax.resolution,
        duration: cfg.minimax.duration,
        generateAudio: cfg.minimax.generateAudio,
      },
      seedance: {
        hasApiKey: Boolean(cfg.seedance.apiKey),
        apiKeyMask: maskKey(cfg.seedance.apiKey),
        model: cfg.seedance.model,
        ratio: cfg.seedance.ratio,
        duration: cfg.seedance.duration,
      },
    }
  }

  saveConfig(patch: VideoGenConfigPatch): VideoGenConfigPublic {
    const cur = this.loadRaw()
    const next: StoredVideoGenConfig = {
      schemaVersion: 1,
      minimax: {
        ...cur.minimax,
        ...(patch.minimax ?? {}),
        apiKey:
          patch.minimax?.apiKey !== undefined
            ? patch.minimax.apiKey.trim()
            : cur.minimax.apiKey,
      },
      seedance: {
        ...cur.seedance,
        ...(patch.seedance ?? {}),
        apiKey:
          patch.seedance?.apiKey !== undefined
            ? patch.seedance.apiKey.trim()
            : cur.seedance.apiKey,
      },
    }
    const persisted: StoredVideoGenConfig = {
      schemaVersion: 1,
      minimax: {
        ...next.minimax,
        apiKey: this.sealSecret(
          next.minimax.apiKey,
          `${VIDEO_GEN_CONFIG_FILE}#minimax/apiKey`,
        ),
      },
      seedance: {
        ...next.seedance,
        apiKey: this.sealSecret(
          next.seedance.apiKey,
          `${VIDEO_GEN_CONFIG_FILE}#seedance/apiKey`,
        ),
      },
    }
    mkdirSync(dirname(this.configPath), { recursive: true })
    durableReplaceSync(
      this.configPath,
      `${JSON.stringify(persisted, null, 2)}\n`,
    )
    return this.getPublicConfig()
  }

  async testInvoke(req: VideoGenTestRequest): Promise<VideoGenTestOutcome> {
    const cfg = this.loadRaw()
    const minimax = req.provider === 'minimax_h3'
    const settings = minimax ? cfg.minimax : cfg.seedance
    const prompt =
      req.prompt?.trim() ||
      'A calm golden sunset over ocean waves, cinematic 24fps shot.'
    const content = [{ type: 'text', text: prompt }]
    const outcome: VideoGenTestOutcome = {
      ok: false,
      provider: req.provider,
      taskId: null,
      status: null,
      videoUrl: null,
      savedPath: null,
      message: '',
    }
    if (!settings.apiKey) {
      outcome.message = minimax
        ? '请先填入 MiniMax API Key。'
        : '请先填入火山方舟 ARK API Key。'
      return outcome
    }
    try {
      const endpoint = minimax
        ? 'https://api.minimaxi.com/v2/video_generation'
        : 'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks'
      const response = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + settings.apiKey,
        },
        body: JSON.stringify({
          model: settings.model,
          content,
          duration: settings.duration,
          ...(minimax
            ? {
                resolution: cfg.minimax.resolution,
                ratio: '16:9',
                generate_audio: cfg.minimax.generateAudio,
              }
            : { ratio: cfg.seedance.ratio }),
        }),
      })
      const body = await response.json()
      const taskId = minimax ? body.task_id : body.id
      if (
        !response.ok ||
        !taskId ||
        Number(body.base_resp?.status_code ?? 0) !== 0
      )
        throw new Error(
          body.error?.message ||
            body.base_resp?.status_msg ||
            '提交视频任务失败 (HTTP ' + response.status + ')',
        )
      Object.assign(outcome, {
        ok: true,
        taskId: String(taskId),
        status: body.status || 'queued',
        message: '视频生成任务已提交',
      })
      if (req.pollOnce === false) return outcome
      return await this.queryTask(
        req.provider,
        String(taskId),
        prompt,
        settings.model,
        settings.apiKey,
      )
    } catch (error) {
      return {
        ...outcome,
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /** Resume the provider job by ID. A retry only polls the same submitted task. */
  async awaitResult(input: {
    provider: VideoGenProviderId
    taskId: string
    prompt: string
    model?: string
    signal?: AbortSignal
  }): Promise<VideoGenTestOutcome> {
    const cfg = this.loadRaw()
    const settings =
      input.provider === 'minimax_h3' ? cfg.minimax : cfg.seedance
    if (!settings.apiKey) throw new Error('视频生成平台未配置密钥。')
    const deadline = AbortSignal.timeout(15 * 60_000)
    const signal = input.signal
      ? AbortSignal.any([input.signal, deadline])
      : deadline
    while (true) {
      signal.throwIfAborted()
      const result = await this.queryTask(
        input.provider,
        input.taskId,
        input.prompt,
        input.model ?? settings.model,
        settings.apiKey,
        signal,
      )
      if (!result.ok || result.savedPath) return result
      await delay(3000, undefined, { signal })
    }
  }

  private async queryTask(
    provider: VideoGenProviderId,
    taskId: string,
    prompt: string,
    model: string,
    apiKey: string,
    signal?: AbortSignal,
  ): Promise<VideoGenTestOutcome> {
    const minimax = provider === 'minimax_h3'
    const endpoint = minimax
      ? 'https://api.minimaxi.com/v2/query/video_generation/'
      : 'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks/'
    const response = await this.fetchImpl(
      endpoint + encodeURIComponent(taskId),
      {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + apiKey },
        signal,
      },
    )
    const body = await response.json()
    const task = minimax ? (body.task ?? body) : body
    const status = String(task.status ?? 'unknown')
    const failed =
      !response.ok ||
      Number(body.base_resp?.status_code ?? 0) !== 0 ||
      /^(failed|expired|cancelled|canceled|error)$/i.test(status)
    const videoUrl = minimax ? task.content?.url : task.content?.video_url
    const outcome: VideoGenTestOutcome = {
      ok: !failed,
      provider,
      taskId,
      status,
      videoUrl: null,
      savedPath: null,
      message: failed
        ? String(
            task.error?.message ||
              body.base_resp?.status_msg ||
              '视频任务失败 (' + status + ')',
          )
        : '视频任务状态 ' + status,
    }
    if (failed) return outcome
    if (!videoUrl) {
      if (/^(success|succeeded|completed)$/i.test(status))
        return {
          ...outcome,
          ok: false,
          message: '视频任务已结束，但平台未返回生成原文件。',
        }
      return outcome
    }
    if (typeof videoUrl !== 'string' || new URL(videoUrl).protocol !== 'https:')
      throw new Error('视频平台返回了无效的下载地址。')
    const media = await this.fetchImpl(videoUrl, { signal })
    if (!media.ok)
      throw new Error('下载生成视频失败 (HTTP ' + media.status + ')')
    const bytes = Buffer.from(await media.arrayBuffer())
    signal?.throwIfAborted()
    if (bytes.length < 12 || bytes.toString('ascii', 4, 8) !== 'ftyp')
      throw new Error('视频平台返回的文件不是有效的 MP4。')
    const fileName =
      (minimax ? 'minimax-' : 'seedance-') +
      taskId.replace(/[^A-Za-z0-9._-]/g, '_') +
      '.mp4'
    const artifact = await persistGeneratedVideo(
      this.stateRoot,
      fileName,
      bytes,
      {
        provider,
        taskId,
        model,
        operation: 'generateVideo',
        prompt,
      },
    )
    return {
      ...outcome,
      videoUrl,
      savedPath: artifact.path,
      receiptId: artifact.receipt.receiptId,
    }
  }
}
