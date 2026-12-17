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
    expect(pilots).not.toContain('创意判断与返工')
    expect(revision).toContain('看懂但想离开')
    expect(revision).not.toContain('cueVariant')
    expect(revision).not.toContain('### D6')
    expect(endings).toContain('首尾审片')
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
    expect(body).toContain('局部与整体')
    expect(body).toContain('先封存感受')
    expect(body).not.toMatch(/### D[1-6]|流匹配|Flow Matching|Skydive|罗盘/)
    const roles = [
      ['concept-explainer', '独立样本并列'],
      ['script-writer', '更大结果|大变化'],
      ['motion-director', '过程状态'],
      ['camera-and-transitions', '固定参照'],
      ['audio-designer', '空间响应'],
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
    ).toContain('桌角')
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
  ).toBe('9.2 秒')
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
    const tool = createSkillTool({ loaderFor: () => loader })
    const call = async (name: string) =>
      (await tool.execute(
        { name },
        {
          name: 'skill',
          callId: `pr04-${name}`,
          arguments: { name },
          signal: new AbortController().signal,
          deferContext() {},
          concludeTurn() {},
        },
      )) as { content: string; meta: Record<string, unknown> }

    const builtinRes = await call('subtitle-craft')
    expect(builtinRes.meta.source).toBe('builtin')
    expect(typeof builtinRes.meta.sha256).toBe('string')
    expect(String(builtinRes.meta.sha256)).toHaveLength(16)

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
    const toolWithOverride = createSkillTool({
      loaderFor: () => loaderWithOverride,
    })
    const overrideRes = (await toolWithOverride.execute(
      { name: 'subtitle-craft' },
      {
        name: 'skill',
        callId: 'pr04-override',
        arguments: { name: 'subtitle-craft' },
        signal: new AbortController().signal,
        deferContext() {},
        concludeTurn() {},
      },
    )) as { content: string; meta: Record<string, unknown> }
    expect(overrideRes.meta.source).toBe('project')
    expect(overrideRes.meta.sha256).not.toBe(builtinRes.meta.sha256)
  } finally {
    rmSync(stateRoot, { recursive: true, force: true })
    rmSync(projectRoot, { recursive: true, force: true })
  }
})
