import { createHash } from 'node:crypto'
import { assemble } from './assemble'
import catalog from './catalog.json'
export const hash = (data: string | Uint8Array) =>
  createHash('sha256').update(data).digest('hex')
export const recipes = new Map(catalog.items.map((r) => [r.id, r]))
export function resolveRecipe(
  id: string,
  params: Parameters<typeof assemble>[4] = {},
) {
  const item = recipes.get(id)
  if (!item) throw Error('unknown_recipe')
  const prelude = catalog.headers[item.header]
  if (!prelude) throw Error('missing_dependency')
  const source = prelude + item.body
  const base = assemble(id, item.name, item.events, source)
  if (hash(JSON.stringify(base)) !== item.version) throw Error('stale_recipe')
  return Object.keys(params).length
    ? assemble(id, item.name, item.events, source, params)
    : base
}
