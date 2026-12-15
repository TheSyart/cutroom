import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { FileSkillsLoader } from '../../../skills/file-loader'
import { createSkillTool } from './skill'

const EXPECTED_STYLE_FAMILIES = [
  'references/styles/industrial-hardware.md',
  'references/styles/chinese-traditional-craft.md',
  'references/styles/editorial-ink-paper.md',
  'references/styles/comic-cel-and-cinematic.md',
  'references/styles/live-ui-product.md',
  'references/styles/data-telemetry.md',
  'references/styles/kinetic-typography.md',
  'references/styles/tactile-collage-material.md',
  'references/styles/mechanical-3d-objects.md',
  'references/styles/presenter-and-narrative.md',
] as const

const EXPECTED_CRAFT_MANUALS = [
  'references/craft-3d-and-logos.md',
  'references/craft-progressive-ui.md',
  'references/sandbox-runtime-contract.md',
  'references/motion-patterns-1080p.md',
] as const

it('serves the master style index, all 10 Cutroom-native style families, and all 4 craft manuals via progressive disclosure without legacy motionIntensity tiers', async () => {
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
    expect(main).toContain('references/styles/style-index.md')
    expect(main).not.toContain('lemo-opuscar')
    expect(main).not.toContain('motionIntensity')
    expect(main).not.toContain('video_motion_set_intensity')

    const styleIndex = await read('references/styles/style-index.md#INDEX')
    for (const family of EXPECTED_STYLE_FAMILIES) {
      expect(styleIndex).toContain(family.replace('references/styles/', ''))
    }

    const seenIds = new Set<string>()
    for (const path of EXPECTED_STYLE_FAMILIES) {
      expect(main).toContain(path)
      const index = await read(path)
      expect(index).not.toContain('lemo-opuscar')
      const matches = [...index.matchAll(/^### ([A-Z][A-Z0-9_-]*) · /gm)]
      expect(matches.length, path).toBeGreaterThanOrEqual(3)
      for (const m of matches) {
        const id = m[1]!
        expect(seenIds.has(id), `${path}#${id}`).toBe(false)
        seenIds.add(id)
        const section = await read(`${path}#${id}`)
        expect(section.length, `${path}#${id}`).toBeGreaterThan(150)
        expect(section).not.toContain('lemo-opuscar')
      }
    }
    expect(seenIds.size).toBeGreaterThanOrEqual(30)

    for (const manual of EXPECTED_CRAFT_MANUALS) {
      expect(main).toContain(manual)
      const index = await read(manual)
      const matches = [...index.matchAll(/^### ([A-Z][A-Z0-9_-]*) · /gm)]
      expect(matches.length, manual).toBeGreaterThanOrEqual(2)
      const firstSection = await read(`${manual}#${matches[0]![1]!}`)
      expect(firstSection.length, manual).toBeGreaterThan(150)
    }

    const contract = await read('references/sandbox-runtime-contract.md#S4')
    expect(contract).toContain('audit.issues')
    expect(contract).toContain('visibleW === 0')
    const webgl = await read('references/sandbox-runtime-contract.md#S3')
    expect(webgl).toContain('cm.webgl')
    const cn = await read('references/styles/chinese-traditional-craft.md#CN1')
    expect(cn).toContain('destination-out')
    const mascot = await read(
      'references/styles/presenter-and-narrative.md#PN2',
    )
    expect(mascot).toContain('Banter')
    const b6 = await read('references/catalog/series-ag.md#B6')
    expect(b6).toContain('camZ')
    const z5 = await read('references/catalog/series-z.md#Z5')
    expect(z5).toContain('destination-out')
    const l10 = await read('references/catalog/series-l-2.md#L10')
    expect(l10).toContain('Engineering Briefing Board')
    const o58 = await read('references/catalog/series-o-2.md#O58')
    expect(o58.length).toBeGreaterThan(80)
  } finally {
    rmSync(stateRoot, { recursive: true, force: true })
  }
})
