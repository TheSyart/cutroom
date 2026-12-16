import { recipeTiming } from './recipe-timing'
import { portFor } from './ports'
import { createHash } from 'node:crypto'
import { assemble } from './assemble'
import catalog from './catalog.json'
export const hash = (data: string | Uint8Array) =>
  createHash('sha256').update(data).digest('hex')
export const recipes = new Map(
  catalog.items.map((r) => {
    const port = portFor(r.id)
    return [
      r.id,
      port
        ? {
            ...r,
            track: port.track ?? '',
            events: port.markers?.map((m) => m.label) ?? r.events,
            version: hash(
              (port.markers ? 'port-v2:' : 'port-v1:') +
                port.digest +
                ':' +
                r.version,
            ),
          }
        : r,
    ]
  }),
)
export function recipeFrames(id: string) {
  return portFor(id)?.frames ?? recipeTiming(id).durationFrames
}
export function resolveRecipe(
  id: string,
  params: Parameters<typeof assemble>[4] = {},
) {
  const item = recipes.get(id)
  if (!item) throw Error('unknown_recipe')
  const port = portFor(id)
  if (port) {
    const source =
      'const c=root.querySelector("canvas"); c.dataset.cutroomPort=' +
      JSON.stringify(id) +
      '; c.dataset.portHash=' +
      JSON.stringify(port.digest) +
      '; c.dataset.sourceFrame=String(Math.floor((t*params.speed)*30+0.00001)); c.dataset.portZoom=String(params.zoom)'
    return assemble(id, item.name, item.events, source, params, {
      durationFrames: port.frames,
      markers:
        port.markers ??
        item.events.map((label, i) => ({
          label,
          frame: Math.floor((i * port.frames) / item.events.length),
        })),
    })
  }
  const prelude = catalog.headers[item.header]
  if (!prelude) throw Error('missing_dependency')
  const source = prelude + item.body
  const base = assemble(id, item.name, item.events, source)
  if (hash(JSON.stringify(base)) !== item.version) throw Error('stale_recipe')
  return Object.keys(params).length
    ? assemble(id, item.name, item.events, source, params)
    : base
}
