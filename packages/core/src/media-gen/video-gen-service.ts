/**
 * Standalone Video Generation capability plumbing (MiniMax H3 & VolcEngine Ark
 * Seedance).
 *
 * IMPORTANT SCOPE BOUNDARY:
 * Intentionally isolated from Cutroom Agent / EditRun / MCP tool registries.
 * Used strictly for independent configuration and invocation verification in
 * Settings › 生视频 until explicitly integrated in a future milestone.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import {
  isSealedSecret,
  type SecretSealer,
} from '../security/secret-sealer'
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
  private readonly outputDir: string

  constructor(
    stateRoot: string,
    private readonly sealer: SecretSealer | null = null,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.configPath = join(stateRoot, VIDEO_GEN_CONFIG_FILE)
    this.outputDir = join(stateRoot, 'media-gen', 'video')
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
      const parsed = JSON.parse(readFileSync(this.configPath, 'utf8')) as Partial<StoredVideoGenConfig>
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
    durableReplaceSync(this.configPath, `${JSON.stringify(persisted, null, 2)}\n`)
    return this.getPublicConfig()
  }

  async testInvoke(req: VideoGenTestRequest): Promise<VideoGenTestOutcome> {
    const cfg = this.loadRaw()
    const prompt =
      req.prompt?.trim() ||
      'A calm golden sunset over ocean waves, cinematic 24fps shot.'

    if (req.provider === 'minimax_h3') {
      if (!cfg.minimax.apiKey) {
        return {
          ok: false,
          provider: req.provider,
          taskId: null,
          status: null,
          videoUrl: null,
          savedPath: null,
          message: '请先填入 MiniMax API Key。',
        }
      }
      try {
        const res = await this.fetchImpl(
          'https://api.minimaxi.com/v1/video_generation',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${cfg.minimax.apiKey}`,
            },
            body: JSON.stringify({
              model: cfg.minimax.model,
              prompt,
              resolution: cfg.minimax.resolution,
              duration: cfg.minimax.duration,
              ratio: '16:9',
              generate_audio: cfg.minimax.generateAudio,
            }),
          },
        )
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
        const baseResp =
          data.base_resp && typeof data.base_resp === 'object'
            ? (data.base_resp as Record<string, unknown>)
            : null
        const taskId = typeof data.task_id === 'string' ? data.task_id : null
        if (!res.ok || (baseResp && Number(baseResp.status_code) !== 0) || !taskId) {
          return {
            ok: false,
            provider: req.provider,
            taskId,
            status: 'failed',
            videoUrl: null,
            savedPath: null,
            message:
              String(baseResp?.status_msg ?? '') ||
              `MiniMax H3 请求失败 (HTTP ${res.status})`,
          }
        }
        let status = typeof data.status === 'string' ? data.status : 'queued'
        let videoUrl: string | null = null
        let savedPath: string | null = null
        if (req.pollOnce !== false) {
          const qRes = await this.fetchImpl(
            `https://api.minimaxi.com/v1/query/video_generation?task_id=${encodeURIComponent(taskId)}`,
            {
              method: 'GET',
              headers: { Authorization: `Bearer ${cfg.minimax.apiKey}` },
            },
          ).catch(() => null)
          if (qRes?.ok) {
            const qData = (await qRes.json().catch(() => ({}))) as Record<string, unknown>
            if (typeof qData.status === 'string') status = qData.status
            const content = qData.content as Record<string, unknown> | undefined
            if (typeof content?.url === 'string') videoUrl = content.url
          }
        }
        if (videoUrl) {
          savedPath = await this.downloadVideo(videoUrl, `minimax-${taskId}.mp4`)
        }
        return {
          ok: true,
          provider: req.provider,
          taskId,
          status,
          videoUrl,
          savedPath,
          message: `MiniMax H3 任务已提交（task_id: ${taskId}，状态: ${status}）`,
        }
      } catch (err) {
        return {
          ok: false,
          provider: req.provider,
          taskId: null,
          status: 'error',
          videoUrl: null,
          savedPath: null,
          message: err instanceof Error ? err.message : String(err),
        }
      }
    }

    // VolcEngine Ark Seedance
    if (!cfg.seedance.apiKey) {
      return {
        ok: false,
        provider: req.provider,
        taskId: null,
        status: null,
        videoUrl: null,
        savedPath: null,
        message: '请先填入火山方舟 ARK API Key。',
      }
    }
    try {
      const res = await this.fetchImpl(
        'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.seedance.apiKey}`,
          },
          body: JSON.stringify({
            model: cfg.seedance.model,
            content: [{ type: 'text', text: prompt }],
          }),
        },
      )
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
      const taskId = typeof data.id === 'string' ? data.id : null
      if (!res.ok || !taskId) {
        const errObj = data.error as Record<string, unknown> | undefined
        return {
          ok: false,
          provider: req.provider,
          taskId,
          status: 'failed',
          videoUrl: null,
          savedPath: null,
          message:
            String(errObj?.message ?? '') ||
            `Seedance 请求失败 (HTTP ${res.status})`,
        }
      }
      let status = typeof data.status === 'string' ? data.status : 'queued'
      let videoUrl: string | null = null
      let savedPath: string | null = null
      if (req.pollOnce !== false) {
        const qRes = await this.fetchImpl(
          `https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks/${encodeURIComponent(taskId)}`,
          {
            method: 'GET',
            headers: { Authorization: `Bearer ${cfg.seedance.apiKey}` },
          },
        ).catch(() => null)
        if (qRes?.ok) {
          const qData = (await qRes.json().catch(() => ({}))) as Record<string, unknown>
          if (typeof qData.status === 'string') status = qData.status
          const content = qData.content as Record<string, unknown> | undefined
          if (typeof content?.video_url === 'string') videoUrl = content.video_url
        }
      }
      if (videoUrl) {
        savedPath = await this.downloadVideo(videoUrl, `seedance-${taskId}.mp4`)
      }
      return {
        ok: true,
        provider: req.provider,
        taskId,
        status,
        videoUrl,
        savedPath,
        message: `火山方舟 Seedance 任务已提交（id: ${taskId}，状态: ${status}）`,
      }
    } catch (err) {
      return {
        ok: false,
        provider: req.provider,
        taskId: null,
        status: 'error',
        videoUrl: null,
        savedPath: null,
        message: err instanceof Error ? err.message : String(err),
      }
    }
  }

  private async downloadVideo(url: string, filename: string): Promise<string | null> {
    try {
      const res = await this.fetchImpl(url)
      if (!res.ok) return null
      const buf = Buffer.from(await res.arrayBuffer())
      mkdirSync(this.outputDir, { recursive: true })
      const outPath = join(this.outputDir, filename)
      writeFileSync(outPath, buf)
      return outPath
    } catch {
      return null
    }
  }
}
