import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..', '..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

describe('editor shell usage', () => {
  it('no longer mounts the application sidebar', () => {
    const app = read('App.vue')
    expect(app).not.toContain('SidebarRoot')
    expect(app).not.toContain('#sidebar')
    expect(app).not.toContain('LegacyTopBar')
    expect(app).toContain('AppFrame')
  })

  it('builds the editor from the film structure tree and bottom Agent', () => {
    const page = read('components/editing/EditorPage.vue')
    for (const part of [
      'EditorTopBar',
      'AgentActivityIsland',
      'ProjectManagerModal',
      'WorkspaceReadinessCard',
      'WorkspaceOnboardingTour',
      'FilmStructureTree',
      'EditorAgentDock',
    ])
      expect(page).toContain(part)
    for (const removed of [
      'ProjectHome',
      'EditorTimeline',
      'editor-debug-timeline',
      'EditorToolRail',
      'ProjectPanel',
      'SceneWorkbench',
      'EditorTodoBoard',
      'EditorDraftBar',
      'sidebar',
    ])
      expect(page).not.toContain(removed)
    expect(page).toContain('editor-chat-panel')
    expect(page).not.toContain('editor-side-panel')
    for (const deadFile of [
      'components/editing/ProjectHome.vue',
      'components/editing/PipPlayerWindow.vue',
      'components/editing/EditorToolRail.vue',
      'components/editing/ProjectPanel.vue',
      'components/editing/EditorInspector.vue',
      'components/editing/AssetLibraryPanel.vue',
      'components/editing/SceneWorkbench.vue',
      'components/editing/MotionNodeCard.vue',
    ]) {
      expect(existsSync(resolve(root, deadFile))).toBe(false)
    }
  })
})
