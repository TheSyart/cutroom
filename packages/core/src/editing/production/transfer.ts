import { z } from 'zod'
import { dirname, join } from 'node:path'
import { realpath } from 'node:fs/promises'
import { active, fail, loadTasks, own } from '../review/tasks'
import type { VideoProjectResult } from '../types'
import {
  createProjectArchive,
  verifyProjectArchive,
  restoreProjectArchive,
} from './archive'

const name = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[^./\\:\p{Cc}][^/\\:\p{Cc}]*$/u)
const revision = z.number().int().nonnegative()
const fingerprint = z.string().regex(/^[a-f0-9]{64}$/)
export const transferAction = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('pack'),
    destination: name,
    expectedRevision: revision,
  }),
  z.strictObject({ kind: z.literal('verify'), archive: name }),
  z.strictObject({
    kind: z.literal('copy'),
    archive: name,
    sha256: fingerprint,
    destination: name,
  }),
  z.strictObject({
    kind: z.literal('migrate'),
    archive: name,
    sha256: fingerprint,
    destination: name,
    expectedRevision: revision,
    confirmProjectId: z.string().min(1),
  }),
])
// An MCP binding can only collect this project and restore its own verified
// package beside it. Importing an unrelated package needs a separate binding.
export async function transfer(
  ctx: VideoProjectResult,
  a: z.infer<typeof transferAction>,
  signal?: AbortSignal,
  origin: 'bound' | 'desktop' = 'bound',
) {
  if (ctx.readOnlyReason && a.kind !== 'verify') fail(ctx.readOnlyReason)
  if ('expectedRevision' in a && a.expectedRevision !== ctx.project.revision)
    fail('请重新读取工程。', 'revision_conflict')
  const parent = dirname(ctx.projectPath)
  if (a.kind === 'pack')
    return createProjectArchive(ctx, join(parent, a.destination), signal)
  const path = join(parent, a.archive)
  if ((await realpath(path)) !== path) fail('不能从链接恢复工程。')
  const verified = await verifyProjectArchive(path, signal)
  const sameProject = verified.projectId === ctx.project.projectId
  if (!sameProject && origin !== 'desktop')
    fail('此归档属于另一个工程。', 'archive_invalid')
  if (a.kind === 'verify') return verified
  if (verified.sha256 !== a.sha256) fail('归档已变化。', 'archive_invalid')
  if (a.kind === 'migrate') {
    if (verified.projectId !== a.confirmProjectId) fail('请显式确认原工程 ID。')
    if (sameProject) {
      const db = await loadTasks(ctx)
      if (active(db)) own(ctx, db)
    }
  }
  return restoreProjectArchive(
    path,
    join(parent, a.destination),
    a.kind,
    signal,
    // On a new device there is no proof the source relinquished authority.
    // The archive reader restores this migration frozen, never as a second writer.
    sameProject ? ctx : undefined,
    a.sha256,
  )
}
