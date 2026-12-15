import { sourceFor, ids } from './source.mjs'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { buildSync } from 'esbuild'
import { MOTION_STYLE_ITEMS } from '../../desktop/src/renderer/src/components/editing/motionStyleCatalog.ts'
export const pilot =
  'IH1 IH2 M3D2 C2 L21 V4 M1 X29 M25 Z5 K20 H6 R1 O45 O47 V6'.split(' ')
export const dir = 'skills/motion-director/recipes'
export const read = (file) => fs.readFileSync(file, 'utf8')
export const sha = (data) => createHash('sha256').update(data).digest('hex')
export const catalog = new Map(
  MOTION_STYLE_ITEMS.map((s) => [s.id, { ...s, familyId: s.id }]),
)
read(dir + '/families.txt')
  .trim()
  .split('\n')
  .forEach((line, i) => {
    const [name, ids, , variants] = line.split('|')
    ids.split(' ').forEach((id, j) =>
      Object.assign(catalog.get(id), {
        familyId: 'F' + String(i + 1).padStart(2, '0'),
        familyName: name,
        variant: variants.split('、')[j],
      }),
    )
  })
export const bundle = (contents, platform = 'node') =>
  buildSync({
    stdin: { contents, resolveDir: process.cwd() },
    write: false,
    bundle: true,
    format: platform === 'node' ? 'cjs' : 'iife',
    platform,
  }).outputFiles[0].text
import { createRequire } from 'node:module'
const core = {}
new Function(
  'module',
  'require',
  bundle(
    "export {assemble} from './packages/core/src/editing/reuse/assemble';export {motionSceneSchema} from './packages/core/src/editing/motion-schema';export {renderMotionLayer} from './packages/core/src/editing/motion-export'",
  ),
)(core, createRequire(import.meta.url))
export const { renderMotionLayer, motionSceneSchema } = core.exports
export function recipe(id, { zoom = 1, speed = 1 } = {}) {
  const info = catalog.get(id)
  if (
    !info ||
    ![zoom, speed].every((v) => Number.isFinite(v) && v >= 0.8 && v <= 1.2)
  )
    throw Error('Invalid recipe or parameter')
  const { meta, source } = sourceFor(id)
  const scene = core.exports.assemble(id, info.name, meta.events, source, {
    zoom,
    speed,
  })
  return {
    id,
    ref: info.ref,
    familyId: info.familyId,
    sourceHash: sha(JSON.stringify(scene)),
    scene,
  }
}

export const available = [
  ...pilot,
  ...[...catalog.keys()].filter(
    (id) => !pilot.includes(id) && ids.includes(id),
  ),
]
