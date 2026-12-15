import { createHash } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { open } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { fingerprintLinkedVideo, resolveLinkedVideo } from './linked-media'

vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  return { ...fs, open: vi.fn(fs.open) }
})
const roots: string[] = []
afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})
function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'cutroom-link-')))
  roots.push(root)
  const path = join(root, 'voice.mp4')
  mkdirSync(join(root, 'assets'))
  writeFileSync(path, 'original')
  symlinkSync(path, join(root, 'assets/a.mp4'))
  const read = () =>
    resolveLinkedVideo(root, {
      id: 'a',
      kind: 'video',
      width: 96,
      height: 54,
      duration: 1,
      displayName: 'voice',
      path: 'assets/a.mp4',
      linkedSource: {
        path,
        identity: 'previous-device',
        sha256: createHash('sha256').update('original').digest('hex'),
      },
    })
  return { path, read }
}
it('treats blocked revalidation as offline, deduplicates retries and verifies recovery', async () => {
  const { path, read } = fixture()
  let release!: () => void
  const gate = new Promise<void>((r) => {
    release = r
  })
  const fs =
    await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
  vi.mocked(open).mockImplementationOnce(async (...args) => {
    await gate
    return fs.open(...args)
  })
  const first = read()
  try {
    expect(
      await Promise.race([
        first,
        new Promise((r) => setTimeout(() => r('still blocked'), 3500)),
      ]),
    ).toBeNull()
    expect(await read()).toBeNull()
    expect(open).toHaveBeenCalledTimes(1)
  } finally {
    release()
    await first
  }
  await vi.waitFor(async () => expect(await read()).toBe(path))
  writeFileSync(path, 'different content')
  expect(await read()).toBeNull()
})
it.each(['EACCES', 'EPERM', 'EINTR', 'ETIMEDOUT'])(
  'keeps the project readable on %s, without caching a permanent failure',
  async (code) => {
    const { read, path } = fixture()
    vi.mocked(open).mockRejectedValueOnce(
      Object.assign(new Error(code), { code }),
    )
    expect(await read()).toBeNull()
    expect(await read()).toBe(path)
  },
)

it('bounds the wait even when import has already started hashing the same source', async () => {
  const { path, read } = fixture()
  const fs =
    await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
  let release!: () => void
  const gate = new Promise<void>((r) => {
    release = r
  })
  vi.mocked(open).mockImplementationOnce(async (...args) => {
    await gate
    return fs.open(...args)
  })
  const importing = fingerprintLinkedVideo(path)
  try {
    await vi.waitFor(() => expect(open).toHaveBeenCalledTimes(1))
    expect(
      await Promise.race([
        read(),
        new Promise((r) => setTimeout(() => r('blocked'), 3500)),
      ]),
    ).toBeNull()
  } finally {
    release()
    await importing
  }
  await vi.waitFor(async () => expect(await read()).toBe(path))
})
