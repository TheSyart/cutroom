import { describe, expect, it } from 'vitest'
import {
  EXTERNAL_MCP_STALE_RESET_MS,
  matchesActiveEditorEvent,
} from './editorEventFilter'

describe('U2 / U3: EditorPage dual-project event isolation and stale MCP reset', () => {
  it('accepts events matching both active session_id and project_id', () => {
    expect(
      matchesActiveEditorEvent(
        {
          event: 'video_project_changed',
          session_id: 'session-A',
          project_id: 'proj-A',
        },
        'session-A',
        'proj-A',
      ),
    ).toBe(true)

    expect(
      matchesActiveEditorEvent(
        {
          event: 'video_motion_work',
          session_id: 'session-A',
          work: { id: 'w1' },
        },
        'session-A',
        'proj-A',
      ),
    ).toBe(true)
  })

  it('rejects concurrent events from another session_id (dual-project parallel MCP)', () => {
    for (const evt of [
      {
        event: 'video_project_changed',
        session_id: 'session-B',
        project_id: 'proj-B',
      },
      {
        event: 'video_motion_work',
        session_id: 'session-B',
        work: { id: 'w-other' },
      },
      {
        event: 'video_agent_activity',
        session_id: 'session-B',
        projectId: 'proj-B',
        phase: 'start',
      },
      {
        event: 'video_cover_changed',
        session_id: 'session-B',
        project_id: 'proj-B',
      },
    ]) {
      expect(matchesActiveEditorEvent(evt, 'session-A', 'proj-A')).toBe(false)
    }
  })

  it('rejects stale in-flight events whose project_id / projectId mismatches after project switch', () => {
    expect(
      matchesActiveEditorEvent(
        {
          event: 'video_project_changed',
          session_id: 'session-A',
          project_id: 'proj-OLD',
        },
        'session-A',
        'proj-NEW',
      ),
    ).toBe(false)
    expect(
      matchesActiveEditorEvent(
        {
          event: 'video_agent_activity',
          session_id: 'session-A',
          projectId: 'proj-OLD',
          phase: 'done',
        },
        'session-A',
        'proj-NEW',
      ),
    ).toBe(false)
    expect(
      matchesActiveEditorEvent(
        { event: 'video_project_changed', session_id: 'session-A' },
        null,
        'proj-A',
      ),
    ).toBe(false)
  })

  it('defines a bounded U3 stale external MCP Activity Island reset interval', () => {
    expect(EXTERNAL_MCP_STALE_RESET_MS).toBeGreaterThanOrEqual(30_000)
    expect(EXTERNAL_MCP_STALE_RESET_MS).toBeLessThanOrEqual(120_000)
  })
})
