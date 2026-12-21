import { createHash } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import {
  inspectSyncedWorkspaceSkills,
  syncWorkspaceSkills,
} from '../../../bridge/workspace-skills-sync'
import { agentEditCommandSchema } from '../../../editing/agent-edit-commands'
import { validCaptionHighlight } from '../../../editing/caption-highlight'
import { motionBeginSchema } from '../../../editing/motion-authoring'
import { projectStructureOpSchema } from '../../../editing/types'
import { FileSkillsLoader } from '../../../skills/file-loader'
import {
  readResolvedSkillReference,
  renderSkillContent,
} from '../../../skills/reference-reader'

const root = fileURLToPath(new URL('../../../../../../', import.meta.url))

async function reader() {
  const stateRoot = mkdtempSync(join(tmpdir(), 'cutroom-skill-references-'))
  const loader = new FileSkillsLoader({ runtimeRoot: root, stateRoot })
  return {
    stateRoot,
    async read(name: string, reference?: string) {
      const skill = loader.resolve(name)
      if (!skill) throw new Error(`Expected published skill ${name}`)
      return reference
        ? readResolvedSkillReference(skill, reference)
        : renderSkillContent(skill)
    },
  }
}

it('keeps creative rework separate from source branch rehearsals in the director handbook', async () => {
  const skill = await reader()
  try {
    const file = 'references/direction-and-review.md'
    const read = (anchor: string) =>
      skill.read('editorial-director', file + '#' + anchor)
    const pilots = await read('D4')
    const revision = await read('D5')
    const endings = await read('D6')
    expect(pilots).toContain('cueVariant')
    expect(pilots).not.toContain('Creative judgment and revision')
    expect(revision).toContain('Understood but ready to leave')
    expect(revision).not.toContain('cueVariant')
    expect(revision).not.toContain('### D6')
    expect(endings).toContain('Opening and ending review')
    expect(endings).not.toContain('### D5')
    expect(endings).not.toContain('### D7')
    const director = await skill.read('editorial-director')
    expect(director).toContain(file + '#D5')
    expect(director).toContain(file + '#D6')
  } finally {
    rmSync(skill.stateRoot, { recursive: true, force: true })
  }
})

it('routes visual-first reviews to an independent, topic-neutral D7 section', async () => {
  const skill = await reader()
  try {
    const ref = 'references/direction-and-review.md#D7'
    const body = await skill.read('editorial-director', ref)
    expect(await skill.read('editorial-director')).toContain(ref)
    expect(body).toContain('The part and the whole')
    expect(body).toContain('Record the first impression')
    expect(body).not.toMatch(/### D[1-6]|流匹配|Flow Matching|Skydive|罗盘/)
    const roles = [
      ['concept-explainer', 'independent samples side by side'],
      ['script-writer', 'larger result'],
      ['motion-director', 'intermediate state'],
      ['camera-and-transitions', 'fixed reference'],
      ['audio-designer', 'wider space through changes in distance'],
    ] as const
    for (const [role, signal] of roles) {
      expect(await skill.read(role)).toMatch(new RegExp(signal))
    }
  } finally {
    rmSync(skill.stateRoot, { recursive: true, force: true })
  }
})

it('reads progressive-disclosure reference sections by id across the specialist skills', async () => {
  const skill = await reader()
  try {
    expect(
      await skill.read('script-writer', 'references/script.md#W1'),
    ).toContain('script.spoken')
    expect(
      await skill.read('concept-explainer', 'references/demo.md#C1'),
    ).toContain('desk corner')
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
      await skill.read('video-cover', 'references/cinematic-tech.md#V1'),
    ).toContain('Five visual pillars')
    expect(
      await skill.read('video-cover', 'references/cinematic-tech.md#V2'),
    ).toContain('cinematic-tech')

    expect(
      await skill.read('platform-publish', 'references/platforms-prep.md#PL1'),
    ).toContain('Bilibili')
  } finally {
    rmSync(skill.stateRoot, { recursive: true, force: true })
  }
})

function extractFirstJsonBlock(skillRelPath: string): unknown {
  const md = readFileSync(join(root, skillRelPath), 'utf8')
  const match = /```json\s*\n([\s\S]*?)\n[ \t]*```/.exec(md)
  if (!match?.[1]) {
    throw new Error(`No json code block found in ${skillRelPath}`)
  }
  return JSON.parse(match[1])
}

it('SK-01/02/03 & motion-director: executable JSON examples in SKILL.md files pass real production Zod schemas', () => {
  // SK-01: editorial-director video_structure_apply example
  const structureEx = extractFirstJsonBlock(
    'skills/editorial-director/SKILL.md',
  ) as { ops: unknown[]; expectedRevision?: number; summary?: string }
  expect(Array.isArray(structureEx.ops)).toBe(true)
  expect(structureEx.ops.length).toBeGreaterThanOrEqual(2)
  for (const op of structureEx.ops) {
    expect(() => projectStructureOpSchema.parse(op)).not.toThrow()
  }

  // SK-02: camera-and-transitions addCameraClip example
  const cameraEx = extractFirstJsonBlock(
    'skills/camera-and-transitions/SKILL.md',
  )
  expect(() => agentEditCommandSchema.parse(cameraEx)).not.toThrow()

  // SK-03: subtitle-craft updateSubtitle.highlight example + exact UTF-16 slice check
  const subtitleEx = extractFirstJsonBlock(
    'skills/subtitle-craft/SKILL.md',
  ) as {
    type: string
    subtitleId: string
    text: string
    highlight: {
      color: string
      words: Array<{ from: number; to: number; start: number; end: number }>
    }
  }
  expect(() => agentEditCommandSchema.parse(subtitleEx)).not.toThrow()
  expect(subtitleEx.highlight.color).toMatch(/^#[0-9a-fA-F]{6}$/)
  expect(
    subtitleEx.text.slice(
      subtitleEx.highlight.words[0]!.from,
      subtitleEx.highlight.words[0]!.to,
    ),
  ).toBe('9.2 s')
  expect(
    validCaptionHighlight({
      start: 0,
      end: 3,
      text: subtitleEx.text,
      highlight: subtitleEx.highlight,
    }),
  ).toBe(true)

  // motion-director video_motion_begin example
  const motionEx = extractFirstJsonBlock('skills/motion-director/SKILL.md')
  expect(() => motionBeginSchema.parse(motionEx)).not.toThrow()
})

it('PR-04: reports loaded skill source and SHA-256 digest across built-in overrides and Managed CLI synced skills', async () => {
  const stateRoot = mkdtempSync(join(tmpdir(), 'cutroom-pr04-state-'))
  const projectRoot = mkdtempSync(join(tmpdir(), 'cutroom-pr04-proj-'))
  try {
    const loader = new FileSkillsLoader({
      runtimeRoot: root,
      stateRoot,
      projectRoot,
    })
    const resolveProvenance = (l: FileSkillsLoader, name: string) => {
      const skill = l.resolve(name)
      if (!skill) throw new Error(`Missing skill ${name}`)
      return {
        source: skill.source,
        sha256: createHash('sha256')
          .update(readFileSync(skill.skillFile, 'utf8'))
          .digest('hex')
          .slice(0, 16),
      }
    }

    const builtinRes = resolveProvenance(loader, 'subtitle-craft')
    expect(builtinRes.source).toBe('builtin')
    expect(typeof builtinRes.sha256).toBe('string')
    expect(builtinRes.sha256).toHaveLength(16)

    // Synced Managed CLI workspace reports matching provenance for all 10 skills
    syncWorkspaceSkills(projectRoot, 'codex_cli', join(root, 'skills'))
    const synced = inspectSyncedWorkspaceSkills(projectRoot, 'codex_cli')
    expect(synced).toHaveLength(10)
    expect(
      synced.every(
        (s) => s.source === 'synced_builtin' && s.sha256?.length === 16,
      ),
    ).toBe(true)

    // Project-level override takes precedence with distinct source & sha256 digest
    const overrideDir = join(
      projectRoot,
      '.cutroom',
      'skills',
      'subtitle-craft',
    )
    mkdirSync(overrideDir, { recursive: true })
    writeFileSync(
      join(overrideDir, 'SKILL.md'),
      '---\nname: subtitle-craft\ndescription: Custom project subtitle rule.\n---\n\n# Project Override\nUse custom captions.\n',
    )
    const loaderWithOverride = new FileSkillsLoader({
      runtimeRoot: root,
      stateRoot,
      projectRoot,
    })
    const overrideRes = resolveProvenance(loaderWithOverride, 'subtitle-craft')
    expect(overrideRes.source).toBe('project')
    expect(overrideRes.sha256).not.toBe(builtinRes.sha256)
  } finally {
    rmSync(stateRoot, { recursive: true, force: true })
    rmSync(projectRoot, { recursive: true, force: true })
  }
})

it('reads separate localized examples by ID without mixing them into production instructions', async () => {
  const skill = await reader()
  try {
    const get = async (name: string, ref: string) =>
      JSON.parse(await skill.read(name, 'data/' + ref + '.zh-CN.json'))
    const read = async (name: string, file: string, id: string) => {
      const result = JSON.parse(
        await skill.read(name, 'data/' + file + '.zh-CN.json#' + id),
      )
      expect(result).toMatchObject({ kind: 'locale_data', language: 'zh-CN' })
      return result.data
    }
    const sub = await read('subtitle-craft', 'examples', 'highlight')
    expect(
      sub.text.slice(sub.highlight.words[0].from, sub.highlight.words[0].to),
    ).toBe('9.2 秒')
    expect(() => agentEditCommandSchema.parse(sub)).not.toThrow()
    expect(
      (await read('audio-designer', 'narration', 'firstRead')).instruct,
    ).toContain('轻轻')
    expect(await read('precision-editing', 'speech', 'particles')).toContain(
      '嗯',
    )
    expect((await read('camera-and-transitions', 'shots', 'CAM08')).id).toBe(
      'CAM08',
    )
    expect((await read('motion-director', 'crafted', 'EV1')).name).toContain(
      '评分柱',
    )
    expect((await read('motion-director', 'crafted', 'EV2')).name).toContain(
      '前沿',
    )
    expect((await get('motion-director', 'crafted')).data.ids).toContain('EV2')
    for (const ref of [
      'data/../SKILL.md',
      'data/private.zh-CN.json',
      'data/labels.zh-CN.json#constructor',
      'data/labels.zh-CN.json#missing',
      'data/labels.zh-CN.json.txt',
    ]) {
      await expect(skill.read('motion-director', ref)).rejects.toThrow()
    }
    for (const [name, ref, id] of [
      ['audio-designer', 'narration', 'N4'],
      ['camera-and-transitions', 'shot-library', 'CAM08'],
      ['motion-director', 'styles/benchmark', 'EV1'],
      ['motion-director', 'styles/benchmark', 'EV2'],
      ['motion-director', 'hybrid-production', 'P1'],
      ['motion-director', 'hybrid-production', 'P2'],
    ] as const) {
      const part = await skill.read(name, 'references/' + ref + '.md#' + id)
      expect(part).toContain('### ' + id + ' · ')
      expect(part).not.toMatch(/\p{Script=Han}/u)
    }
  } finally {
    rmSync(skill.stateRoot, { recursive: true, force: true })
  }
})
