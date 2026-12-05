import {
  lstat,
  mkdtemp,
  readdir,
  realpath,
  rename,
  rm,
  rmdir,
} from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import {
  PROJECT_DELETE_CHANNEL,
  type ProjectDeleteResult,
} from '../shared/ipc-contract'
import type { IpcMainLike } from './ipc'

type ProjectIdentity = { projectId: string; name: string; revision: number }
type Target = ProjectIdentity & {
  path: string
  root: string
  device: bigint
  inode: bigint
}
type DeleteProjectOptions = {
  ipcMain: IpcMainLike
  authorize(event: unknown): void
  workspaceRoot(): Promise<string>
  inspect(path: string): Promise<ProjectIdentity>
  isBusy(project: Target, event: unknown): boolean | Promise<boolean>
  confirm(project: { name: string; path: string }): Promise<boolean>
  withLock<T>(path: string, action: () => Promise<T>): Promise<T>
}

class ProjectDeleteError extends Error {}

const unavailable = '只能删除当前工程保存位置下有效的独立剪辑工程。'
const changed = '工程或工程保存位置已变化。请重新选择工程。'

function requestedPath(input: unknown): string {
  const path =
    input && typeof input === 'object' && 'projectPath' in input
      ? input.projectPath
      : undefined
  if (
    typeof path !== 'string' ||
    !isAbsolute(path) ||
    path.length > 4096 ||
    path.includes('\0')
  )
    throw new ProjectDeleteError(unavailable)
  return resolve(path)
}

async function inspectTarget(
  options: DeleteProjectOptions,
  requested: string,
): Promise<Target> {
  const root = await realpath(await options.workspaceRoot())
  const name = basename(requested)
  if (
    !name ||
    name.startsWith('.') ||
    (await realpath(dirname(requested))) !== root
  )
    throw new ProjectDeleteError(unavailable)
  const path = join(root, name)
  const [folder, workspace] = await Promise.all([
    lstat(path, { bigint: true }),
    lstat(root, { bigint: true }),
  ])
  if (
    !folder.isDirectory() ||
    !workspace.isDirectory() ||
    folder.dev !== workspace.dev ||
    (await realpath(path)) !== path
  )
    throw new ProjectDeleteError(unavailable)
  const project = await options.inspect(path)
  return { ...project, root, path, device: folder.dev, inode: folder.ino }
}

/** Keep recursive removal on this volume. Do not traverse symlinks. */
async function checkDirectoryTree(path: string, device: bigint): Promise<void> {
  for (const entry of await readdir(path, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const childPath = join(path, entry.name)
    const child = await lstat(childPath, { bigint: true })
    if (!child.isDirectory()) continue
    if (child.dev !== device)
      throw new ProjectDeleteError('工程内含其他磁盘的挂载点，无法删除。')
    await checkDirectoryTree(childPath, device)
  }
}

async function removeDirectory(target: Target): Promise<void> {
  const staging = await mkdtemp(join(target.root, '.cutroom-delete-'))
  const moved = join(staging, basename(target.path))
  let needsRestore = false
  try {
    await rename(target.path, moved)
    needsRestore = true
    const folder = await lstat(moved, { bigint: true })
    if (
      !folder.isDirectory() ||
      folder.dev !== target.device ||
      folder.ino !== target.inode
    )
      throw new ProjectDeleteError(changed)
    await checkDirectoryTree(moved, target.device)
    await rm(moved, { recursive: true, maxRetries: 2 }).catch(() => {
      throw new ProjectDeleteError(
        '工程删除未完成，部分文件可能已移除。请检查文件夹。',
      )
    })
    needsRestore = false
  } catch (cause) {
    if (needsRestore) {
      try {
        const existing = await lstat(target.path).catch(
          (cause: NodeJS.ErrnoException) => {
            if (cause.code === 'ENOENT') return null
            throw cause
          },
        )
        if (existing) throw new Error('project path already exists')
        await rename(moved, target.path)
        needsRestore = false
      } catch {
        throw new ProjectDeleteError(`工程删除未完成，剩余文件位于 ${moved}。`)
      }
    }
    throw cause
  } finally {
    if (!needsRestore) await rmdir(staging).catch(() => undefined)
  }
}

export function registerProjectDeleteIpc(options: DeleteProjectOptions): void {
  const confirming = new Set<string>()
  options.ipcMain.handle(
    PROJECT_DELETE_CHANNEL,
    async (event, input): Promise<ProjectDeleteResult> => {
      options.authorize(event)
      try {
        const requested = requestedPath(input)
        const before = await inspectTarget(options, requested)
        if (confirming.has(before.path)) return { status: 'cancelled' }
        confirming.add(before.path)
        try {
          const assertIdle = async (target: Target) => {
            if (await options.isBusy(target, event))
              throw new ProjectDeleteError(
                '工程正在使用或导出，请关闭工程并等待任务结束后再删除。',
              )
          }
          await assertIdle(before)
          if (
            !(await options.confirm({ name: before.name, path: before.path }))
          )
            return { status: 'cancelled' }
          await options.withLock(before.path, async () => {
            const after = await inspectTarget(options, requested).catch(() => {
              throw new ProjectDeleteError(changed)
            })
            if (
              before.path !== after.path ||
              before.device !== after.device ||
              before.inode !== after.inode ||
              before.projectId !== after.projectId ||
              before.revision !== after.revision
            )
              throw new ProjectDeleteError(changed)
            await assertIdle(after)
            await removeDirectory(after)
          })
          return { status: 'deleted' }
        } finally {
          confirming.delete(before.path)
        }
      } catch (cause) {
        return {
          status: 'failed',
          message:
            cause instanceof ProjectDeleteError
              ? cause.message
              : '无法删除工程。请确认工作区和文件夹仍可访问，再重试。',
        }
      }
    },
  )
}
