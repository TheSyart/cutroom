import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { it, expect } from 'vitest'
import { cutroomCliTurnPrompt } from './cli-bridge-coordinator'
import { EXTERNAL_CUTROOM_MCP_INSTRUCTIONS } from './external-mcp-http'
import {
  compileExternalSkillsFiles,
  CUTROOM_PLUGIN_AGENTS_RULE,
} from './external-plugin-compiler'
import { externalToolCount, productionTools } from './external-contract'
import { CUTROOM_BRIDGE_SKILLS } from './workspace-skills-sync'
import { referencedPaths } from '../skills/validate'
import { CREATIVE_PROTOCOL } from '../editing/review/director-prompt'
import {
  managedEditingInstructions,
  precisionInstructions,
  resumePrecisionPrompt,
} from '../editing/precision/instructions'
import * as review from '../editing/production/review-instructions'
import { semanticReviewInstruction } from '../editing/review/coverage'
import { soundAcknowledgement } from '../editing/production/review-checks'
import { composeCoverPrompt } from '../editing/cover-brief'
import { handoffBrief } from './handoff-history'
import { buildAttachmentFailureNotice } from './attachment-delivery'

const root = fileURLToPath(new URL('../../../../skills/', import.meta.url))
const han = /[\p{Script=Han}。！？，：【】「」（）、《》～]/u
const text = (path: string) => readFileSync(path, 'utf8')

it('shares the same English editing guidance on ACP, MCP and compiled plugins', () => {
  const packaged = compileExternalSkillsFiles(root)
  expect(externalToolCount).toBe(35)
  expect(productionTools.has('video_motion_inspect_film')).toBe(true)
  expect(packaged.skillNames).toHaveLength(10)
  for (const guide of [
    cutroomCliTurnPrompt(),
    EXTERNAL_CUTROOM_MCP_INSTRUCTIONS,
    CUTROOM_PLUGIN_AGENTS_RULE,
  ]) {
    expect(guide).toContain(CREATIVE_PROTOCOL)
    expect(guide).not.toMatch(han)
    expect(guide).not.toContain('kinds:["recipe","native","component"]')
  }
  const files = new Map(packaged.files.map((f) => [f.relativePath, f.content]))
  for (const name of CUTROOM_BRIDGE_SKILLS) {
    const dir = join(root, name)
    const original = text(join(dir, 'SKILL.md'))
    const prefix = 'skills/cutroom-' + name + '/'
    expect(original, name).not.toMatch(han)
    expect(files.get(prefix + 'SKILL.md'), name).toContain(CREATIVE_PROTOCOL)
    const linked = referencedPaths(original)
    for (const folder of ['references', 'data']) {
      if (!readdirSync(dir).includes(folder)) continue
      const sub = join(dir, folder)
      for (const entry of readdirSync(sub, {
        recursive: true,
        encoding: 'utf8',
      })) {
        if (!/\.(md|txt|json)$/.test(entry)) continue
        const path = folder + '/' + entry
        const source = text(join(sub, entry))
        expect(linked, name + '/' + path).toContain(path)
        expect(files.get(prefix + path), path).toEqual(source)
        if (folder === 'data') {
          expect(path).toMatch(/^data\/[\w-]+\.zh-CN\.json$/)
          expect(JSON.parse(source)).toBeTruthy()
        } else expect(source, path).not.toMatch(han)
      }
    }
  }
  for (const f of packaged.files.filter((x) =>
    x.relativePath.endsWith('/SKILL.md'),
  ))
    expect(f.content, f.relativePath).not.toMatch(han)
})

it('keeps official precision, review and cover directions in English and accepts verbatim user data', () => {
  const missing = buildAttachmentFailureNotice([
    { attachmentId: 'a', status: 'missing', kind: 'image', mime: 'image/png' },
  ])
  for (const guide of [
    precisionInstructions,
    managedEditingInstructions,
    resumePrecisionPrompt('original', 'state', true),
    semanticReviewInstruction,
    handoffBrief([], { projectId: 'project', revision: 2 }),
    soundAcknowledgement,
    ...Object.values(review).map((x) =>
      typeof x === 'string' ? x : x('sceneItems'),
    ),
    missing,
    composeCoverPrompt({ title: 'Title' }, '16:9'),
  ])
    expect(guide).not.toMatch(han)
  expect(resumePrecisionPrompt('原声原词', 'state', true)).toContain('原声原词')
  expect(composeCoverPrompt({ title: '原声原词' }, '16:9')).toContain(
    '原声原词',
  )
  expect(review.reviewRole).not.toMatch(/creator|preference/i)
  const handoff = handoffBrief([], {
    projectId: 'project',
    revision: 2,
    lastMutation: '修改字幕文本或时间',
  }).split('\n')
  expect(
    handoff.filter((line) => han.test(line)).map((line) => JSON.parse(line)),
  ).toEqual([{ lastChange: '修改字幕文本或时间' }])
})

it('keeps machine-facing editing descriptions and parameter help in English', async () => {
  const { createVideoProjectTools } = await import('../editing/tools')
  const { createPrecisionTools } = await import('../editing/precision-tools')
  const { createPlatformTools } = await import('../platforms/tools')
  const { createDouyinTools } = await import('../douyin/tools')
  const { createAskUserQuestionTool } =
    await import('../harness/questions/tool')
  const { createTodoWriteTool } = await import('../harness/tools/builtin/todo')
  // Read definitions only. Enabling optional capabilities here ensures their
  // labels and schemas are covered even on a machine without media providers.
  const unreachable = () => {
    throw new Error('This check must never execute a provider')
  }
  const deps = {
    service: {
      importAssets: unreachable,
      addLibraryAsset: unreachable,
      reconnectLinkedVideos: unreachable,
    },
    resourceLibrary: {},
    resourceCandidates: {},
    soundGenerator: {},
    imageGenerator: {},
    covers: {},
  }
  const definitions = [
    ...createVideoProjectTools(
      deps as unknown as Parameters<typeof createVideoProjectTools>[0],
    ),
    ...createPrecisionTools({} as Parameters<typeof createPrecisionTools>[0]),
    ...createPlatformTools({} as Parameters<typeof createPlatformTools>[0]),
    ...createDouyinTools({} as Parameters<typeof createDouyinTools>[0]),
    createAskUserQuestionTool(
      {} as Parameters<typeof createAskUserQuestionTool>[0],
    ),
    createTodoWriteTool(),
  ]
  expect(definitions.map((t) => t.name)).toEqual(
    expect.arrayContaining([
      'video_generate_sound',
      'video_generate_image',
      'video_cover',
      'video_resource_search',
      'video_handoff_note',
      'video_stage_edit',
      'platform_publish',
      'platform_list',
    ]),
  )
  for (const tool of definitions) {
    expect(tool.description, tool.name).not.toMatch(han)
    expect(JSON.stringify(tool.parameters), tool.name).not.toMatch(han)
  }
})

it('matches the public capability counts to the shipped catalogs and host contract', () => {
  const doc = (path: string) => text(join(root, '..', path))
  const count = (pattern: RegExp, file: string, want: number) => {
    const value = doc(file).match(pattern)?.[1]
    expect(value, file).toBe(String(want))
  }
  const motions = JSON.parse(
    doc('packages/core/src/editing/reuse/catalog.json'),
  ).items.length
  const shots = JSON.parse(
    doc('packages/core/src/editing/reuse/shots.json'),
  ).length
  count(/(\d+) 个制作角色/, 'README.md', CUTROOM_BRIDGE_SKILLS.length)
  count(/(\d+) 款动效参考/, 'README.md', motions)
  count(/(\d+) 个镜头示范/, 'README.md', shots)
  count(/动效有 (\d+) 项/, 'docs/design/motion.md', motions)
  count(/镜头有 (\d+) 项/, 'docs/design/motion.md', shots)
  for (const file of [
    'README.md',
    'docs/user/cutroom-agent-tools-and-skills.md',
  ]) {
    count(/(\d+) 项工具/, file, externalToolCount)
  }
  count(
    /(\d+) 项业务工具/,
    'packages/cutroom-mcp/README.md',
    productionTools.size,
  )
})
