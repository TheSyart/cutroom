// Receipt records live in the generator's ledger. Imports never trust metadata next to a user-selected file.
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { z } from 'zod'
import { writeJsonAtomic } from '../store/atomic-json'
import type { VideoAsset } from '../editing/types'

const text = z.string().trim().min(1).max(128)
const receiptSchema = z
  .object({
    receiptId: z.string().uuid(),
    provider: text,
    model: text.optional(),
    operation: text,
    taskId: text,
    fileName: z.string().min(1).max(240),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    createdAt: z.string().datetime(),
    prompt: z.string().optional(),
  })
  .strict()
type Receipt = z.infer<typeof receiptSchema>
const ledger = (root: string, id: string) =>
  join(root, 'media-gen', 'receipts', id + '.json')

export async function persistGeneratedVideo(
  stateRoot: string,
  fileName: string,
  bytes: Buffer,
  task: Pick<Receipt, 'provider' | 'model' | 'operation' | 'taskId' | 'prompt'>,
) {
  if (
    basename(fileName) !== fileName ||
    !/\.mp4$/i.test(fileName) ||
    !bytes.length
  )
    throw new Error('生成视频产物无效。')
  const receipt = receiptSchema.parse({
    ...task,
    receiptId: randomUUID(),
    fileName,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    createdAt: new Date().toISOString(),
  })
  const location = join(stateRoot, 'media-gen', 'video', receipt.receiptId)
  await mkdir(location, { recursive: true })
  const path = join(location, fileName)
  try {
    await writeFile(path, bytes, { flag: 'wx', mode: 0o600 })
    await writeJsonAtomic(ledger(stateRoot, receipt.receiptId), receipt)
    return { path, receipt }
  } catch (error) {
    await rm(location, { recursive: true, force: true })
    throw error
  }
}

/** Look up the receipt in the generator-owned ledger, not alongside the media. */
export async function readLinkedVideoReceipt(
  root: string | undefined,
  source: VideoAsset['linkedSource'],
): Promise<Receipt | undefined> {
  if (root && source) {
    const folder = dirname(source.path)
    const receiptId = basename(folder)
    if (z.string().uuid().safeParse(receiptId).success) {
      const archive = await realpath(join(root, 'media-gen', 'video')).catch(
        () => undefined,
      )
      if (dirname(folder) === archive) {
        const record = await readFile(ledger(root, receiptId), 'utf8').catch(
          () => '',
        )
        let receipt: Receipt | undefined
        try {
          receipt = receiptSchema.parse(JSON.parse(record))
        } catch {
          /* Missing or invalid evidence. */
        }
        if (
          receipt &&
          receipt.receiptId === receiptId &&
          receipt.fileName === basename(source.path) &&
          receipt.sha256 === source.sha256
        ) {
          return receipt
        }
      }
    }
  }
  return undefined
}

export async function importedFileOrigin(
  root: string | undefined,
  source: VideoAsset['linkedSource'],
): Promise<NonNullable<VideoAsset['origin']>> {
  const receipt = await readLinkedVideoReceipt(root, source)
  if (!receipt) return { kind: 'imported' }
  const { provider, operation, taskId, receiptId, model, sha256 } = receipt
  return {
    kind: 'generated',
    provider,
    operation,
    taskId,
    receiptId,
    sha256,
    ...(model && { model }),
  }
}
