import { randomBytes, randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { open, readFile, realpath } from 'node:fs/promises'
import {
  createServer,
  type Server,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http'
import { extname, join } from 'node:path'
import { MOTION_FPS } from '../motion-constants'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'
import { editionHistory } from './edition-history'
import { parseByteRange } from './byte-range'
import { previewAssessment } from './review-status'
import { portableDigest } from '../project-layout'
import {
  active,
  digest,
  fail,
  loadTasks,
  progressFor,
  update,
  type Context,
  type Task,
  type Edition,
  type ReviewSubject,
} from './tasks'

const batch = z
  .object({
    batchId: z.uuid(),
    items: z
      .array(
        z
          .object({
            versionId: z.uuid(),
            at: z.number().finite().nonnegative(),
            subjectKey: z.string().min(1).max(128).optional(),
            text: z.string().trim().min(1).max(1600),
          })
          .strict(),
      )
      .min(1)
      .max(50),
  })
  .strict()
const decision = z
  .object({
    feedbackId: z.uuid(),
    resultCount: z.number().int().positive(),
    action: z.enum(['resolve', 'reopen']),
  })
  .strict()
export function submit(t: Task, input: unknown) {
  const b = batch.parse(input)
  const previous = t.feedback.filter((f) => f.batchId === b.batchId)
  if (previous.length) {
    if (
      previous.length !== b.items.length ||
      previous.some(
        (f, i) =>
          f.text !== b.items[i]?.text ||
          f.at !== b.items[i]?.at ||
          f.subject?.key !== b.items[i]?.subjectKey ||
          f.versionId !== b.items[i]?.versionId,
      )
    )
      fail('同一批次的内容已变化。')
    return previous
  }
  const rows = b.items.map(({ subjectKey, ...x }) => {
    const v = t.versions.find((v) => v.versionId === x.versionId)
    if (!v || x.at > v.duration) fail('批注版本或位置无效。')
    let subject: ReviewSubject | undefined
    if (subjectKey === 'frame') {
      subject = {
        key: subjectKey,
        kind: 'frame',
        id: 'frame',
        label: '整体画面',
      }
    } else if (subjectKey) {
      const target = v.locator?.subjects.find(
        (s) => s.key === subjectKey && s.start <= x.at && x.at < s.end,
      )
      if (!target) fail('批注对象不属于该版本或时间点。')
      const { start: _, end: _end, ...identity } = target
      subject = identity
    }
    const start =
      v.locator?.start ??
      (v.reviewRange
        ? v.reviewRange.startFrame / v.reviewRange.fps
        : v.pilotId
          ? undefined
          : 0)
    return {
      ...x,
      ...(subject && { subject }),
      ...(start !== undefined && { projectAt: start + x.at }),
      feedbackId: randomUUID(),
      batchId: b.batchId,
      status: 'queued' as const,
      results: [],
    }
  })
  t.feedback.push(...rows)
  return rows
}
function resolveFeedback(t: Task, input: unknown) {
  const a = decision.parse(input)
  const f = t.feedback.find((f) => f.feedbackId === a.feedbackId)
  if (
    !f ||
    f.results.length !== a.resultCount ||
    !['review', 'resolved'].includes(f.status)
  )
    fail('批注已变化，请刷新。')
  f.status = a.action === 'resolve' ? 'resolved' : 'queued'
  return f
}
export const editionPath = (ctx: Context, v: Pick<Edition, 'versionId'>) =>
  join(ctx.projectPath, '.cutroom', 'reviews', v.versionId + '.mp4')
const assets = new Map([
  ['', 'text/html; charset=utf-8'],
  ['app.css', 'text/css'],
  ['app.js', 'text/javascript'],
  ['timeline.js', 'text/javascript'],
  ['mark.svg', 'image/svg+xml'],
])
type Grant = {
  media?: { versionId: string; sha256: string; epoch: number }
  ctx: Context
  dir: string
  taskId: string
  token: string
  expires: number
  identity: string
}
const previewTypes = new Map(
  Object.entries({
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
  }),
)
function assetPreview(
  a: Context['project']['assets'][number],
  revision: number,
) {
  if (
    !a.path.startsWith('assets/') ||
    a.path.includes('\\') ||
    a.path.split('/').includes('..') ||
    (a.linkedSource &&
      (!a.libraryResourceId || a.libraryResourceId !== a.linkedSource.sha256))
  )
    return
  const type = previewTypes.get(extname(a.path).toLowerCase())
  if (!type?.startsWith(a.kind + '/')) return
  return { route: 'asset-' + digest([revision, a.id, a.path]), type }
}
const lifetime = 12 * 3600000
export class ReviewServer {
  constructor(
    private readonly inspect?: (sessionId: string) => Promise<Context>,
  ) {}
  private server?: Server
  private started?: Promise<string>
  private grants = new Map<string, Grant>()
  private timer?: NodeJS.Timeout
  private listen() {
    return (this.started ??= new Promise<string>((resolve, reject) => {
      const server = (this.server = createServer((req, res) => {
        void this.respond(req, res).catch(() => {
          if (!res.headersSent) res.writeHead(409)
          res.end()
        })
      }))
      server.once('error', reject)
      server.listen(0, '127.0.0.1', () => {
        const a = server.address()
        if (!a || typeof a === 'string')
          return reject(new Error('本机审片服务不可用'))
        resolve('127.0.0.1:' + a.port)
      })
      server.unref()
      this.timer = setInterval(() => {
        for (const [k, g] of this.grants)
          if (g.expires < Date.now()) this.grants.delete(k)
        if (!this.grants.size) this.close()
      }, 60000)
      this.timer.unref()
    }).catch((e) => {
      this.close()
      throw e
    }))
  }
  async link(ctx: Context, dir: string, taskId: string) {
    const db = await loadTasks(ctx)
    if (db.frozen || active(db)?.historyOnly || active(db)?.taskId !== taskId)
      fail('无法打开非当前审片任务。')
    const host = await outsideReviewOperation(() => this.listen())
    const existing = this.grants.get(ctx.projectPath)
    const token =
      existing &&
      existing.identity === db.identity &&
      existing.taskId === taskId &&
      existing.expires > Date.now()
        ? existing.token
        : randomBytes(32).toString('base64url')
    this.grants.set(ctx.projectPath, {
      ctx,
      dir,
      taskId,
      token,
      identity: db.identity,
      expires: Date.now() + lifetime,
    })
    return 'http://' + host + '/r/' + token + '/'
  }
  async mediaLink(ctx: Context, versionId: string, sha256: string) {
    const db = await loadTasks(ctx)
    const task = active(db)
    if (
      db.frozen ||
      !task ||
      task.historyOnly ||
      !task.versions.some(
        (v) => v.versionId === versionId && v.sha256 === sha256,
      )
    )
      fail('审片版本已变化。')
    const host = await outsideReviewOperation(() => this.listen())
    const token = randomBytes(32).toString('base64url')
    this.grants.set(token, {
      ctx,
      dir: '',
      taskId: task.taskId,
      token,
      identity: db.identity,
      expires: Date.now() + 3600000,
      media: { versionId, sha256, epoch: task.epoch },
    })
    return 'http://' + host + '/r/' + token + '/' + versionId + '.mp4'
  }
  revoke(root: string) {
    for (const [key, g] of this.grants)
      if (g.ctx.projectPath === root) this.grants.delete(key)
    if (!this.grants.size) this.close()
  }
  close() {
    clearInterval(this.timer)
    this.server?.close()
    this.server?.closeAllConnections()
    this.server = undefined
    this.started = undefined
    this.grants.clear()
  }
  private async respond(req: IncomingMessage, res: ServerResponse) {
    const host = await this.started
    const stop = (code: number) => {
      res.writeHead(code)
      res.end(
        code === 410 ? 'Review expired. Request a new link in Cutroom.' : '',
      )
    }
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self'; media-src 'self'; script-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    )
    const origin = 'http://' + host
    if (
      !host ||
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== origin)
    )
      return stop(403)
    const [, prefix, token, name, ...extra] = (req.url ?? '').split('/')
    const grant = [...this.grants.values()].find((g) => token === g.token)
    if (
      prefix !== 'r' ||
      !grant ||
      grant.expires < Date.now() ||
      name === undefined ||
      extra.length
    )
      return stop(410)
    const { ctx, taskId } = grant
    const db = await loadTasks(ctx)
    const t = active(db)
    if (
      db.frozen ||
      db.identity !== grant.identity ||
      !t ||
      t.historyOnly ||
      t.taskId !== taskId
    )
      return stop(410)
    if (grant.media) {
      const media = grant.media
      if (
        (req.method !== 'GET' && req.method !== 'HEAD') ||
        name !== media.versionId + '.mp4' ||
        t.epoch !== media.epoch ||
        !t.versions.some(
          (v) => v.versionId === media.versionId && v.sha256 === media.sha256,
        )
      )
        return stop(410)
    }
    const json = (data: unknown) => {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    if (req.method === 'POST') {
      if (
        req.headers.origin !== origin ||
        req.headers['content-type'] !== 'application/json' ||
        !['batches', 'feedback'].includes(name)
      )
        return stop(403)
      const chunks: Buffer[] = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 350000) return stop(413)
        chunks.push(chunk)
      }
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      const result = await update(ctx, (current) => {
        const task = active(current)
        if (
          current.identity !== grant.identity ||
          !task ||
          task.historyOnly ||
          grant.expires < Date.now() ||
          task.taskId !== taskId ||
          this.grants.get(ctx.projectPath) !== grant
        )
          fail('审片链接已撤销。')
        return name === 'batches'
          ? submit(task, body)
          : resolveFeedback(task, body)
      })
      return json(result)
    }
    if (!['GET', 'HEAD'].includes(req.method ?? '')) return stop(405)
    if (assets.has(name)) {
      const body = await readFile(join(grant.dir, name || 'index.html'))
      res.writeHead(200, { 'Content-Type': assets.get(name)! })
      res.end(body)
      return
    }
    if (name === 'state' || name.startsWith('asset-')) {
      const current = this.inspect ? await this.inspect(ctx.sessionId) : ctx
      if (
        current.projectPath !== ctx.projectPath ||
        current.project.projectId !== ctx.project.projectId ||
        this.grants.get(ctx.projectPath) !== grant ||
        grant.expires < Date.now()
      )
        return stop(410)
      // Only the active user page renews its own grant. Do not issue new tokens on polling.
      if (req.method === 'GET') grant.expires = Date.now() + lifetime
      const project = current.project
      if (name !== 'state') {
        const asset = project.assets.find(
          (a) => assetPreview(a, project.revision)?.route === name,
        )
        if (!asset) return stop(404)
        const file = join(ctx.projectPath, asset.path)
        const resolved = await realpath(file).catch(() => null)
        if (
          !resolved ||
          (file !== resolved && asset.linkedSource?.path !== resolved)
        )
          return stop(410)
        return this.stream(
          req,
          res,
          resolved,
          assetPreview(asset, project.revision)!.type,
          stop,
          asset.linkedSource?.sha256,
        )
      }
      const { visitAssetUses } = await import('../structure-facts')
      const uses = new Map<string, { count: number; first: number }>()
      visitAssetUses(project, ({ assetId, start }) => {
        const previous = uses.get(assetId)
        uses.set(assetId, {
          count: (previous?.count ?? 0) + 1,
          first: Math.min(previous?.first ?? start, start),
        })
      })
      const assetStatus = new Map<string, string>()
      for (const check of t.assetChecks ?? [])
        if (check.assetId && check.epoch === t.epoch)
          assetStatus.set(check.assetId, check.other?.verdict ?? 'pending')
      const registered = (t.objects ?? []).flatMap((o) => {
        const pilot = project.production?.pilots.find(
          (p) => p.id === o.viewPilotId && p.sha256 === o.sha256,
        )
        if (!pilot) return []
        const check = t.assetChecks
          ?.slice()
          .reverse()
          .find(
            (c) =>
              c.epoch === t.epoch &&
              c.archive?.objectId === o.id &&
              c.self.sha256 === o.sha256 &&
              c.dependency === o.dependency,
          )
        return [
          {
            name: o.reference,
            id: o.id,
            views: o.views,
            preview: 'model-' + digest([o.id, o.sha256]) + '.mp4',
            status: check?.other?.verdict ?? 'pending',
          },
        ]
      })
      const history = editionHistory(t)
      const progress = await progressFor(t, project.revision)
      return json({
        name: project.name,
        progress: {
          revision: project.revision,
          direction: t.policy.direction,
          awaitingDirection: !t.approved && Boolean(t.pending),
          registered,
          reviews: progress.scenes.map((s) => ({
            id: s.sceneId,
            at: s.start,
            name: s.name,
            motionIds: s.motionIds,
            status: progress.sceneSnapshotStale ? 'stale' : s.status,
            rounds: s.rounds,
            limit: s.limit,
            next: progress.sceneSnapshotStale
              ? '工程已修改，等待新样片'
              : s.next,
            issues: s.issues
              .filter((i) => !i.accepted)
              .map(({ at, problem, fix, severity }) => ({
                at,
                problem:
                  severity === 'suggestion' ? '建议 · ' + problem : problem,
                fix,
              })),
            objects: (t.objects ?? [])
              .filter(
                (o) =>
                  s.motionIds.includes(o.sceneId) ||
                  s.clipIds.includes(o.sceneId),
              )
              .map((o) => o.reference),
          })),
          assets: project.assets.map((a) => ({
            id: a.id,
            name: a.displayName,
            kind: a.kind,
            duration: a.duration,
            usage: uses.get(a.id),
            check: assetStatus.get(a.id),
            preview: assetPreview(a, project.revision)?.route,
          })),
          scenes: (project.motionScenes ?? []).map(
            ({ id, name, objects, startFrame }) => ({
              at: startFrame / MOTION_FPS,
              id,
              name,
              objects: objects.map(({ id, name }) => ({ id, name })),
            }),
          ),
        },
        mode: t.mode,
        sequence: db.sequence,
        versions: t.versions.map((v, i) => {
          const {
            versionId,
            stage,
            revision,
            duration,
            createdAt,
            anchors,
            locator,
            chapters,
            qc,
            feedbackIds,
            reviewRange,
            pilotId,
          } = v
          const { gaps, required } = previewAssessment(t, v)
          return {
            versionId,
            stage,
            revision,
            duration,
            createdAt,
            anchors,
            locator,
            ...history[i],
            gaps,
            required,
            reports: v.assessments?.map(({ role, visual, audio, summary }) => ({
              role,
              visual,
              audio,
              summary,
            })),
            chapters,
            qc,
            feedbackIds,
            reviewRange,
            pilotId,
          }
        }),
        feedback: t.feedback.map(({ claimId: _, ...item }) => item),
        delivery:
          t.deliveries.at(-1)?.versionId === t.versions.at(-1)?.versionId &&
          t.versions.at(-1)?.revision === project.revision
            ? t.deliveries.at(-1)?.status
            : undefined,
      })
    }
    if (name.startsWith('model-')) {
      const o = t.objects?.find(
        (o) => 'model-' + digest([o.id, o.sha256]) + '.mp4' === name,
      )
      if (!o) return stop(404)
      const { blob } = await import('../production/files')
      return this.stream(
        req,
        res,
        blob(ctx.projectPath, o.sha256, true),
        'video/mp4',
        stop,
        o.sha256,
      )
    }
    const v = t.versions.find((v) => v.versionId + '.mp4' === name)
    if (!v) return stop(404)
    return this.stream(
      req,
      res,
      editionPath(ctx, v),
      'video/mp4',
      stop,
      v.sha256,
    )
  }
  private async stream(
    req: IncomingMessage,
    res: ServerResponse,
    path: string,
    type: string,
    stop: (code: number) => void,
    sha256?: string,
  ) {
    if ((await realpath(path).catch(() => null)) !== path) return stop(410)
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW)
    try {
      const stat = await file.stat()
      if (!stat.isFile() || (sha256 && (await portableDigest(path)) !== sha256))
        return stop(410)
      const current = await file.stat()
      if (stat.ctimeMs !== current.ctimeMs || stat.size !== current.size)
        return stop(410)
      const range = parseByteRange(req.headers.range ?? null, stat.size)
      res.setHeader('Accept-Ranges', 'bytes')
      if (range === 'unsatisfiable') {
        res.setHeader('Content-Range', 'bytes */' + stat.size)
        return stop(416)
      }
      const { start, end } = range ?? { start: 0, end: stat.size - 1 }
      if (range)
        res.setHeader(
          'Content-Range',
          'bytes ' + start + '-' + end + '/' + stat.size,
        )
      res.writeHead(range ? 206 : 200, {
        'Content-Type': type,
        'Content-Length': end - start + 1,
      })
      if (req.method === 'HEAD') {
        res.end()
        return
      }
      await pipeline(
        file.createReadStream({ start, end, autoClose: false }),
        res,
      )
    } finally {
      await file.close()
    }
  }
}
import { outsideReviewOperation } from './agent'
