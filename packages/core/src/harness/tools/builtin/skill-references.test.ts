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

it('reads progressive-disclosure reference sections by id across the specialist skills', async () => {
  const skill = await reader()
  try {
    expect(
      await skill.read(
        'editorial-director',
        'references/reference-deconstruction.md#R1',
      ),
    ).toContain('Camera Only')

    expect(
      await skill.read(
        'precision-editing',
        'references/speech-cleanup-sop.md#P2',
      ),
    ).toContain('Implicit rapid restarts')

    expect(
      await skill.read(
        'subtitle-craft',
        'references/caption-layout-and-highlighting.md#C2',
      ),
    ).toContain('cueLocalTime')

    const screencastIndex = await skill.read(
      'camera-and-transitions',
      'references/screencast-and-vlog.md',
    )
    for (const id of ['S1', 'S2', 'S3'])
      expect(screencastIndex).toContain(`### ${id} · `)
    expect(
      await skill.read(
        'camera-and-transitions',
        'references/screencast-and-vlog.md#S2',
      ),
    ).toContain('cameraClips')
    expect(
      await skill.read(
        'camera-and-transitions',
        'references/shot-grammar-and-transitions.md#T3',
      ),
    ).toContain('stage_pip')

    expect(
      await skill.read('audio-designer', 'references/mixing-and-ducking.md#A2'),
    ).toContain('attack')
    expect(
      await skill.read('audio-designer', 'references/mixing-and-ducking.md#A4'),
    ).toContain('setNarrationBinding')

    expect(
      await skill.read('video-cover', 'references/style-industrial-tech.md#V2'),
    ).toContain('industrial-tech')
    expect(
      await skill.read(
        'video-cover',
        'references/style-chalk-and-voxel.md#VOXEL',
      ),
    ).toContain('voxel-craft')

    expect(
      await skill.read('platform-publish', 'references/platforms-prep.md#PL1'),
    ).toContain('Bilibili')
  } finally {
    rmSync(skill.stateRoot, { recursive: true, force: true })
  }
})
