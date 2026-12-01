import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { VideoClip } from './types'
import type { TranscriptSegment } from './analysis/captions'
import { EmperorError } from '../errors'
import { writeJsonAtomic } from '../store/atomic-json'

export { sourceFileFingerprint } from './workspace-inputs'

const filename = 'source-notes.json'
const maxFileBytes = 16 * 1024 * 1024
const maxPageBytes = 32 * 1024
const maxNotes = 4_000
const projectLocks = new Map<string, Promise<unknown>>()
const id = z.string().min(1).max(128)
const timestamp = z.number().finite().min(0).max(86_400)
const fingerprint = z.string().min(1).max(4_500)
const text = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((value) => value.trim().length > 0)
const interval = z.object({ start: timestamp, end: timestamp })
const range = (value: { start: number; end: number }) => value.end > value.start

export const sourceNoteInputSchema = interval
  .extend({
    assetId: z
      .string({ error: '请填写 video_analyze_workspace 返回的完整素材 ID。' })
      .min(1)
      .max(128),
    start: z
      .number({ error: '请填写源素材区间的起点秒数，静态图片填写 0。' })
      .finite()
      .min(0)
      .max(86_400),
    end: z
      .number({ error: '请填写源素材区间的终点秒数，静态图片填写 0。' })
      .finite()
      .min(0)
      .max(86_400),
    provenance: z.enum(['observed', 'user-provided', 'inference'], {
      error:
        '请标明来源：observed（观察）、user-provided（用户原话）或 inference（推断）。',
    }),
    observation: z
      .string({ error: '请用 observation 描述这个区间的具体观察。' })
      .min(1)
      .max(1_000)
      .refine((value) => value.trim().length > 0),
    action: text(500).optional(),
    scene: text(500).optional(),
    userQuote: text(500).optional(),
    properNames: z.array(text(64)).max(24).optional(),
    speechHighlights: z
      .array(
        interval
          .extend({ text: text(500) })
          .strict()
          .refine(range),
      )
      .max(8)
      .optional(),
    retakes: z
      .array(
        interval
          .extend({ assetId: id, relationship: text(300) })
          .strict()
          .refine(range),
      )
      .max(8)
      .optional(),
    evidence: z
      .array(
        z
          .object({
            kind: z.enum(['frame', 'transcript', 'audio']),
            id: z.string().min(1).max(256),
            assetId: id.optional(),
            start: timestamp.optional(),
            end: timestamp.optional(),
          })
          .strict()
          .refine(
            (evidence) =>
              (evidence.end ?? Infinity) >= (evidence.start ?? -Infinity),
          ),
      )
      .max(16)
      .optional(),
  })
  .strict()
  .refine((note) => range(note) || (note.start === 0 && note.end === 0))
  .refine(
    (note) =>
      note.speechHighlights?.every(
        (highlight) => highlight.end > note.start && highlight.start < note.end,
      ) ?? true,
    { message: '原声摘录的时间范围须与这条记录的源素材区间有交集。' },
  )
  .refine(
    (note) => note.provenance !== 'observed' || Boolean(note.evidence?.length),
    {
      path: ['evidence'],
      message:
        'observed 记录须填写 evidence，引用本轮读片或转写回执中的 id 和 kind。',
    },
  )

const writeSchema = sourceNoteInputSchema.safeExtend({
  fingerprint,
  relatedFingerprints: z.record(id, fingerprint).optional(),
})
const noteSchema = writeSchema.safeExtend({
  id: z.string().regex(/^[a-f0-9]{64}$/),
  createdAt: z.string().datetime(),
})
const storeSchema = z
  .object({
    schemaVersion: z.literal(1),
    projectId: id,
    notes: z.array(noteSchema).max(maxNotes),
  })
  .strict()

export type SourceNoteInput = z.input<typeof sourceNoteInputSchema>
export type SourceNoteWrite = z.input<typeof writeSchema>
export type SourceNote = z.infer<typeof noteSchema>
type SourceNotesStore = z.infer<typeof storeSchema>

export const sourceNoteQuerySchema = z
  .object({
    assetId: id.optional(),
    start: timestamp.optional(),
    end: timestamp.optional(),
    limit: z.number().int().min(1).max(24).default(12),
    offset: z.number().int().min(0).max(maxNotes).default(0),
    status: z.enum(['current', 'pendingReview']).optional(),
    provenance: z.enum(['observed', 'user-provided', 'inference']).optional(),
  })
  .strict()
  .refine((query) => (query.end ?? Infinity) > (query.start ?? -Infinity))

export type SourceNoteQuery = z.input<typeof sourceNoteQuerySchema>
export interface SourceNotePendingReview {
  id: string
  assetId: string
  start: number
  end: number
  affectedAssetIds: string[]
}

async function load(
  projectId: string,
  path: string,
): Promise<SourceNotesStore> {
  const file = await open(
    path,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  ).catch((cause: NodeJS.ErrnoException) => {
    if (cause.code === 'ENOENT') return null
    throw cause
  })
  if (!file) return { schemaVersion: 1, projectId, notes: [] }
  try {
    const info = await file.stat()
    if (!info.isFile() || info.size > maxFileBytes)
      throw new TypeError('Invalid source notes file size or type')
    const chunks: Buffer[] = []
    let bytes = 0
    for await (const chunk of file.createReadStream({ autoClose: false })) {
      bytes += chunk.length
      if (bytes > maxFileBytes)
        throw new TypeError('Source notes file exceeds size limit')
      chunks.push(chunk)
    }
    const store = storeSchema.parse(
      JSON.parse(Buffer.concat(chunks, bytes).toString('utf8')),
    )
    if (store.projectId !== projectId)
      throw new TypeError('Source notes project does not match')
    return store
  } catch (cause) {
    if (!(
      cause instanceof SyntaxError ||
      cause instanceof z.ZodError ||
      cause instanceof TypeError
    ))
      throw cause
    throw new EmperorError(
      '无法读取素材识别记录，请检查工程根目录的 source-notes.json。',
      'invalid_source_notes',
    )
  } finally {
    await file.close()
  }
}

export async function saveSourceNotes(
  projectId: string,
  root: string,
  input: readonly SourceNoteWrite[],
): Promise<SourceNote[]> {
  const proposed = z.array(writeSchema).min(1).max(24).parse(input)
  const path = join(await realpath(root), filename)
  const before = projectLocks.get(path) ?? Promise.resolve()
  const operation = before
    .catch(() => {})
    .then(async () => {
      const store = await load(projectId, path)
      const existing = new Map(store.notes.map((note) => [note.id, note]))
      const results = proposed.map((note) => {
        const relatedIds = [
          ...new Set(note.retakes?.map((retake) => retake.assetId)),
        ]
          .filter((assetId) => assetId !== note.assetId)
          .sort()
        const relatedEntries = relatedIds.map((assetId) => {
          const related = note.relatedFingerprints
          const signature =
            related && Object.hasOwn(related, assetId)
              ? related[assetId]
              : undefined
          if (!signature)
            throw new EmperorError(
              '重录关系涉及的源素材缺少已核验的文件指纹。',
              'source_note_asset_unavailable',
            )
          return [assetId, signature] as const
        })
        const normalized = {
          ...note,
          relatedFingerprints: relatedEntries.length
            ? Object.fromEntries(relatedEntries)
            : undefined,
        }
        const id = createHash('sha256')
          .update(JSON.stringify(normalized))
          .digest('hex')
        const stored = existing.get(id)
        if (stored) return stored
        const record = {
          ...normalized,
          id,
          createdAt: new Date().toISOString(),
        }
        existing.set(id, record)
        return record
      })
      if (existing.size !== store.notes.length) {
        const data = { ...store, notes: [...existing.values()] }
        if (
          existing.size > maxNotes ||
          Buffer.byteLength(JSON.stringify(data, null, 2)) + 1 > maxFileBytes
        ) {
          throw new EmperorError(
            '这个工程的素材识别记录已达到存储上限。',
            'source_notes_limit',
          )
        }
        await writeJsonAtomic(path, data, { mode: 0o600 })
      }
      return results
    })
  projectLocks.set(path, operation)
  try {
    return await operation
  } finally {
    if (projectLocks.get(path) === operation) projectLocks.delete(path)
  }
}

function captionContainsTerm(caption: string, term: string): boolean {
  const name = term.normalize('NFKC').toLowerCase()
  for (
    let i = caption.indexOf(name);
    i >= 0;
    i = caption.indexOf(name, i + 1)
  ) {
    const insideLeft =
      /^[a-z0-9]/.test(name) && /[a-z0-9]/.test(caption[i - 1] ?? '')
    const insideRight =
      /[a-z0-9]$/.test(name) && /[a-z0-9]/.test(caption[i + name.length] ?? '')
    if (!insideLeft && !insideRight) return true
  }
  return false
}

export async function captionTermChecks(
  projectId: string,
  root: string,
  fingerprints: Readonly<Record<string, string>>,
  clips: readonly VideoClip[],
  cues: readonly TranscriptSegment[],
) {
  const store = await load(projectId, join(await realpath(root), filename))
  const checks: {
    term: string
    assetId: string
    start: number
    end: number
  }[] = []
  const seen = new Set<string>()
  for (const note of store.notes) {
    if (
      note.provenance === 'inference' ||
      affectedAssets(note, fingerprints).length
    )
      continue
    const text = [
      note.observation,
      note.userQuote,
      ...(note.speechHighlights ?? []).map((s) => s.text),
    ]
      .filter(Boolean)
      .join(' ')
    // Older notes have no glossary field. Recover explicit quoted names and alphanumeric model names.
    const names = new Set([
      ...(note.properNames ?? []),
      ...Array.from(
        text.matchAll(/[「“《]([^」”》\n]{2,32})[」”》]/gu),
        (m) => m[1]!,
      ),
      ...Array.from(
        text.matchAll(
          /(?<![A-Za-z0-9])(?:[0-9]+[A-Za-z][A-Za-z0-9.-]*|[A-Za-z][A-Za-z0-9.-]*[0-9][A-Za-z0-9.-]*)(?![A-Za-z0-9])/gu,
        ),
        (m) => m[0],
      ),
    ])
    if (!names.size) continue
    for (const clip of clips) {
      if (clip.assetId !== note.assetId) continue
      const from = Math.max(clip.sourceIn, note.start),
        to = Math.min(clip.sourceOut, note.end)
      if (from >= to) continue
      const start = clip.timelineStart + (from - clip.sourceIn) / clip.speed
      const end = clip.timelineStart + (to - clip.sourceIn) / clip.speed
      const actual = cues
        .filter((cue) => cue.start < end && cue.end > start)
        .map((c) => c.text)
        .join('')
        .normalize('NFKC')
        .toLowerCase()
      for (const term of names) {
        const key = JSON.stringify([clip.id, start, end, term])
        if (!captionContainsTerm(actual, term) && !seen.has(key)) {
          checks.push({ term, assetId: clip.assetId, start, end })
          seen.add(key)
        }
      }
    }
  }
  return {
    count: checks.length,
    items: checks.slice(0, 80),
    ...(checks.length
      ? { instruction: '对照原声和素材记录复核这些时间的专名拼写。' }
      : {}),
  }
}

export async function readSourceNotes(
  projectId: string,
  root: string,
  fingerprints: Readonly<Record<string, string>>,
  input: SourceNoteQuery = {},
): Promise<{
  notes: SourceNote[]
  pendingReview: SourceNotePendingReview[]
  hasMore: boolean
  nextOffset?: number
}> {
  const query = sourceNoteQuerySchema.parse(input)
  const store = await load(projectId, join(await realpath(root), filename))
  const matching = store.notes
    .filter(
      (note) =>
        (query.assetId === undefined || note.assetId === query.assetId) &&
        (query.provenance === undefined ||
          note.provenance === query.provenance) &&
        (query.start === undefined ||
          (note.start === note.end
            ? note.end >= query.start
            : note.end > query.start)) &&
        (query.end === undefined || note.start < query.end),
    )
    .sort(
      (a, b) =>
        a.assetId.localeCompare(b.assetId) ||
        a.start - b.start ||
        a.end - b.end,
    )
    .map((note) => ({
      note,
      affectedAssetIds: affectedAssets(note, fingerprints),
    }))
    .filter(
      ({ affectedAssetIds }) =>
        query.status === undefined ||
        (affectedAssetIds.length === 0
          ? query.status === 'current'
          : query.status === 'pendingReview'),
    )
  const notes: SourceNote[] = []
  const pendingReview: SourceNotePendingReview[] = []
  let offset = query.offset
  let bytes = 0
  for (const { note, affectedAssetIds } of matching.slice(
    query.offset,
    query.offset + query.limit,
  )) {
    const pending = {
      id: note.id,
      assetId: note.assetId,
      start: note.start,
      end: note.end,
      affectedAssetIds,
    }
    const size = Buffer.byteLength(
      JSON.stringify(affectedAssetIds.length ? pending : note),
    )
    if (offset > query.offset && bytes + size > maxPageBytes) break
    bytes += size
    offset++
    if (affectedAssetIds.length) pendingReview.push(pending)
    else notes.push(note)
  }
  const hasMore = offset < matching.length
  return {
    notes,
    pendingReview,
    hasMore,
    nextOffset: hasMore ? offset : undefined,
  }
}

function affectedAssets(
  note: SourceNote,
  fingerprints: Readonly<Record<string, string>>,
): string[] {
  const recorded = {
    ...note.relatedFingerprints,
    [note.assetId]: note.fingerprint,
  }
  return Object.keys(recorded).filter(
    (assetId) =>
      !Object.hasOwn(fingerprints, assetId) ||
      fingerprints[assetId] !== recorded[assetId],
  )
}

export async function currentObservedSourceIds(
  projectId: string,
  root: string,
  fingerprints: Readonly<Record<string, string>>,
): Promise<Set<string>> {
  const store = await load(projectId, join(await realpath(root), filename))
  return new Set(
    store.notes
      .filter(
        (note) =>
          note.provenance === 'observed' &&
          affectedAssets(note, fingerprints).length === 0,
      )
      .map((note) => note.assetId),
  )
}
