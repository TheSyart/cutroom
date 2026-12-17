/**
 * Syncs Cutroom's production skills into an external CLI session workspace
 * so Antigravity (`agy`), Codex (`codex`), and Claude Code (`claude`) inherit
 * the exact same editing craft, publishing boundaries and quality gates as
 * Cutroom's native agent.
 */
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { CliBridgeId } from './types'

export const CUTROOM_BRIDGE_SKILLS = [
  'editorial-director',
  'script-writer',
  'concept-explainer',
  'precision-editing',
  'subtitle-craft',
  'camera-and-transitions',
  'motion-director',
  'audio-designer',
  'video-cover',
  'platform-publish',
] as const

export function defaultCutroomSkillsSourceDir(): string | null {
  const here = dirname(fileURLToPath(import.meta.url))
  const candidates = [
    resolve(here, '../../../../skills'),
    resolve(here, '../../../skills'),
    resolve(process.cwd(), 'skills'),
  ]
  for (const dir of candidates) {
    if (existsSync(join(dir, 'precision-editing', 'SKILL.md'))) return dir
  }
  return null
}

export function workspaceSkillsTargetDir(
  workspaceDir: string,
  cliId: CliBridgeId,
): string {
  return cliId === 'claude_code'
    ? join(workspaceDir, '.claude', 'skills')
    : join(workspaceDir, '.agents', 'skills')
}

export function syncWorkspaceSkills(
  workspaceDir: string,
  cliId: CliBridgeId,
  skillsSourceDir?: string | null,
): string[] {
  const sourceRoot = skillsSourceDir ?? defaultCutroomSkillsSourceDir()
  if (!sourceRoot || !existsSync(sourceRoot)) return []

  const targetRoot = workspaceSkillsTargetDir(workspaceDir, cliId)
  mkdirSync(targetRoot, { recursive: true, mode: 0o700 })

  const synced: string[] = []
  for (const skillName of CUTROOM_BRIDGE_SKILLS) {
    const src = join(sourceRoot, skillName)
    if (!existsSync(join(src, 'SKILL.md'))) continue
    const dest = join(targetRoot, skillName)
    try {
      const stat = lstatSync(dest)
      if (stat.isSymbolicLink() || stat.isFile() || stat.isDirectory()) {
        rmSync(dest, { recursive: true, force: true })
      }
    } catch {
      // Destination does not exist yet.
    }
    cpSync(src, dest, { recursive: true, force: true })
    synced.push(skillName)
  }
  return synced
}

export interface SyncedWorkspaceSkillReceipt {
  name: (typeof CUTROOM_BRIDGE_SKILLS)[number]
  source: 'synced_builtin' | 'missing'
  path: string
  sha256: string | null
}

/** Returns provenance + content digest of every Cutroom skill synced for a Managed CLI workspace. */
export function inspectSyncedWorkspaceSkills(
  workspaceDir: string,
  cliId: CliBridgeId,
): SyncedWorkspaceSkillReceipt[] {
  const targetRoot = workspaceSkillsTargetDir(workspaceDir, cliId)
  return CUTROOM_BRIDGE_SKILLS.map((name) => {
    const file = join(targetRoot, name, 'SKILL.md')
    if (!existsSync(file)) {
      return { name, source: 'missing', path: file, sha256: null }
    }
    const body = readFileSync(file, 'utf8')
    const sha256 = createHash('sha256').update(body).digest('hex').slice(0, 16)
    return { name, source: 'synced_builtin', path: file, sha256 }
  })
}
