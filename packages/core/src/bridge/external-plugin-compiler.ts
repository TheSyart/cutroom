/**
 * Single-source-of-truth compiler transforming Cutroom's canonical `skills/`
 * directory into namespaced, external-MCP-ready plugin bundles for both
 * local one-click desktop installation and public Agent Marketplaces
 * (Antigravity, Claude Code, Codex, Cursor).
 */
import { DIRECTOR_PROTOCOL } from '../editing/review/director-prompt.js'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import {
  CUTROOM_BRIDGE_SKILLS,
  defaultCutroomSkillsSourceDir,
} from './workspace-skills-sync.js'

export const CUTROOM_PLUGIN_VERSION = '0.2.1'

export type ExternalPluginBundleTarget =
  'antigravity' | 'claude_code' | 'codex' | 'cursor'

export type ExternalPluginCompileMode = 'local' | 'marketplace'

export interface CompiledPluginFile {
  /** POSIX-style relative path inside the plugin bundle root. */
  relativePath: string
  content: string
}

export interface CompiledExternalPlugin {
  target: ExternalPluginBundleTarget
  mode: ExternalPluginCompileMode
  version: string
  skillsSha256: string
  skillNames: string[]
  files: CompiledPluginFile[]
}

export const CUTROOM_BRAND_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" fill="currentColor" role="img" aria-label="Cutroom">
  <style>:root{color:#111215}@media(prefers-color-scheme:dark){:root{color:#F5F6F8}}</style>
  <path d="M 71.35 72.54 L 97.04 65.66 C 107.03 62.98 113.31 72.98 109.17 84.4 C 105.47 94.54 95.77 102.68 87.14 94.05 L 70.15 77.06 Q 66.84 73.75 71.35 72.54 Z"/>
  <path d="M 60.28 74.63 L 79.09 93.45 C 86.4 100.76 80.88 111.19 68.92 113.32 C 58.28 115.18 46.39 110.86 49.54 99.06 L 55.76 75.85 Q 56.97 71.33 60.28 74.63 Z"/>
  <path d="M 52.93 66.09 L 46.04 91.79 C 43.37 101.78 31.57 102.22 23.75 92.92 C 16.82 84.64 14.61 72.18 26.41 69.01 L 49.62 62.79 Q 54.14 61.58 52.93 66.09 Z"/>
  <path d="M 56.65 55.46 L 30.96 62.34 C 20.97 65.02 14.69 55.02 18.83 43.6 C 22.53 33.46 32.23 25.32 40.86 33.95 L 57.85 50.94 Q 61.16 54.25 56.65 55.46 Z"/>
  <path d="M 67.72 53.37 L 48.91 34.55 C 41.6 27.24 47.12 16.81 59.08 14.68 C 69.72 12.82 81.61 17.14 78.46 28.94 L 72.24 52.15 Q 71.03 56.67 67.72 53.37 Z"/>
  <path d="M 75.07 61.91 L 81.96 36.21 C 84.63 26.22 96.43 25.78 104.25 35.08 C 111.18 43.36 113.39 55.82 101.59 58.99 L 78.38 65.21 Q 73.86 66.42 75.07 61.91 Z"/>
</svg>
`

export const CUTROOM_PLUGIN_AGENTS_RULE = `# Cutroom External Agent Routing Rules

- Activate Cutroom skills ONLY when the user is working on a Cutroom video project, mentions \`@Cutroom\`, or asks to edit, dub, caption, animate, generate covers for, or export a video with Cutroom. Never interfere with unrelated coding tasks.
- **Step 0 (Project Binding)**: Call \`cutroom_project({ action: "status" })\` before any \`video_*\` tool. If unbound, call \`cutroom_project({ action: "list" })\` then \`open\` (with \`key\`) or \`create\` (with \`name\`). Check \`projectSkills\` in the response for project-private workflows.
- ${DIRECTOR_PROTOCOL}
- **Progressive Skill Recipes**: Load linked \`references/*.md#ID\` recipes on demand via \`cutroom_skill({ action: "read", name, reference })\` (compact ~1.5 KB slices that work across any sandbox).
- **Key Guardrails**:
  1. Use native \`addCameraClip\` + \`stage_pip\` (\`video_edit_apply\`) for screencast zoom/dwell/exit instead of offline-baked MP4s.
  2. In \`mode: "overlay"\`, all motion layers (including \`backdrop\`) render ABOVE the main video track — never cover active video clips with an opaque full-frame backdrop.
  3. Mount offline \`data:\` textures once inside \`<style>\` CSS classes in \`html\`, never inside per-frame \`draw()\`.
  4. Verify \`video_export_settings\` (\`brandOutro\`, \`exportSrt\`) before \`video_export\`, inspect composited frames via \`video_inspect_frames({ target: "timeline" })\`, and save handoff continuity via \`video_handoff_note\`.
`

const EXTERNAL_SKILL_CONTRACT_HEADER = [
  '## External MCP Execution Contract',
  DIRECTOR_PROTOCOL,
  '- **Step 0**: Call `cutroom_project({ action: "status" })` first; if unbound, call `list` then `open` / `create`. Check returned `projectSkills` for project-specific workflows.',
  '- **Standalone MCP Surface**: Use your host UI for user questions/progress instead of internal `ask_user_question` / `todo_write`, and execute edits via direct transactions (`video_edit_preview` -> `video_edit_apply`, `video_motion_begin` -> `object` -> `inspect` -> `finish`).',
  '- **On-Demand `#ID` Recipes**: Prefer `cutroom_skill({ action: "read", name, reference })` to fetch compact `#ID` reference slices (or read the bundled `references/` file next to this `SKILL.md`).',
  '- **Cross-Client Continuity**: Record key creative decisions with `video_handoff_note` so Cutroom Desktop can resume seamlessly.',
  '',
].join('\n')

export function namespacedCutroomSkillName(role: string): string {
  return role.startsWith('cutroom-') ? role : `cutroom-${role}`
}

function transformSkillMarkdown(role: string, raw: string): string {
  const namespaced = namespacedCutroomSkillName(role)
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw)
  let frontmatter = ''
  let body = raw
  if (fmMatch) {
    frontmatter = fmMatch[1] ?? ''
    body = fmMatch[2] ?? ''
  }

  let updatedFm = frontmatter
  if (/^name:\s*.+$/m.test(updatedFm)) {
    updatedFm = updatedFm.replace(/^name:\s*.+$/m, `name: ${namespaced}`)
  } else {
    updatedFm = `name: ${namespaced}\n${updatedFm}`
  }

  if (/^description:\s*(.+)$/m.test(updatedFm)) {
    updatedFm = updatedFm.replace(
      /^description:\s*(.+)$/m,
      (_m, desc: string) => {
        const trimmed = desc.trim()
        if (/cutroom/i.test(trimmed)) return `description: ${trimmed}`
        return `description: Cutroom video project workflow — ${trimmed}`
      },
    )
  } else {
    updatedFm = `${updatedFm}\ndescription: Cutroom video project workflow (${namespaced}).`
  }

  const rewrittenBody = body.replace(
    /skill\(\s*["']([^"']+)["']\s*,\s*reference\s*=\s*["']([^"']+)["']\s*\)/g,
    'cutroom_skill({ action: "read", name: "$1", reference: "$2" })',
  )

  return [
    '---',
    updatedFm.trim(),
    '---',
    '',
    EXTERNAL_SKILL_CONTRACT_HEADER,
    rewrittenBody.trimStart(),
  ].join('\n')
}

function collectReferenceFiles(
  skillDir: string,
  targetPrefix: string,
): CompiledPluginFile[] {
  const refsRoot = join(skillDir, 'references')
  if (!existsSync(refsRoot)) return []
  const out: CompiledPluginFile[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir).sort()) {
      const full = join(dir, entry)
      const st = statSync(full)
      if (st.isDirectory()) {
        walk(full)
      } else if (st.isFile() && /\.(md|txt)$/i.test(entry)) {
        const rel = relative(skillDir, full).split(sep).join('/')
        out.push({
          relativePath: `${targetPrefix}/${rel}`,
          content: readFileSync(full, 'utf8'),
        })
      }
    }
  }
  walk(refsRoot)
  return out
}

export function compileExternalSkillsFiles(
  skillsSourceDir?: string | null,
  prefix = 'skills',
): { files: CompiledPluginFile[]; skillNames: string[]; skillsSha256: string } {
  const sourceRoot = skillsSourceDir ?? defaultCutroomSkillsSourceDir()
  if (!sourceRoot || !existsSync(sourceRoot)) {
    return { files: [], skillNames: [], skillsSha256: 'empty' }
  }
  const files: CompiledPluginFile[] = []
  const skillNames: string[] = []
  const hash = createHash('sha256')
  hash.update(CUTROOM_PLUGIN_AGENTS_RULE)

  for (const role of CUTROOM_BRIDGE_SKILLS) {
    const srcDir = join(sourceRoot, role)
    const skillMdPath = join(srcDir, 'SKILL.md')
    if (!existsSync(skillMdPath)) continue
    const extName = namespacedCutroomSkillName(role)
    const dirPrefix = prefix ? `${prefix}/${extName}` : extName
    const raw = readFileSync(skillMdPath, 'utf8')
    const transformed = transformSkillMarkdown(role, raw)
    files.push({
      relativePath: `${dirPrefix}/SKILL.md`,
      content: transformed,
    })
    const refs = collectReferenceFiles(srcDir, dirPrefix)
    files.push(...refs)
    skillNames.push(extName)
    hash.update(`${extName}\n${transformed}\n`)
    for (const r of refs) {
      const normalizedRel = r.relativePath.slice(dirPrefix.length + 1)
      hash.update(`${extName}/${normalizedRel}\n${r.content}\n`)
    }
  }

  hash.update(
    `__logo__\n${CUTROOM_BRAND_LOGO_SVG}\n__rule__\n${CUTROOM_PLUGIN_AGENTS_RULE}\n`,
  )
  return {
    files,
    skillNames,
    skillsSha256: hash.digest('hex').slice(0, 16),
  }
}

export function buildMcpServerEntry(
  mode: ExternalPluginCompileMode,
  launcherPath?: string,
  includeTimeoutSeconds = false,
): Record<string, unknown> {
  if (mode === 'local' && launcherPath) {
    return includeTimeoutSeconds
      ? { command: launcherPath, args: [], timeoutSeconds: 900 }
      : { command: launcherPath, args: [] }
  }
  return includeTimeoutSeconds
    ? {
        command: 'npx',
        args: ['-y', 'cutroom-mcp', '--stdio', '--launch', '--bootstrap'],
        timeoutSeconds: 900,
      }
    : {
        command: 'npx',
        args: ['-y', 'cutroom-mcp', '--stdio', '--launch', '--bootstrap'],
      }
}

export function compileExternalPluginBundle(options: {
  target: ExternalPluginBundleTarget
  mode: ExternalPluginCompileMode
  launcherPath?: string
  skillsSourceDir?: string | null
  version?: string
}): CompiledExternalPlugin {
  const version = options.version ?? CUTROOM_PLUGIN_VERSION
  const {
    files: skillFiles,
    skillNames,
    skillsSha256,
  } = compileExternalSkillsFiles(options.skillsSourceDir, 'skills')

  const files: CompiledPluginFile[] = []

  if (options.target === 'antigravity') {
    const pluginJson = {
      name: 'cutroom',
      displayName: 'Cutroom',
      version,
      description:
        'AI-native video editing studio: control local Cutroom projects via MCP with 10 built-in script, concept, director, camera, 2.5D/3D motion, audio, caption, cover, and export skills.',
      logo: 'assets/logo.svg',
      suggestedPrompts: [
        'Inspect my active Cutroom project and clean up filler words with subtitles',
        'Add smooth Screen Studio camera zooms to my screen recording in Cutroom',
        'Design a 2.5D/3D industrial motion intro and multi-ratio cover set in Cutroom',
      ],
    }
    const mcpConfig = {
      mcpServers: {
        cutroom: buildMcpServerEntry(options.mode, options.launcherPath, true),
      },
    }
    files.push(
      {
        relativePath: 'plugin.json',
        content: `${JSON.stringify(pluginJson, null, 2)}\n`,
      },
      {
        relativePath: 'mcp_config.json',
        content: `${JSON.stringify(mcpConfig, null, 2)}\n`,
      },
      {
        relativePath: 'assets/logo.svg',
        content: CUTROOM_BRAND_LOGO_SVG,
      },
      {
        relativePath: 'rules/AGENTS.md',
        content: CUTROOM_PLUGIN_AGENTS_RULE,
      },
      ...skillFiles,
    )
  } else if (options.target === 'claude_code') {
    const claudePluginJson = {
      name: 'cutroom',
      version,
      description:
        'Cutroom AI-native video editing plugin with local MCP bridge and 10 production skills.',
    }
    const mcpJson = {
      mcpServers: {
        cutroom: buildMcpServerEntry(options.mode, options.launcherPath, false),
      },
    }
    files.push(
      {
        relativePath: '.claude-plugin/plugin.json',
        content: `${JSON.stringify(claudePluginJson, null, 2)}\n`,
      },
      {
        relativePath: '.mcp.json',
        content: `${JSON.stringify(mcpJson, null, 2)}\n`,
      },
      {
        relativePath: 'assets/logo.svg',
        content: CUTROOM_BRAND_LOGO_SVG,
      },
      ...skillFiles,
    )
    if (options.mode === 'marketplace') {
      const marketplaceJson = {
        name: 'cutroom-marketplace',
        owner: { name: 'Cutroom' },
        plugins: [
          {
            name: 'cutroom',
            source: './',
            description: claudePluginJson.description,
            version,
          },
        ],
      }
      files.push({
        relativePath: '.claude-plugin/marketplace.json',
        content: `${JSON.stringify(marketplaceJson, null, 2)}\n`,
      })
    }
  } else if (options.target === 'codex') {
    const codexPluginJson = {
      name: 'cutroom',
      displayName: 'Cutroom',
      version,
      description:
        'Cutroom AI-native video editing plugin for Codex with MCP tools and 10 namespaced production skills.',
    }
    const mcpEntry = buildMcpServerEntry(
      options.mode,
      options.launcherPath,
      false,
    )
    const cmd = String(mcpEntry.command)
    const argsList = Array.isArray(mcpEntry.args)
      ? mcpEntry.args.map((a) => JSON.stringify(String(a))).join(', ')
      : ''
    const mcpToml = [
      '[mcp_servers.cutroom]',
      `command = ${JSON.stringify(cmd)}`,
      `args = [${argsList}]`,
      'startup_timeout_sec = 30',
      'tool_timeout_sec = 900',
      '',
    ].join('\n')
    files.push(
      {
        relativePath: 'plugin.json',
        content: `${JSON.stringify(codexPluginJson, null, 2)}\n`,
      },
      {
        relativePath: 'mcp.toml',
        content: mcpToml,
      },
      {
        relativePath: 'assets/logo.svg',
        content: CUTROOM_BRAND_LOGO_SVG,
      },
      ...skillFiles,
    )
  } else {
    // Cursor
    const mcpJson = {
      mcpServers: {
        cutroom: buildMcpServerEntry(options.mode, options.launcherPath, false),
      },
    }
    files.push(
      {
        relativePath: 'mcp.json',
        content: `${JSON.stringify(mcpJson, null, 2)}\n`,
      },
      ...skillFiles,
    )
  }

  return {
    target: options.target,
    mode: options.mode,
    version,
    skillsSha256,
    skillNames,
    files,
  }
}
