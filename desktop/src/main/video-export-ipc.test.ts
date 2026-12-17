import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { PORT_CHANNEL, VIDEO_EXPORT_CHANNEL } from '../shared/ipc-contract'
import { registerVideoExportIpc } from './video-export-ipc'

const ipc = vi.hoisted(() => ({
  handle: vi.fn(),
  showSaveDialog: vi.fn(),
}))
vi.mock('electron', () => ({
  ipcMain: ipc,
  dialog: ipc,
  BrowserWindow: { fromWebContents: () => null },
  shell: {},
}))
vi.mock('./desktop-runtime', () => ({
  errMessage: String,
  brandOutroDirectory: () => '/test',
}))
vi.mock('./motion-preview-ipc', () => ({
  exportMotionFrame: vi.fn(),
  renderPipAssets: vi.fn(),
}))

function setup() {
  const project = { name: '短片', projectId: 'p', revision: 3, clips: [] }
  const start = vi.fn(async () => ({
    done: Promise.resolve({ path: '/test/film.mp4' }),
    jobId: 'test',
  }))
  const director = vi.fn(async () => ({
    ...project,
    deliveryBlock: '还有 1 条意见未复核。',
  }))
  const coreApi = {
    videoProject: {
      inspect: vi.fn(async () => ({ project, projectPath: '/test' })),
      analysisStatus: async () => ({ ffmpegPath: '/test/ffmpeg' }),
    },
    exportJobs: { start },
    director,
  }
  ipc.handle.mockClear()
  ipc.showSaveDialog
    .mockReset()
    .mockResolvedValue({ filePath: '/test/film.mp4' })
  type Args = Parameters<typeof registerVideoExportIpc>
  const registry = registerVideoExportIpc(
    { coreApi } as unknown as Args[0],
    { authorizeIpc: vi.fn() } as unknown as Args[1],
    '/test',
  )
  const listener = ipc.handle.mock.calls.find(
    ([name]) => name === VIDEO_EXPORT_CHANNEL,
  )![1]
  const sender = Object.assign(new EventEmitter(), { id: 1 })
  const submit = (options = {}) =>
    listener(
      { sender },
      {
        sessionId: 's',
        projectId: 'p',
        expectedRevision: 3,
        runId: 'run',
        options,
      },
    )
  return { start, director, project, submit, registry }
}
it('rechecks review feedback after the save dialog and releases the window on refusal', async () => {
  const { start, director, submit, registry, project } = setup()
  expect(await submit()).toEqual({
    kind: 'failed',
    message: '还有 1 条意见未复核。',
  })
  expect(director.mock.invocationCallOrder[0]).toBeGreaterThan(
    ipc.showSaveDialog.mock.invocationCallOrder[0]!,
  )
  expect(start).not.toHaveBeenCalled()
  expect(registry.isExportingProject('p')).toBe(false)
  director.mockResolvedValueOnce({ ...project, deliveryBlock: '' })
  expect(await submit()).toMatchObject({ kind: 'done' })
  expect(start).toHaveBeenCalledOnce()
})
it('does not use an approval from a different revision', async () => {
  const { start, director, project, submit } = setup()
  director.mockResolvedValueOnce({ ...project, revision: 4, deliveryBlock: '' })
  expect(await submit()).toEqual({
    kind: 'failed',
    message: '工程已发生变化，请重新导出。',
  })
  expect(start).not.toHaveBeenCalled()
})
it('keeps standalone audio export available', async () => {
  const { submit, director, start } = setup()
  expect(await submit({ exportVideo: false, exportAudio: true })).toMatchObject(
    { kind: 'done' },
  )
  expect(director).not.toHaveBeenCalled()
  expect(start).toHaveBeenCalledOnce()
})

it('rejects numeric gallery frame requests without opening a screenshot player', async () => {
  setup()
  const port = ipc.handle.mock.calls.find(
    ([channel]) => channel === PORT_CHANNEL,
  )![1]
  await expect(port({}, 'L1', 42)).rejects.toThrow(
    /未知动效|仅可读取封面与音轨/,
  )
})
