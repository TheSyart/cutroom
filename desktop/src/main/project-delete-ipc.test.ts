import {
  lstat,
  mkdir,
  mkdtemp,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CoreApi } from '@emperor/core/api'
import { PROJECT_DELETE_CHANNEL } from '../shared/ipc-contract'
import { registerProjectDeleteIpc } from './project-delete-ipc'

describe('delete managed project', () => {
  let fixture: string
  let workspace: string
  let project: string

  beforeEach(async () => {
    fixture = await realpath(
      await mkdtemp(join(tmpdir(), 'cutroom-delete-test-')),
    )
    workspace = join(fixture, 'projects')
    project = join(workspace, 'demo')
    await mkdir(join(project, 'assets'), { recursive: true })
    await writeFile(join(project, 'timeline.json'), '{}')
  })

  afterEach(async () => {
    await rm(fixture, { recursive: true, force: true })
  })

  function register({
    confirm = async () => true,
    isBusy = () => false,
  }: { confirm?: () => Promise<boolean>; isBusy?: () => boolean } = {}) {
    const authorize = vi.fn()
    const setHandler = vi.fn()
    const confirmNative = vi.fn(confirm)
    registerProjectDeleteIpc({
      ipcMain: { handle: setHandler },
      authorize,
      workspaceRoot: async () => workspace,
      inspect: async () => ({
        projectId: 'project-id',
        name: 'Demo',
        revision: 0,
      }),
      isBusy,
      confirm: confirmNative,
      withLock: async (_path, operation) => operation(),
    })
    expect(setHandler).toHaveBeenCalledWith(
      PROJECT_DELETE_CHANNEL,
      expect.any(Function),
    )
    const event = { sender: {} }
    return {
      invoke: (target = project) =>
        setHandler.mock.calls[0]![1](event, { projectPath: target }),
      authorize,
      confirmNative,
      event,
    }
  }

  it('deletes the project directory and leaves linked originals intact', async () => {
    const source = join(fixture, 'original.mov')
    await writeFile(source, 'original')
    await symlink(source, join(project, 'assets', 'linked.mov'))
    const { invoke, authorize, confirmNative, event } = register()
    await expect(invoke()).resolves.toEqual({ status: 'deleted' })
    await expect(lstat(project)).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(lstat(source)).resolves.toMatchObject({ size: 8 })
    expect(authorize).toHaveBeenCalledWith(event)
    expect(confirmNative).toHaveBeenCalledWith({ name: 'Demo', path: project })
  })

  it('uses Cutroom metadata to delete a real project and reject an unrelated timeline', async () => {
    const api = await CoreApi.create({
      root: fixture,
      stateRoot: join(fixture, 'profile'),
      stateRootSource: 'explicit',
    })
    try {
      await api.setVideoWorkspaceConfig({ defaultProjectsDir: workspace })
      const opened = await api.videoProject.create({ name: 'Deletion fixture' })
      await writeFile(
        join(opened.projectPath, 'acceptance.txt'),
        'project evidence',
      )
      const setHandler = vi.fn()
      const confirm = vi.fn(async () => true)
      registerProjectDeleteIpc({
        ipcMain: { handle: setHandler },
        authorize: () => undefined,
        workspaceRoot: async () =>
          (await api.getVideoWorkspaceConfig()).effectiveDir,
        inspect: (path) => api.videoProject.inspectDeletionTarget(path),
        isBusy: (target) => api.isEditingProjectBusy(target.path),
        confirm,
        withLock: (path, action) =>
          api.videoProject.withProjectDeletionLock(path, action),
      })
      const handle = setHandler.mock.calls[0]![1]
      await expect(handle({}, { projectPath: project })).resolves.toMatchObject(
        { status: 'failed' },
      )
      expect(confirm).not.toHaveBeenCalled()
      await expect(
        handle({}, { projectPath: opened.projectPath }),
      ).resolves.toEqual({ status: 'deleted' })
      await expect(lstat(opened.projectPath)).rejects.toMatchObject({
        code: 'ENOENT',
      })
      expect((await lstat(project)).isDirectory()).toBe(true)
    } finally {
      await api.close()
    }
  })

  it('leaves the project on cancellation', async () => {
    const { invoke } = register({ confirm: async () => false })
    await expect(invoke()).resolves.toEqual({ status: 'cancelled' })
    expect((await lstat(project)).isDirectory()).toBe(true)
  })

  it('rejects the workspace itself, nested and external folders, and symlink aliases', async () => {
    const external = join(fixture, 'external')
    const alias = join(workspace, 'alias')
    await mkdir(external)
    await symlink(external, alias, 'dir')
    const { invoke, confirmNative } = register()
    for (const target of [workspace, external, alias, join(project, 'assets')])
      await expect(invoke(target)).resolves.toMatchObject({ status: 'failed' })
    expect(confirmNative).not.toHaveBeenCalled()
  })

  it('rejects activity that starts while confirmation is open', async () => {
    let busy = false
    const { invoke } = register({
      isBusy: () => busy,
      confirm: async () => {
        busy = true
        return true
      },
    })
    await expect(invoke()).resolves.toMatchObject({
      status: 'failed',
      message: expect.stringContaining('正在使用'),
    })
    expect((await lstat(project)).isDirectory()).toBe(true)
  })

  it('leaves both directories intact if the project is replaced during confirmation', async () => {
    const original = join(workspace, 'moved')
    const { invoke } = register({
      confirm: async () => {
        await rename(project, original)
        await mkdir(project)
        return true
      },
    })
    await expect(invoke()).resolves.toMatchObject({
      status: 'failed',
      message: expect.stringContaining('已变化'),
    })
    expect((await lstat(project)).isDirectory()).toBe(true)
    expect((await lstat(original)).isDirectory()).toBe(true)
  })
})
