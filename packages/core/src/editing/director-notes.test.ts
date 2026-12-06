import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  appendDirectorNote,
  formatDirectorNotesSummary,
  readDirectorNotes,
} from './director-notes'

const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0))
    await rm(root, { recursive: true, force: true })
})

describe('director notes persistence', () => {
  it('returns empty structure when file does not exist and persists appended notes atomically', async () => {
    const root = await mkdtemp(join(tmpdir(), 'cutroom-notes-'))
    roots.push(root)

    const initial = await readDirectorNotes(root)
    expect(initial.notes).toEqual([])

    const first = await appendDirectorNote(root, {
      author: 'Codex MCP',
      source: 'external_mcp',
      goal: '保持 45 秒快节奏评测风格',
      styleDirective: '暖黑底卡字幕',
      summary: '已完成 S01 口播停顿精剪',
      nextFocus: '核对 S02 动效字卡',
      revision: 4,
    })
    expect(first.document.notes).toHaveLength(1)
    expect(first.entry.source).toBe('external_mcp')

    const reloaded = await readDirectorNotes(root)
    expect(reloaded.goal).toBe('保持 45 秒快节奏评测风格')
    expect(reloaded.styleDirective).toBe('暖黑底卡字幕')
    expect(reloaded.notes[0]?.summary).toBe('已完成 S01 口播停顿精剪')

    const brief = formatDirectorNotesSummary(reloaded)
    expect(brief).toContain('Codex MCP')
    expect(brief).toContain('S01')
    expect(brief).toContain('S02')
  })
})
