// The same indexed, text-only Skill reference feeds desktop and offline builds.
import { readFileSync } from 'node:fs'
const file = new URL(
  '../../skills/motion-director/references/draw.md',
  import.meta.url,
)
const doc = readFileSync(file, 'utf8')
if (Buffer.byteLength(doc) > 256 * 1024)
  throw Error('Skill reference too large')
const entries = new Map()
for (const section of doc.split(/^### /m).slice(1)) {
  const id = section.split(' · ')[0]
  const body = section.match(/^```js\n([\s\S]*?)\n```$/m)?.[1]
  const json = section.match(/^```json\n(.*)\n```$/m)?.[1]
  if (!body || entries.has(id)) throw Error('Missing or duplicate source ' + id)
  entries.set(id, { body, meta: json ? JSON.parse(json) : null })
}
export const ids = [...entries.keys()].filter((id) =>
  /^[A-Z][A-Z0-9]*$/.test(id),
)
export function sourceFor(id) {
  if (!ids.includes(id)) throw Error('Unknown motion recipe ' + id)
  const { meta, body } = entries.get(id)
  const parts = meta.parts ?? []
  const prelude =
    ['shared', ...parts]
      .map((x) => {
        if (!/^[a-z]+$/.test(x) || !entries.has(x))
          throw Error('Invalid dependency ' + x)
        return entries.get(x).body
      })
      .join('')
      .replace('cm.webgl', meta.project ? 'const view=cm.webgl' : 'cm.webgl') +
    '\n'
  return { meta, source: prelude + body, prelude, body }
}
