/**
 * Skills (ported from dsh tool-skill, over Emperor's FileSkillsLoader roots).
 *
 * - The catalog (names + descriptions) enters as a durable context message
 *   (`form: 'catalog'`) at pre-step, and a replacement catalog enters only
 *   when the set changes — never a hidden system-prompt edit.
 * - `skill {name}` loads one skill's full instructions as the tool result.
 * - A user message containing `/skill-name` injects that skill's
 *   instructions directly for the step.
 */

import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { join, sep } from 'node:path'
import { z } from 'zod'
import { contextMessage, type UserMessage } from '../../../llm/message'
import type { Session } from '../../../session-log/session'
import type {
  FileSkillsLoader,
  ResolvedSkill,
} from '../../../skills/file-loader'
import { isSkillName, skillGesturePattern } from '../../../skills/name'
import { referencedPaths } from '../../../skills/validate'
import type { Agent } from '../../agent/agent'
import type { PreStepMiddleware } from '../../agent/middleware'
import { defineTool, ToolError, type ToolDefinition } from '../definition'

export const SKILL_CATALOG_PRODUCER = 'skill-catalog'
export const SKILL_INVOCATION_PRODUCER = 'skill-invocation'
const DESCRIPTION_MAX = 500

const skillReads = new WeakMap<
  Session,
  { cursor: number; instructions: Map<string, string> }
>()

/** Index successful native loads, including those shadowed by compaction. */
export function loadedSkills(session: Session): ReadonlyMap<string, string> {
  const state = skillReads.get(session) ?? {
    cursor: session.header.seedLength ?? 0,
    instructions: new Map<string, string>(),
  }
  const events = session.events
  for (; state.cursor < events.length; state.cursor++) {
    const event = events[state.cursor]!
    let content
    if (
      event.type === 'user/message' &&
      event.data.source.kind === 'context' &&
      event.data.source.producer === SKILL_INVOCATION_PRODUCER
    ) {
      content = event.data.content
    } else if (event.type === 'tool/result' && event.surfaceOp === 'append') {
      const call = events[event.sourceEventSeqs?.[0] ?? -1]
      const result = event.data.message.content[0]
      if (
        call?.type !== 'tool/call' ||
        call.data.name !== 'skill' ||
        result.isError
      )
        continue
      content = result.content
    }
    const block = content?.[0]
    if (block?.type !== 'text') continue
    const name = /^<skill_content name="([^"]+)">\n/.exec(block.text)?.[1]
    if (isSkillName(name) && block.text.endsWith('</skill_content>'))
      state.instructions.set(name, block.text)
  }
  skillReads.set(session, state)
  return state.instructions
}

export interface SkillCatalogEntry {
  name: string
  description: string
}

/** Skills resolution for one agent (the loader of the agent's project root). */
export interface SkillSource {
  loaderFor(agent: Agent | undefined): FileSkillsLoader
}

function escapeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function escapeAttr(value: string): string {
  return escapeText(value).replaceAll('"', '&quot;')
}

function catalogDescription(value: string): string {
  const normalized = value.replaceAll(/\s+/g, ' ').trim()
  return normalized.length <= DESCRIPTION_MAX
    ? normalized
    : `${normalized.slice(0, DESCRIPTION_MAX - 3)}...`
}

function isModelInvocable(skill: ResolvedSkill): boolean {
  return skill.frontmatter['disable-model-invocation'] !== true
}

export function catalogEntries(loader: FileSkillsLoader): SkillCatalogEntry[] {
  return loader
    .resolvedSkills()
    .filter((skill) => skill.status === 'active' && isModelInvocable(skill))
    .map((skill) => ({
      name: skill.name,
      description: catalogDescription(skill.description),
    }))
}

function digestEntries(entries: readonly SkillCatalogEntry[]): string {
  return createHash('sha256')
    .update(
      entries
        .map((entry) => JSON.stringify([entry.name, entry.description]))
        .join('\n'),
    )
    .digest('hex')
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
          'To read a linked references/ document, call skill with the same name and its reference path.',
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

function renderCatalog(
  entries: readonly SkillCatalogEntry[],
  update: boolean,
): string {
  const list = entries.map(
    (entry) => `- \`${entry.name}\`: ${escapeText(entry.description)}`,
  )
  if (!update) {
    return [
      '<system-reminder>',
      'A skill is a reusable set of task-specific instructions. The following skills are available in this session:',
      '',
      '<available_skills>',
      ...list,
      '</available_skills>',
      '',
      "If the user names a skill, or the task clearly matches a skill's description, call the `skill` tool with the exact skill name before taking task actions unless the current session already loaded it. The host checkpoint lists loadedSkills. Follow those instructions directly. This catalog contains summaries only; do not infer or follow a skill's instructions until it has been loaded.",
      'A user may also invoke a skill directly; its <skill_content> block then appears in this conversation. Follow it, and do not call the `skill` tool again for that skill.',
      '</system-reminder>',
    ].join('\n')
  }
  const availability =
    entries.length === 0
      ? [
          'No skills are currently available through the `skill` tool. Do not use names from earlier skill catalogs.',
          'A user may still invoke a skill directly; its <skill_content> block then appears in this conversation. Follow it, and do not call the `skill` tool for it.',
        ]
      : [
          'Use only names in this replacement catalog. If the user names a listed skill, or the task clearly matches its description, load it by exact name if the session has not already loaded it.',
          'A user may also invoke a skill directly; its <skill_content> block then appears in this conversation. Follow it, and do not call the `skill` tool again for that skill.',
        ]
  return [
    '<system-reminder>',
    'The available skill catalog changed. This complete catalog replaces every earlier available-skills list in this session:',
    '',
    '<available_skills>',
    ...list,
    '</available_skills>',
    '',
    ...availability,
    '</system-reminder>',
  ].join('\n')
}

/** Digest of the catalog still visible on the surface, and whether any was ever published. */
function catalogHistory(session: Session): {
  visibleDigest?: string
  published: boolean
} {
  const visible = new Set(session.surface.nodes)
  let published = false
  for (let index = session.events.length - 1; index >= 0; index -= 1) {
    const event = session.events[index]!
    if (
      event.type !== 'user/message' ||
      event.data.source.kind !== 'context' ||
      event.data.source.producer !== SKILL_CATALOG_PRODUCER
    )
      continue
    const digest = event.data.source.summary?.replace(/^catalog:/, '')
    published = true
    if (visible.has(event.seq))
      return {
        ...(digest === undefined ? {} : { visibleDigest: digest }),
        published,
      }
  }
  return { published }
}

/** Read a linked text reference (optionally sliced by `#ID`) from a directory-based skill. */
export async function readResolvedSkillReference(
  skill: ResolvedSkill,
  reference: string,
  options?: { allowNonBuiltin?: boolean },
): Promise<string> {
  const match =
    /^(references\/[\w./-]+\.(?:md|txt))(?:#([A-Za-z][A-Za-z0-9_-]*))?$/.exec(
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
  )
    throw new ToolError('Choose a local text reference linked from this skill.')
  const rootReal = await realpath(skill.root)
  const path = join(rootReal, relative)
  const targetReal = await realpath(path)
  if (targetReal !== path || !targetReal.startsWith(rootReal + sep))
    throw new ToolError('Skill reference must be a regular bundled file.')
  const file = await open(
    path,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  let body: string
  try {
    const stat = await file.stat()
    if (!stat.isFile() || stat.size > 256 * 1024)
      throw new ToolError('Invalid or oversized skill reference.')
    body = await file.readFile('utf8')
  } finally {
    await file.close()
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
  if (index < 0)
    throw new ToolError(
      `Unknown reference section "${section}". Read the reference index for available IDs.`,
    )
  return body
    .slice(headings[index]!.index, headings[index + 1]?.index)
    .trimEnd()
}

/** Only published text references in directory-based built-in skills are readable here. */
async function readSkillReference(
  skill: ResolvedSkill,
  reference: string,
): Promise<string> {
  return readResolvedSkillReference(skill, reference, {
    allowNonBuiltin: false,
  })
}

export function createSkillTool(source: SkillSource): ToolDefinition {
  return defineTool({
    name: 'skill',
    category: 'config',
    description:
      'Load applicable skill instructions by exact catalog name. Reuse skills already listed in the session checkpoint. Pass reference to read a linked built-in document or indexed entry. Pass reload to inspect the main instructions again.',
    input: z.object({
      name: z
        .string()
        .describe('The exact skill name from the available skills list.'),
      reference: z
        .string()
        .min(1)
        .max(300)
        .optional()
        .describe(
          'Linked references/ path, optionally followed by # and an entry ID.',
        ),
      reload: z
        .boolean()
        .optional()
        .describe(
          'Request the full instructions again when an exact rule is needed.',
        ),
    }),
    isConcurrencySafe: () => true,
    async execute({ name, reference, reload }, context) {
      if (!isSkillName(name))
        throw new ToolError(`invalid skill name "${name}"`)
      const skill = source.loaderFor(context.agent).resolve(name)
      if (skill === null || skill.status !== 'active')
        throw new ToolError(`skill "${name}" is unknown or no longer available`)
      if (!isModelInvocable(skill))
        throw new ToolError(
          `skill "${name}" is not available for model invocation`,
        )
      if (reference !== undefined) {
        const refContent = await readSkillReference(skill, reference)
        return {
          content: refContent,
          meta: {
            name,
            source: skill.source,
            root: skill.root,
            reference,
            sha256: createHash('sha256')
              .update(refContent)
              .digest('hex')
              .slice(0, 16),
          },
        }
      }
      const content = renderSkillContent(skill)
      const sha256 = createHash('sha256')
        .update(content)
        .digest('hex')
        .slice(0, 16)
      if (
        !reload &&
        context.agent &&
        loadedSkills(context.agent.session).get(name) === content
      )
        return {
          content: `本会话已加载技能 ${name}。可继续执行；需要核对原文时传 reload: true。`,
          meta: {
            name,
            source: skill.source,
            root: skill.root,
            sha256,
            alreadyLoaded: true,
          },
        }
      return {
        content,
        meta: {
          name: skill.name,
          source: skill.source,
          root: skill.root,
          sha256,
        },
      }
    },
  })
}

/** Pre-step: user `/skill` gestures inject instructions; the catalog enters when it changes. */
export function skillMiddleware(
  source: SkillSource,
  isToolVisible: (agent: Agent) => boolean,
): PreStepMiddleware {
  return ({ agent, messages }) => {
    const loader = source.loaderFor(agent)
    const injections: UserMessage[] = []
    let resolved: Map<string, ResolvedSkill> | undefined
    const lookup = (name: string): ResolvedSkill | undefined => {
      resolved ??= new Map(
        loader.resolvedSkills().map((skill) => [skill.name, skill]),
      )
      return resolved.get(name)
    }
    for (const message of messages) {
      if (message.source.kind !== 'user') continue
      for (const block of message.content) {
        if (block.type !== 'text') continue
        for (const match of block.text.matchAll(skillGesturePattern())) {
          const name = match[2]
          if (
            name === undefined ||
            injections.some(
              (entry) =>
                entry.source.kind === 'context' &&
                entry.source.summary === `skill:${name}`,
            )
          )
            continue
          const skill = lookup(name)
          if (skill === undefined || skill.status !== 'active') continue
          injections.push(
            contextMessage(
              SKILL_INVOCATION_PRODUCER,
              renderSkillContent(skill),
              { form: 'instructions', summary: `skill:${name}` },
            ),
          )
        }
      }
    }
    // Rehydrate only skills whose effective instructions changed, including
    // after a project override or compaction. Preserve user-installed copies.
    if (isToolVisible(agent)) {
      for (const [name, previous] of loadedSkills(agent.session)) {
        const skill = lookup(name)
        if (
          !skill ||
          skill.source !== 'builtin' ||
          !isModelInvocable(skill) ||
          injections.some(
            (entry) =>
              entry.source.kind === 'context' &&
              entry.source.summary === 'skill:' + name,
          )
        )
          continue
        const current = renderSkillContent(skill)
        if (current !== previous)
          injections.push(
            contextMessage(SKILL_INVOCATION_PRODUCER, current, {
              form: 'instructions',
              summary: 'skill:' + name,
            }),
          )
      }
    }
    let next = injections.length === 0 ? messages : [...messages, ...injections]
    if (isToolVisible(agent)) {
      const entries = catalogEntries(loader)
      const digest = digestEntries(entries)
      const history = catalogHistory(agent.session)
      if (
        history.visibleDigest !== digest &&
        (history.published || entries.length > 0)
      ) {
        next = [
          ...next,
          contextMessage(
            SKILL_CATALOG_PRODUCER,
            renderCatalog(entries, history.published),
            { form: 'catalog', summary: `catalog:${digest}` },
          ),
        ]
      }
    }
    return next === messages ? undefined : { kind: 'enter', messages: next }
  }
}
