import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { discoverInstructionFiles } from './agent-instructions'

const roots: string[] = []
afterEach(() => {
  delete process.env.HOME
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

function sandbox(): { home: string; cwd: string } {
  const home = mkdtempSync(join(tmpdir(), 'cutroom-instructions-'))
  roots.push(home)
  const cwd = join(home, 'work')
  mkdirSync(cwd)
  process.env.HOME = home
  return { home, cwd }
}

function writeGlobal(home: string, dir: string): void {
  mkdirSync(join(home, dir), { recursive: true })
  writeFileSync(join(home, dir, 'AGENTS.md'), `# ${dir} rules\n`)
}

it('prefers ~/.cutroom/AGENTS.md over the legacy ~/.emperor path', () => {
  const { home, cwd } = sandbox()
  writeGlobal(home, '.emperor')
  expect(discoverInstructionFiles(cwd)).toContainEqual(
    expect.objectContaining({ displayPath: '~/.emperor/AGENTS.md' }),
  )

  writeGlobal(home, '.cutroom')
  const files = discoverInstructionFiles(cwd)
  expect(files).toContainEqual(
    expect.objectContaining({
      displayPath: '~/.cutroom/AGENTS.md',
      content: '# .cutroom rules\n',
    }),
  )
  expect(
    files.some((file) => file.displayPath === '~/.emperor/AGENTS.md'),
  ).toBe(false)
})

it('keeps an explicit global directory and display path untouched', () => {
  const { home, cwd } = sandbox()
  const explicit = join(home, 'App Support')
  mkdirSync(explicit)
  writeFileSync(join(explicit, 'AGENTS.md'), '# explicit\n')
  expect(
    discoverInstructionFiles(cwd, {
      globalDir: explicit,
      globalDisplay: '~/App Support/AGENTS.md',
    }),
  ).toContainEqual(
    expect.objectContaining({
      displayPath: '~/App Support/AGENTS.md',
      content: '# explicit\n',
    }),
  )
})
