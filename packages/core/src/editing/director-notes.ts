import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, realpath } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { z } from 'zod'
import { withPersistenceLock } from '../store/persistence/io'
import { writeJsonAtomic } from '../store/atomic-json'
import { PROJECT_PRIVATE_DIR } from './project-layout'

export const DIRECTOR_NOTES_FILE = `${PROJECT_PRIVATE_DIR}/director-notes.json`
const MAX_NOTES = 60

export const directorNoteEntrySchema = z
  .object({
    id: z.string().min(1).max(64),
    author: z.string().trim().min(1).max(120),
    source: z.enum(['in_app', 'external_mcp', 'user']),
    summary: z.string().trim().min(1).max(600),
    nextFocus: z.string().trim().min(1).max(400).optional(),
    revision: z.number().int().nonnegative().optional(),
    createdAt: z.string().min(1).max(64),
  })
  .strict()

export const directorNotesDocumentSchema = z
  .object({
    schemaVersion: z.literal(1),
    updatedAt: z.string().max(64),
    goal: z.string().trim().max(400).optional(),
    styleDirective: z.string().trim().max(400).optional(),
    notes: z.array(directorNoteEntrySchema).max(MAX_NOTES),
  })
  .strict()

export type DirectorNoteEntry = z.infer<typeof directorNoteEntrySchema>
export type DirectorNotesDocument = z.infer<typeof directorNotesDocumentSchema>

export function emptyDirectorNotes(): DirectorNotesDocument {
  return {
    schemaVersion: 1,
    updatedAt: '',
    notes: [],
  }
}

async function resolveContainedNotesPath(
  projectPath: string,
): Promise<string | null> {
  const canonicalRoot = await realpath(projectPath).catch(() => null)
  if (!canonicalRoot) return null
  const target = resolve(canonicalRoot, DIRECTOR_NOTES_FILE)
  const rel = relative(canonicalRoot, target)
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`)) return null
  return target
}

export async function readDirectorNotes(
  projectPath: string,
): Promise<DirectorNotesDocument> {
  const file = await resolveContainedNotesPath(projectPath)
  if (!file) return emptyDirectorNotes()
  try {
    const info = await lstat(file)
    if (info.isSymbolicLink() || !info.isFile()) return emptyDirectorNotes()
    if ((await realpath(file)) !== file) return emptyDirectorNotes()
    const parsed = directorNotesDocumentSchema.safeParse(
      JSON.parse(await readFile(file, 'utf8')),
    )
    return parsed.success ? parsed.data : emptyDirectorNotes()
  } catch {
    return emptyDirectorNotes()
  }
}

export async function appendDirectorNote(
  projectPath: string,
  input: {
    author: string
    source: 'in_app' | 'external_mcp' | 'user'
    summary: string
    nextFocus?: string
    revision?: number
    goal?: string
    styleDirective?: string
  },
): Promise<{ document: DirectorNotesDocument; entry: DirectorNoteEntry }> {
  const canonicalRoot = await realpath(projectPath)
  const privateDir = resolve(canonicalRoot, PROJECT_PRIVATE_DIR)
  await mkdir(privateDir, { recursive: true, mode: 0o700 })
  if ((await realpath(privateDir)) !== privateDir)
    throw new Error('工程备注目录无效。')
  const file = resolve(canonicalRoot, DIRECTOR_NOTES_FILE)
  return withPersistenceLock(file, async () => {
    const current = await readDirectorNotes(canonicalRoot)
    const now = new Date().toISOString()
    const entry: DirectorNoteEntry = directorNoteEntrySchema.parse({
      id: randomUUID(),
      author: input.author.trim() || 'Cutroom Agent',
      source: input.source,
      summary: input.summary.trim(),
      ...(input.nextFocus?.trim() ? { nextFocus: input.nextFocus.trim() } : {}),
      ...(input.revision !== undefined ? { revision: input.revision } : {}),
      createdAt: now,
    })
    const notes = [...current.notes, entry].slice(-MAX_NOTES)
    const document: DirectorNotesDocument = directorNotesDocumentSchema.parse({
      schemaVersion: 1,
      updatedAt: now,
      ...(input.goal !== undefined
        ? input.goal.trim()
          ? { goal: input.goal.trim() }
          : {}
        : current.goal
          ? { goal: current.goal }
          : {}),
      ...(input.styleDirective !== undefined
        ? input.styleDirective.trim()
          ? { styleDirective: input.styleDirective.trim() }
          : {}
        : current.styleDirective
          ? { styleDirective: current.styleDirective }
          : {}),
      notes,
    })
    // Serialize the read/compare/write so concurrent retries return the same receipt.
    const last = current.notes.at(-1)
    if (
      last &&
      last.author === entry.author &&
      last.source === entry.source &&
      last.revision === entry.revision &&
      last.summary === entry.summary &&
      last.nextFocus === entry.nextFocus &&
      current.goal === document.goal &&
      current.styleDirective === document.styleDirective
    )
      return { document: current, entry: last }
    await writeJsonAtomic(file, document, {
      mode: 0o600,
    })
    return { document, entry }
  })
}

export function formatDirectorNotesSummary(
  doc: DirectorNotesDocument,
  maxNotes = 3,
): string | undefined {
  const parts: string[] = []
  if (doc.goal) parts.push(`Goal: ${doc.goal}`)
  if (doc.styleDirective) parts.push(`Style: ${doc.styleDirective}`)
  const recent = doc.notes.slice(-maxNotes)
  for (const note of recent) {
    const rev = note.revision !== undefined ? ` (r${note.revision})` : ''
    const next = note.nextFocus ? ` | Next: ${note.nextFocus}` : ''
    parts.push(`[${note.author}${rev}] ${note.summary}${next}`)
  }
  if (!parts.length) return undefined
  return parts.join('\n').slice(0, 900)
}
