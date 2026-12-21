/**
 * Syncs Cutroom's production skills into an external CLI session workspace
 * so Antigravity (`agy`), Codex (`codex`), and Claude Code (`claude`) inherit
 * the exact same editing craft, publishing boundaries and quality gates as
 * Cutroom's native agent.
 */
import { createHash } from 'node:crypto'
import {
  cpSync,
  readdirSync,
  renameSync,
  mkdtempSync,
  writeFileSync,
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

const receipt = '.cutroom-managed'
function contentDigest(folder: string): string {
  const hash = createHash('sha256')
  function walk(dir: string, prefix = '') {
    for (const name of readdirSync(dir).sort()) {
      if (!prefix && name === receipt) continue
      const path = join(dir, name)
      const stat = lstatSync(path)
      if (stat.isDirectory()) walk(path, prefix + name + '/')
      else if (stat.isFile())
        hash
          .update(JSON.stringify([prefix + name, stat.size]))
          .update(readFileSync(path))
      else throw Error('A managed skill must contain only regular files')
    }
  }
  walk(folder)
  return hash.digest('hex')
}
function installedDigest(folder: string) {
  const marker = join(folder, receipt)
  if (
    !lstatSync(folder, { throwIfNoEntry: false })?.isDirectory() ||
    !lstatSync(marker, { throwIfNoEntry: false })?.isFile()
  )
    return
  const digest = readFileSync(marker, 'utf8')
  try {
    return contentDigest(folder) === digest ? digest : undefined
  } catch {
    return
  }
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
    // Do not delete user-authored or locally edited skills in a shared workspace.
    const existing = lstatSync(dest, { throwIfNoEntry: false })
    const previous = existing ? installedDigest(dest) : undefined
    if (existing && !previous) continue
    const digest = contentDigest(src)
    if (previous !== digest) {
      const staging = mkdtempSync(join(targetRoot, '.cutroom-sync-'))
      const old = join(staging, 'previous'),
        next = join(staging, 'next')
      try {
        cpSync(src, next, { recursive: true })
        if (contentDigest(next) !== digest)
          throw Error('Skill changed during sync')
        writeFileSync(join(next, receipt), digest, { flag: 'wx' })
        if (previous) renameSync(dest, old)
        try {
          renameSync(next, dest)
        } catch (cause) {
          if (previous) renameSync(old, dest)
          throw cause
        }
        if (previous) rmSync(old, { recursive: true })
      } finally {
        if (!existsSync(old)) rmSync(staging, { recursive: true, force: true })
      }
    }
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
    const digest = installedDigest(join(targetRoot, name))
    if (!digest || !existsSync(file)) {
      return { name, source: 'missing', path: file, sha256: null }
    }
    const sha256 = digest.slice(0, 16)
    return { name, source: 'synced_builtin', path: file, sha256 }
  })
}
