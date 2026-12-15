import { describe, expect, it } from 'vitest'
import type { VideoProject } from '@emperor/core/editing'
import { subjects, contextFor, referenceMessage } from './directorModel'
describe('工程对象引用', () => {
  it('identifies equal labels by scene and object, preserving the revision', () => {
    const project = {
      motionScenes: ['a', 'b'].map((id) => ({
        id,
        name: id,
        startFrame: 0,
        durationFrames: 60,
        objects: [{ id: 'person', name: '人物' }],
      })),
    } as unknown as VideoProject
    const window = { start: 0, end: 1 }
    const parts = subjects(project, window).filter((s) => s.kind === 'object')
    expect(parts[0]!.key).not.toBe(parts[1]!.key)
    const ctx = contextFor('s', 6, parts[1]!, window)
    expect(ctx.target).toMatchObject({
      revision: 6,
      subject: { sceneId: 'b', objectId: 'person' },
    })
    expect(referenceMessage(ctx, '保留手势')).toContain('保留手势')
  })
  it('shows an individual exception separately without flattening the whole group', () => {
    const project = {
      motionScenes: [
        { id: 'gallery', startFrame: 0, durationFrames: 300, objects: [] },
      ],
      production: {
        groups: [
          {
            id: 'all',
            name: '画格',
            members: Array.from({ length: 5400 }, (_, i) => ({
              id: String(i),
              sceneId: 'gallery',
              objectId: 'tiles',
              partId: 'tile' + i,
            })),
            overrides: [{ memberId: '291' }],
          },
        ],
      },
    } as unknown as VideoProject
    const parts = subjects(project, { start: 1, end: 3 })
    expect(parts.map((p) => p.kind)).toEqual(['exception', 'group', 'motion'])
    expect(parts[0]?.ref).toMatchObject({
      memberId: '291',
      partId: 'tile291',
      groupId: 'all',
    })
    expect(parts[1]?.info).toContain('5,400')
  })
})
