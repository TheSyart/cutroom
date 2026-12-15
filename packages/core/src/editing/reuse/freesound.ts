import { z } from 'zod'
import { ToolError } from '../../harness/tools/definition'
import { hash } from './recipe'
import type { Intent, Ref } from './contracts'
import type { Hit } from './rank'
import type { ResourceCandidates } from '../../media/resource-candidates'
import type { VideoProject } from '../types'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { findExecutable } from '../analysis/paths'
// Provider permissions belong to the host deployment, never to model input.
function credentials(original = false) {
  const env = process.env
  if (
    env.CUTROOM_FREESOUND_NETWORK !== 'enabled' ||
    !env.CUTROOM_FREESOUND_LICENSE_REF?.trim()
  )
    throw new ToolError('在线来源未获授权。', 'rights_blocked')
  // CC0 describes the recording. Only the host can attest the access plan.
  if (env.CUTROOM_FREESOUND_ACCESS !== 'free')
    throw new ToolError(
      '只允许已确认免费的 Freesound 访问。',
      'free_access_required',
    )
  if (original && env.CUTROOM_FREESOUND_RETENTION !== 'allowed')
    throw new ToolError('尚未允许长期复用。', 'rights_blocked')
  const oauth = env.CUTROOM_FREESOUND_OAUTH
  if (oauth) return 'Bearer ' + oauth
  if (!original && env.CUTROOM_FREESOUND_TOKEN)
    return 'Token ' + env.CUTROOM_FREESOUND_TOKEN
  throw new ToolError('缺少认证。', 'authentication_required')
}
const api = 'https://freesound.org/apiv2/'
const fields =
  'id,name,username,url,license,duration,num_downloads,avg_rating,num_ratings,previews,type'
const sound = z
  .object({
    id: z.number().int().positive(),
    name: z.string().max(300),
    username: z.string().max(128),
    url: z.url(),
    license: z.string(),
    duration: z.number().positive().max(60),
    num_downloads: z.number().nonnegative(),
    avg_rating: z.number().nonnegative(),
    num_ratings: z.number().nonnegative(),
    type: z.enum(['wav', 'flac', 'aiff', 'ogg', 'mp3']),
    previews: z.object({ 'preview-hq-mp3': z.url() }),
  })
  .refine(
    (s) =>
      /^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/?$/.test(
        s.license,
      ) && new URL(s.url).origin === 'https://freesound.org',
  )
type Sound = z.infer<typeof sound>
const phrases: [RegExp, string][] = [
  [/气流|掠过|扫过|whoosh/i, 'short soft whoosh'],
  [/按钮|点击|咔哒|click/i, 'soft plastic click'],
  [/纸|翻书|page/i, 'paper page turn'],
  [/键盘|打字|typing/i, 'keyboard typing'],
  [/玻璃|碰杯|glass/i, 'glass clink'],
  [/雨|rain/i, 'light rain ambience'],
  [/快门|shutter/i, 'camera shutter'],
  [/滴答|时钟|tick/i, 'clock ticking'],
  [/吱呀|开门|推门|creak/i, 'door creak'],
  [/硬币|coin/i, 'coin drop'],
  [/敲击|轻击|tap/i, 'soft tap'],
  [/水滴|drip/i, 'water drip'],
  [/脚步|footstep/i, 'footsteps'],
  [/提示音|提示声|chime/i, 'short chime'],
]
async function request(
  url: string,
  signal: AbortSignal,
  auth?: string,
  max = 512000,
) {
  const timeout = AbortSignal.any([signal, AbortSignal.timeout(15000)])
  for (let i = 0; i < 3; i++) {
    const u = new URL(url)
    if (
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      u.port ||
      !['freesound.org', 'cdn.freesound.org'].includes(u.hostname)
    )
      throw new Error('blocked origin')
    const response = await fetch(u, {
      signal: timeout,
      redirect: 'manual',
      headers:
        i === 0 && auth && url.startsWith(api) ? { Authorization: auth } : {},
    })
    if (
      response.status >= 300 &&
      response.status < 400 &&
      response.headers.has('location')
    ) {
      url = new URL(response.headers.get('location')!, url).href
      await response.body?.cancel()
      continue
    }
    if (!response.ok || !response.body)
      throw new ToolError('音效来源暂不可用。', 'freesound_' + response.status)
    const chunks: Buffer[] = []
    let size = 0
    const reader = response.body.getReader()
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > max) throw Error('media too large')
        chunks.push(Buffer.from(value))
      }
    } finally {
      await reader.cancel().catch(() => {})
    }
    return Buffer.concat(chunks)
  }
  throw Error('redirect limit')
}
const digest = (s: Sound) =>
  hash(
    JSON.stringify([
      s.id,
      s.username,
      s.url,
      s.license,
      s.type,
      s.duration,
      s.name,
    ]),
  )
export async function onlineEntries(
  intent: Intent,
  signal: AbortSignal,
): Promise<{ hits: Hit[]; reason?: string }> {
  try {
    const token = credentials()
    const terms = phrases
      .filter(([re]) => re.test(intent.query ?? intent.goal))
      .slice(0, 2)
      .map(([, q]) => q)
    if (!terms.length)
      return { hits: [], reason: 'freesound:keywords_required' }
    const found = new Map<number, Hit>()
    for (const query of terms) {
      const search = new URLSearchParams({
        query,
        fields,
        filter: 'license:"Creative Commons 0"',
        page_size: '10',
      })
      const data = JSON.parse(
        (await request(api + 'search/?' + search, signal, token)).toString(),
      )
      for (const [i, row] of data.results.slice(0, 10).entries()) {
        const parsed = sound.safeParse(row)
        if (!parsed.success) continue
        const s = parsed.data
        if (
          intent.avoid.some((t) =>
            s.name.toLowerCase().includes(t.toLowerCase()),
          )
        )
          continue
        const scoreParts = {
          relevance: 50 - i * 3,
          duration:
            20 /
            (1 + Math.abs(s.duration - (intent.durationMs ?? 1000) / 1000)),
          popularity: Math.min(10, Math.log1p(s.num_downloads)),
          rating: (4 * s.avg_rating * s.num_ratings) / (5 + s.num_ratings),
        }
        const hit: Hit = {
          ref: {
            kind: 'audio',
            scope: 'online',
            id: String(s.id),
            version: digest(s),
          },
          access: 'ready',
          engine: 'freesound',
          editable: false,
          label: s.name,
          familyId: 'fs:' + s.id,
          scoreParts,
          score: Object.values(scoreParts).reduce((a, b) => a + b, 0),
          durationMs: Math.round(s.duration * 1000),
          reasonCodes: ['cc0', 'audition_required'],
          evidence: [query, s.username, s.url, s.license],
        }
        if ((found.get(s.id)?.score ?? -1) < hit.score) found.set(s.id, hit)
      }
    }
    return {
      hits: [...found.values()].sort((a, b) => b.score - a.score).slice(0, 3),
    }
  } catch (e) {
    signal.throwIfAborted()
    return {
      hits: [],
      reason: 'freesound:' + (e instanceof ToolError ? e.code : 'unavailable'),
    }
  }
}
export async function onlineMedia(
  ref: Ref,
  signal: AbortSignal,
  original = false,
) {
  const token = credentials(original)
  if (!/^\d+$/.test(ref.id)) throw Error('invalid ref')
  const base = api + 'sounds/' + ref.id + '/'
  const s = sound.parse(
    JSON.parse(
      (await request(base + '?fields=' + fields, signal, token)).toString(),
    ),
  )
  if (digest(s) !== ref.version || String(s.id) !== ref.id)
    throw new ToolError('原件信息已变化。', 'rights_blocked')
  const bytes = await request(
    original ? base + 'download/' : s.previews['preview-hq-mp3'],
    signal,
    original ? token : undefined,
    original ? 32000000 : 3000000,
  )
  return { s, bytes }
}
export async function originalCandidate(
  ref: Ref,
  project: VideoProject,
  candidates: ResourceCandidates,
  signal: AbortSignal,
) {
  const { s, bytes } = await onlineMedia(ref, signal, true)
  const ffmpeg = findExecutable('ffmpeg')
  if (!ffmpeg) throw Error('ffmpeg_missing')
  const receipt = {
    author: s.username,
    soundId: s.id,
    url: s.url,
    license: s.license,
    sha256: hash(bytes),
    format: s.type,
    acquiredAt: new Date().toISOString(),
  }
  const result = await candidates.generate(
    {
      kind: 'audio',
      name: s.name,
      purpose: 'Freesound CC0',
      source: {
        assetId: ref.id,
        projectName: project.name,
        projectId: project.projectId,
        prompt: 'Freesound ' + s.id,
        usage: JSON.stringify(receipt),
        duration: s.duration,
      },
    },
    receipt.sha256,
    async () => {
      const file = await import('node:fs/promises')
      const path = await import('node:path')
      const tmp = await file.mkdtemp(
        path.join((await import('node:os')).tmpdir(), 'cutroom-check-'),
      )
      try {
        const input = path.join(tmp, 'sound.' + s.type)
        await file.writeFile(input, bytes)
        await promisify(execFile)(
          ffmpeg,
          [
            '-v',
            'error',
            '-xerror',
            '-protocol_whitelist',
            'file',
            '-f',
            s.type === 'wav' ? 'wav' : s.type,
            '-i',
            input,
            '-map',
            '0:a:0',
            '-f',
            'null',
            '-',
          ],
          { timeout: 15000, signal },
        )
        return {
          provider: 'Freesound',
          bytes,
          extension: '.' + s.type,
          receiptId: String(s.id),
          generatedAt: receipt.acquiredAt,
        }
      } finally {
        await file.rm(tmp, { recursive: true, force: true })
      }
    },
    signal,
  )
  return {
    ...result,
    originalPath: await candidates.originalPath(
      project.projectId,
      result.candidateId,
    ),
    receipt,
    requires: 'audition_original_and_dual_review',
  }
}
