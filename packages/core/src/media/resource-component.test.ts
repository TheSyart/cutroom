import {
  mkdtemp,
  realpath,
  rm,
  writeFile,
  readFile,
  mkdir,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { it, expect, vi } from 'vitest'
import { digest, type Context } from '../editing/review/tasks'
import { storeFile } from '../editing/production/files'
import { ResourceComponents } from './resource-component'

vi.mock('../editing/production/blender', () => ({
  renderBlender: async ({
    directory,
    output,
  }: {
    directory: string
    output: string
  }) => {
    expect(await readFile(join(directory, 'model.json'), 'utf8')).toBe('{}')
    await writeFile(join(directory, output), 'pilot')
  },
}))

it('archives only a matching standalone render and checks out independent copies', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'component-')))
  try {
    const components = new ResourceComponents(join(root, 'library'))
    const hash = (s: string) => createHash('sha256').update(s).digest('hex')
    const files = [{ path: 'model.json', sha256: hash('{}'), bytes: 2 }]
    const version = digest([files, []])
    const pilot = {
      id: 'one',
      sourceId: 'model',
      version,
      sha256: hash('pilot'),
      width: 640,
      height: 360,
      start: 0,
      end: 1,
      concept: '机器人',
    }
    const source = {
      id: 'model',
      engine: 'blender',
      entry: 'model.json',
      fps: 30,
      versions: [{ id: version, files, bindings: [], note: 'first' }],
      head: version,
    }
    const ctx = {
      projectPath: root,
      project: {
        projectId: 'project',
        name: 'project',
        production: { pilots: [pilot], sources: [source] },
      },
    } as unknown as Context
    await storeFile(root, Buffer.from('{}'), hash('{}'))
    const review = {
      sha256: pilot.sha256,
      verdict: 'passed' as const,
      reusable: true,
      evidence: '结构完整，动作自然',
    }
    await expect(
      components.collect(ctx, 'one', { ...review, sha256: hash('stale') }),
    ).rejects.toThrow()
    expect(await components.search()).toHaveLength(0)
    const saved = await components.collect(ctx, 'one', review)
    expect(await components.search('机器')).toHaveLength(1)
    const target = join(root, 'copy')
    await mkdir(target)
    const a = await components.use(target, saved.componentId)
    await writeFile(join(target, a.directory, 'model.json'), 'changed')
    const b = await components.use(target, saved.componentId)
    expect(
      await readFile(join(target, b.directory, 'model.json'), 'utf8'),
    ).toBe('{}')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
