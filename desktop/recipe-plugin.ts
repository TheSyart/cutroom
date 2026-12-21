import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function recipePlugin(root: string) {
  const key = 'virtual:cutroom-recipes'
  const sources = 'virtual:cutroom-draw-sources'
  const tiers = 'virtual:cutroom-craft-tiers'
  const shots = 'virtual:cutroom-shots'
  return {
    name: 'cutroom-recipes',
    resolveId(id: string) {
      if (id === key || id === sources || id === tiers || id === shots)
        return '\0' + id
    },
    async load(id: string) {
      if (id === '\0' + shots) {
        const dir = resolve(root, '../scripts/shot-library')
        const { allShots: entries } = await import(
          pathToFileURL(resolve(dir, 'catalog.mjs')).href
        )
        const { diagram } = await import(
          pathToFileURL(resolve(dir, 'diagram.mjs')).href
        )
        return (
          'export default ' +
          JSON.stringify(
            entries.map((entry: { id: string; spatial: boolean }) => ({
              ...entry,
              diagram: entry.spatial ? diagram(entry.id) : undefined,
            })),
          )
        )
      }
      if (id !== '\0' + key && id !== '\0' + sources && id !== '\0' + tiers)
        return
      const { sourceFor, ids } = await import(
        pathToFileURL(resolve(root, '../scripts/motion-library/source.mjs'))
          .href
      )
      if (id === '\0' + tiers) {
        const pins = JSON.parse(
          readFileSync(
            resolve(root, '../packages/core/src/editing/reuse/port-lock.json'),
            'utf8',
          ),
        ) as Record<string, unknown>
        const map: Record<string, string> = {}
        for (const name of ids as string[]) {
          if (Object.prototype.hasOwnProperty.call(pins, name)) {
            map[name] = 'full_port'
          } else {
            const { crafted, body } = sourceFor(name)
            map[name] = crafted
              ? 'crafted'
              : body.length >= 3500
                ? 'full_source'
                : 'style_guide'
          }
        }
        return 'export default ' + JSON.stringify(map)
      }
      if (id === '\0' + sources) {
        const prefixes = new Map<string, number>()
        const fields = ids.map((name: string) => {
          const { prelude, body } = sourceFor(name)
          if (!prefixes.has(prelude)) prefixes.set(prelude, prefixes.size)
          return (
            JSON.stringify(name) +
            ':base' +
            prefixes.get(prelude) +
            '+' +
            JSON.stringify(body)
          )
        })
        return (
          [...prefixes.keys()]
            .map((p, i) => 'const base' + i + '=' + JSON.stringify(p))
            .join('\n') +
          '\nexport default {' +
          fields.join(',') +
          '}'
        )
      }
      // Compile shared helpers once per dependency set. The 3D prelude
      // opens a callback closed by its scene, so it stays with that scene.
      const preludes = new Map<string, string[]>()
      const entries = ids.map((id: string) => {
        const { source, prelude, body } = sourceFor(id)
        const gl = source.includes('cm.webgl')
        const prefix = gl ? '' : prelude
        const code = gl ? source : body
        const key = JSON.stringify(id)
        if (!preludes.has(prefix)) preludes.set(prefix, [])
        const index = [...preludes.keys()].indexOf(prefix)
        preludes.get(prefix)!.push(`case ${key}: {
${code}
break;}`)
        return `${key}:{gl:${gl},source:base${index}+${JSON.stringify(code)},paint:paint${index}.bind(null,${key})}`
      })
      const helpers = [...preludes].map(
        ([prefix, cases], index) => `
        const base${index}=${JSON.stringify(prefix)}
        function paint${index}(recipeId,root,t,frame,cm,params){
          ${prefix}
          switch(recipeId){${cases.join('\n')}}
        }`,
      )
      return (
        helpers.join('\n') + '\nexport default {' + entries.join(',\n') + '}'
      )
    },
  }
}
