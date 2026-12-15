import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function recipePlugin(root: string) {
  const key = 'virtual:cutroom-recipes'
  const sources = 'virtual:cutroom-draw-sources'
  return {
    name: 'cutroom-recipes',
    resolveId(id: string) {
      if (id === key || id === sources) return '\0' + id
    },
    async load(id: string) {
      if (id !== '\0' + key && id !== '\0' + sources) return
      const { sourceFor, ids } = await import(
        pathToFileURL(resolve(root, '../scripts/motion-library/source.mjs'))
          .href
      )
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
