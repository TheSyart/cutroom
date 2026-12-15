import { describe, expect, it } from 'vitest'
import type { VideoProject } from '@emperor/core/editing'
import {
  groupTakes,
  subjects,
  contextFor,
  referenceMessage,
  type DirectorState,
} from './directorModel'
const data = {
  sources: [
    {
      id: 'one',
      head: 'v2',
      versions: [
        {
          id: 'v1',
          note: '起点',
          objects: [{ id: 'hand', kind: 'object', path: 'camera.js' }],
        },
        { id: 'v2', note: '分支', objects: [] },
      ],
    },
  ],
  pilots: ['a', 'b', 'c', 'd'].map((id, i) => ({
    id,
    sourceId: i === 3 ? 'two' : 'one',
    version: i ? 'v2' : 'v1',
    start: i === 2 ? 12 : 1,
    end: i === 2 ? 14 : 3,
    concept: '镜头',
  })),
} as unknown as DirectorState
describe('导演工作台', () => {
  it('groups equal source windows only and resolves the selected version instead of head', () => {
    const shots = groupTakes(data, [])
    expect(shots.map((g) => g.takes.map((p) => p.id))).toEqual([
      ['a', 'b'],
      ['d'],
      ['c'],
    ])
    const parts = subjects(
      {} as VideoProject,
      shots[0],
      data.sources[0],
      data.pilots[0],
    )
    expect(parts.map((p) => p.title)).toEqual(['hand'])
    expect(
      subjects({} as VideoProject, shots[0], data.sources[0], data.pilots[1]),
    ).toEqual([])
    const ctx = contextFor(
      's',
      6,
      data.pilots[0],
      parts[0],
      0.375,
      '前景',
      data.pilots[1],
    )!
    expect(ctx.target).toMatchObject({
      pilotId: 'a',
      version: 'v1',
      comparePilotId: 'b',
      at: 1.375,
      subject: { bindingId: 'hand' },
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
    const parts = subjects(project, groupTakes(data, [])[0])
    expect(parts.map((p) => p.kind)).toEqual(['exception', 'group', 'motion'])
    expect(parts[0]?.ref).toMatchObject({
      memberId: '291',
      partId: 'tile291',
      groupId: 'all',
    })
    expect(parts[1]?.info).toContain('5,400')
    expect(contextFor('s', 0, undefined, undefined, 0, '')).toBeUndefined()
  })
})
