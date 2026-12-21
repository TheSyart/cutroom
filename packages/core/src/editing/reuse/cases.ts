import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { mkdir, realpath, rename, rm } from 'node:fs/promises'
import { z } from 'zod'
import { verifyProof, type OriginalProof } from '../../media/resource-proof'
import { ToolError } from '../../harness/tools/definition'
import { blob } from '../production/files'
import { runMedia, streamInput } from '../analysis/media-process'
import { findExecutable } from '../analysis/paths'
import { portableDigest } from '../project-layout'
import { pilotSource } from '../review/objects-source'
import type { Context } from '../review/task-schema'
import type { VideoProject } from '../types'
import { database, catalogEntries } from './index'
import { hash } from './recipe'
import { enabled, ownerId, recordVisit } from './jobs'
import { reference, type Ref, type Entry } from './contracts'

const sha = z.string().regex(/^[0-9a-f]{64}$/)
const id = z.string().regex(/^case-[0-9a-f]{64}$/)
import { caseNote } from './case-note'
const cardSchema = caseNote.extend({
  approval: z.enum(['creator', 'independent']),
  references: z.array(reference).max(8),
  sourceVersion: sha,
  renderDigest: sha,
  previewDigest: sha,
  sourceId: z.string().min(1).max(128).optional(),
  pilotId: z.string().min(1).max(128).optional(),
  durationMs: z.number().int().positive(),
})
type Card = z.infer<typeof cardSchema>
type Note = z.infer<typeof caseNote>

function shelf<T>(
  root: string,
  fn: (db: import('node:sqlite').DatabaseSync) => T,
) {
  return database(root, 'ledger', (db) => {
    db.exec(
      'CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,owner TEXT,version TEXT,card TEXT,listed INTEGER DEFAULT 1)',
    )
    return fn(db)
  })
}

const caseId = (card: Card) => 'case-' + hash(card.renderDigest)
const versionOf = (card: Card) => hash(JSON.stringify(card))
const row = (value: Record<string, unknown>) => {
  const card = cardSchema.parse(JSON.parse(String(value.card)))
  if (caseId(card) !== value.id || versionOf(card) !== value.version)
    throw new ToolError('案例版本已变化。', 'stale_revision')
  return { card, owner: String(value.owner), listed: !!value.listed }
}
function entry(c: Card, owner: string, project?: VideoProject): Entry {
  const bound =
    project &&
    owner === ownerId(project) &&
    project.production?.pilots.find(
      (p) =>
        p.id === c.pilotId &&
        p.version === c.sourceVersion &&
        p.sha256 === c.renderDigest &&
        p.sourceId === c.sourceId,
    )
  const related = c.references.map((ref) =>
    catalogEntries.find((e) => e.ref.id === ref.id && e.ref.kind === ref.kind),
  )
  const links = related.flatMap((r) =>
    r ? [r.ref.id, r.label, ...(r.tags ?? [])] : [],
  )
  const ref: Ref = {
    kind: 'case',
    scope: 'personal',
    id: caseId(c),
    version: versionOf(c),
  }
  return {
    ref,
    familyId: ref.id,
    engine: 'case',
    label: c.title,
    desc: c.lesson,
    purpose: c.purpose,
    medium: c.medium,
    technique: c.technique,
    tags: links,
    actions: c.lesson,
    terms: [c.medium, c.purpose, c.technique, c.lesson, ...links].join(' '),
    editable: !!bound,
    durationMs: c.durationMs,
    access: 'reference_only',
    caseStudy: {
      approval: c.approval,
      sourceVersion: c.sourceVersion,
      references: c.references,
      ...(bound
        ? {
            pilotId: bound.id,
            sourceId: bound.sourceId,
            currentlyPlaced:
              !!bound.clipId &&
              project.clips.some(
                (clip) =>
                  clip.id === bound.clipId &&
                  clip.assetId === 'take-' + bound.sha256,
              ),
          }
        : {}),
    },
  }
}
export function listCases(
  root: string,
  project?: VideoProject,
  includeHidden = false,
) {
  if (!enabled('publish')) return []
  return shelf(root, (db) =>
    db
      .prepare('SELECT * FROM cases WHERE listed=1 OR ?=1 ORDER BY rowid DESC')
      .all(Number(includeHidden))
      .flatMap((value) => {
        try {
          const c = row(value)
          return [{ ...entry(c.card, c.owner, project), listed: c.listed }]
        } catch {
          return []
        }
      }),
  )
}
function lookup(root: string, ref: Ref, allowHidden = false) {
  const item = shelf(root, (db) =>
    db
      .prepare('SELECT * FROM cases WHERE id=? AND version=?')
      .get(id.parse(ref.id), sha.parse(ref.version)),
  )
  if (
    !item ||
    ref.kind !== 'case' ||
    ref.scope !== 'personal' ||
    (!allowHidden && (!item.listed || !enabled('publish')))
  )
    throw new ToolError('案例已移除或更新。', 'stale_revision')
  return row(item)
}
export function setCaseListed(
  root: string,
  ref: Ref,
  listed: boolean,
  project?: VideoProject,
) {
  const current = lookup(root, ref, true)
  if (project && current.owner !== ownerId(project))
    throw new ToolError('只能修改本工程收纳的案例。', 'rights_blocked')
  shelf(root, (db) =>
    db
      .prepare('UPDATE cases SET listed=? WHERE id=? AND version=?')
      .run(Number(listed), ref.id, ref.version),
  )
  return { ref, listed }
}
export async function casePreview(root: string, ref: Ref) {
  const { card } = lookup(root, ref)
  const file = join(await realpath(root), 'cases', card.previewDigest + '.mp4')
  if (
    (await realpath(file)) !== file ||
    (await portableDigest(file)) !== card.previewDigest
  )
    throw new ToolError('案例预览已变化。', 'resource_review_stale')
  lookup(root, ref)
  return file
}

async function save(
  root: string,
  owner: string,
  source: string,
  card: Omit<Card, 'previewDigest'>,
  ffmpeg: string,
  signal?: AbortSignal,
) {
  if (!enabled('capture') || !enabled('publish'))
    throw new ToolError('案例收纳已暂停。', 'rights_blocked')
  const existing = shelf(root, (db) =>
    db
      .prepare('SELECT * FROM cases WHERE id=?')
      .get('case-' + hash(card.renderDigest)),
  )
  if (existing) {
    const match = row(existing)
    // Never unhide an intentionally shelved case on an automatic retry.
    if (!match.listed)
      throw new ToolError('该案例已由创作者移除。', 'rights_blocked')
    const found = entry(match.card, match.owner)
    await casePreview(root, found.ref)
    recordVisit(root, owner, [found.ref], 'collected')
    return found.ref
  }
  const dir = join(root, 'cases')
  await mkdir(dir, { mode: 0o700, recursive: true })
  const tmp = join(dir, randomUUID() + '.mp4')
  try {
    // A reviewed reference carries a muted, metadata-free viewing proxy only.
    // All source files, recordings, task evidence and project paths stay local.
    await runMedia(
      ffmpeg,
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-nostdin',
        ...streamInput(source),
        '-map',
        '0:v:0',
        '-an',
        '-sn',
        '-dn',
        '-map_metadata',
        '-1',
        '-map_chapters',
        '-1',
        '-vf',
        "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-preset',
        'fast',
        '-threads',
        '3',
        '-crf',
        '17',
        '-movflags',
        '+faststart',
        tmp,
      ],
      { signal, timeoutMs: 900000 },
    )
    if ((await portableDigest(source)) !== card.renderDigest)
      throw new ToolError('试拍已变化。', 'stale_revision')
    const parsed = cardSchema.parse({
      ...card,
      previewDigest: await portableDigest(tmp),
    })
    const key = caseId(parsed)
    signal?.throwIfAborted()
    await rename(tmp, join(dir, parsed.previewDigest + '.mp4'))
    const stored = shelf(root, (db) => {
      db.prepare(
        'INSERT OR IGNORE INTO cases(id,owner,version,card) VALUES (?,?,?,?)',
      ).run(key, owner, versionOf(parsed), JSON.stringify(parsed))
      return row(db.prepare('SELECT * FROM cases WHERE id=?').get(key)!)
    })
    if (!stored.listed) throw new ToolError('该案例已移除。', 'rights_blocked')
    const ref = entry(stored.card, stored.owner).ref
    recordVisit(root, owner, [ref], 'collected')
    return ref
  } finally {
    await rm(tmp, { force: true })
  }
}
function tool(ffmpeg?: string) {
  const binary = ffmpeg ?? findExecutable('ffmpeg')
  if (!binary)
    throw new ToolError('需要 FFmpeg 制作无声案例预览。', 'ffmpeg_missing')
  return binary
}
function safeRefs(refs: Ref[]) {
  return refs.filter(
    (r) =>
      r.scope === 'builtin' &&
      catalogEntries.some(
        (e) =>
          e.ref.kind === r.kind &&
          e.ref.id === r.id &&
          e.ref.version === r.version,
      ),
  )
}
export async function collectCase(
  root: string,
  ctx: Context,
  pilotId: string,
  proof: OriginalProof,
  note: Note,
  signal?: AbortSignal,
  ffmpeg?: string,
) {
  const { pilot, dependency } = await pilotSource(ctx, pilotId)
  const checked = verifyProof(proof, pilot.sha256, dependency)
  if (
    ctx.readOnlyReason ||
    checked.projectId !== ctx.project.projectId ||
    !checked.receipt.kinds.includes('video') ||
    checked.self.evidence === checked.other.evidence
  )
    throw new ToolError('需要同一试片的独立复核。', 'resource_review_required')
  return save(
    root,
    ownerId(ctx.project),
    blob(ctx.projectPath, pilot.sha256, true),
    {
      ...caseNote.parse(note),
      approval: 'independent',
      references: safeRefs(pilot.references ?? []),
      sourceVersion: pilot.version,
      sourceId: pilot.sourceId,
      pilotId,
      renderDigest: pilot.sha256,
      durationMs: Math.round(pilot.duration * 1000),
    },
    tool(ffmpeg),
    signal,
  )
}

// Local import for an excerpt explicitly selected by its creator. Never
// registered as an Agent tool, project operation or review shortcut.
export async function importCreatorExcerpt(
  root: string,
  file: string,
  input: Note & {
    references: Ref[]
    sourceVersion: string
    renderDigest: string
    durationMs: number
  },
  ffmpeg?: string,
) {
  const card = cardSchema.omit({ previewDigest: true }).parse({
    ...input,
    references: safeRefs(input.references),
    approval: 'creator',
  })
  if ((await portableDigest(file)) !== card.renderDigest)
    throw new ToolError('选定的片段已变化。', 'stale_revision')
  return save(root, 'local-creator', file, card, tool(ffmpeg))
}
