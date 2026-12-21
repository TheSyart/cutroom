import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pose } from './paths.mjs'

const read = (file) =>
  readFileSync(
    new URL('../../skills/camera-and-transitions/' + file, import.meta.url),
    'utf8',
  )
const localized = JSON.parse(read('data/shots.zh-CN.json'))
const sections = read('references/shot-library.md').split(/^### /m).slice(1)
export const allShots = localized.map((s, i) => {
  const [heading, ...body] = sections[i].trim().split('\n')
  if (
    heading !== s.id + ' · ' + s.english ||
    s.id !== 'CAM' + String(i + 1).padStart(2, '0') ||
    ![
      s.name,
      s.category,
      s.move,
      s.use,
      s.check,
      s.purpose,
      s.technique,
      s.medium,
    ].every(Boolean)
  )
    throw Error('Invalid shot ' + s.id)
  const spatial = i < 15
  if (spatial) pose(s.id, 0)
  const guide = body.join('\n').trim()
  const version = createHash('sha256')
    .update(JSON.stringify([s, guide]))
    .digest('hex')
  return { ...s, guide, version, spatial }
})
export const shots = allShots.filter((s) => s.spatial)
if (
  shots.length !== 15 ||
  allShots.length !== 19 ||
  sections.length !== allShots.length
)
  throw Error('Incomplete shot library')
