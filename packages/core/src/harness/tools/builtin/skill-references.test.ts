import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { FileSkillsLoader } from '../../../skills/file-loader'
import { createSkillTool } from './skill'

const root = fileURLToPath(new URL('../../../../../../', import.meta.url))

async function reader() {
  const stateRoot = mkdtempSync(join(tmpdir(), 'cutroom-skill-references-'))
  const loader = new FileSkillsLoader({ runtimeRoot: root, stateRoot })
  const tool = createSkillTool({ loaderFor: () => loader })
  return {
    stateRoot,
    async read(name: string, reference?: string) {
      const args = tool.parse({ name, reference })
      const result = await tool.execute(args, {
        name: 'skill',
        callId: 'reference-read',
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
    },
  }
}

it('reads the editorial director and audio designer reference sections by id', async () => {
  const skill = await reader()
  try {
    const screencastIndex = await skill.read(
      'editorial-director',
      'references/screencast-and-vlog.md',
    )
    for (const id of ['S1', 'S2', 'S3'])
      expect(screencastIndex).toContain(`### ${id} · `)
    expect(
      await skill.read(
        'editorial-director',
        'references/screencast-and-vlog.md#S2',
      ),
    ).toContain('cameraClips')
    expect(
      await skill.read(
        'editorial-director',
        'references/reference-deconstruction.md#R1',
      ),
    ).toContain('仅运镜')
    expect(
      await skill.read('audio-designer', 'references/mixing-and-ducking.md#A2'),
    ).toContain('attack')
    expect(
      await skill.read('audio-designer', 'references/mixing-and-ducking.md#A4'),
    ).toContain('setNarrationBinding')
  } finally {
    rmSync(skill.stateRoot, { recursive: true, force: true })
  }
})
