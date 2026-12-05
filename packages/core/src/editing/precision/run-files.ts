import { lstat, mkdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { portableDigest } from '../project-layout'
import { resolveLinkedVideo } from '../linked-media'
import { EmperorError } from '../../errors'
import type { VideoAsset } from '../types'
import { safeWorkspaceFile } from '../workspace-inputs'

export const folder = '.cutroom/precision'
export function fail(message: string, code: string): never {
  throw new EmperorError(message, code)
}

export function previewPath(runId: string, generation: number): string {
  return `${folder}/${runId}/review-${generation}.mp4`
}

export async function safeDirectory(
  root: string,
  relative: string,
  create: boolean,
): Promise<boolean> {
  let path = root
  for (const part of relative.split('/')) {
    path = join(path, part)
    try {
      if (!(await lstat(path)).isDirectory())
        fail('剪辑任务目录必须是普通目录。', 'workspace_path_escape')
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code !== 'ENOENT') throw cause
      if (!create) return false
      await mkdir(path, { recursive: true, mode: 0o700 })
      if (!(await lstat(path)).isDirectory())
        fail('剪辑任务目录必须是普通目录。', 'workspace_path_escape')
    }
  }
  return true
}

export async function readRegular(path: string): Promise<string | null> {
  try {
    const info = await lstat(path)
    if (!info.isFile() || info.size > 16 * 1024 * 1024)
      fail('剪辑任务记录无效。', 'edit_run_invalid')
    return await readFile(path, 'utf8')
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw cause
  }
}

export function taskMediaPath(root: string, file: string | VideoAsset) {
  return typeof file === 'string'
    ? safeWorkspaceFile(root, file)
    : file.linkedSource
      ? resolveLinkedVideo(root, file)
      : safeWorkspaceFile(root, file.path)
}

export async function mediaFingerprint(
  root: string,
  file: string | VideoAsset,
  previous?: string,
): Promise<string | undefined> {
  const path = await taskMediaPath(root, file)
  if (!path) return undefined
  if (!previous || previous.startsWith('sha256:')) {
    if (typeof file !== 'string' && file.linkedSource)
      return `sha256:${file.linkedSource.sha256}`
    const digest = await portableDigest(path)
    return digest ? 'sha256:' + digest : undefined
  }
  // Historical records retain their original inode-based proof.
  const info = await stat(path, { bigint: true })
  if (!info.size) return undefined
  return JSON.stringify([
    typeof file === 'string' ? file : file.path,
    String(info.size),
    String(info.mtimeNs),
    String(info.ino),
  ])
}

export async function fingerprints(
  root: string,
  assets: readonly VideoAsset[],
  fingerprintOf = mediaFingerprint,
  previous?: Record<string, string>,
): Promise<Record<string, string>> {
  const result: Array<[string, string]> = []
  for (let index = 0; index < assets.length; index += 32) {
    const part = await Promise.all(
      assets
        .slice(index, index + 32)
        .map(async (asset): Promise<[string, string] | null> => {
          const fingerprint = await fingerprintOf(
            root,
            asset,
            previous?.[asset.id],
          )
          return fingerprint ? [asset.id, fingerprint] : null
        }),
    )
    result.push(...part.filter((entry) => entry !== null))
  }
  return Object.fromEntries(result)
}

/** Project-local tasks isolated from the live timeline until preview and review finish. */
