import { buildSync } from 'esbuild'
import { resolve } from 'node:path'

interface EmitAssetContext {
  emitFile(file: { type: 'asset'; fileName: string; source: string }): void
}

/** Only this packaged, build-time entry is evaluated by the isolated painter. */
export function scene3dBundlePlugin(root: string) {
  const id = 'virtual:cutroom-scene3d'
  // Production builds emit the runtime as a separate main-process asset so
  // Three.js stays out of out/main/index.js; dev serves it inline.
  let separateAsset = false
  return {
    name: 'cutroom-local-three',
    configResolved(config: { command: string }) {
      separateAsset = config.command === 'build'
    },
    resolveId(source: string) {
      return source === id ? '\0' + id : undefined
    },
    load(this: EmitAssetContext, source: string) {
      if (source !== '\0' + id) return
      const result = buildSync({
        entryPoints: [resolve(root, 'src/main/scene3d-browser.mjs')],
        bundle: true,
        minify: true,
        format: 'iife',
        platform: 'browser',
        legalComments: 'inline',
        write: false,
      })
      const text = result.outputFiles[0]!.text
      if (!separateAsset) return 'export default ' + JSON.stringify(text)
      this.emitFile({
        type: 'asset',
        fileName: 'assets/scene3d-runtime.js',
        source: text,
      })
      return 'export default ""'
    },
  }
}
