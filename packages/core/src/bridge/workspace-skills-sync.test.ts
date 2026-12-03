import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  CUTROOM_BRIDGE_SKILLS,
  syncWorkspaceSkills,
  workspaceSkillsTargetDir,
} from './workspace-skills-sync'

const tempDirs: string[] = []
function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cutroom-skills-sync-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length)
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe('workspace-skills-sync', () => {
  it('syncs Cutroom domain skills into .agents/skills and .claude/skills idempotently', () => {
    const root = makeTempDir()
    const sourceDir = join(root, 'skills')
    const workspaceDir = join(root, 'workspace')
    mkdirSync(workspaceDir, { recursive: true })

    for (const skill of CUTROOM_BRIDGE_SKILLS) {
      const dir = join(sourceDir, skill)
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'SKILL.md'), `# ${skill}\nv1\n`, 'utf8')
    }

    const syncedAgy = syncWorkspaceSkills(
      workspaceDir,
      'antigravity_cli',
      sourceDir,
    )
    expect(syncedAgy).toEqual([...CUTROOM_BRIDGE_SKILLS])
    expect(workspaceSkillsTargetDir(workspaceDir, 'antigravity_cli')).toBe(
      join(workspaceDir, '.agents', 'skills'),
    )
    expect(workspaceSkillsTargetDir(workspaceDir, 'codex_cli')).toBe(
      join(workspaceDir, '.agents', 'skills'),
    )
    expect(
      readFileSync(
        join(
          workspaceDir,
          '.agents',
          'skills',
          'precision-editing',
          'SKILL.md',
        ),
        'utf8',
      ),
    ).toContain('v1')

    const syncedClaude = syncWorkspaceSkills(
      workspaceDir,
      'claude_code',
      sourceDir,
    )
    expect(syncedClaude).toEqual([...CUTROOM_BRIDGE_SKILLS])
    expect(workspaceSkillsTargetDir(workspaceDir, 'claude_code')).toBe(
      join(workspaceDir, '.claude', 'skills'),
    )

    // Update source skill and verify re-sync overwrites idempotently.
    writeFileSync(
      join(sourceDir, 'video-cover', 'SKILL.md'),
      '# video-cover\nv2\n',
      'utf8',
    )
    syncWorkspaceSkills(workspaceDir, 'claude_code', sourceDir)
    expect(
      existsSync(
        join(workspaceDir, '.claude', 'skills', 'video-cover', 'SKILL.md'),
      ),
    ).toBe(true)
    expect(
      readFileSync(
        join(workspaceDir, '.claude', 'skills', 'video-cover', 'SKILL.md'),
        'utf8',
      ),
    ).toContain('v2')
  })
})
