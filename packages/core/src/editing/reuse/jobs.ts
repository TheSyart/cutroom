import {
  ensureActivity,
  mark,
  readActivity,
  reconcileActivity,
} from './activity'
import { database } from './index'
import type { DatabaseSync } from 'node:sqlite'
import type { VideoProject } from '../types'
import type { MotionScene } from '../motion-schema'
import { hash, recipes } from './recipe'
import { extract } from './extract'
import { publishVerified } from './publish'
import { recordOutcome } from './history'
import type { Entry, Ref } from './contracts'
import { ToolError } from '../../harness/tools/definition'
import { randomUUID } from 'node:crypto'
import { validatePackage } from './package'
export function enabled(name: 'discover' | 'audition' | 'capture' | 'publish') {
  const value = process.env['CUTROOM_REUSE_' + name.toUpperCase()]
  return name === 'publish'
    ? value === undefined || value === '1'
    : value !== '0'
}
function ledger<T>(root: string, run: (db: DatabaseSync) => T) {
  return database(root, 'ledger', (db) => {
    db.exec(`CREATE TABLE IF NOT EXISTS jobs(
 id TEXT PRIMARY KEY,owner TEXT,scene TEXT,version TEXT,payload TEXT,state TEXT,
 sha TEXT,proof TEXT,lease TEXT,untilMs INTEGER DEFAULT 0,attempt INTEGER DEFAULT 0,
 previous TEXT, candidate TEXT);
 CREATE TABLE IF NOT EXISTS usage(owner TEXT,version TEXT,used INTEGER,PRIMARY KEY(owner,version));
 CREATE TABLE IF NOT EXISTS log(id TEXT,state TEXT,at INTEGER);`)
    ensureActivity(db)
    return run(db)
  })
}
export const ownerId = (project: VideoProject) => hash(project.projectId)
export function enqueueAccepted(
  root: string,
  project: VideoProject,
  s: MotionScene,
) {
  if (!enabled('capture')) return
  return ledger(root, (db) => enqueue(db, ownerId(project), s))
}
function enqueue(db: DatabaseSync, owner: string, s: MotionScene) {
  const jobId = hash(JSON.stringify([owner, s, 'v2']))
  const item = extract(s)
  if (item.status === 'adopted' || item.status === 'preset')
    recordOutcome(db, owner, recipes.get(item.id)!.version, true)
  db.prepare(
    'INSERT OR IGNORE INTO jobs(id,owner,scene,version,payload,state) VALUES(?,?,?,?,?,?)',
  ).run(
    jobId,
    owner,
    hash(s.id),
    item.status === 'candidate' ? item.version : jobId,
    item.status === 'candidate' ? JSON.stringify(item.p) : null,
    item.status,
  )
  db.prepare(
    "UPDATE jobs SET state=previous,previous=NULL WHERE id=? AND state='superseded'",
  ).run(jobId)
  return jobId
}
export function capture(root: string | undefined, project: VideoProject) {
  if (!root || !enabled('capture')) return
  try {
    const owner = ownerId(project)
    ledger(root, (db) => {
      db.exec('BEGIN IMMEDIATE')
      db.prepare('UPDATE usage SET used=0 WHERE owner=?').run(owner)
      reconcileActivity(db, owner, project)
      const ids = new Set(
        (project.motionScenes ?? []).map((s) => enqueue(db, owner, s)),
      )
      for (const row of db
        .prepare(
          "SELECT id FROM jobs WHERE owner=? AND state IN ('candidate','waiting','retry','rendering')",
        )
        .all(owner)) {
        if (!ids.has(String(row.id)))
          db.prepare(
            "UPDATE jobs SET previous=CASE WHEN state='rendering' THEN 'candidate' ELSE state END,state='superseded',lease=NULL,untilMs=0 WHERE id=?",
          ).run(row.id!)
      }
      db.exec('COMMIT')
    })
  } catch {
    /* A failed projection is reconciled on the next accepted snapshot. */
  }
}
export function recordVisit(
  root: string,
  owner: string,
  refs: Ref[],
  event: 'shown' | 'inspected' | 'collected',
) {
  if (!enabled('capture') || !refs.length) return
  try {
    ledger(root, (db) => {
      db.exec('BEGIN IMMEDIATE')
      for (const ref of refs) mark(db, owner, ref, event)
      db.exec('COMMIT')
    })
  } catch {
    /* A read remains usable on a read-only volume. */
  }
}
export function usage(
  root: string,
  subject: string | VideoProject,
  id?: string,
) {
  const owner = typeof subject === 'string' ? subject : ownerId(subject)
  const saved =
    typeof subject === 'string' || !enabled('capture') ? undefined : subject
  return ledger(root, (db) => readActivity(db, owner, id, saved))
}
export function delivered(root: string, project: VideoProject) {
  if (!enabled('capture')) return []
  return ledger(root, (db) => {
    db.exec('BEGIN IMMEDIATE')
    const used = reconcileActivity(db, ownerId(project), project, true)
    db.exec('COMMIT')
    return used
  })
}
export function shown(root: string, owner: string, version: string) {
  ledger(root, (db) =>
    db.prepare('INSERT OR IGNORE INTO usage VALUES(?,?,0)').run(owner, version),
  )
}
export function history(root: string) {
  const data = new Map<string, { used: number; shown: number }>()
  try {
    ledger(root, (db) => {
      for (const row of db
        .prepare(
          'SELECT version,SUM(used) AS used,COUNT(*) AS shown FROM usage GROUP BY version',
        )
        .all())
        data.set(String(row.version), {
          used: Number(row.used),
          shown: Number(row.shown),
        })
    })
  } catch {
    /* optional */
  }
  return data
}
export function status(
  root: string,
  owner: string,
  id?: string,
  pending = false,
) {
  return ledger(root, (db) =>
    db
      .prepare(
        pending
          ? "SELECT id,untilMs FROM jobs WHERE owner=? AND (? IS NULL OR id=?) AND state IN ('candidate','rendering','retry') ORDER BY untilMs,rowid LIMIT 1"
          : 'SELECT id,state,version,sha,candidate,attempt,untilMs FROM jobs WHERE owner=? AND (? IS NULL OR id=?) ORDER BY rowid DESC LIMIT 50',
      )
      .all(owner, id ?? null, id ?? null),
  )
}
export function transition(
  root: string,
  owner: string,
  id: string,
  mode: 'retry' | 'restore' | 'withdraw',
) {
  return ledger(root, (db) => {
    db.exec('BEGIN IMMEDIATE')
    const job = db
      .prepare('SELECT * FROM jobs WHERE id=? AND owner=?')
      .get(id, owner)
    if (!job) throw new ToolError('该归档不属于当前工程。', 'rights_blocked')
    const state =
      mode === 'withdraw'
        ? 'withdrawn'
        : mode === 'restore' && job.state === 'withdrawn'
          ? String(job.previous)
          : mode === 'retry' && ['retry', 'failed'].includes(String(job.state))
            ? 'candidate'
            : ''
    if (!state || state === 'rendering')
      throw new ToolError('无法执行该状态转换。', 'stale_revision')
    db.prepare(
      "UPDATE jobs SET state=?,previous=CASE WHEN state='withdrawn' THEN previous WHEN state='rendering' THEN 'candidate' ELSE state END,lease=NULL,untilMs=0,attempt=0 WHERE id=? AND owner=? AND state=?",
    ).run(state, id, owner, job.state!)
    db.prepare('INSERT INTO log VALUES(?,?,?)').run(id, state, Date.now())
    db.exec('COMMIT')
    return { jobId: id, state }
  })
}
export async function work(
  root: string,
  owner: string,
  id: string,
  render: (
    pack: ReturnType<typeof validatePackage>['p'],
  ) => Promise<{ candidateId: string; resourceId: string }>,
) {
  const lease = randomUUID(),
    now = Date.now()
  const job = ledger(root, (db) =>
    db
      .prepare(
        "UPDATE jobs SET lease=?,untilMs=?,state='rendering' WHERE id=? AND owner=? AND state IN ('candidate','retry','rendering') AND untilMs<=? RETURNING *",
      )
      .get(lease, now + 900000, id, owner, now),
  )
  if (!job) return
  try {
    const pack = validatePackage(JSON.parse(String(job.payload)))
    if (pack.version !== job.version) throw Error('stale_package')
    const result = await render(pack.p)
    ledger(root, (db) =>
      db
        .prepare(
          "UPDATE jobs SET state='waiting',candidate=?,sha=?,lease=NULL,untilMs=0 WHERE id=? AND lease=?",
        )
        .run(result.candidateId, result.resourceId, id, lease),
    )
  } catch (e) {
    const n = Number(job.attempt)
    ledger(root, (db) =>
      db
        .prepare(
          'UPDATE jobs SET state=?,lease=NULL,attempt=attempt+1,untilMs=? WHERE id=? AND lease=?',
        )
        .run(
          n >= 3 ? 'failed' : 'retry',
          Date.now() + ([1, 5, 30][n] ?? 0) * 60000,
          id,
          lease,
        ),
    )
    throw e
  }
}
export function candidateVersion(
  root: string,
  owner: string,
  candidate: string,
) {
  return ledger(
    root,
    (db) =>
      db
        .prepare(
          'SELECT version FROM jobs WHERE owner=? AND candidate=? LIMIT 1',
        )
        .get(owner, candidate)?.version,
  )
}
export function acceptProof(
  root: string,
  owner: string,
  candidate: string,
  sha: string,
  proof: unknown,
) {
  return ledger(root, (db) => {
    db.exec('BEGIN IMMEDIATE')
    const rows = db
      .prepare(
        "SELECT * FROM jobs WHERE owner=? AND state IN ('waiting','verified','published') AND candidate=? AND sha=?",
      )
      .all(owner, candidate, sha)
    if (!rows.length)
      throw new ToolError('试样已失效或已撤回。', 'stale_revision')
    const state = enabled('publish') ? 'published' : 'verified'
    for (const job of rows) {
      try {
        publishVerified(
          JSON.parse(String(job.payload)),
          String(job.version),
          sha,
          proof,
          owner,
        )
      } catch (e) {
        if (!(
          e instanceof Error &&
          e.message === 'quality_gate' &&
          job.state === 'waiting'
        ))
          throw e
        db.prepare(
          "UPDATE jobs SET state='needs_revision',proof=? WHERE id=? AND state='waiting'",
        ).run(JSON.stringify(proof), job.id!)
        db.exec('COMMIT')
        return { state: 'needs_revision', version: job.version }
      }
      db.prepare(
        "UPDATE jobs SET state=?,proof=? WHERE id=? AND state='waiting'",
      ).run(state, JSON.stringify(proof), job.id!)
    }
    const version = String(rows[0]!.version)
    mark(
      db,
      owner,
      { id: version, version, kind: 'native', scope: 'personal' },
      'collected',
    )
    db.exec('COMMIT')
    return { state, version: rows[0]!.version }
  })
}
export function packages(root: string) {
  if (!enabled('publish')) return []
  return ledger(root, (db) =>
    db
      .prepare(
        "SELECT * FROM jobs WHERE state IN ('verified','published') ORDER BY id",
      )
      .all()
      .flatMap((row) => {
        try {
          return [
            publishVerified(
              JSON.parse(String(row.payload)),
              String(row.version),
              String(row.sha),
              JSON.parse(String(row.proof)),
              String(row.owner),
            ),
          ]
        } catch {
          return []
        }
      }),
  )
}
export function published(root: string): Entry[] {
  return packages(root).map((p) => {
    const id = validatePackage(p).version
    return {
      ref: { kind: 'native', scope: 'personal', id, version: id },
      engine: 'native',
      editable: true,
      familyId: id,
      label: '可替换主体动效 ' + id.slice(0, 6),
      terms: '图片 文字 替换 主体',
      actions: p.parts
        .map((x) =>
          [
            x.translation ? '位移' : '',
            x.rotationDegrees ? '旋转' : '',
            x.scale ? '缩放' : '',
            x.opacity ? '淡入' : '',
          ].join(' '),
        )
        .join(' '),
      access: 'ready',
    }
  })
}
