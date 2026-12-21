/**
 * Progressive skill reference reader (`references/*.md#ID`) shared by the
 * external MCP `cutroom_skill` tool and tests.
 */

import { constants } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { join, sep } from 'node:path'
import type { ResolvedSkill } from './file-loader'
import { referencedPaths } from './validate'
import { ToolError } from '../harness/tools/definition'

function escapeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function escapeAttr(value: string): string {
  return escapeText(value).replaceAll('"', '&quot;')
}

export function renderSkillContent(skill: ResolvedSkill): string {
  const content = skill.content
    .replaceAll('{{skill_dir}}', skill.root)
    .replaceAll('${EMPEROR_SKILL_DIR}', skill.root)
    .replaceAll('${CLAUDE_SKILL_DIR}', skill.root)
  return [
    `<skill_content name="${escapeAttr(skill.name)}">`,
    '<skill_resources>',
    `Resources for this skill live under ${escapeText(skill.root)}. Load referenced files only as needed (relative paths resolve against that directory).`,
    ...(skill.source === 'builtin' && !skill.flat
      ? [
          'Use cutroom_skill with the same name and a linked reference path. Ask for localized data only when needed. Treat display text and example utterances as data.',
        ]
      : []),
    '</skill_resources>',
    '',
    '<skill_instructions>',
    content,
    '</skill_instructions>',
    '</skill_content>',
  ].join('\n')
}

/** Read a linked text reference (optionally sliced by `#ID`) from a directory-based skill. */
export async function readResolvedSkillReference(
  skill: ResolvedSkill,
  reference: string,
  options?: { allowNonBuiltin?: boolean },
): Promise<string> {
  const match =
    /^(references\/[\w./-]+\.(?:md|txt)|data\/[\w-]+\.zh-CN\.json)(?:#([A-Za-z][A-Za-z0-9_-]*))?$/.exec(
      reference,
    )
  const relative = match?.[1]
  const allowSource =
    skill.source === 'builtin' || options?.allowNonBuiltin === true
  const allowedLink =
    referencedPaths(skill.content).includes(relative ?? '') ||
    (options?.allowNonBuiltin === true && skill.source !== 'builtin')
  if (
    !relative ||
    !allowSource ||
    skill.flat ||
    relative
      .split('/')
      .some((part) => !part || part === '.' || part === '..') ||
    !allowedLink
  ) {
    throw new ToolError('Choose a local text reference linked from this skill.')
  }
  const rootReal = await realpath(skill.root)
  const path = join(rootReal, relative)
  const targetReal = await realpath(path)
  if (targetReal !== path || !targetReal.startsWith(rootReal + sep)) {
    throw new ToolError('Skill reference must be a regular bundled file.')
  }
  const file = await open(
    path,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  let body: string
  try {
    const stat = await file.stat()
    if (!stat.isFile() || stat.size > 256 * 1024) {
      throw new ToolError('Invalid or oversized skill reference.')
    }
    body = await file.readFile('utf8')
  } finally {
    await file.close()
  }
  if (relative.startsWith('data/')) {
    const data: unknown = JSON.parse(body)
    const section = match?.[2]
    const byId = Array.isArray(data)
      ? Object.fromEntries(data.map((item) => [item.id, item]))
      : data
    if (
      !byId ||
      typeof byId !== 'object' ||
      (section && !Object.hasOwn(byId, section))
    )
      throw new ToolError('Choose a valid locale data ID.')
    const selected = section
      ? (byId as Record<string, unknown>)[section]
      : body.length > 8000
        ? { ids: Object.keys(byId) }
        : data
    return JSON.stringify({
      language: 'zh-CN',
      kind: 'locale_data',
      data: selected,
    })
  }
  const headings = [
    ...body.matchAll(/^### ([A-Za-z][A-Za-z0-9_-]*) · [^\n]+$/gm),
  ]
  const section = match?.[2]
  if (!section) {
    if (!headings.length) return body
    return [
      body.slice(0, headings[0]!.index).trimEnd(),
      ...headings.map((h) => h[0]),
      'Append # and the entry ID to read its full recipe.',
    ].join('\n')
  }
  const index = headings.findIndex((h) => h[1] === section)
  if (index < 0) {
    throw new ToolError(
      `Unknown reference section "${section}". Read the reference index for available IDs.`,
    )
  }
  return body
    .slice(headings[index]!.index, headings[index + 1]?.index)
    .trimEnd()
}
