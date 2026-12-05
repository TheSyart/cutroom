import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { FileSkillsLoader } from '../../../skills/file-loader'
import { createSkillTool } from './skill'

it('serves each motion family, its design rules, sources and named styles through the native skill tool', async () => {
  const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
  const stateRoot = mkdtempSync(join(tmpdir(), 'cutroom-style-references-'))
  try {
    const loader = new FileSkillsLoader({ runtimeRoot: root, stateRoot })
    const tool = createSkillTool({ loaderFor: () => loader })
    async function read(reference?: string) {
      const args = tool.parse({ name: 'motion-director', reference })
      const result = await tool.execute(args, {
        name: 'skill',
        callId: 'style-reference',
        arguments: args,
        signal: new AbortController().signal,
        deferContext() {},
        concludeTurn() {},
      })
      if (
        typeof result !== 'object' ||
        !('content' in result) ||
        typeof result.content !== 'string'
      )
        throw new Error('Expected published skill text')
      return result.content
    }
    const main = await read()
    const families = [...new Set(main.match(/references\/style-[a-z-]+\.md/g))]
    expect(families.length).toBeGreaterThanOrEqual(14)
    const styleIds = new Set<string>()
    for (const path of families) {
      const index = await read(path)
      const guide = await read(path + '#guide')
      for (const key of ['造型', '动作', '返修', '验收', '真实事例'])
        expect(guide, path).toContain(key)
      expect(
        guide.match(/^- .+https:\/\//gm)?.length,
        path,
      ).toBeGreaterThanOrEqual(3)
      const recipe = /读取 `(references\/[\w-]+\.md#[\w-]+)`/.exec(guide)?.[1]
      expect(recipe, path).toBeDefined()
      expect(await read(recipe), recipe).toContain('```json')
      for (const match of index.matchAll(/^### (L\d+) · /gm)) {
        const id = match[1]!
        expect(styleIds.has(id), id).toBe(false)
        styleIds.add(id)
        const style = await read(path + '#' + id)
        expect(style, id).toContain('制作与验收')
        expect(style, id).toContain(
          'https://lemomo-ai.github.io/lemo-opuscar/zh/styles/',
        )
      }
    }
    expect(styleIds.size).toBeGreaterThanOrEqual(99)
  } finally {
    rmSync(stateRoot, { recursive: true, force: true })
  }
})
