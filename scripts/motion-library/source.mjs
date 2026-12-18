// The same indexed, text-only Skill reference feeds desktop and offline builds.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
const MAX_REFERENCE_BYTES = 256 * 1024
const baseFile = new URL(
  '../../skills/motion-director/references/draw.md',
  import.meta.url,
)
const craftedDir = new URL(
  '../../skills/motion-director/references/draw-crafted/',
  import.meta.url,
)
const entries = new Map()
function loadReferenceDoc(fileUrl, sourceFile, allowOverride) {
  const doc = readFileSync(fileUrl, 'utf8')
  if (Buffer.byteLength(doc) > MAX_REFERENCE_BYTES)
    throw Error('Skill reference too large: ' + sourceFile)
  for (const section of doc.split(/^### /m).slice(1)) {
    const id = section.split(' · ')[0]
    const body = section.match(/^```js\n([\s\S]*?)\n```$/m)?.[1]
    const json = section.match(/^```json\n(.*)\n```$/m)?.[1]
    if (!body) throw Error('Missing source ' + id + ' in ' + sourceFile)
    if (!allowOverride && entries.has(id))
      throw Error('Duplicate source ' + id + ' in ' + sourceFile)
    entries.set(id, {
      body,
      meta: json ? JSON.parse(json) : null,
      sourceFile,
      crafted: allowOverride && /^[A-Z][A-Z0-9]*$/.test(id),
    })
  }
}
loadReferenceDoc(baseFile, 'references/draw.md', false)
if (existsSync(craftedDir)) {
  for (const name of readdirSync(craftedDir)
    .filter((f) => f.endsWith('.md'))
    .sort()) {
    loadReferenceDoc(
      new URL(name, craftedDir),
      'references/draw-crafted/' + name,
      true,
    )
  }
}
export const ids = [...entries.keys()].filter((id) =>
  /^[A-Z][A-Z0-9]*$/.test(id),
)
export function sourceFor(id) {
  if (!ids.includes(id)) throw Error('Unknown motion recipe ' + id)
  const { meta, body, sourceFile, crafted } = entries.get(id)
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
  return { meta, source: prelude + body, prelude, body, sourceFile, crafted }
}
