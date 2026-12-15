import { it, expect } from 'vitest'
import { editionHistory } from './edition-history'
import type { Edition, Task } from './tasks'
function film(i: number, options: Partial<Edition> = {}) {
  return {
    versionId: String(i),
    key: 'k' + i,
    sha256: 's' + i,
    revision: i,
    qc: [],
    ...options,
  } as Edition
}
it('keeps evidence accessible without counting it as a user revision', () => {
  const versions = [
    film(1),
    film(2, { pilotId: 'model' }),
    film(3, { reviewRange: { startFrame: 0, endFrame: 9, fps: 30 } }),
    film(4, { qc: ['bad'] }),
    film(5),
    film(6, { sha256: 's5' }),
    film(7, { revision: 6 }),
    film(8),
  ]
  const result = editionHistory({ versions, feedback: [] })
  expect(result.map((r) => r.round)).toEqual([
    1,
    undefined,
    undefined,
    undefined,
    2,
    2,
    2,
    3,
  ])
  expect(result[7]).toMatchObject({ previous: '7', representative: true })
  expect(result[4]).toMatchObject({ previous: '1', representative: false })
})
it('pairs the actual commented edition and a reopened result across reloads', () => {
  const versions = [
    film(1),
    film(2),
    film(3, { claims: { f: 'a' } }),
    film(4, { claims: { f: 'b' } }),
  ]
  const feedback = [
    {
      feedbackId: 'f',
      versionId: '1',
      results: [{ versionId: '3' }, { versionId: '4' }],
    },
  ] as Task['feedback']
  expect(editionHistory({ versions, feedback }).map((v) => v.previous)).toEqual(
    [undefined, '1', '1', '3'],
  )
})
