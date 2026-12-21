import { afterEach, describe, expect, it } from 'vitest'
import shots from 'virtual:cutroom-shots'
import {
  pendingShotFor,
  selectShot,
  captureLibraryReferences,
  shotDirective,
} from './shotSelection'
import {
  selectedMotionStyleIdsFor,
  setSelectedMotionStyleIds,
  resetSelectedMotionStylesForTests,
} from './motionStyleSelection'

afterEach(() => {
  for (const id of [undefined, 'a', 'b']) selectShot(id)
  resetSelectedMotionStylesForTests()
})

describe('camera reference', () => {
  it('loads the shared, searchable catalogue with real path geometry', () => {
    expect(shots.length).toBe(19)
    expect(shots.filter((s) => s.spatial && s.diagram)).toHaveLength(15)
    expect(shots.filter((s) => s.category === '基础镜头')).toHaveLength(9)
    expect(shots.filter((s) => s.category === '场景运镜')).toHaveLength(6)
    for (const item of shots) {
      if (item.spatial) expect(item.diagram!.frames.length).toBeGreaterThan(2)
      else expect(item.diagram).toBeUndefined()
      expect(item.version).toMatch(/^[a-f0-9]{64}$/)
      expect(shotDirective(item)).toContain(
        'references/shot-library.md#' + item.id,
      )
      expect(shotDirective(item)).not.toMatch(/\.mp4|\.jpg|file:\/\//)
    }
  })
  it('moves a blank workspace selection only into its new project', () => {
    selectShot(undefined, 'CAM04')
    setSelectedMotionStyleIds(undefined, ['EV1'])
    captureLibraryReferences(undefined).moveTo('a')
    expect(pendingShotFor(undefined)).toBeUndefined()
    expect(selectedMotionStyleIdsFor(undefined)).toEqual([])
    expect(pendingShotFor('a')?.shot.id).toBe('CAM04')
    expect(selectedMotionStyleIdsFor('a')).toEqual(['EV1'])
    expect(pendingShotFor('b')).toBeUndefined()
    expect(selectShot('a', 'CAM99')).toBe(false)
    expect(pendingShotFor('a')?.shot.id).toBe('CAM04')
  })
  it('does not clear replacements or cross sessions on a late receipt', () => {
    selectShot('a', 'CAM08')
    selectShot('b', 'CAM09')
    setSelectedMotionStyleIds('a', ['EV1'])
    const request = captureLibraryReferences('a')
    selectShot('a', 'CAM08')
    setSelectedMotionStyleIds('a', ['EV1'])
    request.accepted()
    expect(pendingShotFor('a')?.shot.id).toBe('CAM08')
    expect(pendingShotFor('b')?.shot.id).toBe('CAM09')
    expect(selectedMotionStyleIdsFor('a')).toEqual(['EV1'])
  })
})
