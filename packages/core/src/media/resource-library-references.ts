import { readFileSync } from 'node:fs'
import { dirname, isAbsolute } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'
import { EmperorError } from '../errors'
import { pidIsAlive } from '../util/stable-process-identity'

export interface ResourceProjectUse {
  projectId: string
  projectName: string
  projectPath: string
}

export interface ResourceReferenceChange extends ResourceProjectUse {
  manifestPath: string
  before: readonly string[]
  after: readonly string[]
  restore?: boolean
}

export const upgradeReferences = `
  ALTER TABLE resources ADD COLUMN listed INTEGER NOT NULL DEFAULT 1;
  CREATE TABLE project_references (
    resourceId TEXT NOT NULL, manifestPath TEXT NOT NULL,
    PRIMARY KEY(resourceId, manifestPath)
  );
  CREATE INDEX references_by_manifest ON project_references(manifestPath);
  CREATE TABLE reference_writers (
    resourceId TEXT NOT NULL, token TEXT NOT NULL, pid INTEGER NOT NULL,
    PRIMARY KEY(resourceId, token)
  );
  CREATE TABLE removed_originals (
    id TEXT PRIMARY KEY, extension TEXT NOT NULL
  );
  PRAGMA user_version = 2;
`

export const upgradeVoiceProfiles = `
  CREATE TABLE IF NOT EXISTS voice_profiles (
    resourceId TEXT PRIMARY KEY REFERENCES resources(id),
    originType TEXT NOT NULL DEFAULT 'project_extract',
    language TEXT NOT NULL DEFAULT 'zh',
    styleTags TEXT NOT NULL DEFAULT '[]',
    bindings TEXT NOT NULL DEFAULT '[]'
  );
  PRAGMA user_version = 3;
`

const projectManifest = z.object({
  projectId: z.string(),
  name: z.string(),
  assets: z.array(z.object({ libraryResourceId: z.string().optional() })),
})

function readManifest(manifestPath: string) {
  if (!isAbsolute(manifestPath))
    throw new EmperorError('工程清单需要绝对路径。', 'project_invalid')
  try {
    return projectManifest.parse(JSON.parse(readFileSync(manifestPath, 'utf8')))
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw new EmperorError(
      `无法核对工程中的资源引用：${manifestPath}`,
      'resource_reference_unavailable',
      { cause },
    )
  }
}

export function recordReferences(
  db: DatabaseSync,
  manifest: string,
  resourceIds: Iterable<string>,
) {
  const insert = db.prepare(
    'INSERT OR IGNORE INTO project_references(resourceId,manifestPath) VALUES (?,?)',
  )
  for (const id of resourceIds) insert.run(id, manifest)
}

export function indexManifest(db: DatabaseSync, path: string) {
  const current = readManifest(path)
  if (current)
    recordReferences(
      db,
      path,
      current.assets.flatMap((a) =>
        a.libraryResourceId ? [a.libraryResourceId] : [],
      ),
    )
}

export function referenceManifestPaths(db: DatabaseSync, id: string): string[] {
  return db
    .prepare(
      'SELECT manifestPath FROM project_references WHERE resourceId=? ORDER BY manifestPath',
    )
    .all(id)
    .map((row) => String(row.manifestPath))
}

/** The index identifies which files to check. The durable asset array is
 * authoritative, including after a process crash or external project removal. */
export function readProjectUses(
  db: DatabaseSync,
  id: string,
): ResourceProjectUse[] {
  const uses: ResourceProjectUse[] = []
  for (const path of referenceManifestPaths(db, id)) {
    const current = readManifest(path)
    if (current?.assets.some((asset) => asset.libraryResourceId === id))
      uses.push({
        projectId: current.projectId,
        projectName: current.name,
        projectPath: dirname(path),
      })
  }
  return uses
}

export function assertUnused(db: DatabaseSync, id: string) {
  const removeAbandoned = db.prepare(
    'DELETE FROM reference_writers WHERE token=?',
  )
  const active = db
    .prepare('SELECT token,pid FROM reference_writers WHERE resourceId=?')
    .all(id)
  for (const row of active) {
    if (pidIsAlive(Number(row.pid)))
      throw new EmperorError('工程正在写入该资源的引用。', 'resource_in_use')
    removeAbandoned.run(String(row.token))
  }
  if (readProjectUses(db, id).length)
    throw new EmperorError('已有工程使用这项资源。', 'resource_in_use')
}
